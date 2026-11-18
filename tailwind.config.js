/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        cave: {
          950: '#07080A', // Deepest subterranean canvas
          900: '#0C0D10', // Dark stone background
          850: '#121418', // Card surface
          800: '#191C22', // Elevated hover surface
          700: '#262A34', // Chiseled border
          600: '#3D4251',
          400: '#8A91A5',
          200: '#D2D6E2',
          100: '#F0F2F7',
        },
        torch: {
          DEFAULT: '#F59E0B',
          glow: 'rgba(245, 158, 11, 0.15)',
          hover: '#D97706',
          dark: '#B45309',
        },
        magma: {
          DEFAULT: '#EF4444',
          glow: 'rgba(239, 68, 68, 0.18)',
        },
        moss: {
          DEFAULT: '#10B981',
          glow: 'rgba(16, 185, 129, 0.15)',
        },
      },
      fontFamily: {
        sans: ['Plus Jakarta Sans', 'Inter', 'system-ui', 'sans-serif'],
        display: ['Syne', 'Cinzel', 'serif'],
      },
      boxShadow: {
        'torch-glow': '0 0 24px -4px rgba(245, 158, 11, 0.25)',
        'magma-glow': '0 0 24px -4px rgba(239, 68, 68, 0.25)',
        'moss-glow': '0 0 20px -4px rgba(16, 185, 129, 0.25)',
        'cave-card': '0 4px 20px -2px rgba(0, 0, 0, 0.6), inset 0 1px 0 rgba(255, 255, 255, 0.06)',
      },
    },
  },
  plugins: [],
};
