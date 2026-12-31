import { useEffect, useState } from 'react'
import { onAuthStateChanged, signOut, type User } from 'firebase/auth'
import { auth } from './auth'
import LoginPage from './LoginPage'
import NotesPage from './NotesPage'
import ProjectsPage from './ProjectsPage'
import PunchingPage from './PunchingPage'
import { Icon, Menu, type IconName } from './ui'
import './App.css'

const pages: { label: string; icon: IconName; Page: typeof NotesPage }[] = [
  { label: 'My Notes', icon: 'note', Page: NotesPage },
  { label: 'Projects', icon: 'grid', Page: ProjectsPage },
  { label: 'Punching', icon: 'clock', Page: PunchingPage },
]

function Dashboard({ user }: { user: User }) {
  const [current, setCurrent] = useState(pages[0])
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const [refreshing, setRefreshing] = useState(false)
  const email = user.email ?? 'Account'

  const refreshApp = async () => {
    if (refreshing) return
    setRefreshing(true)
    await new Promise((resolve) => window.setTimeout(resolve, 1000))

    if ('caches' in window) {
      const cacheNames = await caches.keys()
      await Promise.all(cacheNames.map((cacheName) => caches.delete(cacheName)))
    }

    if ('serviceWorker' in navigator) {
      const registrations = await navigator.serviceWorker.getRegistrations()
      await Promise.all(registrations.map((registration) => registration.unregister()))
    }

    window.location.reload()
  }

  return (
    <div className="app-shell">
      {refreshing && (
        <div className="refresh-overlay" role="status" aria-live="polite" aria-label="Refreshing app">
          <span className="refresh-spinner" aria-hidden="true" />
          <span>Refreshing…</span>
        </div>
      )}

      {sidebarOpen && <button className="sidebar-backdrop" type="button" aria-label="Close sidebar" onClick={() => setSidebarOpen(false)} />}

      <aside className={`sidebar ${sidebarOpen ? 'sidebar-open' : ''}`}>
        <div className="brand">
          <img src={`${import.meta.env.BASE_URL}icon.png`} alt="" width="38" height="38" />
          <div>
            <strong>Notely</strong>
            <span>Personal workspace</span>
          </div>
        </div>
        <nav aria-label="Main navigation">
          <p className="nav-heading">Workspace</p>
          {pages.map((page) => (
            <button
              className={`nav-item ${current === page ? 'active' : ''}`}
              type="button"
              key={page.label}
              aria-current={current === page ? 'page' : undefined}
              onClick={() => {
                setCurrent(page)
                setSidebarOpen(false)
              }}
            >
              <Icon name={page.icon} />
              <span>{page.label}</span>
            </button>
          ))}
        </nav>
      </aside>

      <header className="app-header">
        <button className="menu-button" type="button" onClick={() => setSidebarOpen(true)} aria-label="Open sidebar">
          <Icon name="menu" />
        </button>
        <div className="breadcrumb">
          <Icon name="home" />
          <Icon name="chevron" />
          <span>Workspace</span>
          <Icon name="chevron" />
          <strong>{current.label}</strong>
        </div>
        <Menu
          className="account"
          label={`Account menu for ${email}`}
          trigger={
            <>
              <span className="avatar" aria-hidden="true">{email.slice(0, 2).toUpperCase()}</span>
              <span className="account-email">{email}</span>
              <Icon name="chevron" />
            </>
          }
        >
          <p>{email}</p>
          <button type="button" onClick={() => void refreshApp()}><Icon name="refresh" />Refresh app</button>
          <button type="button" onClick={() => void signOut(auth)}><Icon name="signOut" />Sign out</button>
        </Menu>
      </header>

      <main className="main-content">
        <div className="page">
          <current.Page uid={user.uid} />
        </div>
      </main>
    </div>
  )
}

function App() {
  // undefined while Firebase restores a saved session
  const [user, setUser] = useState<User | null | undefined>(undefined)

  useEffect(() => onAuthStateChanged(auth, setUser), [])

  if (user === undefined) {
    return (
      <div className="login-page" role="status" aria-label="Loading">
        <span className="refresh-spinner" aria-hidden="true" />
      </div>
    )
  }
  return user ? <Dashboard key={user.uid} user={user} /> : <LoginPage />
}

export default App
