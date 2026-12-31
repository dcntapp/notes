import { useState, type FormEvent, type MouseEvent } from 'react'
import { createUserWithEmailAndPassword, signInWithEmailAndPassword } from 'firebase/auth'
import { auth } from './auth'
import { errorMessage } from './errors'
import { getPasswordHint, savePasswordHint } from './passwordHint'

// Only one person uses this app, so their email is filled in already.
const DEFAULT_EMAIL = 'kaushik.dalvi@dcntglobal.com'

// App replaces this page with the dashboard once Firebase reports a signed-in user.
export default function LoginPage() {
  const [mode, setMode] = useState<'sign-in' | 'sign-up'>('sign-in')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [hintMessage, setHintMessage] = useState('')
  const signingUp = mode === 'sign-up'

  const switchTo = (next: typeof mode) => {
    setMode(next)
    setError('')
    setHintMessage('')
  }

  const showHint = (event: MouseEvent<HTMLButtonElement>) => {
    const email = String(new FormData(event.currentTarget.form!).get('email')).trim()
    if (!email) {
      setHintMessage('Enter your email first.')
      return
    }
    const hint = getPasswordHint(email)
    setHintMessage(hint ? `Your hint: ${hint}` : 'No hint is saved on this device for this email.')
  }

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (busy) return
    const data = new FormData(event.currentTarget)
    const email = String(data.get('email')).trim()
    const password = String(data.get('password'))
    if (signingUp && password !== data.get('confirm')) {
      setError('The passwords do not match.')
      return
    }
    const hint = String(data.get('hint') ?? '').trim()
    if (signingUp && hint.toLowerCase().includes(password.toLowerCase())) {
      setError('The hint must not contain your password.')
      return
    }
    setBusy(true)
    setError('')
    try {
      if (signingUp) {
        await createUserWithEmailAndPassword(auth, email, password)
        savePasswordHint(email, hint)
      } else {
        await signInWithEmailAndPassword(auth, email, password)
      }
    } catch (reason) {
      console.error(reason)
      setError(errorMessage(reason))
      setBusy(false)
    }
  }

  return (
    <main className="login-page">
      <div className="login-card">
        <img src={`${import.meta.env.BASE_URL}icon.png`} alt="" width="56" height="56" />
        <h1>{signingUp ? 'Create your account' : 'Sign in to Notely'}</h1>
        <div className="login-tabs">
          <button type="button" aria-pressed={!signingUp} disabled={busy} onClick={() => switchTo('sign-in')}>Sign in</button>
          <button type="button" aria-pressed={signingUp} disabled={busy} onClick={() => switchTo('sign-up')}>Create account</button>
        </div>
        <form className="stacked-form" onSubmit={handleSubmit}>
          <label>Email<input name="email" type="email" autoComplete="username" defaultValue={DEFAULT_EMAIL} required onChange={() => setHintMessage('')} /></label>
          <label>
            Password
            <input key={mode} name="password" type="password" autoComplete={signingUp ? 'new-password' : 'current-password'} minLength={signingUp ? 8 : undefined} required autoFocus />
          </label>
          {signingUp && (
            <>
              <label>Confirm password<input name="confirm" type="password" autoComplete="new-password" required /></label>
              <label>Password hint (optional)<input name="hint" maxLength={100} autoComplete="off" placeholder="Something only you will understand" /></label>
              <p className="form-note">Your password needs at least 8 characters. The hint is saved only on this device.</p>
            </>
          )}
          {!signingUp && (
            <>
              <button className="link-button" type="button" onClick={showHint}>Show password hint</button>
              {hintMessage && <p className="form-hint" role="status">{hintMessage}</p>}
            </>
          )}
          {error && <p className="form-error" role="alert">{error}</p>}
          <button className="primary-button" type="submit" disabled={busy}>
            {busy ? 'Please wait…' : signingUp ? 'Create account' : 'Sign in'}
          </button>
        </form>
      </div>
    </main>
  )
}
