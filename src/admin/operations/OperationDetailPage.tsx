import { useEffect, useState, type FormEvent } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import * as Avatar from '@radix-ui/react-avatar'
import {
  ArrowLeft,
  CalendarClock,
  CheckCircle2,
  Clock3,
  History,
  Info,
  LockKeyhole,
  Mail,
  MapPin,
  Phone,
  RefreshCw,
  Send,
  UserRound,
} from 'lucide-react'
import { adminSectionPath } from '../adminPaths'
import {
  addOperationNote,
  applyOperationAction,
  assignOperation,
  describeAdapterError,
  getDemoScenario,
  getOperation,
  getAssigneeOptions,
  setDemoScenario,
  setResponseStatus,
  type DemoScenario,
} from './operationsAdapter'
import {
  ConfirmDialog,
  InlineNotice,
  OpsSkeleton,
  OpsStatePanel,
  OpsStatusBadge,
  ResponseBadge,
  ScenarioControl,
} from './OperationsParts'
import {
  formatDate,
  formatDateTime,
  getAvailableActions,
  getRecordType,
  getStatusMeta,
  operationKindConfig,
  responseStatuses,
  UNASSIGNED,
  type OperationActionDefinition,
  type OperationRecord,
  type ResponseStatus,
} from './operationsTypes'
import '../reviews/ReviewPages.css'
import './OperationsPages.css'

type DetailLoadState = 'loading' | 'ready' | 'not-found' | 'error' | 'permission-denied'

function KindDetails({ record }: { record: OperationRecord }) {
  if (record.kind === 'mentor-appointment') {
    return (
      <section className="ops-panel ops-detail-card">
        <div className="ops-detail-card__head">
          <span className="ops-kicker">Appointment details</span>
          <h2>Mentor session</h2>
        </div>
        <dl className="ops-detail-facts">
          <div><dt>Mentor</dt><dd>{record.mentorName}</dd></div>
          <div><dt>Mode</dt><dd>{record.mode === 'online' ? 'Online' : 'In person'}</dd></div>
          <div><dt>Requested time</dt><dd>{formatDateTime(record.appointmentAt)}</dd></div>
          <div><dt>Duration</dt><dd>{record.durationLabel}</dd></div>
          <div className="ops-detail-facts__wide"><dt>Purpose</dt><dd>{record.purpose}</dd></div>
        </dl>
      </section>
    )
  }

  if (record.kind === 'facility-request') {
    return (
      <section className="ops-panel ops-detail-card">
        <div className="ops-detail-card__head">
          <span className="ops-kicker">Facility details</span>
          <h2>Jawan Markaz request</h2>
        </div>
        <dl className="ops-detail-facts">
          <div><dt>Facility</dt><dd>{record.facilityName}</dd></div>
          <div><dt>Facility type</dt><dd>{record.facilityType}</dd></div>
          <div><dt>Request type</dt><dd>{record.requestType}</dd></div>
          <div><dt>Preferred time</dt><dd>{formatDateTime(record.preferredAt)}</dd></div>
          <div><dt>Expected attendees</dt><dd>{record.expectedAttendees}</dd></div>
          <div className="ops-detail-facts__wide"><dt>Purpose</dt><dd>{record.purpose}</dd></div>
        </dl>
      </section>
    )
  }

  if (record.kind === 'contact-message') {
    return (
      <section className="ops-panel ops-detail-card">
        <div className="ops-detail-card__head">
          <span className="ops-kicker">Message details</span>
          <h2>{record.subject}</h2>
        </div>
        <dl className="ops-detail-facts">
          <div><dt>Topic</dt><dd>{record.topic}</dd></div>
          <div><dt>Channel</dt><dd>{record.channel.replaceAll('_', ' ')}</dd></div>
          <div className="ops-detail-facts__wide"><dt>Message</dt><dd>{record.message}</dd></div>
        </dl>
      </section>
    )
  }

  if (record.kind === 'feedback') {
    return (
      <section className="ops-panel ops-detail-card">
        <div className="ops-detail-card__head">
          <span className="ops-kicker">Feedback details</span>
          <h2>{record.subject}</h2>
        </div>
        <dl className="ops-detail-facts">
          <div><dt>Type</dt><dd>{record.feedbackType === 'complaint' ? 'Complaint' : 'Suggestion'}</dd></div>
          <div><dt>Service area</dt><dd>{record.serviceArea}</dd></div>
          <div className="ops-detail-facts__wide"><dt>Feedback</dt><dd>{record.message}</dd></div>
        </dl>
      </section>
    )
  }

  return (
    <section className="ops-panel ops-detail-card">
      <div className="ops-detail-card__head">
        <span className="ops-kicker">Partnership details</span>
        <h2>{record.organizationName}</h2>
      </div>
      <dl className="ops-detail-facts">
        <div><dt>Organisation</dt><dd>{record.organizationName}</dd></div>
        <div><dt>Contact person</dt><dd>{record.contactPerson}</dd></div>
        <div><dt>Partnership type</dt><dd>{record.partnershipType}</dd></div>
        <div className="ops-detail-facts__wide"><dt>Proposal</dt><dd>{record.proposal}</dd></div>
      </dl>
    </section>
  )
}

