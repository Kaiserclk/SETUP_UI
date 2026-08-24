/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,ts,jsx,tsx}"],
  theme: {
    extend: {
      colors: {
        // 深色主题色板
        bg: {
          base: "#0a0a0f",
          surface: "#13131a",
          elevated: "#1a1a24",
          glass: "rgba(20, 20, 30, 0.6)",
        },
        accent: {
          DEFAULT: "#f5a623",
          hover: "#ffc14d",
          glow: "rgba(245, 166, 35, 0.35)",
          dim: "rgba(245, 166, 35, 0.12)",
        },
        success: {
          DEFAULT: "#22c55e",
          glow: "rgba(34, 197, 94, 0.35)",
        },
        warning: "#f59e0b",
        text: {
          primary: "#f5f5f7",
          secondary: "#a1a1aa",
          tertiary: "#71717a",
          dim: "#52525b",
        },
        border: {
          subtle: "rgba(255, 255, 255, 0.08)",
          medium: "rgba(255, 255, 255, 0.15)",
          strong: "rgba(255, 255, 255, 0.25)",
        },
      },
      fontFamily: {
        sans: [
          "Inter",
          "SF Pro Display",
          "-apple-system",
          "BlinkMacSystemFont",
          "PingFang SC",
          "Microsoft YaHei",
          "sans-serif",
        ],
        // 几何宽体科技字体 — 用于产品名称标题
        display: [
          "Orbitron",
          "Michroma",
          "Inter",
          "PingFang SC",
          "sans-serif",
        ],
        // MiSans — 首页主/副标题（本地自托管）
        misans: ["MiSans", "PingFang SC", "Microsoft YaHei", "sans-serif"],
        mono: ["JetBrains Mono", "SF Mono", "monospace"],
      },
      animation: {
        "fade-in": "fadeIn 0.4s ease-out",
        "slide-up": "slideUp 0.5s ease-out",
        "pulse-glow": "pulseGlow 2s ease-in-out infinite",
        "spin-slow": "spin 3s linear infinite",
        "float": "float 6s ease-in-out infinite",
      },
      keyframes: {
        fadeIn: {
          "0%": { opacity: "0" },
          "100%": { opacity: "1" },
        },
        slideUp: {
          "0%": { opacity: "0", transform: "translateY(20px)" },
          "100%": { opacity: "1", transform: "translateY(0)" },
        },
        pulseGlow: {
          "0%, 100%": { boxShadow: "0 0 20px rgba(245, 166, 35, 0.3)" },
          "50%": { boxShadow: "0 0 40px rgba(245, 166, 35, 0.5)" },
        },
        float: {
          "0%, 100%": { transform: "translateY(0)" },
          "50%": { transform: "translateY(-10px)" },
        },
      },
      backdropBlur: {
        xs: "2px",
      },
      transitionTimingFunction: {
        "out-expo": "cubic-bezier(0.16, 1, 0.3, 1)",
        "spring": "cubic-bezier(0.34, 1.56, 0.64, 1)",
      },
    },
  },
  plugins: [],
};
