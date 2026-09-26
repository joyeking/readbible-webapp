import type { Config } from 'tailwindcss';

export default {
  content: ['./index.html', './src/**/*.{js,jsx,ts,tsx}'],
  darkMode: ['class', '.theme-dark'],
  theme: {
    extend: {
      colors: {
        parchment: '#f6eddd',
        cream: '#fff6e7',
        inset: '#f8ebd3',
        teal: {
          DEFAULT: '#0f766e',
          dark: '#115e59',
          light: '#2a9d8f',
        },
      },
      borderRadius: {
        panel: '22px',
      },
      boxShadow: {
        soft: '0 16px 34px rgba(42, 24, 8, 0.11)',
        card: '0 12px 24px rgba(24, 18, 12, 0.08)',
      },
      fontFamily: {
        ui: ['Trebuchet MS', 'Gill Sans', 'sans-serif'],
        reader: ['Palatino Linotype', 'Book Antiqua', 'Georgia', 'serif'],
      },
    },
  },
  plugins: [],
} satisfies Config;
