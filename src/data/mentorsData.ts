export type MentorTone = 'default' | 'blue' | 'orange'

export interface Mentor {
  id: string
  initials: string
  name: string
  role: string
  summary: string
  format: string
  availability: string
  session: string
  tone: MentorTone
}

export const mentors: Mentor[] = []

export const mentorById = (id: string | null | undefined): Mentor | undefined =>
  mentors.find((mentor) => mentor.id === id)
