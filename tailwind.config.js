/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
    "./App.tsx",
  ],
  theme: {
    extend: {
      colors: {
        'brand-primary': '#6A1B9A',
        'brand-secondary': '#4CAF50',
        'light-bg': '#F5F3F7',
        'dark-bg': '#120E16',
        'light-card': '#FFFFFF',
        'dark-card': '#1E1B22',
        'light-text': '#1F2937',
        'dark-text': '#F3F4F6',
      }
    },
  },
  plugins: [],
  darkMode: 'class',
}