function confirmationBody(action: OperationActionDefinition | null): string {
  if (!action) {
    return 'Confirm this action.'
  }

  switch (action.id) {
    case 'archive':
      return 'The request leaves the active queue but stays searchable with the archived filter and remains visible in status history and the audit log.'
    case 'close':
      return 'The request is closed without a response being sent. The response state changes to “No response needed”.'
    case 'resolve':
      return 'The request is marked resolved and the response is recorded as sent in this preview.'
    default:
      return 'The change is applied to the in-memory record and appended to its status history.'
  }
}

interface DetailProps {
  kind: OperationRecord['kind']
  recordId: string
}

export default function OperationDetailPage({ kind, recordId }: DetailProps) {
  const config = operationKindConfig[kind]
  const Icon = config.icon
  const navigate = useNavigate()
  const [record, setRecord] = useState<OperationRecord | null>(null)
  const [loadState, setLoadState] = useState<DetailLoadState>('loading')
  const [errorMessage, setErrorMessage] = useState('')
  const [errorRequestId, setErrorRequestId] = useState<string | null>(null)
  const [scenario, setScenario] = useState<DemoScenario>(getDemoScenario())
  const [reloadToken, setReloadToken] = useState(0)
  const [busyKey, setBusyKey] = useState<string | null>(null)
  const [confirmAction, setConfirmAction] = useState<OperationActionDefinition | null>(null)
  const [noteText, setNoteText] = useState('')
  const [assignmentChoice, setAssignmentChoice] = useState(UNASSIGNED)
  const [responseChoice, setResponseChoice] = useState<ResponseStatus>('not_started')
  const [saveMessage, setSaveMessage] = useState('')
  const [actionError, setActionError] = useState('')

  useEffect(() => {
    let cancelled = false
    setLoadState('loading')
    setErrorMessage('')
    setErrorRequestId(null)
    setSaveMessage('')
    setActionError('')

    getOperation(kind, recordId)
      .then((found) => {
        if (cancelled) {
          return
        }

        if (!found) {
          setRecord(null)
          setLoadState('not-found')
          return
        }

        setRecord(found)
        setAssignmentChoice(found.assignedTo)
        setResponseChoice(found.responseStatus)
        setLoadState('ready')
      })
      .catch((error: unknown) => {
        if (cancelled) {
          return
        }

        const described = describeAdapterError(error, 'An unexpected error occurred while loading this request.')
        setErrorMessage(described.message)
        setErrorRequestId(described.requestId)
        setLoadState(described.code === 'permission_denied' ? 'permission-denied' : 'error')
      })

    return () => {
      cancelled = true
    }
  }, [kind, recordId, reloadToken])

  const refresh = () => {
    setReloadToken((token) => token + 1)
  }

  const clearDemoState = () => {
    setDemoScenario('normal')
    setScenario('normal')
    refresh()
  }

  const changeScenario = (next: DemoScenario) => {
    setDemoScenario(next)
    setScenario(next)
    refresh()
  }

  const describeFailure = (error: unknown, fallback: string): string => {
    const described = describeAdapterError(error, fallback)
    return described.requestId ? `${described.message} Request ${described.requestId}.` : described.message
  }

  const runAction = async (action: OperationActionDefinition) => {
    if (!record) {
      return
    }

    setBusyKey(action.id)
    setActionError('')
    setSaveMessage('')
    setConfirmAction(null)

    try {
      const updated = await applyOperationAction(record.id, action)
      setRecord(updated)
      setResponseChoice(updated.responseStatus)
      setSaveMessage(`Saved in demo memory — status changed to ${getStatusMeta(updated.status).label}.`)
    } catch (error: unknown) {
      setActionError(describeFailure(error, 'The status change could not be saved. Nothing was stored.'))
    } finally {
      setBusyKey(null)
    }
  }

  const onActionClick = (action: OperationActionDefinition) => {
    if (action.requiresConfirmation) {
      setActionError('')
      setConfirmAction(action)
    } else {
      void runAction(action)
    }
  }

  const onSaveAssignment = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()

    if (!record || assignmentChoice === record.assignedTo) {
      return
    }

    setBusyKey('assignment')
    setActionError('')
    setSaveMessage('')

    try {
      const updated = await assignOperation(record.id, assignmentChoice)
      setRecord(updated)
      setSaveMessage(`Saved in demo memory — assigned to ${updated.assignedTo}.`)
    } catch (error: unknown) {
      setActionError(describeFailure(error, 'The assignment could not be saved. Nothing was stored.'))
    } finally {
      setBusyKey(null)
    }
  }

  const onSaveResponse = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()

    if (!record || responseChoice === record.responseStatus) {
      return
    }

    setBusyKey('response')
    setActionError('')
    setSaveMessage('')

    try {
      const updated = await setResponseStatus(record.id, responseChoice)
      setRecord(updated)
      setSaveMessage('Saved in demo memory — response state updated.')
    } catch (error: unknown) {
      setActionError(describeFailure(error, 'The response state could not be saved. Nothing was stored.'))
    } finally {
      setBusyKey(null)
    }
  }

  const onSaveNote = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()

    if (!record || !noteText.trim()) {
      return
    }

    setBusyKey('note')
    setActionError('')
    setSaveMessage('')

    try {
      const updated = await addOperationNote(record.id, noteText)
      setRecord(updated)
      setNoteText('')
      setSaveMessage('Saved in demo memory — internal note added to this request.')
    } catch (error: unknown) {
      setActionError(describeFailure(error, 'The note could not be saved. Nothing was stored.'))
    } finally {
      setBusyKey(null)
    }
  }

  const backLink = adminSectionPath(config.slug)
  const availableActions = record ? getAvailableActions(record) : []
  const assigneeOptions = getAssigneeOptions(kind)

  return (
    <main className="ops-main ops-review ops-operations ops-request-detail">
      <nav className="ops-detail-breadcrumb" aria-label="Breadcrumb">
        <Link to={backLink}>
          <ArrowLeft size={15} aria-hidden="true" />
          Back to {config.navLabel}
        </Link>
      </nav>

      <header className="ops-section-head ops-detail-head">
        <div>
          <span className="ops-kicker"><Icon size={14} aria-hidden="true" />{config.eyebrow}</span>
          <h1>{record ? record.subject : `Loading ${recordId}`}</h1>
          <p>
            {record
              ? `${record.reference} · received ${formatDate(record.submittedAt)} · ${getRecordType(record)}`
              : 'Loading service request…'}
          </p>
        </div>
        <div className="ops-actions">
          <ScenarioControl value={scenario} onChange={changeScenario} />
          <button className="ops-button ops-button--secondary" type="button" onClick={refresh} disabled={loadState === 'loading'}>
            <RefreshCw size={15} aria-hidden="true" />
            Refresh
          </button>
        </div>
      </header>

      {loadState === 'loading' ? <OpsSkeleton rows={4} /> : null}

      {loadState === 'permission-denied' ? (
        <OpsStatePanel
          variant="permission"
          title="Permission denied"
          message={errorMessage}
          requestId={errorRequestId ?? undefined}
          onRetry={refresh}
          onReset={clearDemoState}
        />
      ) : null}

      {loadState === 'error' ? (
        <OpsStatePanel
          variant="error"
          title="Request could not be loaded"
          message={errorMessage}
          requestId={errorRequestId ?? undefined}
          onRetry={refresh}
          onReset={clearDemoState}
        />
      ) : null}

      {loadState === 'not-found' ? (
        <OpsStatePanel
          variant="empty"
          title="Request not found"
          message="This service request does not exist, or the demo adapter is returning an empty queue. Return to the queue to choose another record."
          onReset={() => navigate(backLink)}
          resetLabel="Back to queue"
        />
      ) : null}

      {loadState === 'ready' && record ? (
        <>
          {saveMessage ? <InlineNotice variant="success" message={saveMessage} onDismiss={() => setSaveMessage('')} /> : null}
          {actionError ? <InlineNotice variant="error" message={actionError} onDismiss={() => setActionError('')} /> : null}

          <div className="ops-detail-grid">
            <div className="ops-detail-primary">
              <section className="ops-panel ops-detail-card">
                <div className="ops-detail-card__head ops-detail-applicant">
                  <Avatar.Root className="ops-avatar ops-avatar--large">
                    <Avatar.Fallback>{record.requesterInitials}</Avatar.Fallback>
                  </Avatar.Root>
                  <div>
                    <span className="ops-kicker">Requester information</span>
                    <h2>{record.requesterName}</h2>
                    <p>Contact details are masked in this preview.</p>
                  </div>
                  <OpsStatusBadge status={record.status} />
                </div>
                <dl className="ops-detail-facts">
                  <div><dt><Phone size={13} aria-hidden="true" />Phone</dt><dd>{record.phoneMasked}</dd></div>
                  <div><dt><Mail size={13} aria-hidden="true" />Email</dt><dd>{record.emailMasked}</dd></div>
                  <div><dt><MapPin size={13} aria-hidden="true" />Location</dt><dd>{record.location}</dd></div>
                  <div><dt><UserRound size={13} aria-hidden="true" />Assigned to</dt><dd>{record.assignedTo}</dd></div>
                  <div><dt><Clock3 size={13} aria-hidden="true" />Received</dt><dd>{formatDateTime(record.submittedAt)}</dd></div>
                  <div><dt><CalendarClock size={13} aria-hidden="true" />Channel</dt><dd>{record.channel.replaceAll('_', ' ')}</dd></div>
                </dl>
              </section>

              <KindDetails record={record} />

              <section className="ops-panel ops-detail-card">
                <div className="ops-detail-card__head">
                  <span className="ops-kicker">Internal only</span>
                  <h2>Admin notes</h2>
                  <p>Notes are visible to administrators only. In production they would be attributed and audited.</p>
                </div>
                {record.notes.length === 0 ? (
                  <p className="ops-inline-empty">No internal notes have been added yet.</p>
                ) : (
                  <ul className="ops-note-list">
                    {record.notes.map((item) => (
                      <li key={item.id}>
                        <div>
                          <strong>{item.author}</strong>
                          <small>{formatDateTime(item.createdAt)}</small>
                        </div>
                        <p>{item.body}</p>
                      </li>
                    ))}
                  </ul>
                )}
                <form className="ops-note-form" onSubmit={onSaveNote}>
                  <label htmlFor="operation-note">Add an internal note</label>
                  <textarea
                    id="operation-note"
                    value={noteText}
                    onChange={(event) => setNoteText(event.target.value)}
                    placeholder="Add context for the next administrator…"
                    rows={3}
                  />
                  <div className="ops-note-form__foot">
                    <small>Simulated save — nothing is written to a database in this preview.</small>
                    <button
                      className="ops-button ops-button--primary"
                      type="submit"
                      disabled={!noteText.trim() || busyKey === 'note'}
                    >
                      <Send size={14} aria-hidden="true" />
                      {busyKey === 'note' ? 'Saving…' : 'Save note'}
                    </button>
                  </div>
                </form>
              </section>

              <section className="ops-panel ops-detail-card ops-history">
                <div className="ops-detail-card__head">
                  <span className="ops-kicker">Request timeline</span>
                  <h2>Status history</h2>
                </div>
                <ol className="ops-timeline">
                  {record.history.map((entry) => (
                    <li key={entry.id}>
                      <span className={`ops-timeline__dot ops-timeline__dot--${getStatusMeta(entry.status).tone}`} />
                      <div>
                        <strong>{entry.label}</strong>
                        <small>{formatDateTime(entry.at)} · {entry.actor}</small>
                        {entry.note ? <p>{entry.note}</p> : null}
                      </div>
                    </li>
                  ))}
                </ol>
              </section>
            </div>

            <aside className="ops-detail-aside">
              <section className="ops-panel ops-detail-card">
                <div className="ops-detail-card__head">
                  <span className="ops-kicker">Ownership</span>
                  <h2>Assignment</h2>
                </div>
                <form className="ops-inline-form" onSubmit={onSaveAssignment}>
                  <label htmlFor="operation-assignee">Assigned administrator</label>
                  <select
                    id="operation-assignee"
                    value={assignmentChoice}
                    onChange={(event) => setAssignmentChoice(event.target.value)}
                  >
                    <option value={UNASSIGNED}>Unassigned</option>
                    {assigneeOptions.map((item) => <option key={item} value={item}>{item}</option>)}
                  </select>
                  <button
                    className="ops-button ops-button--primary"
                    type="submit"
                    disabled={assignmentChoice === record.assignedTo || busyKey === 'assignment'}
                  >
                    <UserRound size={14} aria-hidden="true" />
                    {busyKey === 'assignment' ? 'Saving…' : 'Save assignment'}
                  </button>
                </form>
              </section>

              <section className="ops-panel ops-detail-card">
                <div className="ops-detail-card__head">
                  <span className="ops-kicker">Communication</span>
                  <h2>Response status</h2>
                </div>
                <div className="ops-decision__current">
                  <ResponseBadge value={record.responseStatus} />
                </div>
                <form className="ops-inline-form" onSubmit={onSaveResponse}>
                  <label htmlFor="operation-response">Update response state</label>
                  <select
                    id="operation-response"
                    value={responseChoice}
                    onChange={(event) => setResponseChoice(event.target.value as ResponseStatus)}
                  >
                    {responseStatuses.map((item) => (
                      <option key={item.value} value={item.value}>{item.label}</option>
                    ))}
                  </select>
                  <button
                    className="ops-button ops-button--secondary"
                    type="submit"
                    disabled={responseChoice === record.responseStatus || busyKey === 'response'}
                  >
                    <Send size={14} aria-hidden="true" />
                    {busyKey === 'response' ? 'Saving…' : 'Save response state'}
                  </button>
                </form>
              </section>

              <section className="ops-panel ops-detail-card ops-decision">
                <div className="ops-detail-card__head">
                  <span className="ops-kicker">Workflow</span>
                  <h2>Update status</h2>
                </div>
                <div className="ops-decision__current">
                  <OpsStatusBadge status={record.status} />
                  <p>{getStatusMeta(record.status).summary}</p>
                </div>
                <div className="ops-decision__actions">
                  {availableActions.length === 0 ? (
                    <p className="ops-inline-empty">No further status actions are available for this request.</p>
                  ) : (
                    availableActions.map((action) => (
                      <button
                        key={action.id}
                        className={`ops-button ops-button--${action.tone}`}
                        type="button"
                        onClick={() => onActionClick(action)}
                        disabled={busyKey !== null}
                      >
                        {action.tone === 'primary' ? <CheckCircle2 size={15} aria-hidden="true" /> : <History size={15} aria-hidden="true" />}
                        {busyKey === action.id ? 'Applying…' : action.label}
                      </button>
                    ))
                  )}
                </div>
              </section>

              <section className="ops-panel ops-detail-card ops-detail-security">
                <div className="ops-detail-security__icon"><LockKeyhole size={18} aria-hidden="true" /></div>
                <div>
                  <strong>Protected workspace</strong>
                  <p>
                    Production access requires Supabase Auth and a server-side active-admin check. The hidden
                    admin route is not a security boundary.
                  </p>
                </div>
              </section>
            </aside>
          </div>
        </>
      ) : null}

      <ConfirmDialog
        open={confirmAction !== null}
        title={confirmAction ? `${confirmAction.label} ${record?.reference ?? ''}?` : 'Confirm action'}
        lead="This is a simulated preview. Confirming updates the in-memory record only."
        body={confirmationBody(confirmAction)}
        confirmLabel={confirmAction?.label ?? 'Confirm'}
        tone={confirmAction?.tone === 'danger' ? 'danger' : 'primary'}
        busy={busyKey !== null}
        busyLabel="Applying…"
        titleId="operations-request-confirm-title"
        onClose={() => setConfirmAction(null)}
        onConfirm={() => { if (confirmAction) void runAction(confirmAction) }}
      />

      <p className="ops-note">
        {record ? <><Info size={13} aria-hidden="true" /> Priority: {record.priority}. </> : null}
        Typed demo adapter — all saves are simulated in memory and request IDs identify demo operations.
      </p>
    </main>
  )
}
