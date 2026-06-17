/** @type {import('tailwindcss').Config} */

export default {
  darkMode: "class",
  content: ["./index.html", "./src/**/*.{js,ts,jsx,tsx}"],
  theme: {
    container: {
      center: true,
    },
    extend: {
      colors: {
        'quantum-blue': '#00d4ff',
        'quantum-purple': '#9d4edd',
        'quantum-green': '#00ff88',
        'quantum-orange': '#ff9500',
        'quantum-red': '#ff6b6b',
        'quantum-yellow': '#ffd93d',
        'deep-space': '#0a0e27',
        'deep-space-light': '#0d1230',
      },
      fontFamily: {
        mono: ['JetBrains Mono', 'monospace'],
        sans: ['Inter', 'sans-serif'],
      },
      animation: {
        'glow-pulse': 'glow-pulse 2s ease-in-out infinite',
        'float': 'float 3s ease-in-out infinite',
        'shimmer': 'shimmer 2s linear infinite',
      },
    },
  },
  plugins: [],
};
