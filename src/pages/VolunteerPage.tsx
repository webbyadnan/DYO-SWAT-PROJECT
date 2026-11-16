import VolunteerForm from '../components/forms/VolunteerForm'

export default function VolunteerPage() {
  return (
    <main id="main-content">
      <section className="inner-hero inner-hero--split">
        <div>
          <p className="eyebrow">Community participation</p>
          <h1>Volunteer</h1>
          <p className="inner-hero__lead">
            Join a verified youth volunteer pool for community, culture, awareness and
            emergency-support activities coordinated by DYO Swat.
          </p>
        </div>
        <aside className="inner-hero__aside">
          <strong>Registration does not guarantee deployment</strong>
          <p>
            DYO staff match volunteers to approved activities based on location, availability,
            skills and safeguarding requirements.
          </p>
        </aside>
      </section>

      <section className="content-shell">
        <VolunteerForm />
      </section>
    </main>
  )
}
