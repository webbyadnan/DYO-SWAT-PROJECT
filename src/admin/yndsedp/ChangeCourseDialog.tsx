import { useEffect, useState, type FormEvent } from 'react'
import ModalDialog from '../../components/ui/ModalDialog'
import { showToast } from '../../components/ui/toast'
import { getAdminAccessToken } from '../../lib/adminSession'
import { DEFAULT_YNDSEDP_CONTENT, type ProgramApplication } from '../../../shared/yndsedp'

export default function ChangeCourseDialog({ applicant, onClose, onSaved }: {
  applicant: ProgramApplication | null
  onClose: () => void
  onSaved: (application: ProgramApplication) => void
}) {
  const [course, setCourse] = useState('')
  const [courses, setCourses] = useState<string[]>([])
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    if (!applicant) return
    setCourse(applicant.course_applied)
    setError('')
    setCourses(DEFAULT_YNDSEDP_CONTENT.courses.map((item) => item.title))
    let active = true
    void getAdminAccessToken().then(async (token) => {
      if (!token) return
      const response = await fetch('/api/programs/courses', { headers: { Authorization: `Bearer ${token}` } })
      if (!response.ok) return
      const data: unknown = await response.json()
      if (active && typeof data === 'object' && data !== null && 'courses' in data && Array.isArray(data.courses)) {
        const names = data.courses.filter((value: unknown): value is string => typeof value === 'string')
        setCourses((previous) => [...new Set([...previous, ...names])])
      }
    }).catch(() => undefined)
    return () => { active = false }
  }, [applicant])

  async function save(event: FormEvent) {
    event.preventDefault()
    if (!applicant || course.trim().length < 2) return
    setSaving(true)
    setError('')
    try {
      const token = await getAdminAccessToken()
      if (!token) throw new Error('Please sign in again.')
      const response = await fetch(`/api/programs/applications/${applicant.id}`, {
        method: 'PATCH', headers: { Authorization: `Bearer ${token}`, 'content-type': 'application/json' },
        body: JSON.stringify({ course_applied: course.trim() }),
      })
      const data = await response.json() as { application?: ProgramApplication; error?: string }
      if (!response.ok || !data.application) throw new Error(data.error || 'Could not change the course.')
      onSaved(data.application)
      showToast({ title: 'Course updated', message: applicant.registration_id, variant: 'success' })
      onClose()
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Could not change the course.')
    } finally { setSaving(false) }
  }

  return <ModalDialog open={Boolean(applicant)} onClose={onClose} eyebrow="Applicant action" title="Change course"
    titleId="change-course-title" lead={applicant ? `${applicant.full_name} · ${applicant.registration_id}` : undefined}>
    <form onSubmit={(event) => void save(event)} className="space-y-4">
      <label className="field-label"><span>Course</span>
        <input className="field-control" list="yndsedp-course-options" value={course} required minLength={2} maxLength={255}
          onChange={(event) => setCourse(event.target.value)} />
      </label>
      <datalist id="yndsedp-course-options">{courses.map((item) => <option key={item} value={item} />)}</datalist>
      {error ? <p role="alert">{error}</p> : null}
      <div className="flex justify-end gap-3">
        <button type="button" className="button button--default" onClick={onClose}>Cancel</button>
        <button type="submit" className="button button--dark" disabled={saving}>{saving ? 'Saving…' : 'Save course'}</button>
      </div>
    </form>
  </ModalDialog>
}
