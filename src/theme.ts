import { createTheme } from '@mui/material/styles';

export const lightTheme = createTheme({
  palette: {
    mode: 'light',
    primary: {
      main: '#3b82f6', // Primary Blue
      contrastText: '#ffffff',
    },
    secondary: {
      main: '#10b981', // emerald-500
    },
    background: {
      default: '#ffffff', // White
      paper: '#ffffff', // White
    },
    text: {
      primary: '#1e293b', // Dark Grey
      secondary: '#64748b', // Slate
    },
    divider: '#e2e8f0', // Light divider
  },
  typography: {
    fontFamily: '"Inter", "Space Grotesk", sans-serif',
  },
  components: {
    MuiButton: {
      styleOverrides: {
        root: {
          textTransform: 'none',
          borderRadius: '8px',
        },
      },
    },
  },
});

export const darkTheme = createTheme({
  palette: {
    mode: 'dark',
    primary: {
      main: '#3b82f6', // Primary Blue
      contrastText: '#ffffff',
    },
    secondary: {
      main: '#10b981', // emerald-500
    },
    background: {
      default: '#121212', // Dark Grey
      paper: '#1e1e1e', // Card Dark Grey
    },
    text: {
      primary: '#ffffff', // White text
      secondary: '#a0a0a0', // Muted text
    },
    divider: '#2a2a2a', // Dark divider
  },
  typography: {
    fontFamily: '"Inter", "Space Grotesk", sans-serif',
  },
  components: {
    MuiButton: {
      styleOverrides: {
        root: {
          textTransform: 'none',
          borderRadius: '8px',
        },
      },
    },
  },
});
export type AppTheme = typeof lightTheme;
