import { alpha, createTheme } from '@mui/material/styles'

const navy = '#17324D'
const primary = '#087F8C'

export const adminTheme = createTheme({
  palette: {
    mode: 'light',
    primary: { main: primary, dark: '#055F69', light: '#DDF4F4' },
    secondary: { main: '#B33B72' },
    background: { default: '#F4F6F8', paper: '#FFFFFF' },
    text: { primary: '#172B3A', secondary: '#5A6B79' },
    divider: '#DEE5EA',
    success: { main: '#2E7D5B' },
    warning: { main: '#B46513' },
    error: { main: '#C53B3B' },
  },
  shape: { borderRadius: 10 },
  typography: {
    fontFamily: 'Inter, Roboto, "Segoe UI", sans-serif',
    h4: { color: navy, fontSize: '1.75rem', fontWeight: 750, letterSpacing: '-0.025em' },
    h6: { color: navy, fontSize: '1rem', fontWeight: 750 },
    button: { fontWeight: 700, textTransform: 'none' },
  },
  components: {
    MuiButton: {
      defaultProps: { disableElevation: true },
      styleOverrides: { root: { minHeight: 40, borderRadius: 8 } },
    },
    MuiCard: {
      styleOverrides: {
        root: {
          border: '1px solid #E1E7EB',
          boxShadow: '0 1px 2px rgba(23, 50, 77, 0.04)',
        },
      },
    },
    MuiChip: { styleOverrides: { root: { borderRadius: 6, fontWeight: 700 } } },
    MuiTableCell: { styleOverrides: { head: { color: navy, fontWeight: 750 } } },
    MuiListItemButton: {
      styleOverrides: {
        root: {
          borderRadius: 8,
          '&.Mui-selected': {
            backgroundColor: alpha(primary, 0.1),
            color: '#055F69',
          },
        },
      },
    },
  },
})
