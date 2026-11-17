import ButtonLink from '../components/ui/ButtonLink'
import ServiceCard from '../components/services/ServiceCard'
import { useAppointmentDialog } from '../components/appointments/AppointmentDialog'
import { youthServices } from '../data/servicesData'
import type { PublicService } from '../../shared/publicContent'
import type { PublicPage } from '../lib/publicContentAdapters'
import { serviceFromApi } from '../lib/publicContentAdapters'
import { usePublicContent } from '../lib/publicApi'
import PublicDataState from '../components/content/PublicDataState'

export default function ServicesPage() {
  const { openAppointment } = useAppointmentDialog()
  const request = usePublicContent<PublicPage<PublicService> | null>('/api/public/services?pageSize=100', null)
  const services = request.data?.items.map(serviceFromApi) ?? youthServices

  return (
    <>
      <section className="inner-hero inner-hero--split">
        <div>
          <p className="eyebrow">Clear service pathways</p>
          <h1>Youth services</h1>
          <p className="inner-hero__lead">
            Youth services should not disappear inside social posts. Browse each service, understand
            what it provides and take the correct next step.
          </p>
        </div>
        <aside className="inner-hero__aside">
          <strong>Service framework</strong>
          <p>
            Outreach, youth mapping, dialogue, leadership, employability, entrepreneurship and
            volunteerism are treated as connected public services.
          </p>
        </aside>
      </section>

      <section className="content-shell">
        <PublicDataState error={request.error} isLoading={request.isLoading} />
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
        {!request.isLoading && services.length === 0 && <p role="status">No services are published.</p>}
      </section>

      <section className="register-section">
        <div>
          <p className="eyebrow">Not sure where to start?</p>
          <h2>Describe your goal, not the department.</h2>
        </div>
        <div className="register-section__content">
          <p>
            Tell the office what you are trying to learn, build or solve. Staff can direct you to the
            most relevant service.
          </p>
          <ButtonLink to="/contact">Ask for guidance</ButtonLink>
        </div>
      </section>
    </>
  )
}
