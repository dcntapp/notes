import { useCallback, useEffect, useState, type ReactNode } from 'react'
import { onAuthStateChanged, signOut, type User } from 'firebase/auth'
import AddProjectDialog from './AddProjectDialog'
import { auth } from './auth'
import LoginPage from './LoginPage'
import NotesPage from './NotesPage'
import { errorMessage } from './errors'
import { deleteProject, loadProjects, type Project } from './projects'
import './App.css'

// Suggested in the Add project form; these have their own colors in App.css.
const suggestedCategories = ['Hardware', 'Engineering', 'Catalog', 'Portfolio']

const navItems = [
  { label: 'My notes', icon: 'note', count: null },
  { label: 'Favorites', icon: 'star', count: 5 },
  { label: 'Shared', icon: 'users', count: 3 },
  { label: 'Trash', icon: 'trash', count: 2 },
  { label: 'Projects', icon: 'grid', count: null },
]

function Icon({ name }: { name: string }) {
  const paths: Record<string, ReactNode> = {
    grid: <><rect x="3" y="3" width="7" height="7" rx="2"/><rect x="14" y="3" width="7" height="7" rx="2"/><rect x="3" y="14" width="7" height="7" rx="2"/><rect x="14" y="14" width="7" height="7" rx="2"/></>,
    note: <><path d="M14 3H6a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V9l-6-6Z"/><path d="M14 3v6h6M8 13h8M8 17h5"/></>,
    star: <path d="m12 3 2.8 5.7 6.2.9-4.5 4.4 1.1 6.2-5.6-3-5.6 3 1.1-6.2L3 9.6l6.2-.9L12 3Z"/>,
    users: <><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75"/></>,
    trash: <><path d="M3 6h18M8 6V3h8v3M19 6l-1 15H6L5 6M10 11v5M14 11v5"/></>,
    search: <><circle cx="11" cy="11" r="7"/><path d="m20 20-4-4"/></>,
    plus: <><path d="M12 5v14M5 12h14"/></>,
    menu: <><path d="M4 6h16M4 12h16M4 18h16"/></>,
    chevron: <path d="m9 18 6-6-6-6"/>,
    refresh: <><path d="M20 11a8 8 0 1 0-2.34 5.66"/><path d="M20 4v7h-7"/></>,
  }

  return (
    <svg className="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      {paths[name]}
    </svg>
  )
}

