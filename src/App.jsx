import { Route, Routes, useLocation } from 'react-router-dom'
import { useEffect } from 'react'
import SiteLayout from './components/layout/SiteLayout'
import HomePage from './pages/HomePage'
import MigrationPlaceholder from './pages/MigrationPlaceholder'
import { routeDefinitions } from './routes/routeDefinitions'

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
              element={<MigrationPlaceholder title={route.title} description={route.description} />}
            />
          ))}
        </Route>
      </Routes>
    </>
  )
}
