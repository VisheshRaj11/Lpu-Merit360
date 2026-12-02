/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        cream: {
          50: '#FDFBF7',
          100: '#FAF6EF',
          200: '#F4EFE6',
          300: '#ECE5D8',
          400: '#DDD2C0',
          500: '#C5B59E',
        },
        obsidian: {
          950: '#090A0D',
          900: '#0D0E12',
          850: '#121419',
          800: '#171920',
          750: '#1E212A',
          700: '#252934',
        },
        coral: {
          500: '#FF5722',
          600: '#F04C18',
          700: '#D83E0E',
        },
        status: {
          verified: '#22C55E',
          review: '#F59E0B',
          rejected: '#EF4444',
        }
      },
      fontFamily: {
        serif: ['"Poppins"', 'system-ui', '-apple-system', 'sans-serif'],
        sans: ['"Poppins"', 'system-ui', '-apple-system', 'sans-serif'],
      },
      boxShadow: {
        'luxury': '0 20px 40px -15px rgba(0, 0, 0, 0.45)',
        'glow-coral': '0 0 25px -5px rgba(255, 87, 34, 0.35)',
        'inner-card': 'inset 0 1px 0 0 rgba(255, 255, 255, 0.08)',
      }
    },
  },
  plugins: [],
}
