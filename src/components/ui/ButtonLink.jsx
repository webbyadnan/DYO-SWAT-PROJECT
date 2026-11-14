import { ArrowRight } from 'lucide-react'
import { Link } from 'react-router-dom'

export default function ButtonLink({ to, children, variant = 'dark', className = '' }) {
  return (
    <Link className={`button button--${variant} ${className}`.trim()} to={to}>
      {children}<ArrowRight className="ui-icon" aria-hidden="true" />
    </Link>
  )
}
