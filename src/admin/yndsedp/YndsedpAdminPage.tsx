import { useCallback, useEffect, useState, type FormEvent } from 'react'
import {
  BarChart3,
  CheckCircle2,
  CopyPlus,
  Download,
  ExternalLink,
  Eye,
  EyeOff,
  FileSpreadsheet,
  KeyRound,
  MessageCircle,
  Pencil,
  Plus,
  RefreshCw,
  Search,
  Settings2,
  ShieldAlert,
  Trash2,
  Upload,
  UserPlus,
  Users,
} from 'lucide-react'
import { getAdminAccessToken } from '../../lib/adminSession'
import { clearPublicContentCache } from '../../lib/publicApi'
import { invalidateYndsedpConfig } from '../../lib/yndsedpPublic'
import { showToast } from '../../components/ui/toast'
import ProgramContentEditor, {
  prepareProgramContent,
  validateProgramContent,
} from './ProgramContentEditor'
import ChangeCourseDialog from './ChangeCourseDialog'
import { BookOpen } from 'lucide-react'
import {
  DEFAULT_YNDSEDP_CONTENT,
  YNDSEDP_GENDERS,
  YNDSEDP_INTERVIEW_STATUSES,
  YNDSEDP_PROGRAM_SLUG,
  YNDSEDP_QUALIFICATIONS,
  YNDSEDP_STATUSES,
  extractApiErrorMessage,
  normalizeYndsedpContent,
  type ProgramApplication,
  type ProgramBatchSummary,
  type ProgramInterviewer,
  type ProgramStatsSummary,
  type YndsedpFormStatus,
  type YndsedpProgramContent,
} from '../../../shared/yndsedp'
import { useAdminConfirm } from '../components/useAdminConfirm'

type ActiveTab = 'applicants' | 'interviewers' | 'content'

async function adminJsonFetch<T>(url: string, init: RequestInit = {}): Promise<T> {
  const token = await getAdminAccessToken()
  const headers = new Headers(init.headers)
  headers.set('Authorization', `Bearer ${token}`)
  if (init.body && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json')
  }
  const res = await fetch(url, { ...init, headers })
  const data = (await res.json().catch(() => ({}))) as { error?: unknown } & T
  if (!res.ok) {
    throw new Error(extractApiErrorMessage(data, `Request failed (${res.status})`))
  }
  return data
}

