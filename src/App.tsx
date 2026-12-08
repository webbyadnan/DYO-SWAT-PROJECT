import { Route, Routes, useLocation } from 'react-router-dom'
import { lazy, Suspense, useEffect, type ReactNode } from 'react'
import SiteLayout from './components/layout/SiteLayout'
import { AppointmentDialogProvider } from './components/appointments/AppointmentDialog'
import FormDialogProvider from './components/forms/FormDialogProvider'
import RouteErrorBoundary from './components/ui/RouteErrorBoundary'
import ApplicationStatusPage from './pages/ApplicationStatusPage'
import ApplyPage from './pages/ApplyPage'
import ContactPage from './pages/ContactPage'
import HomePage from './pages/HomePage'
import JawanMarkazPage from './pages/JawanMarkazPage'
import MentorBookingPage from './pages/MentorBookingPage'
import MentorsPage from './pages/MentorsPage'
import NotFoundPage from './pages/NotFoundPage'
import OpportunitiesPage from './pages/OpportunitiesPage'
import OpportunityDetailPage from './pages/OpportunityDetailPage'
import ProgramDetailPage from './pages/ProgramDetailPage'
import RegistrationPage from './pages/RegistrationPage'
import ServicesPage from './pages/ServicesPage'
import VolunteerPage from './pages/VolunteerPage'
import { routeDefinitions } from './routes/routeDefinitions'
import { getAdminBasePath } from './admin/adminPaths'
import AdminBootShell from './admin/components/AdminBootShell'
import EmergingYouthPage from "./pages/EmergingYouthPage"
import TalentedYouthPage from "./pages/TalentedYouthPage"
import ActiveYouthPage from "./pages/ActiveYouthPage"
import YouthProfilesPage from "./pages/YouthProfilesPage"
import ToastCenter from './components/ui/ToastCenter'

import AboutPage from './pages/AboutPage'
import OfficialsPage from './pages/OfficialsPage'
import ProjectsPage from './pages/ProjectsPage'
import ContributionsPage from './pages/ContributionsPage'
import ArchivePage from './pages/ArchivePage'

import EventsPage from './pages/EventsPage'
import EventDetailPage from './pages/EventDetailPage'
import GalleryPage from './pages/GalleryPage'
import NewsPage from './pages/NewsPage'
import YndsedpPage from './pages/YndsedpPage'

const AdminAuthRoute = lazy(() => import('./admin/auth/AdminAuthRoute'))
const AdminPasswordResetPage = lazy(() => import('./pages/AdminPasswordResetPage'))
const InterviewerLoginPage = lazy(() => import('./admin/yndsedp/InterviewerLoginPage'))
const InterviewDeskPage = lazy(() => import('./admin/yndsedp/InterviewDeskPage'))

const migratedRoutes: Record<string, ReactNode> = {
  opportunities: <OpportunitiesPage />,
  'opportunities/:opportunityId': <OpportunityDetailPage />,
  'programs/:programId': <ProgramDetailPage />,
  'programs/:programSlug/apply': <YndsedpPage />,
  services: <ServicesPage />,
  'jawan-markaz': <JawanMarkazPage />,
  mentors: <MentorsPage />,
  'mentor-booking': <MentorBookingPage />,
  contact: <ContactPage />,
  'emerging-youth': <EmergingYouthPage />,
  'talented-youth': <TalentedYouthPage />,
  'active-youth': <ActiveYouthPage />,
  'youth-profiles': <YouthProfilesPage />,
  about: <AboutPage />,
  officials: <OfficialsPage />,
  projects: <ProjectsPage />,
  contributions: <ContributionsPage />,
  archive: <ArchivePage />,
  events: <EventsPage />,
  'events/:eventId': <EventDetailPage />,
  gallery: <GalleryPage />,
  news: <NewsPage />,
  register: <RegistrationPage />,
  apply: <ApplyPage />,
  volunteer: <VolunteerPage />,
  'application-status': <ApplicationStatusPage />,
  yndsedp: <YndsedpPage />,
  freecourse: <YndsedpPage />,
}

function ScrollToTop() {
  const { pathname, hash } = useLocation()

  useEffect(() => {
    if (hash) {
      const target = document.getElementById(hash.slice(1))

      if (target) {
        target.scrollIntoView({ block: 'start' })
        return
      }
    }

    window.scrollTo({ top: 0, behavior: 'instant' })
  }, [pathname, hash])

  return null
}

export default function App() {
  const adminBasePath = getAdminBasePath()

  return (
    <AppointmentDialogProvider>
      <FormDialogProvider>
        <ToastCenter />
        <ScrollToTop />
        <RouteErrorBoundary>
          <Routes>
            <Route
              path="/admin-password-reset"
              element={(
                <Suspense fallback={<AdminBootShell />}>
                  <AdminPasswordResetPage />
                </Suspense>
              )}
            />
            <Route
              path="/admin/interviewer/login"
              element={(
                <Suspense fallback={<AdminBootShell />}>
                  <InterviewerLoginPage />
                </Suspense>
              )}
            />
            <Route
              path="/admin/interview-desk"
              element={(
                <Suspense fallback={<AdminBootShell />}>
                  <InterviewDeskPage />
                </Suspense>
              )}
            />
            {adminBasePath ? (
              <Route
                path={`${adminBasePath}/*`}
                element={(
                  <Suspense fallback={<AdminBootShell />}>
                    <AdminAuthRoute />
                  </Suspense>
                )}
              />
            ) : null}
            <Route element={<SiteLayout />}>
              <Route index element={<HomePage />} />
              {routeDefinitions.map((route) => (
                <Route
                  key={route.path}
                  path={route.path}
                  element={migratedRoutes[route.path] ?? <NotFoundPage />}
                />
              ))}
              <Route path="*" element={<NotFoundPage />} />
            </Route>
          </Routes>
        </RouteErrorBoundary>
      </FormDialogProvider>
    </AppointmentDialogProvider>
  )
}
