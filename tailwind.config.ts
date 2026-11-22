import type { Config } from "tailwindcss";

const config: Config = {
  darkMode: "class",
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      fontFamily: {
        sans: ["var(--font-plus-jakarta-sans)", "Plus Jakarta Sans", "sans-serif"],
      },
      colors: {
        background: "var(--background)",
        foreground: "var(--foreground)",
        primary: {
          DEFAULT: "#2563EB",
          hover: "#1D4ED8",
          light: "#EFF6FF",
          border: "#DBEAFE",
        },
        navy: "#0F2A5C",
        body: "#475569",
        border: "#E2E8F0",
        page: "#F8FAFC",
        success: {
          bg: "#DCFCE7",
          text: "#166534",
        },
        challenge: "#FACC15",
        star: "#F59E0B",
      },
      maxWidth: {
        content: "1120px",
      },
      borderRadius: {
        card: "16px",
        button: "10px",
      },
    },
  },
  plugins: [],
};
export default config;
