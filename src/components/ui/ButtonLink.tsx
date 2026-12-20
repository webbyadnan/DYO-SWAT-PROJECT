import type { ReactNode } from 'react'
import { ArrowRight } from 'lucide-react'
import { Link } from 'react-router-dom'
import './ButtonLink.css'

type ButtonVariant = 'default' | 'dark' | 'lime' | 'paper' | 'primary'

interface ButtonLinkProps {
  to: string
  children: ReactNode
  variant?: ButtonVariant
  className?: string
  openInNewTab?: boolean
  ariaLabel?: string
}

export default function ButtonLink({
  to,
  children,
  variant = 'dark',
  className = '',
  openInNewTab = false,
  ariaLabel,
}: ButtonLinkProps) {
  const variantClass = variant === 'default' ? 'button' : `button button--${variant}`

  return (
    <Link
      className={`${variantClass} ${className}`.trim()}
      to={to}
      target={openInNewTab ? '_blank' : undefined}
      rel={openInNewTab ? 'noopener noreferrer' : undefined}
      aria-label={ariaLabel}
    >
      {children}<ArrowRight className="ui-icon" aria-hidden="true" />
    </Link>
  )
}
