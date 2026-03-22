/** @type {import('tailwindcss').Config} */
export default {
  darkMode: "class",
  content: ["./index.html", "./src/**/*.{js,ts,jsx,tsx}"],
  theme: {
    extend: {
      fontFamily: {
        sans: ["Inter", "system-ui", "Segoe UI", "sans-serif"],
      },
      colors: {
        chat: {
          bg: "rgb(var(--chat-bg) / <alpha-value>)",
          panel: "rgb(var(--chat-panel) / <alpha-value>)",
          bubbleMine: "rgb(var(--chat-bubble-mine) / <alpha-value>)",
          bubbleOther: "rgb(var(--chat-bubble-other) / <alpha-value>)",
          border: "rgb(var(--chat-border) / <alpha-value>)",
          accent: "rgb(var(--chat-accent) / <alpha-value>)",
        },
      },
      boxShadow: {
        soft: "0 8px 30px rgb(0 0 0 / 0.12)",
      },
    },
  },
  plugins: [],
};
