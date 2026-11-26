import type { ReactNode } from 'react'
import { ArrowRight } from 'lucide-react'
import { Link } from 'react-router-dom'

type ButtonVariant = 'default' | 'dark' | 'lime' | 'paper'

interface ButtonLinkProps {
  to: string
  children: ReactNode
  variant?: ButtonVariant
  className?: string
  openInNewTab?: boolean
}

export default function ButtonLink({
  to,
  children,
  variant = 'dark',
  className = '',
  openInNewTab = false,
}: ButtonLinkProps) {
  const variantClass = variant === 'default' ? 'button' : `button button--${variant}`

  return (
    <Link
      className={`${variantClass} ${className}`.trim()}
      to={to}
      target={openInNewTab ? '_blank' : undefined}
      rel={openInNewTab ? 'noopener noreferrer' : undefined}
    >
      {children}<ArrowRight className="ui-icon" aria-hidden="true" />
    </Link>
  )
}
