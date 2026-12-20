import { useSearchParams } from 'react-router-dom'
import AppointmentForm from '../components/appointments/AppointmentForm'
import { mentorById } from '../data/mentorsData'

export default function MentorBookingPage() {
  const [searchParams] = useSearchParams()
  const mentor = mentorById(searchParams.get('mentor'))

  return (
    <>
      <section className="inner-hero">
        <div>
          <p className="eyebrow">Leader appointment</p>
          <h1>Book a leader</h1>
          <p className="inner-hero__lead">
            Choose a published leader and share what you want to discuss. DYO will review your
            request and confirm availability.
          </p>
        </div>
      </section>

      <section className="content-shell">
        <AppointmentForm mode="mentor" defaultMentorId={mentor?.id} showHeading />
      </section>
    </>
  )
}
