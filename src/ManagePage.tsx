import { useCallback, useEffect, useState, type FormEvent } from 'react'
import { errorMessage } from './errors'
import { formatDate } from './format'
import LoginDialog from './LoginDialog'
import { PageHeading, SearchPanel } from './ui'
import {
  createVault, deleteLogin, eraseVault, isUnlocked, keepUnlocked, loadLogins, lockVault, sortLogins, unlockVault, vaultExists, watchLock, type Login,
} from './vault'

const MIN_MASTER_LENGTH = 10

function MasterPasswordForm({ uid, isNew, onOpen, onErased }: { uid: string; isNew: boolean; onOpen: () => void; onErased: () => void }) {
  const [busy, setBusy] = useState(false)
  const [confirmingErase, setConfirmingErase] = useState(false)
  const [error, setError] = useState('')

  const run = async (action: () => Promise<void>, done: () => void) => {
    if (busy) return
    setBusy(true)
    setError('')
    try {
      await action()
      done()
    } catch (reason) {
      console.error(reason)
      setError(errorMessage(reason))
      setBusy(false)
    }
  }

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const data = new FormData(event.currentTarget)
    const password = String(data.get('master'))
    if (isNew && password.length < MIN_MASTER_LENGTH) setError(`Use at least ${MIN_MASTER_LENGTH} characters.`)
    else if (isNew && password !== data.get('confirm')) setError('The master passwords do not match.')
    else if (!password) setError('Enter your master password.')
    else void run(() => (isNew ? createVault(uid, password) : unlockVault(uid, password)), onOpen)
  }

  return (
    <section className="panel vault-card">
      <h2>{isNew ? 'Set a master password' : 'Unlock your logins'}</h2>
      <form className="stacked-form" onSubmit={handleSubmit} noValidate>
        {isNew && (
          <p className="vault-warning">
            This password encrypts your saved logins. Use a different one from your Notely password, and keep it somewhere safe: if you forget it, nobody can recover your logins.
          </p>
        )}
        <label>Master password<input name="master" type="password" autoComplete="off" autoFocus /></label>
        {isNew && <label>Confirm master password<input name="confirm" type="password" autoComplete="off" /></label>}
        {error && <p className="form-error" role="alert">{error}</p>}
        <button className="primary-button" type="submit" disabled={busy}>{busy ? 'Please wait…' : isNew ? 'Set master password' : 'Unlock'}</button>
      </form>
      {!isNew &&
        (confirmingErase ? (
          <div className="stacked-form">
            <p className="vault-warning">Your saved logins cannot be recovered without the master password. You can only delete them all and start again.</p>
            <div className="form-actions">
              <button className="danger-button" type="button" disabled={busy} onClick={() => void run(() => eraseVault(uid), onErased)}>Delete all saved logins</button>
              <button className="secondary-button" type="button" onClick={() => setConfirmingErase(false)}>Cancel</button>
            </div>
          </div>
        ) : (
          <button className="link-button" type="button" onClick={() => setConfirmingErase(true)}>Forgot master password?</button>
        ))}
    </section>
  )
}

