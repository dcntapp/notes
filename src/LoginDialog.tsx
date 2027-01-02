import { useState, type FormEvent } from 'react'
import { closeDialog } from './closeDialog'
import { Dialog } from './Dialog'
import { errorMessage } from './errors'
import { dayOf } from './punches'
import { saveLogin, type Login } from './vault'

export default function LoginDialog({ uid, login, onSaved, onClose }: { uid: string; login: Login | null; onSaved: () => void; onClose: () => void }) {
  const [today] = useState(() => dayOf(new Date()))
  const [visible, setVisible] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (busy) return
    const data = new FormData(event.currentTarget)
    const app = String(data.get('app')).trim()
    const username = String(data.get('account')).trim()
    const password = String(data.get('secret'))
    const date = String(data.get('date'))
    const problem =
      !app ? 'Enter the application name.'
      : !username ? 'Enter the username.'
      : !password ? 'Enter the password.'
      : !date ? 'Enter a valid date.'
      : login && date < login.created ? 'The updated date cannot be earlier than the created date.'
      : ''
    if (problem) {
      setError(problem)
      return
    }
    setBusy(true)
    setError('')
    try {
      await saveLogin(uid, login?.id ?? null, {
        app, username, password, created: login?.created ?? date, updated: login ? date : '',
      })
      onSaved()
    } catch (reason) {
      console.error(reason)
      setError(errorMessage(reason))
      setBusy(false)
    }
  }

  return (
    <Dialog title={login ? 'Edit login' : 'Add login'} onClose={onClose}>
      <form className="stacked-form" onSubmit={handleSubmit} autoComplete="off" noValidate>
        <label>Application<input name="app" maxLength={100} defaultValue={login?.app} autoFocus /></label>
        <label>Username<input name="account" maxLength={200} defaultValue={login?.username} autoComplete="off" autoCapitalize="none" spellCheck={false} /></label>
        <label>Password<input name="secret" type={visible ? 'text' : 'password'} maxLength={500} defaultValue={login?.password} autoComplete="new-password" autoCapitalize="none" spellCheck={false} /></label>
        <button className="link-button" type="button" onClick={() => setVisible(!visible)}>{visible ? 'Hide password' : 'Show password'}</button>
        <label>{login ? 'Updated on' : 'Created on'}<input name="date" type="date" defaultValue={today} /></label>
        {error && <p className="form-error" role="alert">{error}</p>}
        <div className="form-actions">
          <button className="secondary-button" type="button" onClick={closeDialog}>Cancel</button>
          <button className="primary-button" type="submit" disabled={busy}>{busy ? 'Saving…' : 'Save'}</button>
        </div>
      </form>
    </Dialog>
  )
}
