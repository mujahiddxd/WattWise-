import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./app/**/*.{js,ts,jsx,tsx,mdx}",
    "./components/**/*.{js,ts,jsx,tsx,mdx}",
    "./lib/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        canvas: "var(--bg-canvas)",
        surface: "var(--bg-surface)",
        ink: {
          primary: "var(--ink-primary)",
          muted: "var(--ink-muted)",
        },
        volt: "var(--accent-volt)",
        energy: {
          green: "var(--accent-green)",
          red: "var(--accent-red)",
          violet: "var(--accent-violet)",
          blue: "var(--accent-blue)",
          orange: "var(--accent-orange)",
        },
      },
      fontFamily: {
        display: ["var(--font-space-grotesk)", "sans-serif"],
        sans: ["var(--font-plus-jakarta-sans)", "sans-serif"],
        mono: ["var(--font-jetbrains-mono)", "monospace"],
      },
      borderRadius: {
        none: "0px",
        chip: "2px",
      },
      boxShadow: {
        brutal: "4px 4px 0px #0A0A0A",
        "brutal-sm": "2px 2px 0px #0A0A0A",
        "brutal-md": "3px 3px 0px #0A0A0A",
        "brutal-lg": "6px 6px 0px #0A0A0A",
        "brutal-volt": "4px 4px 0px #FACC15",
      },
    },
  },
  plugins: [],
};

export default config;
