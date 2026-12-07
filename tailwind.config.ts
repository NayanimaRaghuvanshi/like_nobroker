import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./app/**/*.{ts,tsx}", "./components/**/*.{ts,tsx}"],
  theme: {
    // Breakpoints follow the FlatFinder spec: sm 480, md 640, lg 768, xl 1024, 2xl 1280.
    screens: { sm: "480px", md: "640px", lg: "768px", xl: "1024px", "2xl": "1280px" },
    extend: {
      // Hex values mirror the CSS variables in styles/globals.css; literal values
      // are used here so opacity modifiers (bg-primary/10) work.
      colors: {
        primary: { DEFAULT: "#6366F1", hover: "#4F46E5", light: "#EEF2FF", foreground: "#FFFFFF" },
        accent: { DEFAULT: "#F59E0B", hover: "#D97706", light: "#FFFBEB" },
        success: { DEFAULT: "#10B981", light: "#ECFDF5" },
        error: { DEFAULT: "#EF4444", light: "#FEF2F2" },
        warning: { DEFAULT: "#F97316", light: "#FFF7ED" },
        bg: "#F8FAFC",
        surface: "#FFFFFF",
        border: { DEFAULT: "#E2E8F0", hover: "#CBD5E1" },
        "text-primary": "#1E293B",
        "text-secondary": "#64748B",
        "text-muted": "#94A3B8",
      },
      fontFamily: {
        heading: ["var(--font-poppins)", "sans-serif"],
        sans: ["var(--font-inter)", "sans-serif"],
      },
      boxShadow: {
        sm: "var(--shadow-sm)",
        md: "var(--shadow-md)",
        lg: "var(--shadow-lg)",
        xl: "var(--shadow-xl)",
      },
      borderRadius: {
        sm: "var(--radius-sm)",
        md: "var(--radius-md)",
        lg: "var(--radius-md)",
        xl: "var(--radius-lg)",
        "2xl": "var(--radius-xl)",
      },
      keyframes: {
        bounceHeart: { "0%": { transform: "scale(0.8)" }, "50%": { transform: "scale(1.2)" }, "100%": { transform: "scale(1)" } },
        slideDown: { from: { opacity: "0", transform: "translateY(-4px)" }, to: { opacity: "1", transform: "translateY(0)" } },
        slideUp: { from: { transform: "translateY(100%)" }, to: { transform: "translateY(0)" } },
        fadeIn: { from: { opacity: "0" }, to: { opacity: "1" } },
        shimmer: { "100%": { transform: "translateX(100%)" } },
      },
      animation: {
        heart: "bounceHeart 300ms ease-out",
        "slide-down": "slideDown 200ms ease-out",
        "slide-up": "slideUp 250ms ease-out",
        "fade-in": "fadeIn 200ms ease-out",
      },
    },
  },
  plugins: [],
};
export default config;
