import { useState, type FormEvent } from 'react'
import { closeDialog } from './closeDialog'
import { Dialog } from './Dialog'
import { errorMessage } from './errors'
import { dayOf } from './punches'
import { saveLogin, type Login } from './vault'

type LoginDialogProps = { uid: string; login: Login | null; logins: Login[]; onSaved: (login: Login) => void; onClose: () => void }

const same = (a: string, b: string) => a.trim().toLowerCase() === b.trim().toLowerCase()

// A new login is dated today. Editing one asks for the date it was updated.
export default function LoginDialog({ uid, login, logins, onSaved, onClose }: LoginDialogProps) {
  const [today] = useState(() => dayOf(new Date()))
  const [visible, setVisible] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (busy) return
    const form = event.currentTarget
    const field = (name: string) => form.elements.namedItem(name) as HTMLInputElement
    // Focusing the field also lets Enter step through the form.
    const ask = (name: string, problem: string) => {
      field(name).focus()
      setError(problem)
    }

    const app = field('app').value.trim()
    const username = field('account').value.trim()
    const password = field('secret').value
    if (!app) return ask('app', 'Enter the app name.')
    if (!username) return ask('account', 'Enter the username.')
    if (!password) return ask('secret', 'Enter the password.')

    const date = login ? field('date').value : today
    if (!date) return ask('date', 'Enter a valid date.')
    if (login && date < login.created) return ask('date', 'The updated date cannot be earlier than the created date.')
    if (!login && logins.some((other) => same(other.app, app) && same(other.username, username))) {
      return ask('app', `${app} with username ${username} is already saved. Use Edit in the list to change it.`)
    }

    setBusy(true)
    setError('')
    try {
      const content = { app, username, password, created: login?.created ?? date, updated: login ? date : '' }
      const id = await saveLogin(uid, login?.id ?? null, content)
      onSaved({ id, ...content })
    } catch (reason) {
      console.error(reason)
      setError(errorMessage(reason))
      setBusy(false)
    }
  }

  return (
    <Dialog title={login ? 'Edit app' : 'Add app'} onClose={onClose}>
      <form className="stacked-form" onSubmit={handleSubmit} autoComplete="off" noValidate>
        <label>App name<input name="app" maxLength={100} defaultValue={login?.app} autoFocus /></label>
        <label>Username<input name="account" maxLength={200} defaultValue={login?.username} autoComplete="off" autoCapitalize="none" spellCheck={false} /></label>
        <label>Password<input name="secret" type={visible ? 'text' : 'password'} maxLength={500} defaultValue={login?.password} autoComplete="new-password" autoCapitalize="none" spellCheck={false} /></label>
        <button className="link-button" type="button" onClick={() => setVisible(!visible)}>{visible ? 'Hide password' : 'Show password'}</button>
        {login && <label>Updated on<input name="date" type="date" defaultValue={today} /></label>}
        {error && <p className="form-error" role="alert">{error}</p>}
        <div className="form-actions">
          <button className="secondary-button" type="button" onClick={closeDialog}>Cancel</button>
          <button className="primary-button" type="submit" disabled={busy}>{busy ? 'Saving…' : 'Save'}</button>
        </div>
      </form>
    </Dialog>
  )
}
