import { useEffect, useState, type FormEvent } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import * as Avatar from '@radix-ui/react-avatar'
import {
  AlertCircle,
  ArrowLeft,
  Check,
  CheckCircle2,
  Clock3,
  FileLock2,
  History,
  Info,
  LockKeyhole,
  Mail,
  MapPin,
  Phone,
  RefreshCw,
  Send,
  ShieldCheck,
  UserRound,
  X,
} from 'lucide-react'
import { adminSectionPath } from '../adminPaths'
import {
  addInternalNote,
  applyStatusAction,
  getDemoScenario,
  getReview,
  recordConsent,
  setDemoScenario,
  ReviewAdapterError,
  type DemoScenario,
} from './reviewAdapter'
import { ConsentIndicator, ConfirmActionDialog, QueueSkeleton, ReviewStatePanel, StatusBadge } from './ReviewParts'
import {
  formatDate,
  formatDateTime,
  getActionDisabledReason,
  getAvailableActions,
  getRecordType,
  getStatusMeta,
  reviewKindConfig,
  type EligibilityAnswer,
  type ReviewActionDefinition,
  type ReviewDocument,
  type ReviewKind,
  type ReviewRecord,
  type StatusHistoryEntry,
} from './reviewTypes'
import './ReviewPages.css'

type DetailLoadState = 'loading' | 'ready' | 'not-found' | 'error' | 'permission-denied'

function outcomeMeta(outcome: EligibilityAnswer['outcome']) {
  switch (outcome) {
    case 'meets':
      return { label: 'Meets', className: 'ops-outcome--meets', Icon: Check }
    case 'does-not-meet':
      return { label: 'Does not meet', className: 'ops-outcome--fail', Icon: X }
    case 'needs-review':
      return { label: 'Needs review', className: 'ops-outcome--review', Icon: AlertCircle }
  }
}

function KindDetails({ record }: { record: ReviewRecord }) {
  if (record.kind === 'application') {
    return (
      <section className="ops-panel ops-detail-card">
        <div className="ops-detail-card__head">
          <span className="ops-kicker">Submission context</span>
          <h2>Opportunity details</h2>
        </div>
        <dl className="ops-detail-facts">
          <div>
            <dt>Opportunity</dt>
            <dd>{record.opportunityTitle}</dd>
          </div>
          <div>
            <dt>Category</dt>
            <dd>{record.opportunityCategory}</dd>
          </div>
          <div>
            <dt>Opportunity ID</dt>
            <dd><code>{record.opportunityId}</code></dd>
          </div>
        </dl>
      </section>
    )
  }

  if (record.kind === 'youth-profile') {
    const publicationLabel =
      record.publicationState === 'published'
        ? 'Public projection active'
        : record.publicationState === 'publishable'
          ? 'Ready for publication (consent recorded)'
          : 'Private — not published'

    return (
      <section className="ops-panel ops-detail-card">
        <div className="ops-detail-card__head">
          <span className="ops-kicker">Registry submission</span>
          <h2>Youth profile details</h2>
        </div>
        <div className="ops-privacy-banner">
          <LockKeyhole size={17} aria-hidden="true" />
          <p>
            <strong>Private by default.</strong> A youth profile is never public on submission. Publication
            requires recorded consent, an approved private review and a separate publish action.
          </p>
        </div>
        <dl className="ops-detail-facts">
          <div>
            <dt>Talent category</dt>
            <dd>{record.talentCategory}</dd>
          </div>
          <div>
            <dt>Publication state</dt>
            <dd>{publicationLabel}</dd>
          </div>
          <div className="ops-detail-facts__wide">
            <dt>Talent summary</dt>
            <dd>{record.talentSummary}</dd>
          </div>
        </dl>
      </section>
    )
  }

  return (
    <section className="ops-panel ops-detail-card">
      <div className="ops-detail-card__head">
        <span className="ops-kicker">Registration context</span>
        <h2>Volunteer details</h2>
      </div>
      <dl className="ops-detail-facts">
        <div>
          <dt>Interest area</dt>
          <dd>{record.interestArea}</dd>
        </div>
        <div>
          <dt>Availability</dt>
          <dd>{record.availability}</dd>
        </div>
        <div className="ops-detail-facts__wide">
          <dt>Declared skills</dt>
          <dd>
            {record.skills.length > 0 ? (
              <span className="ops-chips">
                {record.skills.map((skill) => (
                  <span key={skill}>{skill}</span>
                ))}
              </span>
            ) : (
              <span className="ops-muted">None supplied</span>
            )}
          </dd>
        </div>
      </dl>
    </section>
  )
}

