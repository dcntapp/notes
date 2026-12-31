import { useCallback, useEffect, useState } from 'react'
import { errorMessage } from './errors'
import ProjectDialog from './ProjectDialog'
import { deleteProject, loadProjects, type Project } from './projects'
import { Icon, Menu, PageHeading, SearchPanel } from './ui'

// Suggested in the Add project form; these have their own colors in App.css.
const suggestedCategories = ['Hardware', 'Engineering', 'Catalog', 'Portfolio']

export default function ProjectsPage({ uid }: { uid: string }) {
  const [projects, setProjects] = useState<Project[] | null>(null)
  const [search, setSearch] = useState('')
  const [error, setError] = useState('')
  const [confirmingDelete, setConfirmingDelete] = useState('')
  const [editing, setEditing] = useState<Project | 'new' | null>(null)

  const refresh = useCallback(
    () =>
      loadProjects(uid)
        .then((loaded) => {
          setProjects(loaded)
          setError('')
        })
        .catch((reason) => {
          console.error(reason)
          setError(errorMessage(reason))
        }),
    [uid],
  )

  useEffect(() => {
    void refresh()
  }, [refresh])

  const remove = async (id: string) => {
    if (confirmingDelete !== id) {
      setConfirmingDelete(id)
      return
    }
    setConfirmingDelete('')
    try {
      await deleteProject(uid, id)
      setProjects((current) => current?.filter((project) => project.id !== id) ?? null)
      setError('')
    } catch (reason) {
      console.error(reason)
      setError(errorMessage(reason))
    }
  }

  const visible = (projects ?? []).filter((project) =>
    `${project.title} ${project.category}`.toLowerCase().includes(search.trim().toLowerCase()),
  )

  return (
    <>
      <PageHeading icon="grid" title="Projects" subtitle="Your projects with links to their code and live apps." action="Add project" onAction={() => setEditing('new')} />

      {error && (
        <p className="page-error" role="alert">
          {error} <button className="link-button" type="button" onClick={() => void refresh()}>Try again</button>
        </p>
      )}

      {projects === null ? (
        !error && (
          <div className="empty-state" role="status" aria-label="Loading projects">
            <span className="refresh-spinner" aria-hidden="true" />
          </div>
        )
      ) : (
        <SearchPanel label="Search projects" placeholder="Search by name or category…" value={search} onChange={setSearch} count={`${visible.length} of ${projects.length} projects`}>
          {visible.length > 0 ? (
            <div className="notes-grid">
              {visible.map((project) => (
                <article className="note-card" key={project.id}>
                  <div className="note-card-top">
                    <span className={`category category-${project.category.toLowerCase()}`}>{project.category}</span>
                    <Menu className="card-menu" label={`Options for ${project.title}`} trigger={<Icon name="more" />} onClose={() => setConfirmingDelete('')}>
                      <button
                        type="button"
                        onClick={(event) => {
                          const menu = event.currentTarget.closest('details')!
                          menu.open = false
                          // Focus returns here when the dialog closes.
                          menu.querySelector('summary')?.focus()
                          setEditing(project)
                        }}
                      >
                        <Icon name="edit" />Edit
                      </button>
                      <button className="menu-danger" type="button" onClick={() => void remove(project.id)}>
                        <Icon name="trash" />{confirmingDelete === project.id ? 'Really delete?' : 'Delete'}
                      </button>
                    </Menu>
                  </div>
                  <h2>{project.title}</h2>
                  {project.links.length > 0 && (
                    <div className="project-links">
                      {project.links.map((link) => (
                        <a href={link.url} target="_blank" rel="noreferrer" key={link.label}>
                          {link.label}
                          <span aria-hidden="true">↗</span>
                        </a>
                      ))}
                    </div>
                  )}
                </article>
              ))}
            </div>
          ) : (
            <div className="empty-state">
              <h2>{projects.length === 0 ? 'No projects yet' : 'No projects found'}</h2>
              <p>{projects.length === 0 ? 'Select Add project to create your first one.' : 'Try a different search term.'}</p>
            </div>
          )}
        </SearchPanel>
      )}

      {editing && (
        <ProjectDialog
          uid={uid}
          project={editing === 'new' ? null : editing}
          categories={[...new Set([...(projects ?? []).map((project) => project.category), ...suggestedCategories])]}
          onSaved={() => {
            if (editing === 'new') setSearch('')
            setEditing(null)
            void refresh()
          }}
          onClose={() => setEditing(null)}
        />
      )}
    </>
  )
}
