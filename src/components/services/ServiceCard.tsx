import { ArrowRight } from 'lucide-react'
import { Link } from 'react-router-dom'
import type { AppointmentRequestType, Service } from '../../data/servicesData'
import './ServiceCard.css'

interface ServiceCardProps {
  service: Service
  onAppointment: (requestType: AppointmentRequestType) => void
}

export default function ServiceCard({ service, onAppointment }: ServiceCardProps) {
  const { action } = service

  return (
    <article className="service-card">
      <span>{service.number}</span>
      <h2>{service.title}</h2>
      <p>{service.description}</p>
      {action.kind === 'link' ? (
        <Link className="service-card__action" to={action.to}>
          {action.label}
          <ArrowRight className="ui-icon" aria-hidden="true" />
        </Link>
      ) : (
        <button
          className="service-card__action"
          type="button"
          onClick={() => onAppointment(action.requestType)}
        >
          {action.label}
          <ArrowRight className="ui-icon" aria-hidden="true" />
        </button>
      )}
    </article>
  )
}