function ProtectedDocuments({ documents }: { documents: ReviewDocument[] }) {
  const [requestedId, setRequestedId] = useState<string | null>(null)

  return (
    <section className="ops-panel ops-detail-card ops-documents">
      <div className="ops-detail-card__head">
        <span className="ops-kicker">Access controlled</span>
        <h2>Protected documents</h2>
        <p>
          Files stay in private storage. This preview exposes metadata only — no public ImageKit URL is
          ever rendered for an applicant document.
        </p>
      </div>
      {documents.length === 0 ? (
        <p className="ops-inline-empty">No documents were submitted with this record.</p>
      ) : (
        <ul className="ops-document-list">
          {documents.map((item) => (
            <li key={item.id}>
              <span className="ops-document-list__icon"><FileLock2 size={18} aria-hidden="true" /></span>
              <span className="ops-document-list__meta">
                <strong>{item.label}</strong>
                <small>
                  {item.fileName} · {item.sizeLabel} · uploaded {formatDate(item.uploadedAt)}
                </small>
              </span>
              <button
                className="ops-button ops-button--secondary"
                type="button"
                onClick={() => setRequestedId(item.id)}
                aria-expanded={requestedId === item.id}
              >
                Request secure link
              </button>
              {requestedId === item.id ? (
                <p className="ops-document-list__notice">
                  <Info size={14} aria-hidden="true" />
                  In production the admin calls <code>GET /api/internal/documents/:id/url</code> after an
                  authorization check. It returns a short-lived signed URL from private Supabase Storage.
                  The preview stops here and issues no file URL.
                </p>
              ) : null}
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}

function EligibilityPanel({ answers }: { answers: EligibilityAnswer[] }) {
  return (
    <section className="ops-panel ops-detail-card">
      <div className="ops-detail-card__head">
        <span className="ops-kicker">Review checks</span>
        <h2>Eligibility answers</h2>
      </div>
      {answers.length === 0 ? (
        <p className="ops-inline-empty">No eligibility questions were recorded for this submission.</p>
      ) : (
        <div className="ops-table-wrap">
          <table className="ops-table ops-eligibility-table">
            <thead>
              <tr>
                <th>Question</th>
                <th>Answer</th>
                <th>Check</th>
              </tr>
            </thead>
            <tbody>
              {answers.map((answer) => {
                const meta = outcomeMeta(answer.outcome)
                const OutcomeIcon = meta.Icon
                return (
                  <tr key={answer.question}>
                    <td data-label="Question">{answer.question}</td>
                    <td data-label="Answer">{answer.answer}</td>
                    <td data-label="Check">
                      <span className={`ops-outcome ${meta.className}`}>
                        <OutcomeIcon size={12} aria-hidden="true" />
                        {meta.label}
                      </span>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      )}
    </section>
  )
}

function ConsentPanel({
  record,
  busy,
  onRecord,
}: {
  record: ReviewRecord
  busy: boolean
  onRecord: () => void
}) {
  const { consent } = record
  const guardianConsentRequired =
    record.kind === 'youth-profile' && record.age < 18 && !consent.guardianIncluded
  const canRecordConsent =
    record.kind === 'youth-profile' && !consent.given && !guardianConsentRequired

  return (
    <section className="ops-panel ops-detail-card">
      <div className="ops-detail-card__head">
        <span className="ops-kicker">Processing basis</span>
        <h2>Consent</h2>
      </div>
      <div className="ops-consent-detail">
        <ConsentIndicator given={consent.given} />
        <p>{consent.scope}</p>
        {consent.given && consent.recordedAt ? (
          <small>
            <CheckCircle2 size={13} aria-hidden="true" />
            Recorded {formatDateTime(consent.recordedAt)} by {consent.recordedBy ?? 'an administrator'}
          </small>
        ) : (
          <small>
            <Clock3 size={13} aria-hidden="true" />
            No consent record exists for this submission.
          </small>
        )}
        {consent.guardianIncluded ? (
          <small><ShieldCheck size={13} aria-hidden="true" /> Guardian consent included</small>
        ) : null}
      </div>
      {guardianConsentRequired ? (
        <div className="ops-consent-action">
          <p>
            <LockKeyhole size={14} aria-hidden="true" />
            Verified guardian consent is required for this minor. Consent recording and publication remain
            locked until that evidence is present.
          </p>
        </div>
      ) : canRecordConsent ? (
        <div className="ops-consent-action">
          <p>
            <LockKeyhole size={14} aria-hidden="true" />
            Publication stays blocked until consent is recorded. Recording it here is simulated and would
            be attributed and audited in production.
          </p>
          <button
            className="ops-button ops-button--primary"
            type="button"
            onClick={onRecord}
            disabled={busy}
          >
            <ShieldCheck size={15} aria-hidden="true" />
            {busy ? 'Recording…' : 'Record consent'}
          </button>
        </div>
      ) : null}
    </section>
  )
}

function HistoryPanel({ entries, kind }: { entries: StatusHistoryEntry[]; kind: ReviewKind }) {
  return (
    <section className="ops-panel ops-detail-card ops-history">
      <div className="ops-detail-card__head">
        <span className="ops-kicker">Audit trail</span>
        <h2>Status history</h2>
      </div>
      <ol className="ops-timeline">
        {entries.map((entry) => (
          <li key={entry.id}>
            <span className={`ops-timeline__dot ops-timeline__dot--${getStatusMeta(kind, entry.status).tone}`} />
            <div>
              <strong>{entry.label}</strong>
              <small>
                {formatDateTime(entry.at)} · {entry.actor}
              </small>
              {entry.note ? <p>{entry.note}</p> : null}
            </div>
          </li>
        ))}
      </ol>
    </section>
  )
}

interface DetailProps {
  kind: ReviewKind
  recordId: string
}

export default function ReviewDetailPage({ kind, recordId }: DetailProps) {
  const config = reviewKindConfig[kind]
  const Icon = config.icon
  const navigate = useNavigate()
  const [record, setRecord] = useState<ReviewRecord | null>(null)
  const [loadState, setLoadState] = useState<DetailLoadState>('loading')
  const [errorMessage, setErrorMessage] = useState('')
  const [scenario, setScenario] = useState<DemoScenario>(getDemoScenario())
  const [reloadToken, setReloadToken] = useState(0)
  const [busyKey, setBusyKey] = useState<string | null>(null)
  const [confirmAction, setConfirmAction] = useState<ReviewActionDefinition | null>(null)
  const [noteText, setNoteText] = useState('')
  const [saveMessage, setSaveMessage] = useState('')
  const [actionError, setActionError] = useState('')
  const [requestId] = useState(() => `REQ-DEMO-${Math.floor(Math.random() * 900000 + 100000)}`)

  useEffect(() => {
    let cancelled = false
    setLoadState('loading')
    setErrorMessage('')
    setSaveMessage('')
    setActionError('')

    getReview(kind, recordId)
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
        setLoadState('ready')
      })
      .catch((error: unknown) => {
        if (cancelled) {
          return
        }

        if (error instanceof ReviewAdapterError) {
          setErrorMessage(error.message)
          setLoadState(error.code === 'permission_denied' ? 'permission-denied' : 'error')
        } else {
          setErrorMessage('An unexpected error occurred while loading this record.')
          setLoadState('error')
        }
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

  const handleMutationError = (error: unknown, fallback: string) => {
    if (error instanceof ReviewAdapterError) {
      setActionError(error.message)
      if (error.code === 'permission_denied') {
        setLoadState('permission-denied')
      }
    } else {
      setActionError(fallback)
    }
  }

  const runAction = async (action: ReviewActionDefinition) => {
    if (!record) {
      return
    }

    const disabledReason = getActionDisabledReason(action, record)
    if (disabledReason) {
      setActionError(disabledReason)
      return
    }

    setBusyKey(action.id)
    setActionError('')
    setSaveMessage('')
    setConfirmAction(null)

    try {
      const updated = await applyStatusAction(record.id, action)
      setRecord(updated)
      setSaveMessage(`Saved in demo memory — status changed to ${getStatusMeta(kind, updated.status).label}.`)
    } catch (error: unknown) {
      handleMutationError(error, 'The status change could not be saved. Nothing was stored.')
    } finally {
      setBusyKey(null)
    }
  }

  const onActionClick = (action: ReviewActionDefinition) => {
    if (action.requiresConfirmation) {
      setActionError('')
      setConfirmAction(action)
    } else {
      void runAction(action)
    }
  }

  const onRecordConsent = async () => {
    if (!record || record.kind !== 'youth-profile') {
      return
    }

    setBusyKey('consent')
    setActionError('')
    setSaveMessage('')

    try {
      const updated = await recordConsent(record.id)
      setRecord(updated)
      setSaveMessage('Saved in demo memory — consent recorded. Publication can now be approved.')
    } catch (error: unknown) {
      handleMutationError(error, 'Consent could not be recorded. Nothing was stored.')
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
      const updated = await addInternalNote(record.id, noteText)
      setRecord(updated)
      setNoteText('')
      setSaveMessage('Saved in demo memory — internal note added to this record.')
    } catch (error: unknown) {
      handleMutationError(error, 'The note could not be saved. Nothing was stored.')
    } finally {
      setBusyKey(null)
    }
  }

  const backLink = adminSectionPath(config.slug)
  const availableActions = record ? getAvailableActions(record) : []
  const lockReasons = availableActions
    .map((action) => (record ? getActionDisabledReason(action, record) : null))
    .filter((reason): reason is string => reason !== null)

  return (
    <main className="ops-main ops-review ops-review-detail">
      <nav className="ops-detail-breadcrumb" aria-label="Breadcrumb">
        <Link to={backLink}>
          <ArrowLeft size={15} aria-hidden="true" />
          Back to {config.navLabel}
        </Link>
      </nav>

      <header className="ops-section-head ops-detail-head">
        <div>
          <span className="ops-kicker"><Icon size={14} aria-hidden="true" />{config.eyebrow}</span>
          <h1>{record ? record.applicantName : `Review ${recordId}`}</h1>
          <p>
            {record
              ? `${record.reference} · submitted ${formatDate(record.submittedAt)} · ${getRecordType(record)}`
              : 'Loading review record…'}
          </p>
        </div>
        <div className="ops-actions">
          <label className="ops-review-scenario">
            <span>Preview state</span>
            <select
              value={scenario}
              onChange={(event) => changeScenario(event.target.value as DemoScenario)}
            >
              <option value="normal">Normal</option>
              <option value="empty">Empty</option>
              <option value="permission-denied">Permission denied</option>
              <option value="error">Error</option>
            </select>
          </label>
          <button className="ops-button ops-button--secondary" type="button" onClick={refresh} disabled={loadState === 'loading'}>
            <RefreshCw size={15} aria-hidden="true" />
            Refresh
          </button>
        </div>
      </header>

      {loadState === 'loading' ? <QueueSkeleton rows={4} /> : null}

      {loadState === 'permission-denied' ? (
        <ReviewStatePanel
          variant="permission"
          title="Permission denied"
          message={errorMessage}
          requestId={requestId}
          onRetry={refresh}
          onReset={clearDemoState}
        />
      ) : null}

      {loadState === 'error' ? (
        <ReviewStatePanel
          variant="error"
          title="Record could not be loaded"
          message={errorMessage}
          requestId={requestId}
          onRetry={refresh}
          onReset={clearDemoState}
        />
      ) : null}

      {loadState === 'not-found' ? (
        <ReviewStatePanel
          variant="empty"
          title="Record not found"
          message="This review record does not exist, or the demo adapter is returning an empty queue. Return to the queue to choose another record."
          onReset={() => navigate(backLink)}
          resetLabel="Back to queue"
        />
      ) : null}

      {loadState === 'ready' && record ? (
        <>
          {saveMessage ? (
            <div className="ops-save-notice" role="status">
              <CheckCircle2 size={16} aria-hidden="true" />
              <span>{saveMessage}</span>
              <button type="button" onClick={() => setSaveMessage('')} aria-label="Dismiss message">
                <X size={14} aria-hidden="true" />
              </button>
            </div>
          ) : null}
          {actionError ? (
            <div className="ops-action-error" role="alert">
              <AlertCircle size={16} aria-hidden="true" />
              <span>{actionError}</span>
              <button type="button" onClick={() => setActionError('')} aria-label="Dismiss error">
                <X size={14} aria-hidden="true" />
              </button>
            </div>
          ) : null}

          <div className="ops-detail-grid">
            <div className="ops-detail-primary">
              <section className="ops-panel ops-detail-card">
                <div className="ops-detail-card__head ops-detail-applicant">
                  <Avatar.Root className="ops-avatar ops-avatar--large">
                    <Avatar.Fallback>{record.applicantInitials}</Avatar.Fallback>
                  </Avatar.Root>
                  <div>
                    <span className="ops-kicker">Applicant information</span>
                    <h2>{record.applicantName}</h2>
                    <p>Contact details are masked in this preview.</p>
                  </div>
                  <StatusBadge kind={kind} status={record.status} />
                </div>
                <dl className="ops-detail-facts">
                  <div>
                    <dt><Phone size={13} aria-hidden="true" />Phone</dt>
                    <dd>{record.phoneMasked}</dd>
                  </div>
                  <div>
                    <dt><Mail size={13} aria-hidden="true" />Email</dt>
                    <dd>{record.emailMasked}</dd>
                  </div>
                  <div>
                    <dt><MapPin size={13} aria-hidden="true" />City</dt>
                    <dd>{record.city}</dd>
                  </div>
                  <div>
                    <dt><UserRound size={13} aria-hidden="true" />Age</dt>
                    <dd>{record.age} years</dd>
                  </div>
                  <div>
                    <dt><Clock3 size={13} aria-hidden="true" />Submitted</dt>
                    <dd>{formatDateTime(record.submittedAt)}</dd>
                  </div>
                  <div>
                    <dt><ShieldCheck size={13} aria-hidden="true" />Assigned reviewer</dt>
                    <dd>{record.assignedReviewer}</dd>
                  </div>
                </dl>
              </section>

              <KindDetails record={record} />
              <EligibilityPanel answers={record.eligibility} />
              <ConsentPanel
                record={record}
                busy={busyKey === 'consent'}
                onRecord={() => { void onRecordConsent() }}
              />
              <ProtectedDocuments documents={record.documents} />

              <section className="ops-panel ops-detail-card">
                <div className="ops-detail-card__head">
                  <span className="ops-kicker">Internal only</span>
                  <h2>Admin notes</h2>
                  <p>Notes are visible to administrators only and would be attributed in production.</p>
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
                  <label htmlFor="review-note">Add an internal note</label>
                  <textarea
                    id="review-note"
                    value={noteText}
                    onChange={(event) => setNoteText(event.target.value)}
                    placeholder="Add context for the next reviewer…"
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
            </div>

            <aside className="ops-detail-aside">
              <section className="ops-panel ops-detail-card ops-decision">
                <div className="ops-detail-card__head">
                  <span className="ops-kicker">Review decision</span>
                  <h2>Update status</h2>
                </div>
                <div className="ops-decision__current">
                  <StatusBadge kind={kind} status={record.status} />
                  <p>{getStatusMeta(kind, record.status).summary}</p>
                </div>
                <div className="ops-decision__actions">
                  {availableActions.length === 0 ? (
                    <p className="ops-inline-empty">No further status actions are available for this record.</p>
                  ) : (
                    availableActions.map((action) => {
                      const disabledReason = getActionDisabledReason(action, record)
                      return (
                        <button
                          key={action.id}
                          className={`ops-button ops-button--${action.tone}`}
                          type="button"
                          onClick={() => onActionClick(action)}
                          disabled={Boolean(disabledReason) || busyKey === action.id}
                          title={disabledReason ?? undefined}
                        >
                          {action.tone === 'primary' ? <CheckCircle2 size={15} aria-hidden="true" /> : <History size={15} aria-hidden="true" />}
                          {busyKey === action.id ? 'Applying…' : action.label}
                        </button>
                      )
                    })
                  )}
                </div>
                {lockReasons.length > 0 ? (
                  <div className="ops-decision__lock">
                    <LockKeyhole size={14} aria-hidden="true" />
                    <div>
                      {lockReasons.map((reason) => (
                        <p key={reason}>{reason}</p>
                      ))}
                    </div>
                  </div>
                ) : null}
              </section>

              <HistoryPanel entries={record.history} kind={kind} />

              <section className="ops-panel ops-detail-card ops-detail-security">
                <div className="ops-detail-security__icon"><LockKeyhole size={18} aria-hidden="true" /></div>
                <div>
                  <strong>Protected workspace</strong>
                  <p>
                    This detail view is a design preview. Production access requires Supabase Auth and a
                    server-side active-admin check; the hidden route is not a security boundary.
                  </p>
                </div>
              </section>
            </aside>
          </div>
        </>
      ) : null}

      <ConfirmActionDialog
        open={confirmAction !== null}
        action={confirmAction}
        reference={record?.reference ?? ''}
        busy={busyKey !== null}
        onClose={() => setConfirmAction(null)}
        onConfirm={() => { if (confirmAction) void runAction(confirmAction) }}
      />

      <p className="ops-note">
        Typed demo adapter — records are synthetic, contact data is masked and all saves are simulated in
        memory. Supabase will replace the adapter without changing these screens.
      </p>
    </main>
  )
}
