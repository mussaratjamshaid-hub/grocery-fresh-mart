/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        brand: {
          50: '#effaf2', 100: '#d8f3df', 200: '#b3e6c3', 300: '#80d29f', 400: '#4bb777',
          500: '#279b5a', 600: '#197d47', 700: '#16643b', 800: '#155032', 900: '#12422b', 950: '#082518',
        },
        cream: { 50: '#fdfbf6', 100: '#faf6ec', 200: '#f3ead4', 300: '#e9dab3' },
        citrus: { 400: '#f9b234', 500: '#f59e0b', 600: '#d97706' },
        ink: { 900: '#14231b', 700: '#33443a', 500: '#5d6d63', 300: '#a3b0a8' },
      },
      fontFamily: {
        display: ['Fraunces', 'Georgia', 'serif'],
        sans: ['"Plus Jakarta Sans"', 'system-ui', 'sans-serif'],
      },
      boxShadow: {
        card: '0 1px 2px rgba(20,35,27,.04), 0 4px 16px rgba(20,35,27,.06)',
        lift: '0 10px 30px -8px rgba(20,35,27,.18)',
      },
      keyframes: {
        'fade-up': { '0%': { opacity: 0, transform: 'translateY(12px)' }, '100%': { opacity: 1, transform: 'none' } },
        'slide-in': { '0%': { transform: 'translateX(100%)' }, '100%': { transform: 'none' } },
      },
      animation: { 'fade-up': 'fade-up .5s ease-out both', 'slide-in': 'slide-in .25s ease-out' },
    },
  },
  plugins: [],
};
