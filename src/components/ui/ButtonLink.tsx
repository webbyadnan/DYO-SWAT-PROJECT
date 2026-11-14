import type { ReactNode } from 'react'
import { ArrowRight } from 'lucide-react'
import { Link } from 'react-router-dom'

type ButtonVariant = 'dark' | 'lime'

interface ButtonLinkProps {
  to: string
  children: ReactNode
  variant?: ButtonVariant
  className?: string
}

export default function ButtonLink({ to, children, variant = 'dark', className = '' }: ButtonLinkProps) {
  return (
    <Link className={`button button--${variant} ${className}`.trim()} to={to}>
      {children}<ArrowRight className="ui-icon" aria-hidden="true" />
    </Link>
  )
}
