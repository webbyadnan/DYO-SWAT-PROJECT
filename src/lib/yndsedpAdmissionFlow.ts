/** Pending YNDSEDP confirmation state. One localStorage record keeps the
 *  post-submit confirmation step open across refresh and navigation until the
 *  applicant finishes with Done. */

export interface YndsedpAdmitCard {
  registration_id: string
  full_name: string
  father_name: string
  course_applied: string
  batch_number: number
  interview_date: string | null
}

export interface YndsedpPendingConfirmation extends YndsedpAdmitCard {
  programSlug?: string
  whatsappJoined: boolean
  savedAt: number
}

const pendingConfirmationKey = 'yndsedp_pending_confirmation'
const legacyPendingAdmitPrefix = 'yndsedp_pending_admit:'
const legacyWhatsappJoinedPrefix = 'yndsedp_wa_joined_'

function isRecord(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === 'object' && !Array.isArray(value)
}

export function normalizeAdmitCard(value: unknown): YndsedpAdmitCard | null {
  if (!isRecord(value)) return null
  const { registration_id, full_name, father_name, course_applied, batch_number, interview_date } = value
  if (
    typeof registration_id !== 'string' || !registration_id.trim() ||
    typeof full_name !== 'string' || !full_name.trim() ||
    typeof father_name !== 'string' ||
    typeof course_applied !== 'string' ||
    typeof batch_number !== 'number' || !Number.isFinite(batch_number) ||
    (interview_date !== null && typeof interview_date !== 'string')
  ) {
    return null
  }
  return {
    registration_id,
    full_name,
    father_name,
    course_applied,
    batch_number,
    interview_date,
  }
}

function normalizePendingConfirmation(value: unknown): YndsedpPendingConfirmation | null {
  const card = normalizeAdmitCard(value)
  if (!card || !isRecord(value) || typeof value.whatsappJoined !== 'boolean') return null

  const programSlug =
    typeof value.programSlug === 'string' && value.programSlug.trim()
      ? value.programSlug
      : undefined
  const savedAt =
    typeof value.savedAt === 'number' && Number.isFinite(value.savedAt)
      ? value.savedAt
      : 0

  return {
    ...card,
    programSlug,
    whatsappJoined: value.whatsappJoined,
    savedAt,
  }
}

function clearLegacyState(programSlug: string | undefined, registrationId: string | undefined): void {
  if (programSlug) {
    try {
      window.sessionStorage.removeItem(`${legacyPendingAdmitPrefix}${programSlug}`)
    } catch {
      // Nothing to clear when storage is unavailable.
    }
  }
  if (registrationId) {
    try {
      window.localStorage.removeItem(`${legacyWhatsappJoinedPrefix}${registrationId}`)
    } catch {
      // Nothing to clear when storage is unavailable.
    }
  }
}

/** Returns the validated pending confirmation, including the joined flag. */
export function readPendingConfirmation(programSlug: string): YndsedpPendingConfirmation | null {
  let raw: string | null = null
  try {
    raw = window.localStorage.getItem(pendingConfirmationKey)
  } catch {
    return null
  }
  if (!raw) return null

  try {
    const parsed: unknown = JSON.parse(raw)
    const record = normalizePendingConfirmation(parsed)
    if (!record || (record.programSlug && record.programSlug !== programSlug)) {
      clearPendingConfirmation(programSlug)
      return null
    }
    return record
  } catch {
    clearPendingConfirmation(programSlug)
    return null
  }
}

/** Saves a freshly submitted confirmation in the locked (not joined) state. */
export function savePendingConfirmation(
  programSlug: string,
  admitCard: YndsedpAdmitCard,
): YndsedpPendingConfirmation {
  const record: YndsedpPendingConfirmation = {
    ...admitCard,
    programSlug,
    whatsappJoined: false,
    savedAt: Date.now(),
  }
  try {
    window.localStorage.setItem(pendingConfirmationKey, JSON.stringify(record))
  } catch {
    // The in-memory confirmation still unlocks this session.
  }
  clearLegacyState(programSlug, admitCard.registration_id)
  return record
}

/** Updates the saved confirmation to the unlocked state after WhatsApp join. */
export function markPendingConfirmationJoined(programSlug: string): void {
  let raw: string | null = null
  try {
    raw = window.localStorage.getItem(pendingConfirmationKey)
  } catch {
    return
  }
  if (!raw) return

  try {
    const parsed: unknown = JSON.parse(raw)
    const current = normalizePendingConfirmation(parsed)
    if (!current || (current.programSlug && current.programSlug !== programSlug)) return
    window.localStorage.setItem(
      pendingConfirmationKey,
      JSON.stringify({ ...current, whatsappJoined: true } satisfies YndsedpPendingConfirmation),
    )
    clearLegacyState(programSlug, current.registration_id)
  } catch {
    clearPendingConfirmation(programSlug)
  }
}

/** Removes the pending confirmation completely when the modal is finished. */
export function clearPendingConfirmation(programSlug?: string): void {
  let registrationId: string | undefined
  try {
    const raw = window.localStorage.getItem(pendingConfirmationKey)
    if (raw) {
      const parsed: unknown = JSON.parse(raw)
      registrationId = normalizeAdmitCard(parsed)?.registration_id
    }
  } catch {
    // Cleaning a malformed value still removes the key below.
  }

  try {
    window.localStorage.removeItem(pendingConfirmationKey)
  } catch {
    // Nothing to clear when storage is unavailable.
  }
  clearLegacyState(programSlug, registrationId)
}
