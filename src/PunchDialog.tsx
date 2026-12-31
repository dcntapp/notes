import { useEffect, useRef, useState, type FormEvent, type MouseEvent, type ReactNode } from 'react'
import { errorMessage } from './errors'
import { formatDate, formatDateTime } from './format'
import { addManualPunch, correctPunch, dayOf, validateTimes, type Punch, type PunchChange } from './punches'

function Dialog({ title, onClose, children }: { title: string; onClose: () => void; children: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null)

  useEffect(() => {
    if (ref.current && !ref.current.open) ref.current.showModal()
  }, [])

  return (
    <dialog className="project-dialog" ref={ref} onClose={onClose} aria-labelledby="punch-dialog-title">
      <h2 id="punch-dialog-title">{title}</h2>
      {children}
    </dialog>
  )
}

const closeDialog = (event: MouseEvent<HTMLButtonElement>) => event.currentTarget.closest('dialog')?.close()

// Value for <input type="datetime-local">, in local time.
const toInput = (time: Date | null) => {
  if (!time) return ''
  const pad = (value: number) => String(value).padStart(2, '0')
  return `${dayOf(time)}T${pad(time.getHours())}:${pad(time.getMinutes())}`
}

export type PunchForm = { mode: 'manual-in' } | { mode: 'manual-out' | 'edit'; punch: Punch }

const titles = { 'manual-in': 'Manual Punch In', 'manual-out': 'Manual Punch Out', edit: 'Edit attendance' }

export function PunchFormDialog({ uid, form, onSaved, onClose }: { uid: string; form: PunchForm; onSaved: () => void; onClose: () => void }) {
  const [today] = useState(() => dayOf(new Date()))
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const punch = form.mode === 'manual-in' ? null : form.punch
  // The inputs have no seconds, so unchanged text means "keep the exact recorded time".
  const [initial] = useState(() =>
    punch
      ? { in: toInput(punch.punchIn), out: form.mode === 'manual-out' ? toInput(new Date()) : toInput(punch.punchOut) }
      : { in: toInput(new Date()), out: '' },
  )

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (busy) return
    const data = new FormData(event.currentTarget)
    const inText = String(data.get('in') ?? initial.in)
    const outText = String(data.get('out'))
    const reason = String(data.get('reason')).trim()

    const inChanged = !punch || inText !== initial.in
    const outChanged = form.mode !== 'edit' || outText !== initial.out
    const start = inChanged ? new Date(inText) : punch!.punchIn
    let end = outChanged ? (outText ? new Date(outText) : null) : punch!.punchOut
    // Punching out in the same minute as punching in: the input cannot show the seconds.
    if (end && outChanged && !inChanged && end < start && outText === toInput(start)) end = start

    const problem =
      validateTimes(start, end) ??
      (punch && dayOf(start) !== punch.date && dayOf(start) !== dayOf(punch.punchIn)
        ? `Punch-in must stay on ${formatDate(punch.date)}. Use Manual Punch In for another date.`
        : null) ??
      (form.mode === 'edit' && !inChanged && !outChanged ? 'Change a time before saving.' : null) ??
      (form.mode === 'edit' && outChanged && !end && punch!.date !== today ? 'Enter a punch-out time.' : null) ??
      (reason.length < 3 ? 'Enter a reason of at least 3 characters.' : null)
    if (problem) {
      setError(problem)
      return
    }

    setBusy(true)
    setError('')
    try {
      if (form.mode === 'manual-in') await addManualPunch(uid, start, end, reason)
      else await correctPunch(uid, form.punch, form.mode, inChanged ? start : undefined, outChanged ? end : undefined, reason)
      onSaved()
    } catch (reasonForFailure) {
      console.error(reasonForFailure)
      setError(errorMessage(reasonForFailure))
      setBusy(false)
    }
  }

  return (
    <Dialog title={titles[form.mode]} onClose={onClose}>
        <form className="stacked-form" onSubmit={handleSubmit} noValidate>
          {form.mode === 'manual-out' ? (
            <p>Punched in {formatDateTime(form.punch.punchIn)}</p>
          ) : (
            <label>Punch-in date and time<input name="in" type="datetime-local" defaultValue={initial.in} required autoFocus /></label>
          )}
          <label>
            {form.mode === 'manual-in' ? 'Punch-out date and time (optional)' : 'Punch-out date and time'}
            <input name="out" type="datetime-local" defaultValue={initial.out} />
          </label>
          {form.mode === 'edit' && form.punch.date === today && (
            <p className="form-note">Clear the punch-out if you are still working.</p>
          )}
          <label>Reason<textarea name="reason" rows={2} maxLength={300} placeholder="For example: forgot to punch in" /></label>
          {error && <p className="form-error" role="alert">{error}</p>}
          <div className="form-actions">
            <button className="secondary-button" type="button" onClick={closeDialog}>Cancel</button>
            <button className="primary-button" type="submit" disabled={busy}>{busy ? 'Saving…' : 'Save'}</button>
          </div>
        </form>
    </Dialog>
  )
}

const actions: Record<PunchChange['action'], string> = {
  'punch-in': 'Punched in',
  'punch-out': 'Punched out',
  'manual-in': 'Manual entry added',
  'manual-out': 'Manual punch-out added',
  edit: 'Attendance edited',
}

export function PunchDetailsDialog({ punch, onEdit, onClose }: { punch: Punch; onEdit: () => void; onClose: () => void }) {
  const time = (value: Date | null) => (value ? formatDateTime(value) : 'none')
  return (
    <Dialog title={formatDate(punch.date)} onClose={onClose}>
          <dl className="punch-details">
            <dt>Punch in</dt><dd>{time(punch.punchIn)} · {punch.inManual ? 'Manual' : 'Automatic'}</dd>
            <dt>Punch out</dt><dd>{punch.punchOut ? `${time(punch.punchOut)} · ${punch.outManual ? 'Manual' : 'Automatic'}` : 'Not recorded'}</dd>
          </dl>
          <h3>Modification history</h3>
          <ol className="punch-changes">
            {punch.history.map((change, index) => (
              <li key={index}>
                <strong>{actions[change.action]}</strong> <time>{formatDateTime(change.at)}</time>
                {change.toIn && <span>In: {change.fromIn && `${time(change.fromIn)} → `}{time(change.toIn)}</span>}
                {(change.toOut || change.fromOut) && <span>Out: {change.action !== 'manual-in' && `${time(change.fromOut)} → `}{time(change.toOut)}</span>}
                {change.reason && <span>Reason: {change.reason}</span>}
              </li>
            ))}
          </ol>
          <div className="form-actions">
            <button className="secondary-button" type="button" onClick={closeDialog}>Close</button>
            <button className="primary-button" type="button" onClick={onEdit}>Edit</button>
          </div>
    </Dialog>
  )
}
