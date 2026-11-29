/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,ts,jsx,tsx}"],
  theme: {
    extend: {
      colors: {
        navy: {
          DEFAULT: "#0F2942",
          50: "#F0F4F8",
          100: "#D9E2EC",
          200: "#BCCCDC",
          600: "#243B53",
          800: "#102A43",
          900: "#0F2942",
        },
        teal: {
          DEFAULT: "#0D9488",
          50: "#F0FDFA",
          100: "#CCFBF1",
          500: "#14B8A6",
          600: "#0D9488",
          700: "#0F766E",
        },
        mint: {
          DEFAULT: "#10B981",
          50: "#ECFDF5",
          100: "#D1FAE5",
          600: "#059669",
        },
        skyinfo: {
          DEFAULT: "#0284C7",
          50: "#F0F9FF",
          100: "#E0F2FE",
          600: "#0284C7",
        },
        amberwarn: {
          DEFAULT: "#D97706",
          50: "#FFFBEB",
          100: "#FEF3C7",
          600: "#D97706",
        },
        coral: {
          DEFAULT: "#E11D48",
          50: "#FFF1F2",
          100: "#FFE4E6",
          600: "#E11D48",
        },
        offwhite: "#F8FAFC",
      },
      fontFamily: {
        sans: [
          '"Plus Jakarta Sans"',
          '"Inter"',
          '"Noto Sans Devanagari"',
          '"Noto Sans Oriya"',
          "system-ui",
          "sans-serif",
        ],
      },
    },
  },
  plugins: [],
};
