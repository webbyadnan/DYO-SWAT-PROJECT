import ButtonLink from '../components/ui/ButtonLink'
import MentorCard from '../components/mentors/MentorCard'
import { useAppointmentDialog } from '../components/appointments/AppointmentDialog'
import { mentors } from '../data/mentorsData'
import type { PublicMentor } from '../../shared/publicContent'
import type { PublicPage } from '../lib/publicContentAdapters'
import { mentorFromApi } from '../lib/publicContentAdapters'
import { usePublicContent } from '../lib/publicApi'
import PublicDataState from '../components/content/PublicDataState'

export default function MentorsPage() {
  const { openAppointment } = useAppointmentDialog()
  const request = usePublicContent<PublicPage<PublicMentor> | null>('/api/public/mentors?pageSize=100', null)
  const availableMentors = request.data?.items.map(mentorFromApi) ?? mentors

  return (
    <>
      <section className="inner-hero inner-hero--split">
        <div>
          <p className="eyebrow">Mentorship</p>
          <h1>Mentors</h1>
          <p className="inner-hero__lead">
            {request.isLive
              ? 'Book a focused guidance session with a verified DYO mentor for education, digital careers or enterprise.'
              : 'Book a focused guidance session for education, digital careers or enterprise. These demo profiles will be replaced with verified DYO mentors.'}
          </p>
        </div>
        <aside className="inner-hero__aside">
          <strong>{request.isLive ? 'Verified profiles' : 'Prototype profiles'}</strong>
          <p>
            {request.isLive
              ? 'Published names, specialties and availability are maintained by DYO administrators.'
              : 'Names, schedules and specialties below are for the client preview. Final mentors will be verified before publishing.'}
          </p>
        </aside>
      </section>

      <section className="content-shell">
        <PublicDataState error={request.error} isLoading={request.isLoading} />
        <div className="content-shell__header">
          <div>
            <p className="eyebrow">Demo mentor directory</p>
            <h2>Choose the guidance you need.</h2>
          </div>
          <span className="record-status">{availableMentors.length} {request.isLive ? 'verified' : 'preview'} profiles</span>
        </div>
        {!request.isLive ? (
          <div className="prototype-note">
            <strong>Preview data</strong>
            <span>These mentor profiles are examples for review. Appointments are not yet open.</span>
          </div>
        ) : null}
        <div className="mentor-profile-grid">
          {availableMentors.map((mentor) => (
            <MentorCard
              key={mentor.id}
              mentor={mentor}
              onBook={() =>
                openAppointment({
                  mentorId: mentor.id,
                  eyebrow: 'Mentor appointment',
                  title: `Book ${mentor.name}`,
                  lead: 'Choose a session time and share what you want to discuss. This prototype request will later connect to the admin appointment system.',
                })
              }
            />
          ))}
        </div>
        {!request.isLoading && availableMentors.length === 0 && <p role="status">No mentors are currently published.</p>}
      </section>

      <section className="content-shell content-shell--soft">
        <div className="cta-panel">
          <div>
            <p className="eyebrow">Become a mentor</p>
            <h2>Offer practical guidance to Swat’s youth.</h2>
            <p>
              DYO will review professional background, expertise, availability and safeguarding
              information before onboarding.
            </p>
          </div>
          <ButtonLink to="/contact">Express interest</ButtonLink>
        </div>
      </section>
    </>
  )
}
