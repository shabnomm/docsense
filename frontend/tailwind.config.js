/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ["./src/**/*.{js,ts,jsx,tsx,mdx}"],
  theme: {
    extend: {
      colors: {
        brand: {
          50:  "#EAF4FB",
          100: "#C8E6F5",
          200: "#9ACED0",
          500: "#2E86AB",
          700: "#1E3A5F",
          900: "#0F1F33",
        },
      },
      fontFamily: {
        sans: ["Inter", "system-ui", "sans-serif"],
      },
    },
  },
  plugins: [],
}
