import {
  addDoc, collection, deleteDoc, doc, getDocs, orderBy, query, serverTimestamp, updateDoc, type Timestamp,
} from 'firebase/firestore/lite'
import { db } from './firebase'

export type NoteType = 'task' | 'personal'
export type NoteContent = { type: NoteType; title: string; body: string; done: boolean }
export type Note = NoteContent & { id: string; updatedAt: Date }

// Each user's notes live under their own UID; firestore.rules keeps everyone else out.
const notesOf = (uid: string) => collection(db, 'users', uid, 'notes')

export async function loadNotes(uid: string): Promise<Note[]> {
  const snapshot = await getDocs(query(notesOf(uid), orderBy('createdAt', 'desc')))
  return snapshot.docs.map((item) => {
    const { type, title, body, done, updatedAt } = item.data() as NoteContent & { updatedAt: Timestamp }
    return { id: item.id, type, title, body, done, updatedAt: updatedAt.toDate() }
  })
}

export async function addNote(uid: string, content: NoteContent): Promise<void> {
  await addDoc(notesOf(uid), { ...content, createdAt: serverTimestamp(), updatedAt: serverTimestamp() })
}

export async function updateNote(uid: string, id: string, changes: Partial<NoteContent>): Promise<void> {
  await updateDoc(doc(notesOf(uid), id), { ...changes, updatedAt: serverTimestamp() })
}

export async function deleteNote(uid: string, id: string): Promise<void> {
  await deleteDoc(doc(notesOf(uid), id))
}
