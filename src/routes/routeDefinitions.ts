export interface RouteDefinition {
  path: string
  title: string
  description: string
}

export const routeDefinitions: RouteDefinition[] = [
  { path: 'emerging-youth', title: 'Emerging Youth', description: 'Young people building skills, confidence and community impact.' },
  { path: 'talented-youth', title: 'Talented Youth', description: 'Recognising creative, athletic, social and entrepreneurial talent.' },
  { path: 'active-youth', title: 'Active Youth of Swat', description: 'Youth leaders contributing across District Swat.' },
  { path: 'youth-profiles', title: 'Youth Profiles', description: 'Admin-reviewed profiles published with consent.' },
  { path: 'officials', title: 'DYO Leadership', description: 'Current and former District Youth Officers.' },
  { path: 'projects', title: 'Projects', description: 'Youth projects and district initiatives.' },
  { path: 'events', title: 'Events', description: 'Upcoming activities and completed event reports.' },
  { path: 'events/:eventId', title: 'Event Details', description: 'Event information, venue, registration and reports.' },
  { path: 'gallery', title: 'Gallery', description: 'Photos from DYO Swat activities.' },
  { path: 'news', title: 'News and Notices', description: 'Official announcements, reports and updates.' },
  { path: 'opportunities', title: 'Opportunities and Programs', description: 'Courses, training, scholarships, jobs and youth programs.' },
  { path: 'opportunities/:opportunityId', title: 'Opportunity Details', description: 'Eligibility, deadline and application information.' },
  { path: 'programs/:programId', title: 'Program Details', description: 'Program batches, trainers, venue and completion information.' },
  { path: 'programs/:programSlug/apply', title: 'Program Registration', description: 'Apply for a DYO Swat training program and check application status.' },
  { path: 'services', title: 'Youth Services', description: 'Guidance and support available through DYO Swat.' },
  { path: 'jawan-markaz', title: 'Jawan Markaz', description: 'Facilities, counselling, incubation and appointment services.' },
  { path: 'mentors', title: 'Mentors', description: 'Meet mentors and request an appointment.' },
  { path: 'mentor-booking', title: 'Book a Mentor', description: 'Request a mentorship appointment with DYO Swat.' },
  { path: 'about', title: 'About DYO Swat', description: 'Vision, mission and the role of the District Youth Office.' },
  { path: 'contact', title: 'Contact DYO Swat', description: 'Office details, directions and contact form.' },
  { path: 'contributions', title: 'Contributions', description: 'Volunteer, donation and public participation pathways.' },
  { path: 'archive', title: 'Archive', description: 'Past activities, documents and reports.' },
  { path: 'apply', title: 'Apply', description: 'Submit an application for an opportunity.' },
  { path: 'register', title: 'Youth Registration', description: 'Register youth talent and achievements.' },
  { path: 'volunteer', title: 'Volunteer', description: 'Join volunteer activities in District Swat.' },
  { path: 'application-status', title: 'Application Status', description: 'Check an application using its reference number.' },
  { path: 'yndsedp', title: 'YNDSEDP Program Registration', description: 'Apply for Youth NexGen Digital Skills & Entrepreneurship Development Program and check application status.' },
  { path: 'freecourse', title: 'YNDSEDP Free Course Registration', description: 'Apply for YNDSEDP free courses and check application status.' },
]
