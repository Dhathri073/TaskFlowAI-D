/** @type {import('tailwindcss').Config} */
export default {
  darkMode: "class",
  content: ["./index.html", "./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        background:         "hsl(var(--background))",
        foreground:         "hsl(var(--foreground))",
        card:               "hsl(var(--card))",
        "card-foreground":  "hsl(var(--card-foreground))",
        primary:            "hsl(var(--primary))",
        "primary-foreground": "hsl(var(--primary-foreground))",
        muted:              "hsl(var(--muted))",
        "muted-foreground": "hsl(var(--muted-foreground))",
        accent:             "hsl(var(--accent))",
        border:             "hsl(var(--border))",
        destructive:        "hsl(var(--destructive))",
        success:            "hsl(var(--success))",
        warning:            "hsl(var(--warning))",
      },
      borderRadius: {
        lg:   "0.75rem",
        xl:   "1rem",
        "2xl": "1.25rem",
      },
      boxShadow: {
        soft:   "0 1px 3px 0 rgba(0,0,0,0.1), 0 1px 2px -1px rgba(0,0,0,0.06)",
        raised: "0 4px 14px -2px rgba(0,0,0,0.2), 0 2px 6px -2px rgba(0,0,0,0.1)",
        "glow-orange": "0 0 20px rgba(249,115,22,0.35)",
        "glow-sm":     "0 0 10px rgba(249,115,22,0.2)",
      },
      animation: {
        "fade-in-up": "fadeInUp 0.2s ease both",
        "toast-in":   "toast-in 0.22s ease both",
        "bell-ring":  "bell-ring 1.8s ease infinite",
        "robot-float":"robot-float 2.2s ease-in-out infinite",
      },
    },
  },
  plugins: [],
};
