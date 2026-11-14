import { Route, Routes, useLocation } from 'react-router-dom'
import { useEffect, type ReactNode } from 'react'
import SiteLayout from './components/layout/SiteLayout'
import HomePage from './pages/HomePage'
import MigrationPlaceholder from './pages/MigrationPlaceholder'
import OpportunitiesPage from './pages/OpportunitiesPage'
import OpportunityDetailPage from './pages/OpportunityDetailPage'
import ProgramDetailPage from './pages/ProgramDetailPage'
import { routeDefinitions } from './routes/routeDefinitions'

const migratedRoutes: Record<string, ReactNode> = {
  opportunities: <OpportunitiesPage />,
  'opportunities/:opportunityId': <OpportunityDetailPage />,
  'programs/:programId': <ProgramDetailPage />,
}

function ScrollToTop() {
  const { pathname } = useLocation()

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' })
  }, [pathname])

  return null
}

export default function App() {
  return (
    <>
      <ScrollToTop />
      <Routes>
        <Route element={<SiteLayout />}>
          <Route index element={<HomePage />} />
          {routeDefinitions.map((route) => (
            <Route
              key={route.path}
              path={route.path}
              element={
                migratedRoutes[route.path] ?? (
                  <MigrationPlaceholder title={route.title} description={route.description} />
                )
              }
            />
          ))}
        </Route>
      </Routes>
    </>
  )
}
