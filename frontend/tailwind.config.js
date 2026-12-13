export default {
  content: ["./index.html", "./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      fontFamily: {
        sans: ['"Plus Jakarta Sans"', "system-ui", "-apple-system", "sans-serif"],
        mono: ['"JetBrains Mono"', "ui-monospace", "SFMono-Regular", "monospace"],
      },
      colors: {
        paper: {
          DEFAULT: "#FAF8F5",
          subtle: "#F2EFE9",
          border: "#E2DDD3",
        },
        ink: {
          DEFAULT: "#171614",
          muted: "#57534E",
          faint: "#78716C",
        },
        accent: {
          DEFAULT: "#C2410C",
          hover: "#9A3412",
          soft: "#FFEDD5",
        },
      },
    },
  },
  plugins: [],
};
