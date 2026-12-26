import ButtonLink from '../components/ui/ButtonLink'
import HeroLeadersCarousel, { type CarouselProfile } from '../components/home/HeroLeadersCarousel'
import MentorCard from '../components/mentors/MentorCard'
import { useAppointmentDialog } from '../components/appointments/AppointmentDialog'
import type { PublicMentor } from '../../shared/publicContent'
import type { PublicPage } from '../lib/publicContentAdapters'
import { mentorFromApi } from '../lib/publicContentAdapters'
import { usePublicContent } from '../lib/publicApi'
import PublicDataState from '../components/content/PublicDataState'
import PublicDataSkeleton from '../components/content/PublicDataSkeleton'

export default function MentorsPage() {
  const { openAppointment } = useAppointmentDialog()
  const request = usePublicContent<PublicPage<PublicMentor> | null>('/api/public/mentors?pageSize=100', null)
  const mentors = request.data?.items ?? []
  const availableMentors = mentors.map(mentorFromApi)
  const spotlightProfiles: CarouselProfile[] = mentors.map((mentor) => ({
    id: mentor.id,
    name: mentor.name,
    title: mentor.title,
    message: mentor.biography,
    image: mentor.portrait?.url || '/assets/images/dyo-swat-logo.png',
    imageAlt: mentor.portrait?.altText || `Portrait of ${mentor.name}`,
    imagePosition: mentor.portrait?.objectPosition,
  }))

  return (
    <>
      <section className="inner-hero">
        <div>
          <p className="eyebrow">Leadership</p>
          <h1>Leaders</h1>
          <p className="inner-hero__lead">
            Book a focused guidance session with a verified DYO leader for education, digital careers or enterprise.
          </p>
        </div>
      </section>

      {request.isLoading ? (
        <PublicDataSkeleton variant="spotlight" label="Loading leader spotlight" />
      ) : spotlightProfiles.length > 0 ? (
        <HeroLeadersCarousel
          className="hero-carousel--mentors"
          profiles={spotlightProfiles}
          labels={{
            eyebrow: 'Leader spotlight',
            heading: 'Meet the leaders',
            regionLabel: 'Featured leader profiles',
            rosterLabel: 'Other featured leaders',
            dotPrefix: 'Show profile for',
            statusPrefix: 'Showing a profile for',
          }}
        />
      ) : null}

      <section className="content-shell">
        <PublicDataState error={request.error} isLoading={request.isLoading} />
        <div className="content-shell__header">
          <div>
            <p className="eyebrow">Leaders directory</p>
            <h2>Choose the guidance you need.</h2>
          </div>
          {!request.isLoading && <span className="record-status">{availableMentors.length} verified profiles</span>}
        </div>
        {request.isLoading ? (
          <PublicDataSkeleton variant="cards" count={6} label="Loading leaders" />
        ) : (
          <>
            <div className="mentor-profile-grid">
              {availableMentors.map((mentor) => (
                <MentorCard
                  key={mentor.id}
                  mentor={mentor}
                  onBook={() =>
                    openAppointment({
                      mentorId: mentor.id,
                      eyebrow: 'Leader appointment',
                      title: `Book ${mentor.name}`,
                      lead: 'Choose a session time and share what you want to discuss. DYO will review the request and confirm availability.',
                    })
                  }
                />
              ))}
            </div>
            {availableMentors.length === 0 && <p role="status">No leaders are currently published.</p>}
          </>
        )}
      </section>

      <section className="content-shell content-shell--soft">
        <div className="cta-panel">
          <div>
            <p className="eyebrow">Become a leader</p>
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
