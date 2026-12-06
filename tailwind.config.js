import defaultTheme from "tailwindcss/defaultTheme";

/** @type {import('tailwindcss').Config} */
export default {
  content: ["./resources/views/**/*.blade.php", "./resources/js/**/*.{js,jsx}"],
  theme: {
    extend: {
      fontFamily: {
        // Lexend first; the others step in for the letters it lacks (see languages in src/i18n.jsx).
        sans: ["Lexend", "Readex Pro", "Onest", "Noto Sans Devanagari", "Noto Sans Bengali", "Noto Sans JP", ...defaultTheme.fontFamily.sans],
      },
      colors: {
        // The theme color, set at runtime from src/theme.js (Settings → Color theme).
        brand: Object.fromEntries(
          [50, 100, 200, 300, 400, 500, 600, 700, 800, 900, 950].map((step) => [step, `rgb(var(--brand-${step}) / <alpha-value>)`]),
        ),
        // The theme's accent, reserved for "look here" moments (time's up, winner),
        // and the text color that reads on it.
        sun: "rgb(var(--sun) / <alpha-value>)",
        "sun-ink": "rgb(var(--sun-ink) / <alpha-value>)",
      },
    },
  },
  plugins: [],
};
