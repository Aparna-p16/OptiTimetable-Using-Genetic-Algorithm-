/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./optitimetable/src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        primary: "#1e3a8a",
        accent: "#cba25d",
      },
    },
  },
  plugins: [],
}