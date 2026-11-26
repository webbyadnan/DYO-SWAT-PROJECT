import { Component, type ErrorInfo, type ReactNode } from 'react'
import { Link, useLocation } from 'react-router-dom'

interface RouteErrorBoundaryProps {
  children: ReactNode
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

  return <RouteErrorContent key={pathname}>{children}</RouteErrorContent>
}
