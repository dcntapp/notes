import { useEffect, useRef, useState, type FormEvent } from 'react'
import { errorMessage } from './errors'
import { addProject } from './projects'

type Props = {
  uid: string
  categories: string[]
  onAdded: () => void
  onClose: () => void
}

export default function AddProjectDialog({ uid, categories, onAdded, onClose }: Props) {
  const dialogRef = useRef<HTMLDialogElement>(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    const dialog = dialogRef.current
    if (dialog && !dialog.open) dialog.showModal()
  }, [])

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
      await addProject(uid, { title, category, links })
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
      <h2 id="project-dialog-title">Add project</h2>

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
    </dialog>
  )
}
