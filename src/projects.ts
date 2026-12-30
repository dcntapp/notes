import { collection, getDocs, type DocumentData } from 'firebase/firestore/lite'
import { db } from './firebase'

export type Project = {
  id: string
  title: string
  category: string
  links: { label: string; url: string }[]
}

// Shown until Firestore responds, and whenever it is empty or unreachable.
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

export async function loadProjects(): Promise<Project[]> {
  const snapshot = await getDocs(collection(db, 'projects'))
  return snapshot.docs
    .map((doc) => ({ order: Number(doc.data().order ?? Infinity), project: toProject(doc.id, doc.data()) }))
    .sort((a, b) => (a.order === b.order ? 0 : a.order - b.order))
    .flatMap(({ project }) => project ?? [])
}
