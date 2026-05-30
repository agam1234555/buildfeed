/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    './app/**/*.{js,ts,jsx,tsx,mdx}',
    './components/**/*.{js,ts,jsx,tsx,mdx}',
    './lib/**/*.{js,ts,jsx,tsx,mdx}',
    './hooks/**/*.{js,ts,jsx,tsx,mdx}'
  ],
  theme: {
    extend: {
      fontFamily: {
        mono: ['JetBrains Mono', 'Fira Code', 'monospace'],
        sans: ['Geist', 'Inter', 'system-ui', 'sans-serif'],
      },
      colors: {
        bg:      { DEFAULT: '#0a0a0a', 2: '#111111', 3: '#1a1a1a', 4: '#222222' },
        border:  { DEFAULT: '#2a2a2a', 2: '#333333' },
        green:   '#00e676',
        blue:    '#4da6ff',
        orange:  '#ff6b35',
        yellow:  '#ffd93d',
        purple:  '#b388ff',
        t1:      '#f0f0f0',
        t2:      '#888888',
        t3:      '#555555',
      },
      animation: {
        'slide-up':   'slideUp 0.3s ease forwards',
        'pulse-slow': 'pulse 2s ease-in-out infinite',
      },
      keyframes: {
        slideUp: {
          from: { opacity: 0, transform: 'translateY(8px)' },
          to:   { opacity: 1, transform: 'translateY(0)' },
        },
      },
    },
  },
  plugins: [],
}
