import type { Config } from "tailwindcss";
import plugin from "tailwindcss/plugin";

const config: Config = {
  darkMode: "class",
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        // Timvo design system: token-backed, values live in globals.css.
        // Alpha modifiers (bg-accent/10) do not work on var() colours; use the *-bg tokens.
        accent: {
          DEFAULT: "var(--accent)",
          hover: "var(--accent-hover)",
          foreground: "var(--accent-foreground)",
          text: "var(--accent-text)",
          bg: "var(--accent-bg)",
        },
        success: {
          DEFAULT: "var(--success)",
          text: "var(--success-text)",
          bg: "var(--success-bg)",
          solid: "var(--success-solid)",
        },
        warning: { DEFAULT: "var(--amber)", text: "var(--warning-text)", bg: "var(--warning-bg)" },
        danger: { DEFAULT: "var(--red)", text: "var(--danger-text)", bg: "var(--danger-bg)" },
        surface: {
          app: "var(--bg-app)",
          card: "var(--bg-card)",
          side: "var(--bg-sidebar)",
          inset: "var(--bg-inset)",
        },
        ink: { DEFAULT: "var(--text-primary)", 2: "var(--text-secondary)", muted: "var(--text-muted)" },
        line: {
          DEFAULT: "var(--border)",
          strong: "var(--border-strong)",
          control: "var(--border-control)",
          divider: "var(--divider)",
        },
      },
      fontFamily: {
        sans: ["var(--font-sans)", "system-ui", "sans-serif"],
        mono: ["var(--font-mono)", "monospace"],
        serif: ["var(--font-serif)", "serif"],
      },
    },
  },
  plugins: [
    require("@tailwindcss/typography"),
    // Form fields stay at 16px on touch screens (iOS zooms below that) and drop to 14px with a mouse.
    plugin(({ addVariant }) => {
      addVariant("pointer-fine", "@media (pointer: fine)");
    }),
  ],
};

export default config;
