import type { Dispatch, ReactNode, SetStateAction } from 'react'
import { Plus, Trash2 } from 'lucide-react'
import type {
  YndsedpClosedNotice,
  YndsedpCourse,
  YndsedpProgramContent,
} from '../../../shared/yndsedp'
import YndsedpCardImagePicker from './YndsedpCardImagePicker'

interface ProgramContentEditorProps {
  value: YndsedpProgramContent
  onChange: Dispatch<SetStateAction<YndsedpProgramContent>>
}

const inputClass =
  'w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 outline-none transition focus:border-teal-500 focus:ring-2 focus:ring-teal-500/25'
const labelClass = 'mb-1 block text-xs font-semibold text-slate-700'
const hintClass = 'mt-1 block text-[11px] leading-4 text-slate-500'
const sectionClass = 'rounded-xl border border-slate-200 bg-white p-4 shadow-sm'
const sectionHeadingClass = 'text-sm font-bold text-slate-900'
const sectionHintClass = 'mt-0.5 text-xs leading-5 text-slate-500'
const iconButtonClass =
  'inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-rose-200 bg-white text-rose-600 transition hover:border-rose-300 hover:bg-rose-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-rose-400/40'
const addButtonClass = 'ops-button ops-button--secondary'
const addButtonSmallClass =
  'inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-[11px] font-semibold text-slate-700 transition hover:border-teal-400 hover:text-teal-700 focus:outline-none focus-visible:ring-2 focus-visible:ring-teal-500/30'

function Field({
  label,
  hint,
  children,
}: {
  label: string
  hint?: string
  children: ReactNode
}) {
  return (
    <label className="block min-w-0">
      <span className={labelClass}>{label}</span>
      {children}
      {hint ? <span className={hintClass}>{hint}</span> : null}
    </label>
  )
}

/** Trims every editable string and drops blank list entries before the payload
 *  is validated and sent to `/api/programs/content`. */
export function prepareProgramContent(content: YndsedpProgramContent): YndsedpProgramContent {
  const clean = (value: string) => value.trim()
  const cleanOptional = (value?: string) => {
    const trimmed = (value ?? '').trim()
    return trimmed ? trimmed : undefined
  }
  const cleanList = (values: string[]) =>
    values.map((value) => value.trim()).filter((value) => value.length > 0)

  return {
    badge: clean(content.badge),
    title: clean(content.title),
    subtitle: clean(content.subtitle),
    interviewDate: clean(content.interviewDate),
    whatsappGroupUrl: clean(content.whatsappGroupUrl),
    formStatus: content.formStatus === 'open' || content.formStatus === 'closed'
      ? content.formStatus
      : 'closed',
    courses: content.courses.map((course) => ({
      title: clean(course.title),
      code: clean(course.code),
      timing: clean(course.timing),
      focus: clean(course.focus),
      topics: cleanList(course.topics),
      eligibility: clean(course.eligibility),
    })),
    closedNotice: {
      badge: clean(content.closedNotice.badge),
      title: clean(content.closedNotice.title),
      message: clean(content.closedNotice.message),
      bullets: cleanList(content.closedNotice.bullets),
      whatsappUrl: clean(content.closedNotice.whatsappUrl),
      whatsappLabel: clean(content.closedNotice.whatsappLabel),
    },
    duration: cleanOptional(content.duration),
    startDate: cleanOptional(content.startDate),
    endDate: cleanOptional(content.endDate),
    location: cleanOptional(content.location),
    organizer: cleanOptional(content.organizer),
    fee: cleanOptional(content.fee),
    classesSchedule: cleanOptional(content.classesSchedule),
    description: cleanOptional(content.description),
    importantNotice: cleanOptional(content.importantNotice),
    cardImageUrl: cleanOptional(content.cardImageUrl),
    cardImageAlt: cleanOptional(content.cardImageAlt),
  }
}

/** Human-friendly validation so non-technical editors never see a raw Zod
 *  error from the API. Returns null when the content is ready to save. */
