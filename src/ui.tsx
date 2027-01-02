import { useEffect, useRef, type ReactNode } from 'react'

const paths = {
  home: <><path d="m3 11 9-8 9 8" /><path d="M5 9.5V20a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1V9.5M10 21v-6h4v6" /></>,
  grid: <><rect x="3" y="3" width="7" height="7" rx="2" /><rect x="14" y="3" width="7" height="7" rx="2" /><rect x="3" y="14" width="7" height="7" rx="2" /><rect x="14" y="14" width="7" height="7" rx="2" /></>,
  note: <><path d="M14 3H6a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V9l-6-6Z" /><path d="M14 3v6h6M8 13h8M8 17h5" /></>,
  clock: <><circle cx="12" cy="12" r="9" /><path d="M12 7v5l3 2" /></>,
  pin: <><path d="M12 17v5" /><path d="M9 3h6l-1 7 4 4v3H6v-3l4-4-1-7Z" /></>,
  key: <><circle cx="8" cy="15" r="5" /><path d="m11.5 11.5 9-9M17 6l3 3M14 9l2 2" /></>,
  search: <><circle cx="11" cy="11" r="7" /><path d="m20 20-4-4" /></>,
  plus: <path d="M12 5v14M5 12h14" />,
  menu: <path d="M4 6h16M4 12h16M4 18h16" />,
  chevron: <path d="m9 18 6-6-6-6" />,
  refresh: <><path d="M20 11a8 8 0 1 0-2.34 5.66" /><path d="M20 4v7h-7" /></>,
  more: <path strokeWidth="2.6" d="M12 5h.01M12 12h.01M12 19h.01" />,
  edit: <><path d="M12 20h9" /><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5Z" /></>,
  trash: <path d="M3 6h18M8 6V3h8v3M19 6l-1 15H6L5 6M10 11v5M14 11v5" />,
  signOut: <><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" /><path d="m16 17 5-5-5-5M21 12H9" /></>,
} satisfies Record<string, ReactNode>

export type IconName = keyof typeof paths

export function Icon({ name }: { name: IconName }) {
  return (
    <svg className="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      {paths[name]}
    </svg>
  )
}

type MenuProps = { className: string; label: string; trigger: ReactNode; onClose?: () => void; children: ReactNode }

export function Menu({ className, label, trigger, onClose, children }: MenuProps) {
  const ref = useRef<HTMLDetailsElement>(null)

  useEffect(() => {
    const closeIfOutside = (event: Event) => {
      if (ref.current?.open && !ref.current.contains(event.target as Node)) ref.current.open = false
    }
    document.addEventListener('pointerdown', closeIfOutside)
    document.addEventListener('focusin', closeIfOutside)
    return () => {
      document.removeEventListener('pointerdown', closeIfOutside)
      document.removeEventListener('focusin', closeIfOutside)
    }
  }, [])

  return (
    <details
      className={`menu ${className}`}
      ref={ref}
      onToggle={(event) => {
        if (!event.currentTarget.open) onClose?.()
      }}
      onKeyDown={(event) => {
        if (event.key !== 'Escape' || !event.currentTarget.open) return
        event.currentTarget.open = false
        event.currentTarget.querySelector('summary')?.focus()
      }}
    >
      <summary aria-label={label}>{trigger}</summary>
      <div className="menu-items">{children}</div>
    </details>
  )
}

type PageHeadingProps = { icon: IconName; title: string; subtitle: string; action?: string; onAction?: () => void }

export function PageHeading({ icon, title, subtitle, action, onAction }: PageHeadingProps) {
  return (
    <div className="page-heading">
      <span className="page-icon"><Icon name={icon} /></span>
      <div>
        <h1>{title}</h1>
        <p>{subtitle}</p>
      </div>
      {action && (
        <button className="primary-button" type="button" onClick={onAction}>
          <Icon name="plus" />
          <span>{action}</span>
        </button>
      )}
    </div>
  )
}

type SearchPanelProps = {
  label: string
  placeholder: string
  value: string
  onChange: (value: string) => void
  count: string
  children: ReactNode
}

export function SearchPanel({ label, placeholder, value, onChange, count, children }: SearchPanelProps) {
  return (
    <section className="panel">
      <div className="panel-search">
        <label htmlFor="panel-search">{label}</label>
        <div className="search-box">
          <Icon name="search" />
          <input id="panel-search" type="search" value={value} onChange={(event) => onChange(event.target.value)} placeholder={placeholder} />
        </div>
      </div>
      <p className="panel-count" role="status">{count}</p>
      {children}
    </section>
  )
}
