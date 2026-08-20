import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./app/**/*.{js,ts,jsx,tsx,mdx}",
    "./components/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        ink: "#17211b",
        muted: "#657269",
        canvas: "#f7f8f4",
        brand: {
          50: "#effaf4",
          100: "#d8f3e2",
          200: "#b3e6c8",
          500: "#238b57",
          600: "#176f44",
          700: "#135a39",
          900: "#123c2b"
        },
        accent: "#f1a73b"
      },
      boxShadow: {
        card: "0 12px 40px rgba(28, 56, 39, 0.08)"
      },
      borderRadius: {
        "2xl": "1.25rem"
      }
    },
  },
  plugins: [],
};

export default config;
