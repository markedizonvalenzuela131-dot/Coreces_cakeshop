// ============================================================================
// CorecesCake - Styles Barrel Export
// ============================================================================

// CSS files are imported in main.tsx
// This file serves as a barrel export for style-related utilities

// Re-export classnames utility
export { cn } from '@/utils/helpers';

// Layout container class names (from globals.css)
export const containerPage = 'container-page';
export const containerNarrow = 'container-narrow';
export const containerWide = 'container-wide';

// Theme configuration
export const theme = {
  colors: {
    primary: '#8C493C',
    'primary-light': '#F5E7E0',
    'primary-dark': '#713A31',
    secondary: '#F7EFE8',
    accent: '#A8733E',
    'accent-light': '#F4EBDD',
    'accent-dark': '#805222',
    background: '#FFFBF7',
    'background-alt': '#FDF0F2',
    charcoal: {
      50: '#F5F5F4',
      100: '#E7E5E4',
      200: '#D6D3D1',
      300: '#A8A29E',
      400: '#78716C',
      500: '#57534E',
      600: '#44403C',
      700: '#292524',
      800: '#1C1917',
      900: '#0C0A09',
    },
    warm: {
      50: '#FDF8F3',
      100: '#FAF0E6',
      200: '#F5E0CC',
      300: '#EBC899',
      400: '#E0A966',
      500: '#D48A38',
      600: '#C06E1F',
      700: '#9A521A',
      800: '#784118',
      900: '#613517',
    },
    sage: {
      50: '#F3F7F2',
      100: '#E6EFE3',
      200: '#CDDFCA',
      300: '#A6C8A1',
      400: '#7AB074',
      500: '#55944D',
      600: '#40773C',
      700: '#345E32',
      800: '#2E4C2D',
      900: '#294027',
    },
    rose: {
      50: '#FFF1F2',
      100: '#FFE4E6',
      200: '#FECDD3',
      300: '#FDA2A9',
      400: '#FB7179',
      500: '#F43F4E',
      600: '#E11D38',
      700: '#BE1230',
      800: '#9F1230',
      900: '#881330',
    },
  },
  spacing: {
    0: '0',
    1: '0.25rem',
    2: '0.5rem',
    3: '0.75rem',
    4: '1rem',
    5: '1.25rem',
    6: '1.5rem',
    7: '1.75rem',
    8: '2rem',
    10: '2.5rem',
    12: '3rem',
    16: '4rem',
    20: '5rem',
    24: '6rem',
  },
  borderRadius: {
    none: '0',
    sm: '0.25rem',
    md: '0.375rem',
    lg: '0.5rem',
    xl: '0.75rem',
    '2xl': '1rem',
    '3xl': '1.5rem',
    full: '9999px',
  },
  shadows: {
    sm: '0 1px 2px 0 rgb(0 0 0 / 0.05)',
    md: '0 4px 6px -1px rgb(0 0 0 / 0.1), 0 2px 4px -2px rgb(0 0 0 / 0.1)',
    lg: '0 10px 15px -3px rgb(0 0 0 / 0.1), 0 4px 6px -4px rgb(0 0 0 / 0.1)',
    xl: '0 20px 25px -5px rgb(0 0 0 / 0.1), 0 8px 10px -6px rgb(0 0 0 / 0.1)',
    '2xl': '0 25px 50px -12px rgb(0 0 0 / 0.25)',
    inner: 'inset 0 2px 4px 0 rgb(0 0 0 / 0.05)',
  },
  transitions: {
    fast: '150ms ease',
    normal: '250ms ease',
    slow: '350ms ease',
  },
  zIndex: {
    dropdown: 100,
    sticky: 200,
    modal: 300,
    popover: 400,
    tooltip: 500,
    toast: 600,
  },
} as const;

export type Theme = typeof theme;