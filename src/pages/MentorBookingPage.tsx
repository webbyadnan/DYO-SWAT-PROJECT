import { useSearchParams } from 'react-router-dom'
import AppointmentForm from '../components/appointments/AppointmentForm'
import { mentorById } from '../data/mentorsData'

export default function MentorBookingPage() {
  const [searchParams] = useSearchParams()
  const mentor = mentorById(searchParams.get('mentor'))

  return (
    <main id="main-content">
      <section className="inner-hero">
        <div>
          <p className="eyebrow">Mentor appointment</p>
          <h1>Book a mentor</h1>
          <p className="inner-hero__lead">
            Choose a mentor and share what you want to discuss. This prototype request will later
            connect to the admin appointment system.
          </p>
        </div>
      </section>

      <section className="content-shell">
        <AppointmentForm mode="mentor" defaultMentorId={mentor?.id} showHeading />
      </section>
    </main>
  )
}
