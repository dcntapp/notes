import { useCallback, useEffect, useState } from 'react'
import { errorMessage } from './errors'
import NoteDialog from './NoteDialog'
import { loadNotes, updateNote, type Note } from './notes'
import { PageHeading, SearchPanel } from './ui'

export default function NotesPage({ uid }: { uid: string }) {
  const [notes, setNotes] = useState<Note[] | null>(null)
  const [search, setSearch] = useState('')
  const [editing, setEditing] = useState<Note | 'new' | null>(null)
  const [error, setError] = useState('')

  const refresh = useCallback(
    () =>
      loadNotes(uid)
        .then((loaded) => {
          setNotes(loaded)
          setError('')
        })
        .catch((reason) => {
          console.error(reason)
          setError(errorMessage(reason))
        }),
    [uid],
  )

  useEffect(() => {
    void refresh()
  }, [refresh])

  const toggleDone = async (note: Note) => {
    const setDone = (done: boolean) =>
      setNotes((current) => current?.map((item) => (item.id === note.id ? { ...item, done } : item)) ?? null)
    setDone(!note.done)
    try {
      await updateNote(uid, note.id, { done: !note.done })
      setError('')
    } catch (reason) {
      console.error(reason)
      setDone(note.done)
      setError(errorMessage(reason))
    }
  }

  const visible = (notes ?? []).filter(
    (note) =>
      `${note.title} ${note.body}`.toLowerCase().includes(search.trim().toLowerCase()),
  )

  return (
    <>
      <PageHeading icon="note" title="My Notes" subtitle="Your private tasks and personal notes." action="New note" onAction={() => setEditing('new')} />

      {error && (
        <p className="page-error" role="alert">
          {error} <button className="link-button" type="button" onClick={() => void refresh()}>Try again</button>
        </p>
      )}

      {notes === null ? (
        !error && (
          <div className="empty-state" role="status" aria-label="Loading notes">
            <span className="refresh-spinner" aria-hidden="true" />
          </div>
        )
      ) : (
        <SearchPanel label="Search notes" placeholder="Search titles and details…" value={search} onChange={setSearch} count={`${visible.length} of ${notes.length} notes`}>
          {visible.length > 0 ? (
            <div className="notes-grid">
              {visible.map((note) => (
                <article className={`note-card ${note.done ? 'note-done' : ''}`} key={note.id}>
                  <div className="note-card-top">
                    <span className={`category ${note.type === 'task' ? 'category-work' : 'category-personal'}`}>
                      {note.type === 'task' ? 'Task' : 'Personal'}
                    </span>
                    <button className="link-button" type="button" aria-label={`Edit ${note.title}`} onClick={() => setEditing(note)}>Edit</button>
                  </div>
                  <h2>{note.title}</h2>
                  {note.body && <p className="note-body">{note.body}</p>}
                  <div className="note-footer">
                    {note.type === 'task' && (
                      <label><input type="checkbox" checked={note.done} onChange={() => void toggleDone(note)} />Done</label>
                    )}
                    <time dateTime={note.updatedAt.toISOString()}>{note.updatedAt.toLocaleDateString(undefined, { dateStyle: 'medium' })}</time>
                  </div>
                </article>
              ))}
            </div>
          ) : (
            <div className="empty-state">
              <h2>{notes.length === 0 ? 'No notes yet' : 'No notes found'}</h2>
              <p>{notes.length === 0 ? 'Add a task or a personal note to get started.' : 'Try a different search term.'}</p>
            </div>
          )}
        </SearchPanel>
      )}

      {editing && (
        <NoteDialog
          uid={uid}
          note={editing === 'new' ? null : editing}
          defaultType="task"
          onSaved={() => {
            setEditing(null)
            void refresh()
          }}
          onClose={() => setEditing(null)}
        />
      )}
    </>
  )
}
