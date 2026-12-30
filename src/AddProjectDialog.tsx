import { useEffect, useRef, useState, type FormEvent } from 'react'
import type { User } from 'firebase/auth'
import { errorMessage } from './errors'
import { addProject, isAdmin } from './projects'

type Props = {
  user: User
  categories: string[]
  onAdded: () => void
  onClose: () => void
}

export default function AddProjectDialog({ user, categories, onAdded, onClose }: Props) {
  const dialogRef = useRef<HTMLDialogElement>(null)
  const [access, setAccess] = useState<'checking' | 'allowed' | 'waiting' | 'failed'>('checking')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    const dialog = dialogRef.current
    if (dialog && !dialog.open) dialog.showModal()

    let active = true
    isAdmin(user.uid)
      .then((admin) => {
        if (active) setAccess(admin ? 'allowed' : 'waiting')
      })
      .catch((reason) => {
        console.error(reason)
        if (!active) return
        setError(errorMessage(reason))
        setAccess('failed')
      })
    return () => {
      active = false
    }
  }, [user.uid])

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (busy) return
    const data = new FormData(event.currentTarget)
    const text = (name: string) => String(data.get(name)).trim()
    const title = text('title')
    const category = text('category')
    if (!title || !category) {
      setError('Enter a name and a category.')
      return
    }
    const links = [
      { label: 'GitHub', url: text('github') },
      { label: 'Live app', url: text('live') },
    ].filter((link) => link.url)

    setBusy(true)
    setError('')
    try {
      await addProject({ title, category, links })
      onAdded()
    } catch (reason) {
      console.error(reason)
      setError(errorMessage(reason))
      setBusy(false)
    }
  }

  const close = () => dialogRef.current?.close()

  return (
    <dialog className="project-dialog" ref={dialogRef} onClose={onClose} aria-labelledby="project-dialog-title">
      <h2 id="project-dialog-title">{access === 'waiting' ? 'Waiting for approval' : 'Add project'}</h2>

      {access === 'allowed' ? (
        <form className="stacked-form" onSubmit={handleSubmit}>
          <label>Name<input name="title" maxLength={100} required autoFocus /></label>
          <label>Category<input name="category" maxLength={40} list="project-categories" required /></label>
          <datalist id="project-categories">
            {categories.map((category) => <option value={category} key={category} />)}
          </datalist>
          <label>GitHub link (optional)<input name="github" type="url" pattern="https?://.+" title="Start with https://" maxLength={500} placeholder="https://" /></label>
          <label>Live app link (optional)<input name="live" type="url" pattern="https?://.+" title="Start with https://" maxLength={500} placeholder="https://" /></label>
          {error && <p className="form-error" role="alert">{error}</p>}
          <div className="form-actions">
            <button className="secondary-button" type="button" onClick={close}>Cancel</button>
            <button className="primary-button" type="submit" disabled={busy}>{busy ? 'Adding…' : 'Add project'}</button>
          </div>
        </form>
      ) : (
        <div className="stacked-form">
          {access === 'checking' && <p role="status">Loading…</p>}
          {access === 'failed' && <p className="form-error" role="alert">{error}</p>}
          {access === 'waiting' && (
            <>
              <p>An admin needs to approve your account before you can add projects. Send them this account ID:</p>
              <code>{user.uid}</code>
            </>
          )}
          <div className="form-actions">
            <button className="secondary-button" type="button" onClick={close}>Close</button>
          </div>
        </div>
      )}
    </dialog>
  )
}
