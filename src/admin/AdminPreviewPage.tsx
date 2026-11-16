import { useState, type ReactNode } from 'react'
import {
  Alert,
  AppBar,
  Avatar,
  Box,
  Button,
  Card,
  CardContent,
  Chip,
  CircularProgress,
  CssBaseline,
  Divider,
  Drawer,
  IconButton,
  List,
  ListItemButton,
  ListItemIcon,
  ListItemText,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  ThemeProvider,
  Toolbar,
  Tooltip,
  Typography,
  useMediaQuery,
} from '@mui/material'
import {
  Bell,
  CalendarDays,
  ChevronRight,
  CircleHelp,
  FileCheck2,
  GalleryHorizontalEnd,
  House,
  Menu,
  Newspaper,
  Plus,
  Search,
  Settings,
  ShieldCheck,
  Users,
  X,
  type LucideIcon,
} from 'lucide-react'
import { ErrorBoundary, type FallbackProps } from 'react-error-boundary'
import { adminTheme } from './adminTheme'

const drawerWidth = 264

interface NavigationItem {
  label: string
  icon: LucideIcon
  badge?: number
}

interface StatItem {
  label: string
  value: string
  helper: string
  icon: LucideIcon
  tone: string
}

interface ReviewItem {
  reference: string
  applicant: string
  type: string
  submitted: string
  status: 'New' | 'Reviewing' | 'Needs information'
}

const navigation: NavigationItem[] = [
  { label: 'Dashboard', icon: House },
  { label: 'Applications', icon: FileCheck2, badge: 12 },
  { label: 'Youth registry', icon: Users, badge: 5 },
  { label: 'Programs & events', icon: CalendarDays },
  { label: 'News & content', icon: Newspaper },
  { label: 'Media library', icon: GalleryHorizontalEnd },
  { label: 'Site settings', icon: Settings },
]

const stats: StatItem[] = [
  { label: 'Awaiting review', value: '17', helper: '12 applications · 5 profiles', icon: FileCheck2, tone: '#EAF5F5' },
  { label: 'Open registrations', value: '4', helper: '2 deadlines this week', icon: CalendarDays, tone: '#FFF4E5' },
  { label: 'Upcoming events', value: '3', helper: 'Next event in 6 days', icon: Bell, tone: '#F3ECF7' },
  { label: 'Published profiles', value: '28', helper: 'All consent records verified', icon: ShieldCheck, tone: '#EAF4ED' },
]

const reviews: ReviewItem[] = [
  { reference: 'APP-26-1048', applicant: 'Demo applicant', type: 'Digital skills', submitted: 'Today, 10:24', status: 'New' },
  { reference: 'YTH-26-0312', applicant: 'Demo youth profile', type: 'Youth registry', submitted: 'Today, 09:10', status: 'Reviewing' },
  { reference: 'VOL-26-0087', applicant: 'Demo volunteer', type: 'Volunteer', submitted: 'Yesterday', status: 'Needs information' },
]

function icon(iconComponent: LucideIcon, size = 20) {
  const Icon = iconComponent
  return <Icon aria-hidden="true" size={size} strokeWidth={1.9} />
}

function Navigation({ onSelect }: { onSelect?: () => void }) {
  return (
    <>
      <Toolbar sx={{ minHeight: '72px !important', px: 2.5, gap: 1.4 }}>
        <Avatar src="/assets/images/dyo-swat-logo.png" alt="" variant="rounded" sx={{ width: 38, height: 38, bgcolor: '#fff' }} />
        <Box sx={{ minWidth: 0 }}>
          <Typography variant="subtitle2" color="#17324D" noWrap sx={{ fontWeight: 800 }}>DYO Swat</Typography>
          <Typography variant="caption" color="text.secondary" noWrap>Operations console</Typography>
        </Box>
      </Toolbar>
      <Divider />
      <List aria-label="Admin sections" sx={{ px: 1.5, py: 2 }}>
        {navigation.map((item, index) => (
          <ListItemButton key={item.label} selected={index === 0} onClick={onSelect} sx={{ mb: 0.5 }}>
            <ListItemIcon sx={{ minWidth: 38, color: 'inherit' }}>{icon(item.icon)}</ListItemIcon>
            <ListItemText primary={<Typography variant="body2" sx={{ fontWeight: index === 0 ? 750 : 600 }}>{item.label}</Typography>} />
            {item.badge ? <Chip label={item.badge} size="small" color="primary" variant="outlined" /> : null}
          </ListItemButton>
        ))}
      </List>
      <Box sx={{ mt: 'auto', p: 2 }}>
        <Alert severity="info" icon={icon(ShieldCheck)} sx={{ alignItems: 'flex-start', '& .MuiAlert-message': { fontSize: 12 } }}>
          Private records stay protected and every admin change will be audited.
        </Alert>
      </Box>
    </>
  )
}

