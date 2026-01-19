/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        'baby-blue': '#A2D2FF',
        'baby-pink': '#FFC8DD',
        'baby-yellow': '#FFEF9F',
        'baby-green': '#CDEAC0',
        'baby-purple': '#CDB4DB',
      },
      fontFamily: {
        sans: ['"Comic Sans MS"', 'Bubblegum Sans', 'system-ui', 'sans-serif'],
      },
      animation: {
        'spin-slow': 'spin 3s linear infinite',
        'bounce-slow': 'bounce 3s infinite',
      }
    },
  },
  plugins: [],
}