import { addDoc, collection, deleteDoc, doc, getDocs, updateDoc, type DocumentData } from 'firebase/firestore/lite'
import { db } from './firebase'

export type Project = {
  id: string
  title: string
  category: string
  links: { label: string; url: string }[]
}

// Each user's projects live under their own UID; firestore.rules keeps everyone else out.
const projectsOf = (uid: string) => collection(db, 'users', uid, 'projects')

// Tolerate documents edited by hand in the Firebase console.
function toProject(id: string, data: DocumentData): Project | null {
  if (typeof data.title !== 'string') return null
  const links: unknown[] = Array.isArray(data.links) ? data.links : []
  return {
    id,
    title: data.title,
    category: typeof data.category === 'string' ? data.category : 'Other',
    links: links.filter((link): link is Project['links'][number] => {
      const { label, url } = (link ?? {}) as Record<string, unknown>
      return typeof label === 'string' && typeof url === 'string' && /^https?:\/\//.test(url)
    }),
  }
}

const LOAD_TIMEOUT_MS = 8000

export async function loadProjects(uid: string): Promise<Project[]> {
  const snapshot = await Promise.race([
    getDocs(projectsOf(uid)),
    new Promise<never>((_, reject) => {
      window.setTimeout(() => reject(new Error('Timed out loading projects')), LOAD_TIMEOUT_MS)
    }),
  ])
  return snapshot.docs
    .map((doc) => ({ order: Number(doc.data().order ?? Infinity), project: toProject(doc.id, doc.data()) }))
    .sort((a, b) => (a.order === b.order ? 0 : a.order - b.order))
    .flatMap(({ project }) => project ?? [])
}

export async function addProject(uid: string, project: Omit<Project, 'id'>): Promise<void> {
  const projects = projectsOf(uid)
  const orders = (await getDocs(projects)).docs.map((doc) => Number(doc.data().order)).filter(Number.isFinite)
  await addDoc(projects, { ...project, order: Math.floor(Math.max(0, ...orders)) + 1 })
}

export async function updateProject(uid: string, { id, ...changes }: Project): Promise<void> {
  await updateDoc(doc(projectsOf(uid), id), changes)
}

export async function deleteProject(uid: string, id: string): Promise<void> {
  await deleteDoc(doc(projectsOf(uid), id))
}
