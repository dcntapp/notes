import {
  collection, deleteDoc, doc, getDoc, getDocs, runTransaction, serverTimestamp, setDoc, writeBatch,
} from 'firebase/firestore/lite'
import { UserError } from './errors'
import { db } from './firebase'

// Logins are encrypted in the browser, so Firestore only ever holds ciphertext. A random data
// key encrypts the logins, and a key derived from the master password encrypts that data key.
// Neither the master password nor the data key is ever stored or sent.
const ITERATIONS = 600_000
const LOCK_AFTER_MS = 10 * 60 * 1000

export type Login = { id: string; app: string; username: string; password: string; created: string; updated: string }
export type LoginContent = Omit<Login, 'id'>

const vaultOf = (uid: string) => doc(db, 'users', uid, 'vault', 'main')
const loginsOf = (uid: string) => collection(db, 'users', uid, 'logins')

const encode = (bytes: Uint8Array) => btoa(Array.from(bytes, (byte) => String.fromCharCode(byte)).join(''))
const decode = (text: string) => Uint8Array.from(atob(text), (char) => char.charCodeAt(0))
const random = (length: number) => crypto.getRandomValues(new Uint8Array(length))
const utf8 = (text: string) => new TextEncoder().encode(text)

async function encrypt(key: CryptoKey, context: string, bytes: Uint8Array<ArrayBuffer>) {
  const iv = random(12)
  const data = await crypto.subtle.encrypt({ name: 'AES-GCM', iv, additionalData: utf8(context) }, key, bytes)
  return { iv: encode(iv), data: encode(new Uint8Array(data)) }
}

// Throws if the key is wrong or the data was changed. `context` ties data to its own document.
const decrypt = (key: CryptoKey, context: string, sealed: { iv: string; data: string }) =>
  crypto.subtle.decrypt({ name: 'AES-GCM', iv: decode(sealed.iv), additionalData: utf8(context) }, key, decode(sealed.data))

async function masterKey(password: string, salt: Uint8Array<ArrayBuffer>, iterations: number) {
  const material = await crypto.subtle.importKey('raw', utf8(password.normalize('NFKC')), 'PBKDF2', false, ['deriveKey'])
  return crypto.subtle.deriveKey(
    { name: 'PBKDF2', hash: 'SHA-256', salt, iterations }, material, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt'],
  )
}

const dataKey = (bytes: BufferSource) => crypto.subtle.importKey('raw', bytes, 'AES-GCM', false, ['encrypt', 'decrypt'])

// The unlocked key lives only in memory and is dropped after a period without activity.
let session: { uid: string; key: CryptoKey } | null = null
let lockTimer = 0
let onLock: (() => void) | null = null

export function lockVault() {
  window.clearTimeout(lockTimer)
  session = null
  onLock?.()
}

export function keepUnlocked() {
  if (!session) return
  window.clearTimeout(lockTimer)
  lockTimer = window.setTimeout(lockVault, LOCK_AFTER_MS)
}

export function watchLock(listener: () => void) {
  onLock = listener
  return () => {
    if (onLock === listener) onLock = null
  }
}

export const isUnlocked = (uid: string) => session?.uid === uid

function openSession(uid: string, key: CryptoKey) {
  session = { uid, key }
  keepUnlocked()
}

function currentKey(uid: string): CryptoKey {
  if (session?.uid !== uid) throw new UserError('Your logins are locked. Unlock them and try again.')
  return session.key
}

export const vaultExists = async (uid: string) => (await getDoc(vaultOf(uid))).exists()

export async function createVault(uid: string, password: string) {
  const salt = random(16)
  const key = random(32)
  const sealed = await encrypt(await masterKey(password, salt, ITERATIONS), `${uid}/vault`, key)
  await runTransaction(db, async (transaction) => {
    if ((await transaction.get(vaultOf(uid))).exists()) {
      throw new UserError('A master password was already set on another device or tab. Reload the page.')
    }
    transaction.set(vaultOf(uid), { salt: encode(salt), iterations: ITERATIONS, ...sealed, createdAt: serverTimestamp() })
  })
  openSession(uid, await dataKey(key))
}

export async function unlockVault(uid: string, password: string) {
  const vault = (await getDoc(vaultOf(uid))).data()
  if (!vault) throw new UserError('No master password is set. Reload the page.')
  const master = await masterKey(password, decode(vault.salt), vault.iterations)
  let key: ArrayBuffer
  try {
    key = await decrypt(master, `${uid}/vault`, { iv: vault.iv, data: vault.data })
  } catch {
    throw new UserError('Wrong master password.')
  }
  openSession(uid, await dataKey(key))
}

export const sortLogins = (logins: Login[]) => [...logins].sort((a, b) => a.app.localeCompare(b.app))

export async function loadLogins(uid: string): Promise<{ logins: Login[]; unreadable: number }> {
  const key = currentKey(uid)
  const snapshot = await getDocs(loginsOf(uid))
  const results = await Promise.allSettled(
    snapshot.docs.map(async (item): Promise<Login> => {
      const bytes = await decrypt(key, `${uid}/${item.id}`, item.data() as { iv: string; data: string })
      return { id: item.id, ...(JSON.parse(new TextDecoder().decode(bytes)) as LoginContent) }
    }),
  )
  const logins = results.flatMap((result) => (result.status === 'fulfilled' ? result.value : []))
  return { logins: sortLogins(logins), unreadable: results.length - logins.length }
}

export async function saveLogin(uid: string, id: string | null, content: LoginContent) {
  const ref = id ? doc(loginsOf(uid), id) : doc(loginsOf(uid))
  const sealed = await encrypt(currentKey(uid), `${uid}/${ref.id}`, utf8(JSON.stringify(content)))
  await setDoc(ref, { ...sealed, updatedAt: serverTimestamp() })
  return ref.id
}

export const deleteLogin = (uid: string, id: string) => deleteDoc(doc(loginsOf(uid), id))

// For a forgotten master password: the logins cannot be recovered, only cleared.
export async function eraseVault(uid: string) {
  const { docs } = await getDocs(loginsOf(uid))
  for (let start = 0; start < docs.length; start += 400) {
    const batch = writeBatch(db)
    docs.slice(start, start + 400).forEach((item) => batch.delete(item.ref))
    await batch.commit()
  }
  await deleteDoc(vaultOf(uid))
  lockVault()
}
