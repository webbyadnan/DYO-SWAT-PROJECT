import { Component, type ErrorInfo, type ReactNode } from 'react'
import { Link, useLocation } from 'react-router-dom'

interface RouteErrorBoundaryProps {
  children: ReactNode
  resetKey?: string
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
      return (
        <div className="content-shell">
          <div className="prototype-note" role="alert">
            <strong>This page could not be displayed.</strong>
            <span>
              Please try again, or <Link to="/">return to the home page</Link>.
            </span>
          </div>
        </div>
      )
    }

    return this.props.children
  }
}

export default function RouteErrorBoundary({ children }: RouteErrorBoundaryProps) {
  const { pathname } = useLocation()

  // Reset a captured error after navigation without keying the boundary by the
  // URL. A pathname key remounted the complete admin shell on every sidebar
  // click and produced a visible empty frame between workspace sections.
  return <RouteErrorContent resetKey={pathname}>{children}</RouteErrorContent>
}
