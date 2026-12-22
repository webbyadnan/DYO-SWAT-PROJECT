import AppointmentForm from '../components/appointments/AppointmentForm'
import { useAppointmentDialog } from '../components/appointments/AppointmentDialog'
import InfoCard from '../components/contact/InfoCard'
import ServiceCard from '../components/services/ServiceCard'
import { jawanMarkazVisitCards } from '../data/contactData'
import { jawanMarkazServices } from '../data/servicesData'
import type { PublicService } from '../../shared/publicContent'
import type { PublicPage } from '../lib/publicContentAdapters'
import { serviceFromApi } from '../lib/publicContentAdapters'
import { usePublicContent } from '../lib/publicApi'
import PublicDataState from '../components/content/PublicDataState'
import PublicDataSkeleton from '../components/content/PublicDataSkeleton'
import type { PublicOfficeSettings } from '../../shared/publicContent'
import type { InfoCardData } from '../data/contactData'

function visitCards(office: PublicOfficeSettings): InfoCardData[] {
  return [
    { id: 'location', label: 'Location', title: office.officeName, lines: office.address ? [office.address] : [] },
    { id: 'office-timings', label: 'Office timings', title: office.officeHours || 'Contact the office', lines: [] },
    { id: 'directions', label: 'Directions', title: 'Map and landmarks', lines: office.directions ? [office.directions] : [], link: office.mapUrl ? { label: 'Open directions', href: office.mapUrl, external: true } : undefined },
  ]
}

export default function JawanMarkazPage() {
  const { openAppointment } = useAppointmentDialog()
  const request = usePublicContent<PublicPage<PublicService> | null>('/api/public/services?pageSize=100', null)
  const officeRequest = usePublicContent<PublicOfficeSettings | null>('/api/public/office', null)
  const services = request.data
    ? request.data.items
      .filter((service) => /jawan|facility/i.test(service.serviceType))
      .map(serviceFromApi)
    : jawanMarkazServices

  return (
    <>
      <section className="inner-hero">
        <div>
          <p className="eyebrow">A place to learn, work and connect</p>
          <h1>Jawan Markaz</h1>
          <p className="inner-hero__lead">
            Access facilities, guidance and shared spaces designed to help young people move ideas,
            careers and community work forward.
          </p>
        </div>
      </section>

      <section className="content-shell">
        <PublicDataState error={request.error} isLoading={request.isLoading} />
        <div className="content-shell__header">
          <div>
            <p className="eyebrow">Facilities and guidance</p>
            <h2>What you can access</h2>
          </div>
          <p>Some services are walk-in while others may require an appointment or facility request.</p>
        </div>
        {request.isLoading ? (
          <PublicDataSkeleton variant="cards" count={6} label="Loading Jawan Markaz services" />
        ) : (
          <>
            <div className="service-directory">
              {services.map((service) => (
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
            {services.length === 0 && <p role="status">No Jawan Markaz services are currently published.</p>}
          </>
        )}
      </section>

      <section className="content-shell content-shell--soft">
        <div className="content-shell__header">
          <div>
            <p className="eyebrow">Visit information</p>
            <h2>Before you arrive</h2>
          </div>
        </div>
        {officeRequest.isLoading ? (
          <PublicDataSkeleton variant="contact-cards" count={3} label="Loading visit information" />
        ) : (
          <div className="contact-grid">
            {(officeRequest.data ? visitCards(officeRequest.data) : jawanMarkazVisitCards).map((card) => (
              <InfoCard key={card.id} card={card} headingLevel="h3" />
            ))}
          </div>
        )}
      </section>

      <section className="content-shell" id="appointment">
        <div className="content-shell__header">
          <div>
            <p className="eyebrow">Appointment or facility request</p>
            <h2>Tell us what you need.</h2>
          </div>
          <p>No account is required. DYO staff will respond using the contact details you provide.</p>
        </div>
        <AppointmentForm mode="service" appearance="card" />
      </section>
    </>
  )
}
