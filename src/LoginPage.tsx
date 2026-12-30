import { useState, type FormEvent } from 'react'
import { createUserWithEmailAndPassword, signInWithEmailAndPassword } from 'firebase/auth'
import { auth } from './auth'
import { errorMessage } from './errors'

// App leaves this page by itself once Firebase reports a signed-in user.
export default function LoginPage({ onBack }: { onBack: () => void }) {
  const [mode, setMode] = useState<'sign-in' | 'sign-up'>('sign-in')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const signingUp = mode === 'sign-up'

  const switchTo = (next: typeof mode) => {
    setMode(next)
    setError('')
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
    setBusy(true)
    setError('')
    try {
      await (signingUp ? createUserWithEmailAndPassword : signInWithEmailAndPassword)(auth, email, password)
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
          <label>Email<input name="email" type="email" autoComplete="username" required autoFocus /></label>
          <label>
            Password
            <input key={mode} name="password" type="password" autoComplete={signingUp ? 'new-password' : 'current-password'} minLength={signingUp ? 8 : undefined} required />
          </label>
          {signingUp && (
            <>
              <label>Confirm password<input name="confirm" type="password" autoComplete="new-password" required /></label>
              <p className="form-note">Use at least 8 characters. An admin must approve your account before you can add projects.</p>
            </>
          )}
          {error && <p className="form-error" role="alert">{error}</p>}
          <button className="primary-button" type="submit" disabled={busy}>
            {busy ? 'Please wait…' : signingUp ? 'Create account' : 'Sign in'}
          </button>
        </form>
        <button className="link-button" type="button" onClick={onBack}>Back to projects</button>
      </div>
    </main>
  )
}