function StatCard({ item }: { item: StatItem }) {
  return (
    <Card>
      <CardContent sx={{ p: 2.5, '&:last-child': { pb: 2.5 } }}>
        <Stack direction="row" sx={{ justifyContent: 'space-between', alignItems: 'flex-start', gap: 2 }}>
          <Box>
            <Typography variant="body2" color="text.secondary" sx={{ fontWeight: 650 }}>{item.label}</Typography>
            <Typography variant="h4" sx={{ mt: 0.6 }}>{item.value}</Typography>
          </Box>
          <Avatar variant="rounded" sx={{ bgcolor: item.tone, color: '#17324D', width: 42, height: 42 }}>{icon(item.icon)}</Avatar>
        </Stack>
        <Typography variant="caption" color="text.secondary" sx={{ mt: 1.7, display: 'block' }}>{item.helper}</Typography>
      </CardContent>
    </Card>
  )
}

function statusColor(status: ReviewItem['status']): 'info' | 'warning' | 'default' {
  if (status === 'New') return 'info'
  if (status === 'Needs information') return 'warning'
  return 'default'
}

function DashboardContent() {
  return (
    <Box component="main" sx={{ flex: 1, minWidth: 0, p: { xs: 2, sm: 3, lg: 4 } }}>
      <Stack direction={{ xs: 'column', sm: 'row' }} sx={{ justifyContent: 'space-between', alignItems: { xs: 'stretch', sm: 'center' }, gap: 2 }}>
        <Box>
          <Typography variant="h4">Good morning</Typography>
          <Typography color="text.secondary" sx={{ mt: 0.5 }}>Here is what needs attention across DYO Swat.</Typography>
        </Box>
        <Stack direction="row" sx={{ gap: 1 }}>
          <Button variant="outlined" startIcon={icon(Search, 18)}>Search</Button>
          <Button variant="contained" startIcon={icon(Plus, 18)}>Create</Button>
        </Stack>
      </Stack>

      <Alert severity="warning" sx={{ mt: 3 }} action={<Button color="inherit" size="small">Review deadlines</Button>}>
        Two registration deadlines are within the next seven days.
      </Alert>

      <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', sm: 'repeat(2, 1fr)', xl: 'repeat(4, 1fr)' }, gap: 2, mt: 3 }}>
        {stats.map((item) => <StatCard key={item.label} item={item} />)}
      </Box>

      <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', xl: 'minmax(0, 2fr) minmax(280px, 1fr)' }, gap: 2, mt: 2 }}>
        <Card>
          <CardContent sx={{ p: 0 }}>
            <Stack direction="row" sx={{ justifyContent: 'space-between', alignItems: 'center', p: 2.5 }}>
              <Box>
                <Typography variant="h6">Review queue</Typography>
                <Typography variant="body2" color="text.secondary">Newest submissions requiring action</Typography>
              </Box>
              <Button endIcon={icon(ChevronRight, 17)}>View all</Button>
            </Stack>
            <Divider />
            <TableContainer>
              <Table size="small" aria-label="Demo review queue">
                <TableHead>
                  <TableRow>
                    <TableCell>Reference</TableCell>
                    <TableCell>Applicant</TableCell>
                    <TableCell>Type</TableCell>
                    <TableCell>Submitted</TableCell>
                    <TableCell>Status</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {reviews.map((row) => (
                    <TableRow key={row.reference} hover sx={{ cursor: 'pointer' }}>
                      <TableCell><Typography variant="body2" sx={{ fontWeight: 750 }}>{row.reference}</Typography></TableCell>
                      <TableCell>{row.applicant}</TableCell>
                      <TableCell>{row.type}</TableCell>
                      <TableCell>{row.submitted}</TableCell>
                      <TableCell><Chip label={row.status} size="small" color={statusColor(row.status)} variant="outlined" /></TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </TableContainer>
          </CardContent>
        </Card>

        <Card>
          <CardContent sx={{ p: 2.5 }}>
            <Typography variant="h6">System readiness</Typography>
            <Typography variant="body2" color="text.secondary" sx={{ mt: 0.4 }}>Foundation status for this preview</Typography>
            <Stack divider={<Divider flexItem />} sx={{ mt: 2 }}>
              {[
                ['Dashboard design system', 'Ready', 'success'],
                ['Supabase connection', 'Configured', 'info'],
                ['Admin authentication', 'Next phase', 'warning'],
                ['Email notifications', 'Waiting for domain', 'default'],
              ].map(([label, state, color]) => (
                <Stack key={label} direction="row" sx={{ justifyContent: 'space-between', alignItems: 'center', gap: 2, py: 1.5 }}>
                  <Typography variant="body2" sx={{ fontWeight: 650 }}>{label}</Typography>
                  <Chip label={state} size="small" color={color as 'success' | 'info' | 'warning' | 'default'} variant="outlined" />
                </Stack>
              ))}
            </Stack>
          </CardContent>
        </Card>
      </Box>

      <Typography variant="caption" color="text.secondary" sx={{ mt: 2, display: 'block' }}>
        Design preview only — all names and counts shown here are demo data, not official records.
      </Typography>
    </Box>
  )
}

function AdminShell() {
  const desktop = useMediaQuery(adminTheme.breakpoints.up('md'))
  const [mobileOpen, setMobileOpen] = useState(false)

  return (
    <Box sx={{ display: 'flex', minHeight: '100vh', bgcolor: 'background.default' }}>
      <AppBar position="fixed" color="inherit" elevation={0} sx={{ borderBottom: '1px solid', borderColor: 'divider', ml: { md: `${drawerWidth}px` }, width: { md: `calc(100% - ${drawerWidth}px)` } }}>
        <Toolbar sx={{ minHeight: '64px !important', gap: 1 }}>
          {!desktop ? (
            <IconButton
              aria-label="Open navigation"
              aria-expanded={mobileOpen}
              onClick={(event) => {
                event.stopPropagation()
                setMobileOpen(true)
              }}
            >
              {icon(Menu)}
            </IconButton>
          ) : null}
          <Typography variant="subtitle1" color="#17324D" sx={{ flex: 1, fontWeight: 750 }}>Dashboard</Typography>
          <Tooltip title="Help"><IconButton aria-label="Help">{icon(CircleHelp)}</IconButton></Tooltip>
          <Tooltip title="Notifications"><IconButton aria-label="Notifications">{icon(Bell)}</IconButton></Tooltip>
          <Divider orientation="vertical" flexItem sx={{ mx: 0.5, my: 1.5 }} />
          <Avatar sx={{ width: 34, height: 34, bgcolor: 'primary.main', fontSize: 13 }}>AD</Avatar>
        </Toolbar>
      </AppBar>

      <Box component="nav" aria-label="Admin navigation" sx={{ width: { md: drawerWidth }, flexShrink: { md: 0 } }}>
        <Drawer variant="permanent" open sx={{ display: { xs: 'none', md: 'block' }, '& .MuiDrawer-paper': { width: drawerWidth, boxSizing: 'border-box' } }}>
          <Navigation />
        </Drawer>
        <Drawer variant="temporary" open={mobileOpen} onClose={() => setMobileOpen(false)} ModalProps={{ keepMounted: true }} sx={{ display: { xs: 'block', md: 'none' }, '& .MuiDrawer-paper': { width: drawerWidth } }}>
          <Box sx={{ position: 'absolute', top: 14, right: 8, zIndex: 1 }}><IconButton aria-label="Close navigation" onClick={() => setMobileOpen(false)}>{icon(X)}</IconButton></Box>
          <Navigation onSelect={() => setMobileOpen(false)} />
        </Drawer>
      </Box>

      <Box sx={{ display: 'flex', flex: 1, minWidth: 0, pt: '64px' }}><DashboardContent /></Box>
    </Box>
  )
}

function PreviewError({ error, resetErrorBoundary }: FallbackProps) {
  const message = error instanceof Error ? error.message : 'Unknown preview error'

  return (
    <Box sx={{ minHeight: '100vh', display: 'grid', placeItems: 'center', p: 3, bgcolor: 'background.default' }}>
      <Card sx={{ maxWidth: 520 }}><CardContent sx={{ p: 3 }}>
        <Alert severity="error">The dashboard preview could not load.</Alert>
        <Typography variant="body2" color="text.secondary" sx={{ my: 2 }}>{message}</Typography>
        <Button variant="contained" onClick={resetErrorBoundary}>Try again</Button>
      </CardContent></Card>
    </Box>
  )
}

export default function AdminPreviewPage(): ReactNode {
  return (
    <ThemeProvider theme={adminTheme}>
      <CssBaseline />
      <ErrorBoundary FallbackComponent={PreviewError}>
        <AdminShell />
      </ErrorBoundary>
    </ThemeProvider>
  )
}

export function AdminPreviewLoading() {
  return <Box sx={{ minHeight: '100vh', display: 'grid', placeItems: 'center' }}><CircularProgress aria-label="Loading admin preview" /></Box>
}
