/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        lavender: {
          50: '#faf7fd',
          100: '#f4edf9',
          200: '#eadcf5',
          300: '#dcbee9',
          400: '#c595dc',
          500: '#ab6fcc',
          600: '#9453b5',
          700: '#7c4097',
          800: '#67367c',
          900: '#552f65',
        },
      },
    },
  },
  plugins: [],
}

