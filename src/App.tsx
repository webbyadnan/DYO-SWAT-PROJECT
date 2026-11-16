import { Route, Routes, useLocation } from 'react-router-dom'
import { useEffect, type ReactNode } from 'react'
import SiteLayout from './components/layout/SiteLayout'
import { AppointmentDialogProvider } from './components/appointments/AppointmentDialog'
import FormDialogProvider from './components/forms/FormDialogProvider'
import ApplicationStatusPage from './pages/ApplicationStatusPage'
import ApplyPage from './pages/ApplyPage'
import ContactPage from './pages/ContactPage'
import HomePage from './pages/HomePage'
import JawanMarkazPage from './pages/JawanMarkazPage'
import MentorBookingPage from './pages/MentorBookingPage'
import MentorsPage from './pages/MentorsPage'
import MigrationPlaceholder from './pages/MigrationPlaceholder'
import OpportunitiesPage from './pages/OpportunitiesPage'
import OpportunityDetailPage from './pages/OpportunityDetailPage'
import ProgramDetailPage from './pages/ProgramDetailPage'
import RegistrationPage from './pages/RegistrationPage'
import ServicesPage from './pages/ServicesPage'
import VolunteerPage from './pages/VolunteerPage'
import { routeDefinitions } from './routes/routeDefinitions'
import EmergingYouthPage from "./pages/EmergingYouthPage"
import TalentedYouthPage from "./pages/TalentedYouthPage"
import ActiveYouthPage from "./pages/ActiveYouthPage"
import YouthProfilesPage from "./pages/YouthProfilesPage"

import AboutPage from './pages/AboutPage'
import OfficialsPage from './pages/OfficialsPage'
import ProjectsPage from './pages/ProjectsPage'
import ContributionsPage from './pages/ContributionsPage'
import ArchivePage from './pages/ArchivePage'

import EventsPage from './pages/EventsPage'
import EventDetailPage from './pages/EventDetailPage'
import GalleryPage from './pages/GalleryPage'
import NewsPage from './pages/NewsPage'

const migratedRoutes: Record<string, ReactNode> = {
  opportunities: <OpportunitiesPage />,
  'opportunities/:opportunityId': <OpportunityDetailPage />,
  'programs/:programId': <ProgramDetailPage />,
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
  return (
    <AppointmentDialogProvider>
      <FormDialogProvider>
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
      </FormDialogProvider>
    </AppointmentDialogProvider>
  )
}
