import AppointmentForm from '../components/appointments/AppointmentForm'
import { useAppointmentDialog } from '../components/appointments/AppointmentDialog'
import InfoCard from '../components/contact/InfoCard'
import ServiceCard from '../components/services/ServiceCard'
import { jawanMarkazVisitCards } from '../data/contactData'
import { jawanMarkazServices } from '../data/servicesData'

export default function JawanMarkazPage() {
  const { openAppointment } = useAppointmentDialog()

  return (
    <main id="main-content">
      <section className="inner-hero inner-hero--split">
        <div>
          <p className="eyebrow">A place to learn, work and connect</p>
          <h1>Jawan Markaz</h1>
          <p className="inner-hero__lead">
            Access facilities, guidance and shared spaces designed to help young people move ideas,
            careers and community work forward.
          </p>
        </div>
        <aside className="inner-hero__aside">
          <strong>Plan your visit</strong>
          <p>
            Office timings, facility availability and appointment slots will be maintained by DYO
            administrators.
          </p>
        </aside>
      </section>

      <section className="content-shell">
        <div className="content-shell__header">
          <div>
            <p className="eyebrow">Facilities and guidance</p>
            <h2>What you can access</h2>
          </div>
          <p>Some services are walk-in while others may require an appointment or facility request.</p>
        </div>
        <div className="service-directory">
          {jawanMarkazServices.map((service) => (
            <ServiceCard
              key={service.id}
              service={service}
              onAppointment={(requestType) =>
                openAppointment({
                  requestType,
                  eyebrow: 'Appointment or facility request',
                  title: requestType,
                  lead: 'No account is required. DYO staff will respond using the contact details you provide.',
                })
              }
            />
          ))}
        </div>
      </section>

      <section className="content-shell content-shell--soft">
        <div className="content-shell__header">
          <div>
            <p className="eyebrow">Visit information</p>
            <h2>Before you arrive</h2>
          </div>
        </div>
        <div className="contact-grid">
          {jawanMarkazVisitCards.map((card) => (
            <InfoCard key={card.id} card={card} headingLevel="h3" />
          ))}
        </div>
      </section>

      <section className="content-shell" id="appointment">
        <div className="content-shell__header">
          <div>
            <p className="eyebrow">Appointment or facility request</p>
            <h2>Tell us what you need.</h2>
          </div>
          <p>No account is required. DYO staff will respond using the contact details you provide.</p>
        </div>
        <AppointmentForm mode="service" />
      </section>
    </main>
  )
}