export function validateProgramContent(content: YndsedpProgramContent): string | null {
  if (!content.badge) return 'Add the program badge text.'
  if (!content.title) return 'Add the program title.'
  if (!content.subtitle) return 'Add the program subtitle.'
  if (!content.interviewDate) return 'Choose the interview date.'
  if (!content.whatsappGroupUrl) return 'Add the WhatsApp group link.'
  if (content.courses.length === 0) return 'Add at least one course.'

  for (const [index, course] of content.courses.entries()) {
    const label = `Course ${index + 1}`
    if (!course.title) return `${label}: add the course title.`
    if (!course.code) return `${label}: add the short code.`
    if (!course.timing) return `${label}: add the class timing.`
    if (!course.focus) return `${label}: add the course focus.`
    if (!course.eligibility) return `${label}: add the eligibility line.`
    if (course.topics.length === 0) return `${label}: add at least one topic.`
  }

  const notice = content.closedNotice
  if (!notice.badge) return 'Closed notice: add the badge text.'
  if (!notice.title) return 'Closed notice: add the title.'
  if (!notice.message) return 'Closed notice: add the message.'
  if (!notice.whatsappUrl) return 'Closed notice: add the WhatsApp link.'
  if (!notice.whatsappLabel) return 'Closed notice: add the WhatsApp button label.'

  return null
}

