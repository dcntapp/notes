import { useRef, useState, type FormEvent } from 'react'
import { errorMessage } from './errors'
import { dayOf } from './punches'
import { saveLogin, type Login } from './vault'

const same = (a: string, b: string) => a.trim().toLowerCase() === b.trim().toLowerCase()

// Stays on the page so many logins can be entered one after another: Enter moves to the next
// empty field, and saving returns to the application name.
export default function LoginQuickAdd({ uid, logins, onSaved }: { uid: string; logins: Login[]; onSaved: (login: Login) => void }) {
  const [today] = useState(() => dayOf(new Date()))
  const [visible, setVisible] = useState(false)
  const [message, setMessage] = useState<{ text: string; isError: boolean } | null>(null)
  const saving = useRef(false)
  const [busy, setBusy] = useState(false)

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (saving.current) return
    const form = event.currentTarget
    const field = (name: string) => form.elements.namedItem(name) as HTMLInputElement
    const ask = (name: string, text: string, isError = false) => {
      field(name).focus()
      setMessage({ text, isError })
    }

    const app = field('app').value.trim()
    const username = field('account').value.trim()
    const password = field('secret').value
    const created = field('date').value
    if (!app) return ask('app', 'Enter the application name.')
    if (!username) return ask('account', `Enter the username for ${app}.`)
    if (!password) return ask('secret', `Enter the password for ${app}.`)
    if (!created) return ask('date', 'Enter a valid date.', true)
    if (logins.some((login) => same(login.app, app) && same(login.username, username))) {
      return ask('app', `${app} with username ${username} is already saved. Use Edit in the list to change it.`, true)
    }

    saving.current = true
    setBusy(true)
    setMessage(null)
    try {
      const content = { app, username, password, created, updated: '' }
      const id = await saveLogin(uid, null, content)
      form.reset()
      onSaved({ id, ...content })
      ask('app', `${app} saved. Enter the next application.`)
    } catch (reason) {
      console.error(reason)
      setMessage({ text: errorMessage(reason), isError: true })
    } finally {
      saving.current = false
      setBusy(false)
    }
  }

  return (
    <form className="panel stacked-form quick-add" aria-label="Add a login" onSubmit={handleSubmit} autoComplete="off" noValidate>
      <div className="quick-add-fields">
        <label>Application name<input name="app" maxLength={100} readOnly={busy} autoFocus /></label>
        <label>Username<input name="account" maxLength={200} readOnly={busy} autoComplete="off" autoCapitalize="none" spellCheck={false} /></label>
        <label>Password<input name="secret" type={visible ? 'text' : 'password'} maxLength={500} readOnly={busy} autoComplete="new-password" autoCapitalize="none" spellCheck={false} /></label>
        <label>Created on<input name="date" type="date" defaultValue={today} readOnly={busy} /></label>
        <button className="primary-button" type="submit" disabled={busy}>{busy ? 'Saving…' : 'Save'}</button>
      </div>
      <div className="quick-add-foot">
        <p className={message?.isError ? 'form-error' : undefined} role="status">{message?.text ?? 'Press Enter to move to the next field and save.'}</p>
        <button className="link-button" type="button" onClick={() => setVisible(!visible)}>{visible ? 'Hide password' : 'Show password'}</button>
      </div>
    </form>
  )
}
