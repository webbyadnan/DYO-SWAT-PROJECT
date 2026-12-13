import { Component, type ErrorInfo, type ReactNode } from 'react'
import { ArrowLeft, House, RefreshCw, TriangleAlert } from 'lucide-react'
import { Link, useLocation } from 'react-router-dom'
import './RouteErrorBoundary.css'

interface RouteErrorBoundaryProps {
  children: ReactNode
  resetKey?: string
  recoveryPath?: string
  recoveryLabel?: string
}

interface RouteErrorBoundaryState {
  error: Error | null
}

class RouteErrorContent extends Component<RouteErrorBoundaryProps, RouteErrorBoundaryState> {
  state: RouteErrorBoundaryState = { error: null }

  static getDerivedStateFromError(error: Error): RouteErrorBoundaryState {
    return { error }
  }

  componentDidCatch(error: Error, info: ErrorInfo): void {
    console.error('A public page could not be rendered.', error, info)
  }

  componentDidUpdate(previousProps: RouteErrorBoundaryProps): void {
    if (this.state.error && previousProps.resetKey !== this.props.resetKey) {
      this.setState({ error: null })
    }
  }

  render(): ReactNode {
    if (this.state.error) {
      const recoveryPath = this.props.recoveryPath ?? '/'
      const recoveryLabel = this.props.recoveryLabel ?? 'Go to homepage'
      return (
        <main className="content-shell route-error-page">
          <section className="route-error-card" role="alert" aria-labelledby="route-error-title">
            <span className="route-error-card__icon"><TriangleAlert aria-hidden="true" /></span>
            <div className="route-error-card__copy">
              <span>Page unavailable</span>
              <h1 id="route-error-title">This page could not be displayed</h1>
              <p>Nothing was submitted or changed. Try loading the page again, or use one of the safe links below.</p>
            </div>
            <div className="route-error-card__actions">
              <Link className="route-error-action route-error-action--primary" to={recoveryPath}>
                {recoveryPath === '/' ? <House aria-hidden="true" /> : <ArrowLeft aria-hidden="true" />}
                {recoveryLabel}
              </Link>
              {recoveryPath !== '/' ? <Link className="route-error-action" to="/"><House aria-hidden="true" />Homepage</Link> : null}
              <button className="route-error-action" type="button" onClick={() => window.location.reload()}>
                <RefreshCw aria-hidden="true" />Try again
              </button>
            </div>
          </section>
        </main>
      )
    }

    return this.props.children
  }
}

export default function RouteErrorBoundary({ children }: RouteErrorBoundaryProps) {
  const { pathname } = useLocation()
  const recovery = pathname.startsWith('/opportunities/') || pathname.startsWith('/programs/')
    ? { path: '/opportunities', label: 'Back to opportunities' }
    : pathname.startsWith('/events/')
      ? { path: '/events', label: 'Back to events' }
      : pathname.startsWith('/news/')
        ? { path: '/news', label: 'Back to news' }
        : { path: '/', label: 'Go to homepage' }

  // Reset a captured error after navigation without keying the boundary by the
  // URL. A pathname key remounted the complete admin shell on every sidebar
  // click and produced a visible empty frame between workspace sections.
  return <RouteErrorContent resetKey={pathname} recoveryPath={recovery.path} recoveryLabel={recovery.label}>{children}</RouteErrorContent>
}
