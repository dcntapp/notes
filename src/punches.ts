import {
  collection, doc, getDocs, orderBy, query, runTransaction, serverTimestamp, Timestamp,
} from 'firebase/firestore/lite'
import { UserError } from './errors'
import { db } from './firebase'

export const TARGET_MS = 510 * 60 * 1000 // 8 hours 30 minutes
const MAX_SHIFT_MS = 24 * 60 * 60 * 1000
// An open record older than this is a forgotten punch-out, not a night shift.
const STILL_WORKING_MS = 16 * 60 * 60 * 1000

export type PunchChange = {
  at: Date
  action: 'punch-in' | 'punch-out' | 'manual-in' | 'manual-out' | 'edit'
  reason: string
  // Values before and after a manual change; automatic punches only record `at`.
  fromIn: Date | null
  toIn: Date | null
  fromOut: Date | null
  toOut: Date | null
}

export type Punch = {
  date: string // local calendar day of the punch-in, YYYY-MM-DD; also the document ID
  punchIn: Date
  punchOut: Date | null
  inManual: boolean
  outManual: boolean
  history: PunchChange[]
}

export type PunchStatus = 'Working' | 'Completed' | 'Incomplete'

const punchesOf = (uid: string) => collection(db, 'users', uid, 'punches')

export function dayOf(time: Date): string {
  const pad = (value: number) => String(value).padStart(2, '0')
  return `${time.getFullYear()}-${pad(time.getMonth() + 1)}-${pad(time.getDate())}`
}

export function isWorking(punch: Punch, now: number): boolean {
  return !punch.punchOut && now - punch.punchIn.getTime() < STILL_WORKING_MS
}

// Null when the punch-out was forgotten, because the hours are then unknown.
export function workedMs(punch: Punch, now: number): number | null {
  if (!punch.punchOut && !isWorking(punch, now)) return null
  return Math.max(0, (punch.punchOut?.getTime() ?? now) - punch.punchIn.getTime())
}

export function statusOf(punch: Punch, now: number): PunchStatus {
  if (isWorking(punch, now)) return 'Working'
  return (workedMs(punch, now) ?? 0) >= TARGET_MS ? 'Completed' : 'Incomplete'
}

export function validateTimes(punchIn: Date, punchOut: Date | null): string | null {
  const now = Date.now()
  if (Number.isNaN(punchIn.getTime()) || (punchOut && Number.isNaN(punchOut.getTime()))) return 'Enter a valid date and time.'
  if (punchIn.getTime() > now) return 'Punch-in cannot be in the future.'
  if (!punchOut) return null
  if (punchOut.getTime() > now) return 'Punch-out cannot be in the future.'
  if (punchOut < punchIn) return 'Punch-out cannot be earlier than punch-in.'
  if (punchOut.getTime() - punchIn.getTime() > MAX_SHIFT_MS) return 'Punch-out must be within 24 hours of punch-in.'
  return null
}

const toDate = (value: Timestamp | null) => value?.toDate() ?? null

export async function loadPunches(uid: string): Promise<Punch[]> {
  const snapshot = await getDocs(query(punchesOf(uid), orderBy('date', 'desc')))
  return snapshot.docs.map((item) => {
    const data = item.data()
    return {
      date: data.date,
      punchIn: data.punchIn.toDate(),
      punchOut: toDate(data.punchOut),
      inManual: data.inManual,
      outManual: data.outManual,
      history: data.history.map((change: Record<string, unknown>) => ({
        ...change,
        at: toDate(change.at as Timestamp),
        fromIn: toDate(change.fromIn as Timestamp | null),
        toIn: toDate(change.toIn as Timestamp | null),
        fromOut: toDate(change.fromOut as Timestamp | null),
        toOut: toDate(change.toOut as Timestamp | null),
      })),
    }
  })
}

const change = (action: PunchChange['action'], values: Partial<Record<keyof PunchChange, unknown>> = {}) => ({
  at: Timestamp.now(), action, reason: '', fromIn: null, toIn: null, fromOut: null, toOut: null, ...values,
})

async function create(uid: string, date: string, fields: Record<string, unknown>) {
  const ref = doc(punchesOf(uid), date)
  await runTransaction(db, async (transaction) => {
    if ((await transaction.get(ref)).exists()) {
      throw new UserError('There is already a record for this date. Edit it in the attendance history instead.')
    }
    transaction.set(ref, { date, punchOut: null, outManual: false, ...fields, updatedAt: serverTimestamp() })
  })
}

async function update(uid: string, punch: Punch, fields: Record<string, unknown>, describe: (current: Record<string, unknown>) => object) {
  const ref = doc(punchesOf(uid), punch.date)
  await runTransaction(db, async (transaction) => {
    const current = (await transaction.get(ref)).data()
    if (current?.history.length !== punch.history.length) {
      throw new UserError('This record was changed on another device or tab. Close this and check the updated record.')
    }
    transaction.update(ref, { ...fields, history: [...current.history, describe(current)], updatedAt: serverTimestamp() })
  })
}

// Automatic punches use the server clock, so a wrong device clock cannot affect them.
export const punchIn = (uid: string) =>
  create(uid, dayOf(new Date()), { punchIn: serverTimestamp(), inManual: false, history: [change('punch-in')] })

export const punchOut = (uid: string, punch: Punch) =>
  update(uid, punch, { punchOut: serverTimestamp(), outManual: false }, () => change('punch-out'))

export const addManualPunch = (uid: string, start: Date, end: Date | null, reason: string) =>
  create(uid, dayOf(start), {
    punchIn: start,
    inManual: true,
    punchOut: end,
    outManual: end !== null,
    history: [change('manual-in', { reason, toIn: start, toOut: end })],
  })

// Pass undefined for a time that did not change, so its exact value and entry type are kept.
export const correctPunch = (
  uid: string, punch: Punch, action: 'manual-out' | 'edit', start: Date | undefined, end: Date | null | undefined, reason: string,
) =>
  update(
    uid,
    punch,
    {
      ...(start && { punchIn: start, inManual: true }),
      ...(end !== undefined && { punchOut: end, outManual: end !== null }),
    },
    (current) =>
      change(action, {
        reason,
        ...(start && { fromIn: current.punchIn, toIn: start }),
        ...(end !== undefined && { fromOut: current.punchOut, toOut: end }),
      }),
  )
