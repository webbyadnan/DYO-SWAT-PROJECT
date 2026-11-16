import ApplicationStatusForm from '../components/forms/ApplicationStatusForm'

export default function ApplicationStatusPage() {
  return (
    <main id="main-content">
      <section className="inner-hero inner-hero--split">
        <div>
          <p className="eyebrow">Private status lookup</p>
          <h1>Application status</h1>
          <p className="inner-hero__lead">
            Use the reference number from your confirmation together with the phone number
            submitted in the form.
          </p>
        </div>
        <aside className="inner-hero__aside">
          <strong>Keep your reference private</strong>
          <p>DYO staff will never ask you to post your application reference publicly.</p>
        </aside>
      </section>

      <section className="content-shell">
        <ApplicationStatusForm />
      </section>
    </main>
  )
}