function Dashboard({ user }: { user: User }) {
  const [activeNav, setActiveNav] = useState('My notes')
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const [search, setSearch] = useState('')
  const [refreshing, setRefreshing] = useState(false)
  const [notes, setNotes] = useState<Project[] | null>(null)
  const [projectError, setProjectError] = useState('')
  const [confirmingDelete, setConfirmingDelete] = useState('')
  const [adding, setAdding] = useState(false)

  const refreshProjects = useCallback(
    () =>
      loadProjects(user.uid)
        .then((projects) => {
          setNotes(projects)
          setProjectError('')
        })
        .catch((error) => {
          console.error(error)
          setProjectError(errorMessage(error))
        }),
    [user.uid],
  )

  useEffect(() => {
    void refreshProjects()
  }, [refreshProjects])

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

  const showAddedProject = () => {
    setAdding(false)
    setSearch('')
    void refreshProjects()
  }

  const removeProject = async (id: string) => {
    if (confirmingDelete !== id) {
      setConfirmingDelete(id)
      return
    }
    setConfirmingDelete('')
    try {
      await deleteProject(user.uid, id)
      setNotes((current) => current?.filter((project) => project.id !== id) ?? null)
      setProjectError('')
    } catch (error) {
      console.error(error)
      setProjectError(errorMessage(error))
    }
  }

  const visibleNotes = (notes ?? []).filter((note) =>
    `${note.title} ${note.category}`.toLowerCase().includes(search.toLowerCase()),
  )

  return (
    <div className="app-shell">
      {refreshing && (
        <div className="refresh-overlay" role="status" aria-live="polite" aria-label="Refreshing app">
          <span className="refresh-spinner" aria-hidden="true" />
          <span>Refreshing…</span>
        </div>
      )}
      <header className="app-header">
        <div className="brand">
          <button className="icon-button menu-button" type="button" onClick={() => setSidebarOpen(true)} aria-label="Open sidebar">
            <Icon name="menu" />
          </button>
          <img className="brand-mark" src={`${import.meta.env.BASE_URL}icon.png`} alt="" />
          <span>Notely</span>
        </div>

        <label className="search-box">
          <Icon name="search" />
          <input value={search} onChange={(event) => setSearch(event.target.value)} placeholder={activeNav === 'My notes' ? 'Search notes' : 'Search projects'} aria-label={activeNav === 'My notes' ? 'Search notes' : 'Search projects'} />
          <kbd>⌘ K</kbd>
        </label>

        <div className="account">
          <span className="account-email" title={user.email ?? ''}>{user.email}</span>
          <button className="secondary-button" type="button" onClick={() => void signOut(auth)}>Sign out</button>
        </div>
      </header>

      {sidebarOpen && <button className="sidebar-backdrop" type="button" aria-label="Close sidebar" onClick={() => setSidebarOpen(false)} />}

      <aside className={`sidebar ${sidebarOpen ? 'sidebar-open' : ''}`}>
        <nav className="sidebar-nav" aria-label="Main navigation">
          <p className="nav-heading">Workspace</p>
          {navItems.map((item) => (
            <button
              className={`nav-item ${activeNav === item.label ? 'active' : ''}`}
              type="button"
              key={item.label}
              onClick={() => {
                setActiveNav(item.label)
                setSidebarOpen(false)
              }}
            >
              <Icon name={item.icon} />
              <span>{item.label}</span>
              <span className="nav-count">{item.label === 'Projects' ? notes?.length : item.count}</span>
            </button>
          ))}

          <p className="nav-heading collections-heading">Collections</p>
          {['Product', 'Personal', 'Work'].map((collection) => (
            <button className="nav-item collection-item" type="button" key={collection}>
              <span className={`collection-dot dot-${collection.toLowerCase()}`} />
              <span>{collection}</span>
              <Icon name="chevron" />
            </button>
          ))}
        </nav>
      </aside>

      <main className="main-content">
        {activeNav === 'My notes' ? <NotesPage uid={user.uid} search={search} /> : (
        <>
        <div className="page-heading">
          <div>
            <p className="eyebrow">Workspace</p>
            <h1>{activeNav}</h1>
          </div>
          <button className="primary-button" type="button" onClick={() => setAdding(true)}>
            <Icon name="plus" />
            <span>Add project</span>
          </button>
        </div>

        {projectError && (
          <p className="page-error" role="alert">
            {projectError} <button className="link-button" type="button" onClick={() => void refreshProjects()}>Try again</button>
          </p>
        )}

        {notes === null ? (
          !projectError && (
            <div className="empty-state" role="status" aria-label="Loading projects">
              <span className="refresh-spinner" aria-hidden="true" />
            </div>
          )
        ) : visibleNotes.length > 0 ? (
          <section className="notes-grid" aria-label="Projects">
            {visibleNotes.map((note) => (
              <article className="note-card" key={note.id}>
                <div className="note-card-top">
                  <span className={`category category-${note.category.toLowerCase()}`}>{note.category}</span>
                  <button className="link-button delete-link" type="button" aria-label={confirmingDelete === note.id ? `Really delete ${note.title}?` : `Delete ${note.title}`} onClick={() => void removeProject(note.id)}>
                    {confirmingDelete === note.id ? 'Really delete?' : 'Delete'}
                  </button>
                </div>
                <h2>{note.title}</h2>
                {note.links.length > 0 && (
                  <div className="project-links">
                    {note.links.map((link) => (
                      <a href={link.url} target="_blank" rel="noreferrer" key={link.label}>
                        {link.label}
                        <span aria-hidden="true">↗</span>
                      </a>
                    ))}
                  </div>
                )}
              </article>
            ))}
          </section>
        ) : (
          <div className="empty-state">
            <Icon name="search" />
            <h2>{notes.length === 0 ? 'No projects yet' : 'No projects found'}</h2>
            <p>{notes.length === 0 ? 'Select Add project to create your first one.' : 'Try a different search term.'}</p>
          </div>
        )}
        </>
        )}
      </main>

      {adding && (
        <AddProjectDialog
          uid={user.uid}
          categories={[...new Set([...(notes ?? []).map((note) => note.category), ...suggestedCategories])]}
          onAdded={showAddedProject}
          onClose={() => setAdding(false)}
        />
      )}

      <footer className="app-footer">
        <span>© 2026 Notely</span>
        <div>
          <a href="#help">Help</a>
          <a href="#privacy">Privacy</a>
          <button className="refresh-button" type="button" onClick={refreshApp}>
            <Icon name="refresh" />
            <span>Refresh</span>
          </button>
        </div>
      </footer>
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
