import ContactForm from '../components/contact/ContactForm'
import InfoCard from '../components/contact/InfoCard'
import { contactCards } from '../data/contactData'
import type { PublicOfficeSettings } from '../../shared/publicContent'
import { usePublicContent } from '../lib/publicApi'
import type { InfoCardData } from '../data/contactData'

function officeCards(office: PublicOfficeSettings): InfoCardData[] {
  return [
    { id: 'visit', label: 'Visit', title: office.officeName, lines: office.address ? [office.address] : [] },
    { id: 'email', label: 'Email', title: 'Public inquiries', lines: [], link: office.email ? { label: office.email, href: `mailto:${office.email}` } : undefined },
    { id: 'facebook', label: 'Facebook', title: 'Official social page', lines: [], link: { label: 'facebook.com/dyoswat', href: office.facebookUrl, external: true } },
    { id: 'phone', label: 'Phone', title: office.phone || 'Contact DYO Swat', lines: office.phone ? ['Contact on this number.'] : [] },
    { id: 'timings', label: 'Office timings', title: office.officeHours || 'Contact the office', lines: [] },
    { id: 'directions', label: 'Directions', title: 'Verified map', lines: office.directions ? [office.directions] : [], link: office.mapUrl ? { label: 'Open directions', href: office.mapUrl, external: true } : undefined },
  ]
}

export default function ContactPage() {
  const request = usePublicContent<PublicOfficeSettings | null>('/api/public/office', null)
  const cards = request.data ? officeCards(request.data) : contactCards
  return (
    <>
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
          {cards.map((card) => (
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
    </>
  )
}
