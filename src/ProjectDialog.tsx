import { useEffect, useRef, useState, type FormEvent } from 'react'
import { errorMessage } from './errors'
import { addProject, updateProject, type Project } from './projects'

type Props = {
  uid: string
  project: Project | null
  categories: string[]
  onSaved: () => void
  onClose: () => void
}

export default function ProjectDialog({ uid, project, categories, onSaved, onClose }: Props) {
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
      // Keep any other links, which this form does not show.
      ...(project?.links ?? []).filter((link) => link.label !== 'GitHub' && link.label !== 'Live app'),
    ].filter((link) => link.url)

    setBusy(true)
    setError('')
    try {
      if (project) await updateProject(uid, { id: project.id, title, category, links })
      else await addProject(uid, { title, category, links })
      onSaved()
    } catch (reason) {
      console.error(reason)
      setError(errorMessage(reason))
      setBusy(false)
    }
  }

  const urlOf = (label: string) => project?.links.find((link) => link.label === label)?.url
  const close = () => dialogRef.current?.close()

  return (
    <dialog className="project-dialog" ref={dialogRef} onClose={onClose} aria-labelledby="project-dialog-title">
      <h2 id="project-dialog-title">{project ? 'Edit project' : 'Add project'}</h2>

      <form className="stacked-form" onSubmit={handleSubmit}>
        <label>Name<input name="title" defaultValue={project?.title} maxLength={100} required autoFocus /></label>
        <label>Category<input name="category" defaultValue={project?.category} maxLength={40} list="project-categories" required /></label>
        <datalist id="project-categories">
          {categories.map((category) => <option value={category} key={category} />)}
        </datalist>
        <label>GitHub link (optional)<input name="github" defaultValue={urlOf('GitHub')} type="url" pattern="https?://.+" title="Start with https://" maxLength={500} placeholder="https://" /></label>
        <label>Live app link (optional)<input name="live" defaultValue={urlOf('Live app')} type="url" pattern="https?://.+" title="Start with https://" maxLength={500} placeholder="https://" /></label>
        {error && <p className="form-error" role="alert">{error}</p>}
        <div className="form-actions">
          <button className="secondary-button" type="button" onClick={close}>Cancel</button>
          <button className="primary-button" type="submit" disabled={busy}>{busy ? 'Saving…' : project ? 'Save' : 'Add project'}</button>
        </div>
      </form>
    </dialog>
  )
}
