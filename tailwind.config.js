/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,ts,jsx,tsx}"],
  theme: {
    extend: {
      colors: {
        abhaya: {
          maroon: "#9B111E",
          orange: "#EA580C",
          peach: "#FDBA74",
          cream: "#FFE6C7",
          ink: "#2A0A0E",
        },
      },
      fontFamily: {
        sans: ["Inter", "system-ui", "sans-serif"],
      },
    },
  },
  plugins: [],
};