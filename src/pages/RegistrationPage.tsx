import RegistrationForm from '../components/forms/RegistrationForm'

export default function RegistrationPage() {
  return (
    <main id="main-content">
      <section className="inner-hero inner-hero--split">
        <div>
          <p className="eyebrow">Swat residents aged 15–29</p>
          <h1>Youth Talent Registry</h1>
          <p className="inner-hero__lead">
            Help DYO Swat understand the skills, achievements and ambitions of young people across
            the district.
          </p>
        </div>
        <aside className="inner-hero__aside">
          <strong>Privacy promise</strong>
          <p>
            Your profile remains private by default. DYO can publish a selected profile only after
            review and explicit consent.
          </p>
        </aside>
      </section>

      <section className="content-shell">
        <RegistrationForm />
      </section>
    </main>
  )
}