export default function ManagePage({ uid }: { uid: string }) {
  const [state, setState] = useState<'loading' | 'new' | 'locked' | 'open'>('loading')
  const [logins, setLogins] = useState<Login[] | null>(null)
  const [unreadable, setUnreadable] = useState(0)
  const [search, setSearch] = useState('')
  const [shown, setShown] = useState('')
  const [copied, setCopied] = useState('')
  const [confirmingDelete, setConfirmingDelete] = useState('')
  const [editing, setEditing] = useState<Login | 'new' | null>(null)
  const [error, setError] = useState('')

  const fail = useCallback((reason: unknown) => {
    console.error(reason)
    setError(errorMessage(reason))
  }, [])

  const refresh = useCallback(
    () =>
      (isUnlocked(uid)
        ? loadLogins(uid).then((loaded) => {
            // It may have been locked while loading.
            if (!isUnlocked(uid)) return
            setLogins(loaded.logins)
            setUnreadable(loaded.unreadable)
            setState('open')
            setError('')
          })
        : vaultExists(uid).then((exists) => {
            setState(exists ? 'locked' : 'new')
            setError('')
          })
      ).catch(fail),
    [uid, fail],
  )

  useEffect(() => {
    void refresh()
    const stopWatching = watchLock(() => {
      setLogins(null)
      setEditing(null)
      setShown('')
      setSearch('')
      setState('locked')
    })
    window.addEventListener('pointerdown', keepUnlocked)
    window.addEventListener('keydown', keepUnlocked)
    return () => {
      stopWatching()
      window.removeEventListener('pointerdown', keepUnlocked)
      window.removeEventListener('keydown', keepUnlocked)
    }
  }, [refresh])

  const copy = (login: Login) =>
    navigator.clipboard.writeText(login.password).then(
      () => {
        setCopied(login.id)
        window.setTimeout(() => setCopied((current) => (current === login.id ? '' : current)), 2000)
      },
      () => setError('Could not copy. Select Show and copy the password yourself.'),
    )

  const remove = async (id: string) => {
    if (confirmingDelete !== id) {
      setConfirmingDelete(id)
      return
    }
    setConfirmingDelete('')
    try {
      await deleteLogin(uid, id)
      await refresh()
    } catch (reason) {
      fail(reason)
    }
  }

  const visible = (logins ?? []).filter((login) =>
    `${login.app} ${login.username}`.toLowerCase().includes(search.trim().toLowerCase()),
  )

  return (
    <>
      <PageHeading
        icon="key"
        title="Manage"
        subtitle="Usernames and passwords for your internal applications."
        action={state === 'open' ? 'Add app' : undefined}
        onAction={() => setEditing('new')}
      />

      {error && (
        <p className="page-error" role="alert">
          {error} <button className="link-button" type="button" onClick={() => void refresh()}>Reload</button>
        </p>
      )}

      {state === 'loading' && !error && (
        <div className="empty-state" role="status" aria-label="Loading logins">
          <span className="refresh-spinner" aria-hidden="true" />
        </div>
      )}

      {(state === 'new' || state === 'locked') && (
        <MasterPasswordForm key={state} uid={uid} isNew={state === 'new'} onOpen={() => void refresh()} onErased={() => void refresh()} />
      )}

      {state === 'open' && logins && (
        <>
          {unreadable > 0 && <p className="page-error" role="alert">{unreadable} saved {unreadable === 1 ? 'login' : 'logins'} could not be decrypted.</p>}
          <SearchPanel label="Search logins" placeholder="Search by application or username…" value={search} onChange={setSearch} count={`${visible.length} of ${logins.length} logins`}>
            {visible.length > 0 ? (
              <div className="table-scroll">
                <table className="punch-table">
                  <thead>
                    <tr>{['Application', 'Username', 'Password', 'Created', 'Updated', 'Actions'].map((name) => <th scope="col" key={name}>{name}</th>)}</tr>
                  </thead>
                  <tbody>
                    {visible.map((login) => (
                      <tr key={login.id}>
                        <td><strong>{login.app}</strong></td>
                        <td>{login.username}</td>
                        <td className="vault-password">
                          <code>{shown === login.id ? login.password : '••••••••'}</code>
                          <button className="link-button" type="button" aria-label={`${shown === login.id ? 'Hide' : 'Show'} password for ${login.app}`} onClick={() => setShown(shown === login.id ? '' : login.id)}>{shown === login.id ? 'Hide' : 'Show'}</button>
                          <button className="link-button" type="button" aria-label={`Copy password for ${login.app}`} onClick={() => void copy(login)}>{copied === login.id ? 'Copied' : 'Copy'}</button>
                        </td>
                        <td>{formatDate(login.created)}</td>
                        <td>{login.updated ? formatDate(login.updated) : '–'}</td>
                        <td className="punch-row-actions">
                          <button className="link-button" type="button" aria-label={`Edit ${login.app}`} onClick={() => setEditing(login)}>Edit</button>
                          <button className="link-button vault-delete" type="button" onClick={() => void remove(login.id)}>{confirmingDelete === login.id ? 'Really delete?' : 'Delete'}</button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <div className="empty-state">
                <h2>{logins.length === 0 ? 'No logins yet' : 'No logins found'}</h2>
                <p>{logins.length === 0 ? 'Select + Add app to save your first one.' : 'Try a different search term.'}</p>
              </div>
            )}
          </SearchPanel>
          <p className="vault-lock">
            Locks after 10 minutes without activity. <button className="link-button" type="button" onClick={lockVault}>Lock now</button>
          </p>
        </>
      )}

      {editing && (
        <LoginDialog
          uid={uid}
          login={editing === 'new' ? null : editing}
          logins={logins ?? []}
          onSaved={(saved) => {
            // Updated here instead of reloading the whole list after every save.
            setLogins((current) => current && sortLogins([...current.filter((login) => login.id !== saved.id), saved]))
            if (editing === 'new') setSearch('')
            setEditing(null)
          }}
          onClose={() => setEditing(null)}
        />
      )}
    </>
  )
}
