import { useEffect, useRef, useState, type FormEvent } from 'react'
import { errorMessage } from './errors'
import { addNote, deleteNote, updateNote, type Note, type NoteType } from './notes'

type Props = {
  uid: string
  note: Note | null
  defaultType: NoteType
  onSaved: () => void
  onClose: () => void
}

export default function NoteDialog({ uid, note, defaultType, onSaved, onClose }: Props) {
  const dialogRef = useRef<HTMLDialogElement>(null)
  const [busy, setBusy] = useState(false)
  const [changed, setChanged] = useState(false)
  const [confirmingDelete, setConfirmingDelete] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    const dialog = dialogRef.current
    if (dialog && !dialog.open) dialog.showModal()
  }, [])

  const run = async (action: () => Promise<void>) => {
    if (busy) return
    setBusy(true)
    setError('')
    try {
      await action()
      onSaved()
    } catch (reason) {
      console.error(reason)
      setError(errorMessage(reason))
      setBusy(false)
    }
  }

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const data = new FormData(event.currentTarget)
    const type = data.get('type') as NoteType
    const title = String(data.get('title')).trim()
    const body = String(data.get('body')).trim()
    if (!title) {
      setError('Enter a title.')
      return
    }
    const content = { type, title, body, done: type === 'task' && (note?.done ?? false) }
    void run(() => (note ? updateNote(uid, note.id, content) : addNote(uid, content)))
  }

  return (
    <dialog
      className="project-dialog"
      ref={dialogRef}
      onClose={onClose}
      // Esc should not throw away what someone has typed.
      onCancel={(event) => {
        if (changed) event.preventDefault()
      }}
      aria-labelledby="note-dialog-title"
    >
      <h2 id="note-dialog-title">{note ? 'Edit note' : 'New note'}</h2>
      <form className="stacked-form" onSubmit={handleSubmit} onChange={() => setChanged(true)}>
        <fieldset className="note-type">
          <legend>Type</legend>
          <label><input name="type" type="radio" value="task" defaultChecked={(note?.type ?? defaultType) === 'task'} />Task</label>
          <label><input name="type" type="radio" value="personal" defaultChecked={(note?.type ?? defaultType) === 'personal'} />Personal</label>
        </fieldset>
        <label>Title<input name="title" maxLength={200} defaultValue={note?.title} required autoFocus /></label>
        <label>Details (optional)<textarea name="body" rows={6} maxLength={10000} defaultValue={note?.body} /></label>
        {error && <p className="form-error" role="alert">{error}</p>}
        <div className="form-actions">
          {note && (
            <button
              className="danger-button"
              type="button"
              disabled={busy}
              onClick={() => (confirmingDelete ? void run(() => deleteNote(uid, note.id)) : setConfirmingDelete(true))}
            >
              {confirmingDelete ? 'Really delete?' : 'Delete'}
            </button>
          )}
          <button className="secondary-button" type="button" onClick={() => dialogRef.current?.close()}>Cancel</button>
          <button className="primary-button" type="submit" disabled={busy}>{busy ? 'Saving…' : 'Save'}</button>
        </div>
      </form>
    </dialog>
  )
}
