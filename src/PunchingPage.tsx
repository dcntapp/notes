import { useCallback, useEffect, useState } from 'react'
import { errorMessage } from './errors'
import { formatClock, formatDate, formatHours, formatTime } from './format'
import { PunchDetailsDialog, PunchFormDialog, type PunchForm } from './PunchDialog'
import { dayOf, isWorking, loadPunches, punchIn, punchOut, statusOf, TARGET_MS, workedMs, type Punch } from './punches'
import { PageHeading } from './ui'

const ROWS = 31

const entryType = (punch: Punch) => {
  const outManual = punch.punchOut ? punch.outManual : punch.inManual
  if (punch.inManual !== outManual) return 'Automatic + Manual'
  return punch.inManual ? 'Manual' : 'Automatic'
}

// Adds the day when a time falls outside the record's own date, as on night shifts.
const timeOn = (day: string, time: Date) => (dayOf(time) === day ? formatTime(time) : `${formatTime(time)}, ${formatDate(dayOf(time))}`)

// Rounds up, so "0h 00m" only ever means the target has been reached.
const formatRemaining = (ms: number) => formatHours(Math.ceil(ms / 60000) * 60000)

export default function PunchingPage({ uid }: { uid: string }) {
  const [punches, setPunches] = useState<Punch[] | null>(null)
  const [now, setNow] = useState(() => Date.now())
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const [form, setForm] = useState<PunchForm | null>(null)
  const [viewing, setViewing] = useState<Punch | null>(null)
  const [rows, setRows] = useState(ROWS)

  const refresh = useCallback(
    () =>
      loadPunches(uid)
        .then((loaded) => {
          setPunches(loaded)
          setNow(Date.now())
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
    const timer = window.setInterval(() => setNow(Date.now()), 1000)
    return () => window.clearInterval(timer)
  }, [refresh])

  const record = async (action: () => Promise<void>) => {
    if (busy) return
    setBusy(true)
    try {
      await action()
      await refresh()
    } catch (reason) {
      console.error(reason)
      setError(errorMessage(reason))
    } finally {
      setBusy(false)
    }
  }

  const today = dayOf(new Date(now))
  // A night shift that started yesterday stays current until it is punched out.
  const current = punches?.find((punch) => punch.date === today) ?? punches?.find((punch) => isWorking(punch, now)) ?? null
  const working = current !== null && isWorking(current, now)
  const open = working ? current : (punches?.find((punch) => !punch.punchOut) ?? null)
  const worked = current ? (workedMs(current, now) ?? 0) : 0
  const remaining = Math.max(0, TARGET_MS - worked)
  const status = current ? statusOf(current, now) : 'Not punched in'
  const tone = remaining === 0 ? 'completed' : status === 'Incomplete' ? 'incomplete' : 'pending'

  return (
    <>
      <PageHeading icon="clock" title="Punching" subtitle="Record your office hours. The daily target is 8 hours 30 minutes." />

      {error && (
        <p className="page-error" role="alert">
          {error} <button className="link-button" type="button" onClick={() => void refresh()}>Reload</button>
        </p>
      )}

      {punches === null ? (
        !error && (
          <div className="empty-state" role="status" aria-label="Loading attendance">
            <span className="refresh-spinner" aria-hidden="true" />
          </div>
        )
      ) : (
        <>
          <section className={`panel punch-today tone-${tone}`} aria-label="Today's attendance">
            <div className="punch-top">
              <strong>{formatDate(current?.date ?? today)}</strong>
              <span className={`punch-status tone-${tone}`}>{status}</span>
            </div>
            <div className="punch-timer" role="timer" aria-label="Working hours">{formatClock(worked)}</div>
            <div className="punch-progress" role="progressbar" aria-label="Progress to 8 hours 30 minutes" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.floor(Math.min(1, worked / TARGET_MS) * 100)}>
              <span style={{ width: `${Math.min(100, (worked / TARGET_MS) * 100)}%` }} />
            </div>
            <p className="punch-remaining">
              {remaining === 0 ? `Target reached${worked >= TARGET_MS + 60000 ? ` · ${formatHours(worked - TARGET_MS)} extra` : ''}` : `${formatRemaining(remaining)} remaining`}
            </p>
            <dl className="punch-facts">
              <div><dt>Punch in</dt><dd>{current ? timeOn(current.date, current.punchIn) : '–'}</dd>{current && <small>{current.inManual ? 'Manual' : 'Automatic'}</small>}</div>
              <div><dt>Punch out</dt><dd>{current?.punchOut ? timeOn(current.date, current.punchOut) : '–'}</dd>{current?.punchOut && <small>{current.outManual ? 'Manual' : 'Automatic'}</small>}</div>
              <div><dt>Expected exit</dt><dd>{current ? timeOn(current.date, new Date(current.punchIn.getTime() + TARGET_MS)) : '–'}</dd></div>
            </dl>
            <div className="punch-actions">
              <button className="punch-button punch-in" type="button" disabled={busy || current !== null} onClick={() => void record(() => punchIn(uid))}>Punch In</button>
              <button className="punch-button punch-out" type="button" disabled={busy || !working} onClick={() => current && void record(() => punchOut(uid, current))}>Punch Out</button>
            </div>
            <div className="punch-actions">
              <button className="secondary-button" type="button" onClick={() => setForm({ mode: 'manual-in' })}>Manual Punch In</button>
              <button className="secondary-button" type="button" disabled={!open} onClick={() => open && setForm({ mode: 'manual-out', punch: open })}>Manual Punch Out</button>
              <button className="secondary-button" type="button" disabled={!current} onClick={() => current && setForm({ mode: 'edit', punch: current })}>Edit</button>
            </div>
          </section>

          <section className="panel" aria-label="Attendance history">
            <h2 className="punch-history-title">Attendance history</h2>
            {punches.length === 0 ? (
              <div className="empty-state"><h2>No attendance yet</h2><p>Select Punch In to record your first day.</p></div>
            ) : (
              <div className="table-scroll">
                <table className="punch-table">
                  <thead>
                    <tr>{['Date', 'Punch In', 'Punch Out', 'Total Hours', 'Remaining', 'Status', 'Entry Type', 'Actions'].map((name) => <th scope="col" key={name}>{name}</th>)}</tr>
                  </thead>
                  <tbody>
                    {punches.slice(0, rows).map((punch) => {
                      const total = workedMs(punch, now)
                      const rowStatus = statusOf(punch, now)
                      return (
                        <tr key={punch.date}>
                          <td data-label="Date">{formatDate(punch.date)}</td>
                          <td data-label="Punch In">{timeOn(punch.date, punch.punchIn)}</td>
                          <td data-label="Punch Out">{punch.punchOut ? timeOn(punch.date, punch.punchOut) : rowStatus === 'Working' ? '–' : 'Missing'}</td>
                          <td data-label="Total Hours">{total === null ? '–' : formatHours(total)}</td>
                          <td data-label="Remaining">{total === null ? '–' : formatRemaining(Math.max(0, TARGET_MS - total))}</td>
                          <td data-label="Status"><span className={`punch-status tone-${rowStatus === 'Working' ? 'pending' : rowStatus.toLowerCase()}`}>{rowStatus}</span></td>
                          <td data-label="Entry Type">{entryType(punch)}</td>
                          <td className="punch-row-actions">
                            <button className="link-button" type="button" aria-label={`View ${formatDate(punch.date)}`} onClick={() => setViewing(punch)}>View</button>
                            <button className="link-button" type="button" aria-label={`Edit ${formatDate(punch.date)}`} onClick={() => setForm({ mode: 'edit', punch })}>Edit</button>
                          </td>
                        </tr>
                      )
                    })}
                  </tbody>
                </table>
              </div>
            )}
            {punches.length > rows && (
              <div className="punch-more"><button className="secondary-button" type="button" onClick={() => setRows(rows + ROWS)}>Show older records</button></div>
            )}
          </section>
        </>
      )}

      {viewing && (
        <PunchDetailsDialog
          punch={viewing}
          onEdit={() => {
            setForm({ mode: 'edit', punch: viewing })
            setViewing(null)
          }}
          onClose={() => setViewing(null)}
        />
      )}
      {form && (
        <PunchFormDialog
          uid={uid}
          form={form}
          onSaved={() => {
            setForm(null)
            void refresh()
          }}
          onClose={() => setForm(null)}
        />
      )}
    </>
  )
}
