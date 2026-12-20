import { Route, Routes, useLocation } from 'react-router-dom'
import { lazy, Suspense, useEffect, type ReactNode } from 'react'
import SiteLayout from './components/layout/SiteLayout'
import YndsedpModalProvider from './components/opportunities/YndsedpModalProvider'
import PublicRouteSkeleton from './components/layout/PublicRouteSkeleton'
import { AppointmentDialogProvider } from './components/appointments/AppointmentDialog'
import FormDialogProvider from './components/forms/FormDialogProvider'
import RouteErrorBoundary from './components/ui/RouteErrorBoundary'
import NotFoundPage from './pages/NotFoundPage'
import { routeDefinitions } from './routes/routeDefinitions'
import { getAdminBasePath } from './admin/adminPaths'
import AdminBootShell from './admin/components/AdminBootShell'
import LegacyAdminRedirect from './admin/LegacyAdminRedirect'
import ToastCenter from './components/ui/ToastCenter'
import SiteSeo from './components/seo/SiteSeo'

const AdminAuthRoute = lazy(() => import('./admin/auth/AdminAuthRoute'))
const AdminPasswordResetPage = lazy(() => import('./pages/AdminPasswordResetPage'))
const InterviewerLoginPage = lazy(() => import('./admin/yndsedp/InterviewerLoginPage'))
const InterviewDeskPage = lazy(() => import('./admin/yndsedp/InterviewDeskPage'))
const HomePage = lazy(() => import('./pages/HomePage'))
const OpportunitiesPage = lazy(() => import('./pages/OpportunitiesPage'))
const OpportunityDetailPage = lazy(() => import('./pages/OpportunityDetailPage'))
const ProgramDetailPage = lazy(() => import('./pages/ProgramDetailPage'))
const ServicesPage = lazy(() => import('./pages/ServicesPage'))
const JawanMarkazPage = lazy(() => import('./pages/JawanMarkazPage'))
const MentorsPage = lazy(() => import('./pages/MentorsPage'))
const MentorBookingPage = lazy(() => import('./pages/MentorBookingPage'))
const ContactPage = lazy(() => import('./pages/ContactPage'))
const EmergingYouthPage = lazy(() => import('./pages/EmergingYouthPage'))
const TalentedYouthPage = lazy(() => import('./pages/TalentedYouthPage'))
const ActiveYouthPage = lazy(() => import('./pages/ActiveYouthPage'))
const YouthProfilesPage = lazy(() => import('./pages/YouthProfilesPage'))
const AboutPage = lazy(() => import('./pages/AboutPage'))
const OfficialsPage = lazy(() => import('./pages/OfficialsPage'))
const ProjectsPage = lazy(() => import('./pages/ProjectsPage'))
const ContributionsPage = lazy(() => import('./pages/ContributionsPage'))
const ArchivePage = lazy(() => import('./pages/ArchivePage'))
const EventsPage = lazy(() => import('./pages/EventsPage'))
const EventDetailPage = lazy(() => import('./pages/EventDetailPage'))
const GalleryPage = lazy(() => import('./pages/GalleryPage'))
const NewsPage = lazy(() => import('./pages/NewsPage'))
const RegistrationPage = lazy(() => import('./pages/RegistrationPage'))
const ApplyPage = lazy(() => import('./pages/ApplyPage'))
const VolunteerPage = lazy(() => import('./pages/VolunteerPage'))
const ApplicationStatusPage = lazy(() => import('./pages/ApplicationStatusPage'))

function publicRoute(page: ReactNode) {
  return <Suspense fallback={<PublicRouteSkeleton />}>{page}</Suspense>
}

const migratedRoutes: Record<string, ReactNode> = {
  opportunities: publicRoute(<OpportunitiesPage />),
  'opportunities/:opportunityId': publicRoute(<OpportunityDetailPage />),
  'programs/:programId': publicRoute(<ProgramDetailPage />),
  services: publicRoute(<ServicesPage />),
  'jawan-markaz': publicRoute(<JawanMarkazPage />),
  leaders: publicRoute(<MentorsPage />),
  'mentor-booking': publicRoute(<MentorBookingPage />),
  contact: publicRoute(<ContactPage />),
  'emerging-youth': publicRoute(<EmergingYouthPage />),
  'talented-youth': publicRoute(<TalentedYouthPage />),
  'active-youth': publicRoute(<ActiveYouthPage />),
  'youth-profiles': publicRoute(<YouthProfilesPage />),
  about: publicRoute(<AboutPage />),
  officials: publicRoute(<OfficialsPage />),
  projects: publicRoute(<ProjectsPage />),
  contributions: publicRoute(<ContributionsPage />),
  archive: publicRoute(<ArchivePage />),
  events: publicRoute(<EventsPage />),
  'events/:eventId': publicRoute(<EventDetailPage />),
  gallery: publicRoute(<GalleryPage />),
  news: publicRoute(<NewsPage />),
  register: publicRoute(<RegistrationPage />),
  apply: publicRoute(<ApplyPage />),
  volunteer: publicRoute(<VolunteerPage />),
  'application-status': publicRoute(<ApplicationStatusPage />),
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
        <SiteSeo />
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
            <Route path="/admin" element={<LegacyAdminRedirect />} />
            <Route path="/admin/*" element={<LegacyAdminRedirect />} />
            <Route
              path="/interviewer/login"
              element={(
                <Suspense fallback={<AdminBootShell />}>
                  <InterviewerLoginPage />
                </Suspense>
              )}
            />
            <Route
              path="/interview-desk"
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
            <Route element={<YndsedpModalProvider><SiteLayout /></YndsedpModalProvider>}>
              <Route index element={publicRoute(<HomePage />)} />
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
