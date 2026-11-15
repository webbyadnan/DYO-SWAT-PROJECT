import ContactForm from '../components/contact/ContactForm'
import InfoCard from '../components/contact/InfoCard'
import { contactCards } from '../data/contactData'

export default function ContactPage() {
  return (
    <main id="main-content">
      <section className="inner-hero inner-hero--split">
        <div>
          <p className="eyebrow">Office contact</p>
          <h1>Contact and visit</h1>
          <p className="inner-hero__lead">
            Get help with an opportunity, request a service, plan a visit, propose a partnership or
            send feedback.
          </p>
        </div>
        <aside className="inner-hero__aside">
          <strong>Managed contact record</strong>
          <p>
            Office holders, phone numbers, timings and directions will be editable in the admin panel
            because these details can change.
          </p>
        </aside>
      </section>

      <section className="content-shell">
        <div className="contact-grid">
          {contactCards.map((card) => (
            <InfoCard key={card.id} card={card} />
          ))}
        </div>
      </section>

      <section className="content-shell content-shell--soft" id="feedback">
        <div className="content-shell__header">
          <div>
            <p className="eyebrow">Inquiry, complaint or suggestion</p>
            <h2>Send a message</h2>
          </div>
          <p>Select a subject so the message reaches the correct administrative queue.</p>
        </div>
        <ContactForm />
      </section>
    </main>
  )
}
