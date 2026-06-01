/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    './app/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  theme: {
    extend: {
      fontFamily: {
        display: ['var(--font-display)'],
        mono: ['var(--font-mono)'],
      },
      colors: {
        'bg-void': '#010409',
        'bg-panel': '#0a0f1e',
        'bg-card': '#0d1530',
        'border-glow': '#1a3a6e',
        'accent-blue': '#00aaff',
        'accent-cyan': '#00e5ff',
        'accent-green': '#00ff88',
        'accent-red': '#ff3355',
        'accent-gold': '#ffd700',
        'text-primary': '#e8f4ff',
        'text-secondary': '#6b8caa',
        'text-dim': '#2a4060',
      },
    },
  },
  plugins: [],
};