export default function YndsedpAdminPage({
  programSlug = YNDSEDP_PROGRAM_SLUG,
  programTitle,
  embedded = false,
}: {
  programSlug?: string
  programTitle?: string
  embedded?: boolean
}) {
  const [tab, setTab] = useState<ActiveTab>('applicants')
  const [courseApplicant, setCourseApplicant] = useState<ProgramApplication | null>(null)
  const { confirm: confirmAction, confirmDialog } = useAdminConfirm()

  // Config & Batches
  const [formStatus, setFormStatus] = useState<YndsedpFormStatus>('closed')
  const [batches, setBatches] = useState<ProgramBatchSummary[]>([])
  const [latestBatch, setLatestBatch] = useState<number>(4)
  const [selectedBatch, setSelectedBatch] = useState<string>('All')
  const [courses, setCourses] = useState<string[]>([])

  // Filters & Pagination
  const [search, setSearch] = useState('')
  const [courseFilter, setCourseFilter] = useState('All')
  const [statusFilter, setStatusFilter] = useState('All')
  const [interviewStatusFilter, setInterviewStatusFilter] = useState('All')
  const [genderFilter, setGenderFilter] = useState('All')
  const [qualificationFilter, setQualificationFilter] = useState('All')
  const [page, setPage] = useState(1)
  const [totalPages, setTotalPages] = useState(1)
  const [totalRows, setTotalRows] = useState(0)

  // Data
  const [applications, setApplications] = useState<ProgramApplication[]>([])
  const [loadingApps, setLoadingApps] = useState(false)
  const [selectedIds, setSelectedIds] = useState<number[]>([])

  // Overview KPIs
  const [showOverview, setShowOverview] = useState(false)
  const [stats, setStats] = useState<ProgramStatsSummary | null>(null)

  // Modals
  const [toggleModalOpen, setToggleModalOpen] = useState(false)
  const [createBatchModalOpen, setCreateBatchModalOpen] = useState(false)
  const [newBatchDeadline, setNewBatchDeadline] = useState('')
  const [newBatchInterviewDate, setNewBatchInterviewDate] = useState('')
  const [editingApp, setEditingApp] = useState<ProgramApplication | null>(null)
  const [importModalOpen, setImportModalOpen] = useState(false)
  const [importText, setImportText] = useState('')
  const [importBatchNumber, setImportBatchNumber] = useState<number>(5)

  // Interviewers
  const [interviewers, setInterviewers] = useState<ProgramInterviewer[]>([])
  const [newIntName, setNewIntName] = useState('')
  const [newIntEmail, setNewIntEmail] = useState('')
  const [newIntRole, setNewIntRole] = useState('Interviewer')
  const [newIntPassword, setNewIntPassword] = useState('')
  const [showNewIntPassword, setShowNewIntPassword] = useState(false)
  const [resetPasswordAccount, setResetPasswordAccount] = useState<ProgramInterviewer | null>(null)
  const [resetPassword, setResetPassword] = useState('')
  const [showResetPassword, setShowResetPassword] = useState(false)
  const [resettingPassword, setResettingPassword] = useState(false)

  // Program Content
  const [programContent, setProgramContent] = useState<YndsedpProgramContent>(DEFAULT_YNDSEDP_CONTENT)
  const [loadedProgramSlug, setLoadedProgramSlug] = useState<string | null>(null)
  const [loadingProgramContent, setLoadingProgramContent] = useState(true)
  const [savingContent, setSavingContent] = useState(false)

  const buildFilterParams = useCallback(() => {
    const params = new URLSearchParams()
    params.set('program_slug', programSlug)
    if (selectedBatch !== 'All') params.set('batch', selectedBatch)
    if (search.trim()) params.set('search', search.trim())
    if (courseFilter !== 'All') params.set('course', courseFilter)
    if (statusFilter !== 'All') params.set('status', statusFilter)
    if (interviewStatusFilter !== 'All') params.set('interview_status', interviewStatusFilter)
    if (genderFilter !== 'All') params.set('gender', genderFilter)
    if (qualificationFilter !== 'All') params.set('qualification', qualificationFilter)
    return params
  }, [programSlug, selectedBatch, search, courseFilter, statusFilter, interviewStatusFilter, genderFilter, qualificationFilter])

  const loadConfigAndBatches = useCallback(async () => {
    setLoadingProgramContent(true)
    try {
      const [, batchRes] = await Promise.all([
        fetch(
          `/api/programs/config?program_slug=${encodeURIComponent(programSlug)}`,
          { cache: 'no-store' },
        ).then(async (r) => {
          const j = (await r.json().catch(() => ({}))) as {
            form_status: YndsedpFormStatus
            content: YndsedpProgramContent
            latest_batch: number
          }
          if (!r.ok) throw new Error(extractApiErrorMessage(j, 'Failed to load program configuration'))
          setFormStatus(j.form_status)
          setProgramContent(normalizeYndsedpContent(j.content))
          setLoadedProgramSlug(programSlug)
          return j
        }),
        adminJsonFetch<{ batches: ProgramBatchSummary[]; latest_batch: number }>(
          `/api/programs/batches?program_slug=${encodeURIComponent(programSlug)}`,
        ),
      ])
      setBatches(batchRes.batches)
      setLatestBatch(batchRes.latest_batch)
      setImportBatchNumber(batchRes.latest_batch + 1)
    } catch (err) {
      showToast({ title: 'Could not load program', message: err instanceof Error ? err.message : 'Failed to load program configuration.', variant: 'error' })
    } finally {
      setLoadingProgramContent(false)
    }
  }, [programSlug])

  const loadCourses = useCallback(async (batchVal: string) => {
    try {
      const res = await adminJsonFetch<{ courses: string[] }>(
        `/api/programs/courses?program_slug=${encodeURIComponent(programSlug)}&batch=${encodeURIComponent(batchVal)}`,
      )
      setCourses(res.courses)
      setCourseFilter((prev) => (prev !== 'All' && !res.courses.includes(prev) ? 'All' : prev))
    } catch {
      // Ignore transient course refresh errors
    }
  }, [programSlug])

  const loadApplications = useCallback(async () => {
    setLoadingApps(true)
    try {
      const params = buildFilterParams()
      params.set('page', String(page))
      params.set('limit', '25')
      const [listRes, statsRes] = await Promise.all([
        adminJsonFetch<{
          applications: ProgramApplication[]
          total: number
          total_pages: number
          latest_batch: number
        }>(`/api/programs/applications?${params.toString()}`),
        adminJsonFetch<ProgramStatsSummary>(`/api/programs/applications/stats?${params.toString()}`),
      ])
      setApplications(listRes.applications)
      setTotalRows(listRes.total)
      setTotalPages(listRes.total_pages)
      setLatestBatch(listRes.latest_batch)
      setStats(statsRes)
    } catch (err) {
      showToast({ title: 'Could not load applications', message: err instanceof Error ? err.message : 'Failed to load applications.', variant: 'error' })
    } finally {
      setLoadingApps(false)
    }
  }, [buildFilterParams, page])

  const loadInterviewers = useCallback(async () => {
    try {
      const res = await adminJsonFetch<{ accounts: ProgramInterviewer[] }>(
        '/api/interviewer-auth/accounts',
      )
      setInterviewers(res.accounts)
    } catch (err) {
      showToast({ title: 'Could not load interviewers', message: err instanceof Error ? err.message : 'Failed to load interviewer accounts.', variant: 'error' })
    }
  }, [])

  useEffect(() => {
    void loadConfigAndBatches()
    void loadInterviewers()
  }, [loadConfigAndBatches, loadInterviewers])

  useEffect(() => {
    void loadCourses(selectedBatch)
  }, [selectedBatch, loadCourses])

  useEffect(() => {
    void loadApplications()
  }, [loadApplications])

  function handleBatchChange(nextBatch: string) {
    setSelectedBatch(nextBatch)
    setPage(1)
    setSelectedIds([])
  }

  async function handleConfirmToggleForm() {
    const nextStatus: YndsedpFormStatus = formStatus === 'open' ? 'closed' : 'open'
    try {
      const res = await adminJsonFetch<{ form_status: YndsedpFormStatus }>(
        '/api/programs/config/status',
        {
          method: 'PATCH',
          body: JSON.stringify({ form_status: nextStatus, program_slug: programSlug }),
        },
      )
      setFormStatus(res.form_status)
      setProgramContent((current) => ({ ...current, formStatus: res.form_status }))
      setToggleModalOpen(false)
      invalidateYndsedpConfig(programSlug)
      clearPublicContentCache(true)
      showToast({ title: 'Form status updated', message: `Public registration form is now ${res.form_status.toUpperCase()}.`, variant: 'success' })
    } catch (err) {
      showToast({ title: 'Could not update form status', message: err instanceof Error ? err.message : 'Failed to toggle form status.', variant: 'error' })
    }
  }

  async function handleCreateBatch(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    try {
      const res = await adminJsonFetch<{ latest_batch: number }>('/api/programs/batch/create', {
        method: 'POST',
        body: JSON.stringify({
          program_slug: programSlug,
          deadline: newBatchDeadline || undefined,
          interview_date: newBatchInterviewDate || undefined,
        }),
      })
      setCreateBatchModalOpen(false)
      setNewBatchDeadline('')
      setNewBatchInterviewDate('')
      showToast({ title: 'Batch created', message: `Created Batch ${res.latest_batch}. New registrations will use Batch ${res.latest_batch}.`, variant: 'success' })
      await loadConfigAndBatches()
      handleBatchChange(String(res.latest_batch))
    } catch (err) {
      showToast({ title: 'Could not create batch', message: err instanceof Error ? err.message : 'Failed to create batch.', variant: 'error' })
    }
  }

  async function handleExportExcel() {
    try {
      const token = await getAdminAccessToken()
      const params = buildFilterParams()
      const res = await fetch(`/api/programs/applications/export?${params.toString()}`, {
        headers: { Authorization: `Bearer ${token}` },
      })
      if (!res.ok) throw new Error('Export failed')
      const blob = await res.blob()
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download =
        selectedBatch !== 'All'
          ? `YNDSEDP-Batch-${selectedBatch}-Merit-List.xlsx`
          : 'YNDSEDP-All-Batches-Merit-List.xlsx'
      a.click()
      URL.revokeObjectURL(url)
    } catch (err) {
      showToast({ title: 'Export failed', message: err instanceof Error ? err.message : 'Failed to export Merit List.', variant: 'error' })
    }
  }

  async function handleBulkStatus(nextStatus: string) {
    if (selectedIds.length === 0) return
    try {
      await adminJsonFetch('/api/programs/applications/bulk-status', {
        method: 'PATCH',
        body: JSON.stringify({ ids: selectedIds, status: nextStatus }),
      })
      showToast({ title: 'Applicants updated', message: `Updated ${selectedIds.length} applicant(s) to ${nextStatus}.`, variant: 'success' })
      setSelectedIds([])
      await loadApplications()
    } catch (err) {
      showToast({ title: 'Bulk update failed', message: err instanceof Error ? err.message : 'Bulk status update failed.', variant: 'error' })
    }
  }

  async function handleBulkDelete() {
    if (selectedIds.length === 0) return

    const confirmed = await confirmAction({
      title: `Delete ${selectedIds.length} selected ${selectedIds.length === 1 ? 'applicant' : 'applicants'}?`,
      lead: 'Applicant records and their uploaded documents will be removed.',
      body: 'This action cannot be undone.',
      confirmLabel: 'Delete applicants',
    })

    if (!confirmed) return

    try {
      await adminJsonFetch('/api/programs/applications/bulk-delete', {
        method: 'POST',
        body: JSON.stringify({ ids: selectedIds }),
      })
      showToast({ title: 'Applicants deleted', message: `Deleted ${selectedIds.length} applicant(s).`, variant: 'success' })
      setSelectedIds([])
      await Promise.all([loadApplications(), loadConfigAndBatches()])
    } catch (err) {
      showToast({ title: 'Bulk delete failed', message: err instanceof Error ? err.message : 'Bulk delete failed.', variant: 'error' })
    }
  }

  async function handleDeleteApplication(app: ProgramApplication) {
    const confirmed = await confirmAction({
      title: `Delete ${app.registration_id}?`,
      lead: `${app.full_name}'s application and uploaded documents will be removed.`,
      body: 'This action cannot be undone.',
      confirmLabel: 'Delete applicant',
    })

    if (!confirmed) return

    try {
      await adminJsonFetch(`/api/programs/applications/${app.id}`, { method: 'DELETE' })
      setSelectedIds((current) => current.filter((id) => id !== app.id))
      showToast({
        title: 'Applicant deleted',
        message: `Deleted ${app.registration_id}.`,
        variant: 'success',
      })
      await Promise.all([loadApplications(), loadConfigAndBatches()])
    } catch (err) {
      showToast({
        title: 'Delete failed',
        message: err instanceof Error ? err.message : 'Failed to delete applicant.',
        variant: 'error',
      })
    }
  }

  async function handleDuplicate(id: number) {
    try {
      const res = await adminJsonFetch<{ application: ProgramApplication }>(
        `/api/programs/applications/${id}/duplicate`,
        {
          method: 'POST',
          body: JSON.stringify({ target_batch: latestBatch }),
        },
      )
      showToast({ title: 'Applicant duplicated', message: `Duplicated to Batch ${res.application.batch_number} as ${res.application.registration_id}.`, variant: 'success' })
      await Promise.all([loadApplications(), loadConfigAndBatches()])
    } catch (err) {
      showToast({ title: 'Could not duplicate applicant', message: err instanceof Error ? err.message : 'Failed to duplicate applicant.', variant: 'error' })
    }
  }

  async function handlePreviewDomicile(id: number) {
    try {
      const res = await adminJsonFetch<{ url: string }>(`/api/programs/applications/${id}/domicile`)
      window.open(res.url, '_blank', 'noopener,noreferrer')
    } catch (err) {
      showToast({ title: 'Document unavailable', message: err instanceof Error ? err.message : 'No domicile document available.', variant: 'error' })
    }
  }

  async function handleSaveEdit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!editingApp) return
    try {
      await adminJsonFetch(`/api/programs/applications/${editingApp.id}`, {
        method: 'PATCH',
        body: JSON.stringify({
          full_name: editingApp.full_name,
          father_name: editingApp.father_name,
          cnic: editingApp.cnic,
          whatsapp: editingApp.whatsapp,
          email: editingApp.email,
          gender: editingApp.gender,
          qualification: editingApp.qualification,
          course_applied: editingApp.course_applied,
          status: editingApp.status,
          batch_number: editingApp.batch_number,
        }),
      })
      setEditingApp(null)
      showToast({ title: 'Applicant updated', message: 'Applicant record updated.', variant: 'success' })
      await Promise.all([loadApplications(), loadConfigAndBatches()])
    } catch (err) {
      showToast({ title: 'Could not update applicant', message: err instanceof Error ? err.message : 'Failed to update applicant.', variant: 'error' })
    }
  }

  async function handleBatchImport() {
    try {
      const parsed = JSON.parse(importText) as Array<Record<string, unknown>>
      if (!Array.isArray(parsed) || parsed.length === 0) {
        throw new Error('Paste a non-empty JSON array of applicants.')
      }
      const res = await adminJsonFetch<{ imported: number; skipped: number; errors: string[] }>(
        '/api/programs/batch/import',
        {
          method: 'POST',
          body: JSON.stringify({
            program_slug: programSlug,
            program_title: programTitle || programContent.title,
            batch_number: importBatchNumber,
            rows: parsed,
          }),
        },
      )
      setImportModalOpen(false)
      setImportText('')
      showToast({ title: 'Import complete', message: `Imported ${res.imported} row(s), skipped ${res.skipped} duplicate(s).`, variant: 'success' })
      await Promise.all([loadConfigAndBatches(), loadApplications()])
    } catch (err) {
      showToast({ title: 'Import failed', message: err instanceof Error ? err.message : 'Batch import failed.', variant: 'error' })
    }
  }

  async function handleCreateInterviewer(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    try {
      await adminJsonFetch('/api/interviewer-auth/accounts', {
        method: 'POST',
        body: JSON.stringify({
          full_name: newIntName,
          email: newIntEmail,
          role_title: newIntRole,
          password: newIntPassword,
        }),
      })
      setNewIntName('')
      setNewIntEmail('')
      setNewIntPassword('')
      setShowNewIntPassword(false)
      showToast({ title: 'Interviewer created', message: 'Interviewer account created (temporary password active).', variant: 'success' })
      await loadInterviewers()
    } catch (err) {
      showToast({ title: 'Could not create interviewer', message: err instanceof Error ? err.message : 'Failed to create interviewer.', variant: 'error' })
    }
  }

  async function handleToggleInterviewerActive(account: ProgramInterviewer) {
    try {
      await adminJsonFetch(`/api/interviewer-auth/accounts/${account.id}`, {
        method: 'PATCH',
        body: JSON.stringify({ active: !account.active }),
      })
      await loadInterviewers()
    } catch (err) {
      showToast({ title: 'Could not update interviewer', message: err instanceof Error ? err.message : 'Failed to update interviewer status.', variant: 'error' })
    }
  }

  function openResetInterviewerPassword(account: ProgramInterviewer) {
    setResetPasswordAccount(account)
    setResetPassword('')
    setShowResetPassword(false)
  }

  async function handleResetInterviewerPassword(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!resetPasswordAccount || resetPassword.length < 8) return
    setResettingPassword(true)
    try {
      await adminJsonFetch(`/api/interviewer-auth/accounts/${resetPasswordAccount.id}/reset-password`, {
        method: 'POST',
        body: JSON.stringify({ password: resetPassword }),
      })
      showToast({ title: 'Password reset', message: `Password reset for ${resetPasswordAccount.full_name}.`, variant: 'success' })
      setResetPasswordAccount(null)
      setResetPassword('')
      await loadInterviewers()
    } catch (err) {
      showToast({ title: 'Password reset failed', message: err instanceof Error ? err.message : 'Password reset failed.', variant: 'error' })
    } finally {
      setResettingPassword(false)
    }
  }

  async function handleSaveContent() {
    if (loadedProgramSlug !== programSlug) return
    const prepared = prepareProgramContent({ ...programContent, formStatus })
    const validationError = validateProgramContent(prepared)
    if (validationError) {
      showToast({ title: 'Review program content', message: validationError, variant: 'error' })
      return
    }

    setSavingContent(true)
    try {
      const res = await adminJsonFetch<{ content: YndsedpProgramContent }>(
        `/api/programs/content?program_slug=${encodeURIComponent(programSlug)}`,
        {
          method: 'PUT',
          body: JSON.stringify(prepared),
        },
      )
      const savedContent = normalizeYndsedpContent(res.content)
      setProgramContent(savedContent)
      setFormStatus(savedContent.formStatus ?? formStatus)
      invalidateYndsedpConfig(programSlug)
      clearPublicContentCache(true)
      showToast({ title: 'Changes saved', message: 'YNDSEDP program content and closed notice updated.', variant: 'success' })
    } catch (err) {
      showToast({ title: 'Could not save program content', message: err instanceof Error ? err.message : 'Failed to save program content.', variant: 'error' })
    } finally {
      setSavingContent(false)
    }
  }

  const programContentReady = loadedProgramSlug === programSlug

  return (
    <main className={embedded ? 'ops-section-page' : 'ops-main ops-section-page'}>
      <header className="ops-section-head">
        <div>
          <span className="ops-kicker">
            <Users size={14} /> Training Program Operations
          </span>
          <h1>{programTitle || programContent.title || 'Program Applicants & Batches'}</h1>
          <p>
            Manage cohorts, Batch {latestBatch}+ admissions, merit exports, and interview team accounts.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setToggleModalOpen(true)}
            className={`ops-button ${formStatus === 'open' ? 'ops-button--primary' : 'ops-button--ghost'}`}
          >
            {formStatus === 'open' ? 'Form: OPEN (Accepting)' : 'Form: CLOSED (Hidden)'}
          </button>
          <a
            href="/interview-desk"
            target="_blank"
            rel="noopener noreferrer"
            className="ops-button ops-button--ghost"
          >
            Interview Desk <ExternalLink size={14} />
          </a>
        </div>
      </header>

      {/* Tabs */}
      <div className="mb-5 flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => setTab('applicants')}
          className={`ops-button ${tab === 'applicants' ? 'ops-button--primary' : 'ops-button--ghost'}`}
        >
          <Users size={15} /> Applicants & Batches
        </button>
        <button
          type="button"
          onClick={() => setTab('interviewers')}
          className={`ops-button ${tab === 'interviewers' ? 'ops-button--primary' : 'ops-button--ghost'}`}
        >
          <KeyRound size={15} /> Interview Team ({interviewers.length})
        </button>
        <button
          type="button"
          onClick={() => setTab('content')}
          className={`ops-button ${tab === 'content' ? 'ops-button--primary' : 'ops-button--ghost'}`}
        >
          <Settings2 size={15} /> Courses & Closed Notice
        </button>
      </div>

      {tab === 'applicants' ? (
        <div className="space-y-4">
          {/* Batch Toolbar + Overview Toggle */}
          <section className="ops-panel p-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-2">
                <select
                  aria-label="Select batch"
                  value={selectedBatch}
                  onChange={(e) => handleBatchChange(e.target.value)}
                  className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-medium"
                >
                  <option value="All">
                    All batches ({batches.reduce((sum, b) => sum + b.count, 0)} applicants)
                  </option>
                  {batches.map((b) => (
                    <option key={b.batch_number} value={String(b.batch_number)}>
                      Batch {b.batch_number} ({b.count} applicants)
                    </option>
                  ))}
                </select>

                <button
                  type="button"
                  onClick={() => setShowOverview((v) => !v)}
                  className="ops-button ops-button--ghost"
                >
                  <BarChart3 size={15} />
                  {showOverview ? 'Hide overview' : `Show overview (${stats?.total ?? totalRows})`}
                </button>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => setCreateBatchModalOpen(true)}
                  className="ops-button ops-button--ghost"
                >
                  <Plus size={15} /> Create Batch {latestBatch + 1}
                </button>
                <button type="button" onClick={() => setImportModalOpen(true)} className="ops-button ops-button--ghost">
                  <Upload size={15} /> Import Batch
                </button>
                <button type="button" onClick={() => void handleExportExcel()} className="ops-button ops-button--primary">
                  <FileSpreadsheet size={15} /> Export Merit List (.xlsx)
                </button>
              </div>
            </div>

            {showOverview && stats ? (
              <div className="mt-4 grid gap-3 border-t border-slate-200 pt-4 sm:grid-cols-2 lg:grid-cols-5">
                <div className="rounded-xl border border-slate-200 bg-slate-50 p-3">
                  <div className="text-xs text-slate-500">Total Filtered</div>
                  <div className="text-2xl font-bold text-slate-900">{stats.total}</div>
                  <div className="text-xs text-slate-600">
                    Male: {stats.male_count} • Female: {stats.female_count}
                  </div>
                </div>
                <div className="rounded-xl border border-slate-200 bg-slate-50 p-3">
                  <div className="text-xs text-slate-500">Shortlisted / Selected</div>
                  <div className="text-2xl font-bold text-emerald-700">
                    {stats.shortlisted} / {stats.selected}
                  </div>
                  <div className="text-xs text-slate-600">
                    Waitlist: {stats.waitlist} • Rejected: {stats.rejected}
                  </div>
                </div>
                <div className="rounded-xl border border-slate-200 bg-slate-50 p-3">
                  <div className="text-xs text-slate-500">Interview Progress</div>
                  <div className="text-2xl font-bold text-slate-900">{stats.interviewed}</div>
                  <div className="text-xs text-slate-600">Pending: {stats.pending_interview}</div>
                </div>
                {stats.by_course.map((c) => {
                  const pct = stats.total > 0 ? Math.round((c.count / stats.total) * 100) : 0
                  return (
                    <div key={c.course} className="rounded-xl border border-slate-200 bg-slate-50 p-3">
                      <div className="truncate text-xs text-slate-500" title={c.course}>
                        {c.course}
                      </div>
                      <div className="text-2xl font-bold text-slate-900">{c.count}</div>
                      <div className="text-xs text-slate-600">{pct}% of filtered</div>
                    </div>
                  )
                })}
              </div>
            ) : null}
          </section>

          {/* Search & Filters */}
          <section className="ops-panel p-4">
            <div className="grid gap-3 md:grid-cols-6">
              <div className="relative md:col-span-2">
                <Search size={15} className="absolute top-3 left-3 text-slate-400" />
                <input
                  type="text"
                  value={search}
                  onChange={(e) => {
                    setSearch(e.target.value)
                    setPage(1)
                  }}
                  placeholder="Search ID, name, CNIC, WhatsApp..."
                  className="w-full rounded-lg border border-slate-300 py-2 pr-3 pl-9 text-sm"
                />
              </div>
              <select
                value={courseFilter}
                onChange={(e) => {
                  setCourseFilter(e.target.value)
                  setPage(1)
                }}
                className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
              >
                <option value="All">All Courses</option>
                {courses.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
              <select
                value={statusFilter}
                onChange={(e) => {
                  setStatusFilter(e.target.value)
                  setPage(1)
                }}
                className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
              >
                <option value="All">All Statuses</option>
                {YNDSEDP_STATUSES.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
              <select
                value={interviewStatusFilter}
                onChange={(e) => {
                  setInterviewStatusFilter(e.target.value)
                  setPage(1)
                }}
                className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
              >
                <option value="All">All Interview States</option>
                {YNDSEDP_INTERVIEW_STATUSES.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
              <div className="flex gap-2">
                <select
                  value={genderFilter}
                  onChange={(e) => {
                    setGenderFilter(e.target.value)
                    setPage(1)
                  }}
                  className="w-1/2 rounded-lg border border-slate-300 bg-white px-2 py-2 text-sm"
                >
                  <option value="All">Gender</option>
                  {YNDSEDP_GENDERS.map((g) => (
                    <option key={g} value={g}>
                      {g}
                    </option>
                  ))}
                </select>
                <select
                  value={qualificationFilter}
                  onChange={(e) => {
                    setQualificationFilter(e.target.value)
                    setPage(1)
                  }}
                  className="w-1/2 rounded-lg border border-slate-300 bg-white px-2 py-2 text-sm"
                >
                  <option value="All">Qual.</option>
                  {YNDSEDP_QUALIFICATIONS.map((q) => (
                    <option key={q} value={q}>
                      {q}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {selectedIds.length > 0 ? (
              <div className="mt-3 flex flex-wrap items-center gap-2 rounded-lg bg-emerald-50 px-3 py-2 text-sm">
                <strong>{selectedIds.length} selected</strong>
                {YNDSEDP_STATUSES.map((s) => (
                  <button
                    key={s}
                    type="button"
                    onClick={() => void handleBulkStatus(s)}
                    className="rounded-md border border-emerald-300 bg-white px-2.5 py-1 text-xs font-medium text-emerald-800 hover:bg-emerald-100"
                  >
                    Mark {s}
                  </button>
                ))}
                <button
                  type="button"
                  onClick={() => void handleBulkDelete()}
                  className="ml-auto inline-flex items-center gap-1 rounded-md bg-rose-600 px-3 py-1 text-xs font-semibold text-white hover:bg-rose-700"
                >
                  <Trash2 size={13} /> Delete Selected
                </button>
              </div>
            ) : null}
          </section>

          {/* Applicants Table */}
          <section className="ops-panel overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-200 bg-slate-50 text-xs uppercase text-slate-600">
                <tr>
                  <th className="p-3">
                    <input
                      type="checkbox"
                      checked={applications.length > 0 && selectedIds.length === applications.length}
                      onChange={(e) =>
                        setSelectedIds(e.target.checked ? applications.map((a) => a.id) : [])
                      }
                    />
                  </th>
                  <th className="p-3">Reg ID</th>
                  <th className="p-3">Applicant</th>
                  <th className="p-3">Course & Batch</th>
                  <th className="p-3">Contact</th>
                  <th className="p-3">Status</th>
                  <th className="p-3">Interview</th>
                  <th className="p-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {loadingApps ? (
                  <tr>
                    <td colSpan={8} className="p-6 text-center text-slate-500">
                      Loading applicants...
                    </td>
                  </tr>
                ) : applications.length === 0 ? (
                  <tr>
                    <td colSpan={8} className="p-6 text-center text-slate-500">
                      No matching applicants found.
                    </td>
                  </tr>
                ) : (
                  applications.map((app) => (
                    <tr key={app.id} className="hover:bg-slate-50">
                      <td className="p-3">
                        <input
                          type="checkbox"
                          checked={selectedIds.includes(app.id)}
                          onChange={(e) =>
                            setSelectedIds((prev) =>
                              e.target.checked ? [...prev, app.id] : prev.filter((x) => x !== app.id),
                            )
                          }
                        />
                      </td>
                      <td className="p-3 font-mono text-xs font-semibold text-slate-900">
                        {app.registration_id}
                      </td>
                      <td className="p-3">
                        <div className="font-semibold text-slate-900">{app.full_name}</div>
                        <div className="text-xs text-slate-500">
                          S/O {app.father_name} • {app.gender || '-'}
                        </div>
                      </td>
                      <td className="p-3">
                        <div className="text-slate-800">{app.course_applied}</div>
                        <div className="text-xs text-slate-500">Batch {app.batch_number}</div>
                      </td>
                      <td className="p-3 text-xs text-slate-700">
                        <div>{app.whatsapp || '-'}</div>
                        <div className="text-slate-500">{app.cnic || app.email || '-'}</div>
                      </td>
                      <td className="p-3">
                        <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-semibold text-slate-800">
                          {app.status}
                        </span>
                      </td>
                      <td className="p-3 text-xs">
                        <div>{app.interview_status}</div>
                        {app.interview_score !== null ? (
                          <div className="font-semibold text-emerald-700">
                            Score: {app.interview_score}/30
                          </div>
                        ) : null}
                      </td>
                      <td className="p-3">
                        <div className="flex justify-end gap-1.5">
                          <button type="button" title="Change course" aria-label={`Change course for ${app.full_name}`}
                            onClick={() => setCourseApplicant(app)}
                            className="rounded-md border border-slate-200 p-1.5 hover:bg-slate-100">
                            <BookOpen size={14} />
                          </button>
                          <button
                            type="button"
                            title="Edit applicant"
                            onClick={() => setEditingApp({ ...app })}
                            className="rounded-md border border-slate-200 p-1.5 hover:bg-slate-100"
                          >
                            <Pencil size={14} />
                          </button>
                          <button
                            type="button"
                            title={`Duplicate to Batch ${latestBatch}`}
                            onClick={() => void handleDuplicate(app.id)}
                            className="rounded-md border border-slate-200 p-1.5 hover:bg-slate-100"
                          >
                            <CopyPlus size={14} />
                          </button>
                          <button
                            type="button"
                            title="Delete applicant"
                            aria-label={`Delete applicant ${app.registration_id}`}
                            onClick={() => void handleDeleteApplication(app)}
                            className="rounded-md border border-rose-200 p-1.5 text-rose-600 hover:bg-rose-50"
                          >
                            <Trash2 size={14} />
                          </button>
                          {app.domicile_url ? (
                            <button
                              type="button"
                              title="Preview domicile"
                              onClick={() => void handlePreviewDomicile(app.id)}
                              className="rounded-md border border-slate-200 p-1.5 hover:bg-slate-100"
                            >
                              <Eye size={14} />
                            </button>
                          ) : null}
                          {app.whatsapp && app.whatsapp.replace(/\D/g, '').length >= 10 ? (
                            <a
                              title="WhatsApp applicant"
                              href={`https://wa.me/${app.whatsapp.replace(/\D/g, '').replace(/^0/, '92')}`}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="rounded-md border border-slate-200 p-1.5 text-emerald-700 hover:bg-emerald-50"
                            >
                              <MessageCircle size={14} />
                            </a>
                          ) : null}
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>

            <div className="flex items-center justify-between border-t border-slate-200 px-4 py-3 text-sm text-slate-600">
              <span>
                Showing page {page} of {totalPages} ({totalRows} total)
              </span>
              <div className="flex gap-2">
                <button
                  type="button"
                  disabled={page <= 1}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  className="ops-button ops-button--ghost disabled:opacity-50"
                >
                  Previous
                </button>
                <button
                  type="button"
                  disabled={page >= totalPages}
                  onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                  className="ops-button ops-button--ghost disabled:opacity-50"
                >
                  Next
                </button>
              </div>
            </div>
          </section>
        </div>
      ) : null}

      {tab === 'interviewers' ? (
        <div className="grid gap-6 lg:grid-cols-3">
          <form onSubmit={handleCreateInterviewer} className="ops-panel space-y-4 p-5">
            <h2 className="flex items-center gap-2 text-lg font-bold">
              <UserPlus size={18} /> Add Interviewer Account
            </h2>
            <div>
              <label className="mb-1 block text-xs font-semibold">Full Name</label>
              <input
                type="text"
                required
                value={newIntName}
                onChange={(e) => setNewIntName(e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold">Email</label>
              <input
                type="email"
                required
                value={newIntEmail}
                onChange={(e) => setNewIntEmail(e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold">Role Title</label>
              <input
                type="text"
                required
                value={newIntRole}
                onChange={(e) => setNewIntRole(e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold" htmlFor="new-interviewer-password">
                Temporary Password (min 8 chars)
              </label>
              <div className="relative">
                <input
                  id="new-interviewer-password"
                  type={showNewIntPassword ? 'text' : 'password'}
                  required
                  minLength={8}
                  autoComplete="new-password"
                  value={newIntPassword}
                  onChange={(e) => setNewIntPassword(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 pr-11 text-sm"
                />
                <button
                  type="button"
                  onClick={() => setShowNewIntPassword((visible) => !visible)}
                  aria-label={showNewIntPassword ? 'Hide temporary password' : 'Show temporary password'}
                  aria-pressed={showNewIntPassword}
                  className="absolute inset-y-0 right-0 grid w-10 place-items-center rounded-r-lg text-slate-500 transition-colors hover:text-slate-800"
                >
                  {showNewIntPassword ? (
                    <EyeOff size={16} aria-hidden="true" />
                  ) : (
                    <Eye size={16} aria-hidden="true" />
                  )}
                </button>
              </div>
            </div>
            <button type="submit" className="ops-button ops-button--primary w-full justify-center">
              Create Interviewer
            </button>
          </form>

          <section className="ops-panel overflow-x-auto lg:col-span-2">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-200 bg-slate-50 text-xs uppercase text-slate-600">
                <tr>
                  <th className="p-3">Interviewer</th>
                  <th className="p-3">Role</th>
                  <th className="p-3">Status</th>
                  <th className="p-3">Last Login</th>
                  <th className="p-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {interviewers.map((acc) => (
                  <tr key={acc.id}>
                    <td className="p-3">
                      <div className="font-semibold">{acc.full_name}</div>
                      <div className="text-xs text-slate-500">{acc.email}</div>
                    </td>
                    <td className="p-3 text-xs">{acc.role_title}</td>
                    <td className="p-3">
                      <span
                        className={`rounded-full px-2 py-0.5 text-xs font-semibold ${
                          acc.active ? 'bg-emerald-100 text-emerald-800' : 'bg-rose-100 text-rose-800'
                        }`}
                      >
                        {acc.active ? 'Active' : 'Disabled'}
                      </span>
                      {acc.must_change_password ? (
                        <div className="mt-0.5 text-[11px] text-amber-700">Temp password</div>
                      ) : null}
                    </td>
                    <td className="p-3 text-xs text-slate-500">
                      {acc.last_login_at ? acc.last_login_at.slice(0, 16).replace('T', ' ') : 'Never'}
                    </td>
                    <td className="p-3">
                      <div className="flex justify-end gap-2">
                        <button
                          type="button"
                          onClick={() => void handleToggleInterviewerActive(acc)}
                          className="rounded-md border border-slate-200 px-2.5 py-1 text-xs"
                        >
                          {acc.active ? 'Disable' : 'Enable'}
                        </button>
                        <button
                          type="button"
                          onClick={() => openResetInterviewerPassword(acc)}
                          className="rounded-md border border-slate-200 px-2.5 py-1 text-xs"
                        >
                          <RefreshCw size={12} className="mr-1 inline" />
                          Reset Pass
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </section>
        </div>
      ) : null}

      {tab === 'content' ? (
        <section className="ops-panel space-y-4 p-5">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <h2 className="text-lg font-bold">Program Content, Courses & Closed Notice</h2>
              <p className="text-xs text-slate-500">
                Edit the dedicated YNDSEDP record used by this Applications workspace
                ({programContent.courses.length} active course
                {programContent.courses.length === 1 ? '' : 's'}).
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => void handleSaveContent()}
                disabled={savingContent || !programContentReady}
                className="ops-button ops-button--primary disabled:opacity-60"
              >
                <CheckCircle2 size={15} /> {savingContent ? 'Saving…' : 'Save Program Content'}
              </button>
            </div>
          </div>

          {programContentReady ? (
            <ProgramContentEditor value={programContent} onChange={setProgramContent} />
          ) : (
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 text-sm text-slate-600" role="status">
              <p>
                {loadingProgramContent
                  ? 'Loading saved program content…'
                  : 'Saved program content could not be loaded. Load it before making changes.'}
              </p>
              {!loadingProgramContent ? (
                <button
                  type="button"
                  onClick={() => void loadConfigAndBatches()}
                  className="ops-button ops-button--secondary mt-3"
                >
                  Retry loading
                </button>
              ) : null}
            </div>
          )}

          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-200 pt-4">
            <p className="text-xs text-slate-500">
              Saving publishes these courses and the closed notice to the public YNDSEDP program.
            </p>
            <button
              type="button"
              onClick={() => void handleSaveContent()}
              disabled={savingContent || !programContentReady}
              className="ops-button ops-button--primary disabled:opacity-60"
            >
              <CheckCircle2 size={15} /> {savingContent ? 'Saving…' : 'Save Changes'}
            </button>
          </div>
        </section>
      ) : null}

      {/* Create Batch Modal */}
      {createBatchModalOpen ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <form
            onSubmit={handleCreateBatch}
            className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl"
          >
            <h3 className="text-lg font-bold">Create Batch {latestBatch + 1}</h3>
            <p className="mt-1 text-xs text-slate-600">
              Select the registration deadline. The interview date is automatically set to the next day after the deadline.
            </p>
            <div className="mt-4 space-y-3">
              <div>
                <label className="mb-1 block text-xs font-semibold">Registration Deadline</label>
                <input
                  type="date"
                  required
                  value={newBatchDeadline}
                  onChange={(e) => {
                    const dl = e.target.value
                    setNewBatchDeadline(dl)
                    if (dl) {
                      const d = new Date(`${dl}T00:00:00Z`)
                      if (!Number.isNaN(d.getTime())) {
                        d.setUTCDate(d.getUTCDate() + 1)
                        setNewBatchInterviewDate(d.toISOString().slice(0, 10))
                      }
                    }
                  }}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold">
                  Auto-Calculated Interview Date
                </label>
                <input
                  type="date"
                  required
                  value={newBatchInterviewDate}
                  onChange={(e) => setNewBatchInterviewDate(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
            </div>
            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setCreateBatchModalOpen(false)}
                className="ops-button ops-button--ghost"
              >
                Cancel
              </button>
              <button type="submit" className="ops-button ops-button--primary">
                Create Batch {latestBatch + 1}
              </button>
            </div>
          </form>
        </div>
      ) : null}

      {/* Form Toggle Confirmation Modal */}
      {toggleModalOpen ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl">
            <h3 className="flex items-center gap-2 text-lg font-bold">
              <ShieldAlert className="text-amber-600" size={20} />
              Confirm Registration Form Status
            </h3>
            <p className="mt-2 text-sm text-slate-600">
              Switch public YNDSEDP registration from{' '}
              <strong>{formStatus.toUpperCase()}</strong> to{' '}
              <strong>{formStatus === 'open' ? 'CLOSED (Form Hidden)' : 'OPEN (Accepting Applications)'}</strong>?
            </p>
            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setToggleModalOpen(false)}
                className="ops-button ops-button--ghost"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => void handleConfirmToggleForm()}
                className="ops-button ops-button--primary"
              >
                Confirm Switch
              </button>
            </div>
          </div>
        </div>
      ) : null}

      {/* Edit Applicant Modal */}
      {editingApp ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <form
            onSubmit={handleSaveEdit}
            className="max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-2xl bg-white p-6 shadow-xl"
          >
            <h3 className="text-lg font-bold">Edit {editingApp.registration_id}</h3>
            <div className="mt-4 grid gap-3 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-semibold">Full Name</label>
                <input
                  type="text"
                  required
                  value={editingApp.full_name}
                  onChange={(e) => setEditingApp({ ...editingApp, full_name: e.target.value })}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold">Father Name</label>
                <input
                  type="text"
                  required
                  value={editingApp.father_name}
                  onChange={(e) => setEditingApp({ ...editingApp, father_name: e.target.value })}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold">Course</label>
                <input
                  type="text"
                  required
                  value={editingApp.course_applied}
                  onChange={(e) => setEditingApp({ ...editingApp, course_applied: e.target.value })}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold">Status</label>
                <select
                  value={editingApp.status}
                  onChange={(e) => setEditingApp({ ...editingApp, status: e.target.value })}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                >
                  {YNDSEDP_STATUSES.map((s) => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold">WhatsApp</label>
                <input
                  type="text"
                  value={editingApp.whatsapp || ''}
                  onChange={(e) => setEditingApp({ ...editingApp, whatsapp: e.target.value })}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold">Batch Number</label>
                <input
                  type="number"
                  min={1}
                  value={editingApp.batch_number}
                  onChange={(e) =>
                    setEditingApp({ ...editingApp, batch_number: Number(e.target.value) || 1 })
                  }
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
            </div>
            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setEditingApp(null)}
                className="ops-button ops-button--ghost"
              >
                Cancel
              </button>
              <button type="submit" className="ops-button ops-button--primary">
                Save Changes
              </button>
            </div>
          </form>
        </div>
      ) : null}

      {resetPasswordAccount ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/55 p-4 backdrop-blur-sm">
          <form
            onSubmit={handleResetInterviewerPassword}
            className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl"
          >
            <div className="mb-5 flex items-start gap-3">
              <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-teal-50 text-teal-700">
                <KeyRound size={20} aria-hidden="true" />
              </span>
              <div>
                <h3 className="text-lg font-bold text-slate-950">Reset temporary password</h3>
                <p className="mt-1 text-sm text-slate-600">
                  {resetPasswordAccount.full_name} must change this password after signing in.
                </p>
              </div>
            </div>
            <label className="mb-1.5 block text-sm font-semibold" htmlFor="reset-interviewer-password">
              New temporary password
            </label>
            <div className="relative">
              <input
                id="reset-interviewer-password"
                type={showResetPassword ? 'text' : 'password'}
                minLength={8}
                required
                autoComplete="new-password"
                value={resetPassword}
                onChange={(event) => setResetPassword(event.target.value)}
                className="w-full rounded-xl border border-slate-300 px-3 py-2.5 pr-11 text-sm outline-none focus:border-teal-600 focus:ring-2 focus:ring-teal-100"
              />
              <button
                type="button"
                onClick={() => setShowResetPassword((visible) => !visible)}
                className="absolute inset-y-0 right-0 grid w-11 place-items-center text-slate-500"
                aria-label={showResetPassword ? 'Hide password' : 'Show password'}
              >
                {showResetPassword ? <EyeOff size={17} /> : <Eye size={17} />}
              </button>
            </div>
            <p className="mt-2 text-xs text-slate-500">Use at least 8 characters.</p>
            <div className="mt-6 flex justify-end gap-2">
              <button
                type="button"
                className="ops-button ops-button--ghost"
                onClick={() => setResetPasswordAccount(null)}
                disabled={resettingPassword}
              >
                Cancel
              </button>
              <button
                type="submit"
                className="ops-button ops-button--primary"
                disabled={resettingPassword || resetPassword.length < 8}
              >
                {resettingPassword ? 'Resetting…' : 'Reset password'}
              </button>
            </div>
          </form>
        </div>
      ) : null}

      {/* Import Batch Modal */}
      {importModalOpen ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <div className="w-full max-w-xl rounded-2xl bg-white p-6 shadow-xl">
            <h3 className="text-lg font-bold">Import Batch Applicants (JSON Array)</h3>
            <div className="mt-3">
              <label className="mb-1 block text-xs font-semibold">Target Batch Number</label>
              <input
                type="number"
                min={1}
                value={importBatchNumber}
                onChange={(e) => setImportBatchNumber(Number(e.target.value) || 1)}
                className="w-32 rounded-lg border border-slate-300 px-3 py-1.5 text-sm"
              />
            </div>
            <textarea
              rows={8}
              value={importText}
              onChange={(e) => setImportText(e.target.value)}
              placeholder='[{"full_name":"Ali Khan","father_name":"Umer Khan","course_applied":"Information Communication Technology","whatsapp":"03451234567"}]'
              className="mt-3 w-full rounded-lg border border-slate-300 p-3 font-mono text-xs"
            />
            <div className="mt-4 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setImportModalOpen(false)}
                className="ops-button ops-button--ghost"
              >
                Cancel
              </button>
              <button type="button" onClick={() => void handleBatchImport()} className="ops-button ops-button--primary">
                <Download size={14} /> Import Rows
              </button>
            </div>
          </div>
        </div>
      ) : null}

      <ChangeCourseDialog applicant={courseApplicant} onClose={() => setCourseApplicant(null)}
        onSaved={() => { void loadApplications(); void loadConfigAndBatches() }} />
      {confirmDialog}

    </main>
  )
}