export default function ProgramContentEditor({ value, onChange }: ProgramContentEditorProps) {
  function patch(partial: Partial<YndsedpProgramContent>) {
    onChange({ ...value, ...partial })
  }

  function updateCourse(index: number, partial: Partial<YndsedpCourse>) {
    patch({
      courses: value.courses.map((course, courseIndex) =>
        courseIndex === index ? { ...course, ...partial } : course,
      ),
    })
  }

  function addCourse() {
    patch({
      courses: [
        ...value.courses,
        {
          title: '',
          code: '',
          timing: '',
          focus: '',
          topics: [''],
          eligibility: '',
        },
      ],
    })
  }

  function removeCourse(index: number) {
    patch({ courses: value.courses.filter((_, courseIndex) => courseIndex !== index) })
  }

  function updateTopic(courseIndex: number, topicIndex: number, nextTopic: string) {
    const course = value.courses[courseIndex]
    if (!course) return
    updateCourse(courseIndex, {
      topics: course.topics.map((topic, index) => (index === topicIndex ? nextTopic : topic)),
    })
  }

  function addTopic(courseIndex: number) {
    const course = value.courses[courseIndex]
    if (!course) return
    updateCourse(courseIndex, { topics: [...course.topics, ''] })
  }

  function removeTopic(courseIndex: number, topicIndex: number) {
    const course = value.courses[courseIndex]
    if (!course) return
    updateCourse(courseIndex, {
      topics: course.topics.filter((_, index) => index !== topicIndex),
    })
  }

  function patchNotice(partial: Partial<YndsedpClosedNotice>) {
    patch({ closedNotice: { ...value.closedNotice, ...partial } })
  }

  function updateBullet(index: number, nextBullet: string) {
    patchNotice({
      bullets: value.closedNotice.bullets.map((bullet, bulletIndex) =>
        bulletIndex === index ? nextBullet : bullet,
      ),
    })
  }

  function addBullet() {
    patchNotice({ bullets: [...value.closedNotice.bullets, ''] })
  }

  function removeBullet(index: number) {
    patchNotice({
      bullets: value.closedNotice.bullets.filter((_, bulletIndex) => bulletIndex !== index),
    })
  }

  return (
    <div className="space-y-4">
      <section className={sectionClass}>
        <div className="border-b border-slate-200 pb-3">
          <h3 className={sectionHeadingClass}>Program identity</h3>
          <p className={sectionHintClass}>
            The heading shown in the YNDSEDP detail modal and registration flow.
          </p>
        </div>
        <div className="mt-4 grid gap-3 md:grid-cols-2">
          <Field label="Badge">
            <input
              type="text"
              value={value.badge}
              onChange={(event) => patch({ badge: event.target.value })}
              placeholder="District Youth Office Swat · Free Youth Training"
              className={inputClass}
            />
          </Field>
          <Field label="Interview date & time" hint="Shown on the admit card and interview instructions.">
            <input
              type="text"
              value={value.interviewDate}
              onChange={(event) => patch({ interviewDate: event.target.value })}
              placeholder="30 November 2026 | 2:00 PM to 5:00 PM"
              className={inputClass}
            />
          </Field>
          <div className="md:col-span-2">
            <Field label="Program title">
              <input
                type="text"
                value={value.title}
                onChange={(event) => patch({ title: event.target.value })}
                className={inputClass}
              />
            </Field>
          </div>
          <div className="md:col-span-2">
            <Field label="Subtitle">
              <textarea
                rows={2}
                value={value.subtitle}
                onChange={(event) => patch({ subtitle: event.target.value })}
                className={inputClass}
              />
            </Field>
          </div>
          <div className="md:col-span-2">
            <Field label="Official WhatsApp group link">
              <input
                type="url"
                value={value.whatsappGroupUrl}
                onChange={(event) => patch({ whatsappGroupUrl: event.target.value })}
                placeholder="https://chat.whatsapp.com/..."
                className={inputClass}
              />
            </Field>
          </div>
        </div>
      </section>

      <section className={sectionClass}>
        <div className="border-b border-slate-200 pb-3">
          <h3 className={sectionHeadingClass}>Card image</h3>
          <p className={sectionHintClass}>
            Shown on the YNDSEDP cards in Available now, Opportunities and Training Programs. Choose
            a published image or upload a new one from the Media Library. The card uses the same image fit as the other DYO cards.
          </p>
        </div>
        <div className="mt-4">
          <YndsedpCardImagePicker value={value} onChange={onChange} />
        </div>
      </section>

      <section className={sectionClass}>
        <div className="border-b border-slate-200 pb-3">
          <h3 className={sectionHeadingClass}>Public details</h3>
          <p className={sectionHintClass}>
            Optional facts shown on the YNDSEDP opportunity cards. Leave a field blank to hide it.
          </p>
        </div>
        <div className="mt-4 grid gap-3 md:grid-cols-2 xl:grid-cols-3">
          <Field label="Duration">
            <input
              type="text"
              value={value.duration ?? ''}
              onChange={(event) => patch({ duration: event.target.value })}
              placeholder="One month"
              className={inputClass}
            />
          </Field>
          <Field label="Start date">
            <input
              type="text"
              value={value.startDate ?? ''}
              onChange={(event) => patch({ startDate: event.target.value })}
              placeholder="1 December 2026"
              className={inputClass}
            />
          </Field>
          <Field label="End date">
            <input
              type="text"
              value={value.endDate ?? ''}
              onChange={(event) => patch({ endDate: event.target.value })}
              placeholder="30 December 2026"
              className={inputClass}
            />
          </Field>
          <Field label="Fee">
            <input
              type="text"
              value={value.fee ?? ''}
              onChange={(event) => patch({ fee: event.target.value })}
              placeholder="100% Free (Govt Funded)"
              className={inputClass}
            />
          </Field>
          <Field label="Location">
            <input
              type="text"
              value={value.location ?? ''}
              onChange={(event) => patch({ location: event.target.value })}
              placeholder="Near Grassy Ground, DYO Office, Swat"
              className={inputClass}
            />
          </Field>
          <Field label="Organizer">
            <input
              type="text"
              value={value.organizer ?? ''}
              onChange={(event) => patch({ organizer: event.target.value })}
              placeholder="District Administration & District Youth Affairs Swat"
              className={inputClass}
            />
          </Field>
          <div className="md:col-span-2 xl:col-span-3">
            <Field label="Class schedule">
              <input
                type="text"
                value={value.classesSchedule ?? ''}
                onChange={(event) => patch({ classesSchedule: event.target.value })}
                placeholder="Monday to Saturday · 2:30 PM to 4:30 PM"
                className={inputClass}
              />
            </Field>
          </div>
          <div className="md:col-span-2 xl:col-span-3">
            <Field label="Description" hint="Shown as the long description in the public detail view.">
              <textarea
                rows={3}
                value={value.description ?? ''}
                onChange={(event) => patch({ description: event.target.value })}
                className={inputClass}
              />
            </Field>
          </div>
          <div className="md:col-span-2 xl:col-span-3">
            <Field label="Important notice" hint="Highlighted near the apply actions when set.">
              <textarea
                rows={2}
                value={value.importantNotice ?? ''}
                onChange={(event) => patch({ importantNotice: event.target.value })}
                className={inputClass}
              />
            </Field>
          </div>
        </div>
      </section>

      <section className="rounded-xl border border-slate-200 bg-white shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 px-4 py-3">
          <div>
            <h3 className={sectionHeadingClass}>Courses</h3>
            <p className={sectionHintClass}>
              {value.courses.length} course{value.courses.length === 1 ? '' : 's'} shown in the
              public program modal. Applicants pick one of these courses.
            </p>
          </div>
          <button type="button" onClick={addCourse} className={addButtonClass}>
            <Plus size={15} /> Add course
          </button>
        </div>
        <div className="space-y-4 p-4">
          {value.courses.map((course, courseIndex) => (
            <article
              key={`course-${courseIndex}`}
              className="rounded-xl border border-slate-200 bg-slate-50/70 p-4"
            >
              <div className="flex items-center justify-between gap-3">
                <h4 className="text-sm font-bold text-slate-900">Course {courseIndex + 1}</h4>
                <button
                  type="button"
                  onClick={() => removeCourse(courseIndex)}
                  className={iconButtonClass}
                  aria-label={`Remove course ${courseIndex + 1}`}
                  title="Remove course"
                >
                  <Trash2 size={15} />
                </button>
              </div>

              <div className="mt-3 grid gap-3 md:grid-cols-2">
                <div className="md:col-span-2">
                  <Field label="Course title">
                    <input
                      type="text"
                      value={course.title}
                      onChange={(event) =>
                        updateCourse(courseIndex, { title: event.target.value })
                      }
                      placeholder="Information Communication Technology"
                      className={inputClass}
                    />
                  </Field>
                </div>
                <Field label="Short code" hint="Small label above the course name, e.g. Course 1 · ICT.">
                  <input
                    type="text"
                    value={course.code}
                    onChange={(event) => updateCourse(courseIndex, { code: event.target.value })}
                    placeholder="Course 1 · ICT"
                    className={inputClass}
                  />
                </Field>
                <Field label="Class timing">
                  <input
                    type="text"
                    value={course.timing}
                    onChange={(event) => updateCourse(courseIndex, { timing: event.target.value })}
                    placeholder="2:30 PM to 3:30 PM"
                    className={inputClass}
                  />
                </Field>
                <div className="md:col-span-2">
                  <Field label="Course focus" hint="A short sentence describing what the course covers.">
                    <textarea
                      rows={2}
                      value={course.focus}
                      onChange={(event) =>
                        updateCourse(courseIndex, { focus: event.target.value })
                      }
                      className={inputClass}
                    />
                  </Field>
                </div>
                <div className="md:col-span-2">
                  <Field label="Eligibility">
                    <input
                      type="text"
                      value={course.eligibility}
                      onChange={(event) =>
                        updateCourse(courseIndex, { eligibility: event.target.value })
                      }
                      placeholder="Youth of District Swat (Male & Female)"
                      className={inputClass}
                    />
                  </Field>
                </div>
              </div>

              <div
                className="mt-3"
                role="group"
                aria-label={`Course ${courseIndex + 1} topics covered`}
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className={labelClass}>Topics covered</p>
                  <button
                    type="button"
                    onClick={() => addTopic(courseIndex)}
                    className={addButtonSmallClass}
                  >
                    <Plus size={13} /> Add topic
                  </button>
                </div>
                <div className="mt-2 space-y-2">
                  {course.topics.map((topic, topicIndex) => (
                    <div key={`topic-${topicIndex}`} className="flex items-center gap-2">
                      <input
                        type="text"
                        value={topic}
                        onChange={(event) =>
                          updateTopic(courseIndex, topicIndex, event.target.value)
                        }
                        placeholder={`Topic ${topicIndex + 1}`}
                        aria-label={`Course ${courseIndex + 1} topic ${topicIndex + 1}`}
                        className={inputClass}
                      />
                      <button
                        type="button"
                        onClick={() => removeTopic(courseIndex, topicIndex)}
                        className={iconButtonClass}
                        aria-label={`Remove course ${courseIndex + 1} topic ${topicIndex + 1}`}
                        title="Remove topic"
                      >
                        <Trash2 size={15} />
                      </button>
                    </div>
                  ))}
                  {course.topics.length === 0 ? (
                    <p className="text-xs font-medium text-amber-700">
                      Add at least one topic for this course.
                    </p>
                  ) : null}
                </div>
              </div>
            </article>
          ))}
          {value.courses.length === 0 ? (
            <p className="rounded-lg border border-dashed border-slate-300 px-4 py-6 text-center text-sm text-slate-500">
              No courses yet. Add the first course to show it on the public page.
            </p>
          ) : null}
        </div>
      </section>

      <section className={sectionClass}>
        <div className="border-b border-slate-200 pb-3">
          <h3 className={sectionHeadingClass}>Closed notice</h3>
          <p className={sectionHintClass}>
            Shown on the public page while admissions are closed. Bullets appear as a checklist
            under the message.
          </p>
        </div>
        <div className="mt-4 grid gap-3 md:grid-cols-2">
          <Field label="Badge">
            <input
              type="text"
              value={value.closedNotice.badge}
              onChange={(event) => patchNotice({ badge: event.target.value })}
              placeholder="Admissions Closed"
              className={inputClass}
            />
          </Field>
          <Field label="Title">
            <input
              type="text"
              value={value.closedNotice.title}
              onChange={(event) => patchNotice({ title: event.target.value })}
              placeholder="Registration is Currently Closed"
              className={inputClass}
            />
          </Field>
          <div className="md:col-span-2">
            <Field label="Message">
              <textarea
                rows={3}
                value={value.closedNotice.message}
                onChange={(event) => patchNotice({ message: event.target.value })}
                className={inputClass}
              />
            </Field>
          </div>
        </div>

        <div className="mt-4" role="group" aria-label="Closed notice bullets">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className={labelClass}>Notice bullets</p>
            <button type="button" onClick={addBullet} className={addButtonSmallClass}>
              <Plus size={13} /> Add bullet
            </button>
          </div>
          <div className="mt-2 space-y-2">
            {value.closedNotice.bullets.map((bullet, bulletIndex) => (
              <div key={`bullet-${bulletIndex}`} className="flex items-start gap-2">
                <textarea
                  rows={2}
                  value={bullet}
                  onChange={(event) => updateBullet(bulletIndex, event.target.value)}
                  placeholder={`Notice point ${bulletIndex + 1}`}
                  aria-label={`Closed notice point ${bulletIndex + 1}`}
                  className={inputClass}
                />
                <button
                  type="button"
                  onClick={() => removeBullet(bulletIndex)}
                  className={iconButtonClass}
                  aria-label={`Remove closed notice point ${bulletIndex + 1}`}
                  title="Remove bullet"
                >
                  <Trash2 size={15} />
                </button>
              </div>
            ))}
            {value.closedNotice.bullets.length === 0 ? (
              <p className="text-xs text-slate-500">
                No bullets yet. The closed notice will show only the message.
              </p>
            ) : null}
          </div>
        </div>

        <div className="mt-4 grid gap-3 md:grid-cols-2">
          <Field label="WhatsApp link">
            <input
              type="url"
              value={value.closedNotice.whatsappUrl}
              onChange={(event) => patchNotice({ whatsappUrl: event.target.value })}
              placeholder="https://chat.whatsapp.com/..."
              className={inputClass}
            />
          </Field>
          <Field label="WhatsApp button label">
            <input
              type="text"
              value={value.closedNotice.whatsappLabel}
              onChange={(event) => patchNotice({ whatsappLabel: event.target.value })}
              placeholder="Join Official WhatsApp Group"
              className={inputClass}
            />
          </Field>
        </div>
      </section>
    </div>
  )
}
