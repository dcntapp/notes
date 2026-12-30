import { useEffect, useRef, useState, type FormEvent } from 'react'
import { FirebaseError } from 'firebase/app'
import { onAuthStateChanged, signInWithEmailAndPassword, signOut, type User } from 'firebase/auth'
import { auth } from './auth'
import { addProject } from './projects'

type Props = {
  categories: string[]
  onAdded: () => void
  onClose: () => void
}

function errorMessage(error: unknown): string {
  switch (error instanceof FirebaseError ? error.code : '') {
    case 'auth/invalid-credential':
    case 'auth/invalid-email':
    case 'auth/user-not-found':
    case 'auth/wrong-password':
      return 'Wrong email or password.'
    case 'auth/too-many-requests':
      return 'Too many attempts. Wait a few minutes and try again.'
    case 'auth/network-request-failed':
    case 'unavailable':
      return 'Could not connect. Check your internet connection and try again.'
    case 'permission-denied':
      return 'This account is not allowed to add projects.'
    default:
      return 'Something went wrong. Please try again.'
  }
}

export default function AddProjectDialog({ categories, onAdded, onClose }: Props) {
  const dialogRef = useRef<HTMLDialogElement>(null)
  // undefined while Firebase restores a saved session
  const [user, setUser] = useState<User | null | undefined>(undefined)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    const dialog = dialogRef.current
    if (dialog && !dialog.open) dialog.showModal()
    return onAuthStateChanged(auth, setUser)
  }, [])

  const run = async (action: () => Promise<unknown>) => {
    if (busy) return
    setBusy(true)
    setError('')
    try {
      await action()
    } catch (reason) {
      console.error(reason)
      setError(errorMessage(reason))
    } finally {
      setBusy(false)
    }
  }

  const handleSignIn = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const data = new FormData(event.currentTarget)
    void run(() => signInWithEmailAndPassword(auth, String(data.get('email')).trim(), String(data.get('password'))))
  }

  const handleAdd = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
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
    void run(async () => {
      await addProject({ title, category, links })
      onAdded()
    })
  }

  return (
    <dialog className="project-dialog" ref={dialogRef} onClose={onClose} aria-labelledby="project-dialog-title">
      <h2 id="project-dialog-title">{user ? 'Add project' : 'Sign in to add projects'}</h2>

      {user === undefined && <p role="status">Loading…</p>}

      {user === null && (
        <form key="sign-in" onSubmit={handleSignIn}>
          <label>Email<input name="email" type="email" autoComplete="username" required autoFocus /></label>
          <label>Password<input name="password" type="password" autoComplete="current-password" required /></label>
          {error && <p className="form-error" role="alert">{error}</p>}
          <div className="form-actions">
            <button className="secondary-button" type="button" onClick={() => dialogRef.current?.close()}>Cancel</button>
            <button className="primary-button" type="submit" disabled={busy}>{busy ? 'Signing in…' : 'Sign in'}</button>
          </div>
        </form>
      )}

      {user && (
        <form key="add" onSubmit={handleAdd}>
          <label>Name<input name="title" maxLength={100} required autoFocus /></label>
          <label>Category<input name="category" maxLength={40} list="project-categories" required /></label>
          <datalist id="project-categories">
            {categories.map((category) => <option value={category} key={category} />)}
          </datalist>
          <label>GitHub link (optional)<input name="github" type="url" pattern="https?://.+" title="Start with https://" maxLength={500} placeholder="https://" /></label>
          <label>Live app link (optional)<input name="live" type="url" pattern="https?://.+" title="Start with https://" maxLength={500} placeholder="https://" /></label>
          {error && <p className="form-error" role="alert">{error}</p>}
          <div className="form-actions">
            <button className="secondary-button" type="button" onClick={() => dialogRef.current?.close()}>Cancel</button>
            <button className="primary-button" type="submit" disabled={busy}>{busy ? 'Adding…' : 'Add project'}</button>
          </div>
          <p className="signed-in">
            Signed in as {user.email}
            <button type="button" disabled={busy} onClick={() => void run(() => signOut(auth))}>Sign out</button>
          </p>
        </form>
      )}
    </dialog>
  )
}
