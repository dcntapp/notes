import { addDoc, collection, doc, getDoc, getDocs, type DocumentData } from 'firebase/firestore/lite'
import { db } from './firebase'

export type Project = {
  id: string
  title: string
  category: string
  links: { label: string; url: string }[]
}

// Shown when Firestore is empty, unreachable, or too slow to respond.
export const defaultProjects: Project[] = [
  {
    id: 'battery-tracking-system',
    title: 'Battery Tracking System',
    category: 'Hardware',
    links: [
      { label: 'GitHub', url: 'https://github.com/dcntapp/Battery-Tracking-System' },
      { label: 'Live app', url: 'https://dcnt-cell-tracking.web.app/' },
    ],
  },
  {
    id: 'battery-monitor-system',
    title: 'Battery Monitor System',
    category: 'Hardware',
    links: [
      { label: 'GitHub', url: 'https://github.com/dcntapp/Battery-Monitor-System' },
      { label: 'Live app', url: 'https://dcntapp.github.io/Battery-Monitor-System/' },
    ],
  },
  {
    id: 'battery-bin-generator',
    title: 'Battery BIN Generator',
    category: 'Engineering',
    links: [
      { label: 'GitHub', url: 'https://github.com/dcntapp/Inventory-Number-Generator' },
      { label: 'Live app', url: 'https://dcntapp.github.io/Inventory-Number-Generator/' },
    ],
  },
  {
    id: 'part-name-generator-tool',
    title: 'Part Name Generator Tool',
    category: 'Engineering',
    links: [
      { label: 'GitHub', url: 'https://github.com/dcntapp/Part-Name-Generator-Tool' },
      { label: 'Live app', url: 'https://dcntapp.github.io/Part-Name-Generator-Tool/generator' },
    ],
  },
  {
    id: 'catalog',
    title: 'Catalog',
    category: 'Catalog',
    links: [
      { label: 'GitHub', url: 'https://github.com/dcntapp/catelog' },
      { label: 'Live app', url: 'https://dcntapp.github.io/catelog/' },
    ],
  },
  {
    id: 'notes',
    title: 'Notes',
    category: 'Portfolio',
    links: [
      { label: 'GitHub', url: 'https://github.com/dcntapp/notes' },
      { label: 'Live app', url: 'https://dcntapp.github.io/notes/' },
    ],
  },
]

// Documents are typed by hand in the Firebase console, so tolerate missing or malformed fields.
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

export async function loadProjects(): Promise<Project[]> {
  const snapshot = await Promise.race([
    getDocs(collection(db, 'projects')),
    new Promise<never>((_, reject) => {
      window.setTimeout(() => reject(new Error('Timed out loading projects')), LOAD_TIMEOUT_MS)
    }),
  ])
  return snapshot.docs
    .map((doc) => ({ order: Number(doc.data().order ?? Infinity), project: toProject(doc.id, doc.data()) }))
    .sort((a, b) => (a.order === b.order ? 0 : a.order - b.order))
    .flatMap(({ project }) => project ?? [])
}

export async function isAdmin(uid: string): Promise<boolean> {
  return (await getDoc(doc(db, 'admins', uid))).exists()
}

export async function addProject(project: Omit<Project, 'id'>): Promise<void> {
  const projects = collection(db, 'projects')
  const orders = (await getDocs(projects)).docs.map((doc) => Number(doc.data().order)).filter(Number.isFinite)
  await addDoc(projects, { ...project, order: Math.floor(Math.max(0, ...orders)) + 1 })
}
