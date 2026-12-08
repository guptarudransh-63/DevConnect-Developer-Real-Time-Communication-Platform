/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        brand: {
          50: '#eef2ff',
          100: '#e0e7ff',
          500: '#5865f2',
          600: '#4752c4',
          700: '#3c45a5',
        },
        devDark: {
          950: '#111214', // deepest
          900: '#1e1f22', // server sidebar
          850: '#232428', // user footer bar
          800: '#2b2d31', // channel sidebar
          700: '#313338', // chat main area
          600: '#383a40', // input/cards
          500: '#404249', // hover state
          400: '#4e5058', // borders
        },
        devText: {
          normal: '#dbdee1',
          muted: '#949ba4',
          header: '#f2f3f5',
          interactive: '#b5bac1',
        },
        status: {
          online: '#23a55a',
          idle: '#f0b232',
          dnd: '#f23f43',
          offline: '#80848e',
        }
      },
    },
  },
  plugins: [],
}
