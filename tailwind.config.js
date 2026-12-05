/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        sage: {
          50: '#f4f7f4',
          100: '#e4ede4',
          200: '#c8dcc8',
          300: '#9fc2a0',
          400: '#72a174',
          500: '#4e8352',
          600: '#3b693f',
          700: '#2f5333',
          800: '#27432a',
          900: '#203723',
        },
      },
    },
  },
  plugins: [],
};
