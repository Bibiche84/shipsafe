/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    "./app/**/*.{js,ts,jsx,tsx}",
    "./components/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        bg: {
          primary: "#08080D",
          secondary: "#0D0D14",
          card: "#111118",
        },
        border: "#1A1A2E",
        accent: {
          green: "#00FF88",
          red: "#FF3366",
          orange: "#FFB800",
          blue: "#3B82F6",
        },
      },
      fontFamily: {
        mono: ["JetBrains Mono", "monospace"],
      },
    },
  },
  plugins: [],
};
