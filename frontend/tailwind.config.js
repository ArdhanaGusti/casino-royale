/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        casino: {
          black: '#0a0a0f',
          dark: '#12121a',
          card: '#1a1a2e',
          border: '#2a2a3e',
          gold: '#f5c518',
          amber: '#e8a020',
          green: '#00c853',
          red: '#f44336',
          purple: '#7c3aed',
          blue: '#1d4ed8',
        },
      },
      fontFamily: {
        display: ['"Playfair Display"', 'serif'],
        body: ['"DM Sans"', 'sans-serif'],
        mono: ['"JetBrains Mono"', 'monospace'],
      },
      animation: {
        'spin-slow': 'spin 3s linear infinite',
        'pulse-gold': 'pulseGold 2s ease-in-out infinite',
        'float': 'float 3s ease-in-out infinite',
        'slot-spin': 'slotSpin 0.3s linear infinite',
        'coin-flip': 'coinFlip 0.6s ease-in-out',
        'dice-roll': 'diceRoll 0.8s ease-out',
        'bounce-in': 'bounceIn 0.5s cubic-bezier(0.68, -0.55, 0.265, 1.55)',
        'roulette-spin': 'rouletteSpin 3s cubic-bezier(0.17, 0.67, 0.12, 1)',
        'shimmer': 'shimmer 1.5s infinite',
        'glow': 'glow 2s ease-in-out infinite',
      },
      keyframes: {
        pulseGold: {
          '0%, 100%': { boxShadow: '0 0 5px #f5c518, 0 0 10px #f5c518' },
          '50%': { boxShadow: '0 0 20px #f5c518, 0 0 40px #f5c518, 0 0 60px #f5c518' },
        },
        float: {
          '0%, 100%': { transform: 'translateY(0px)' },
          '50%': { transform: 'translateY(-10px)' },
        },
        slotSpin: {
          '0%': { transform: 'translateY(0)' },
          '100%': { transform: 'translateY(-100%)' },
        },
        coinFlip: {
          '0%': { transform: 'rotateY(0deg)' },
          '100%': { transform: 'rotateY(720deg)' },
        },
        diceRoll: {
          '0%': { transform: 'rotate(0deg) scale(1)' },
          '25%': { transform: 'rotate(90deg) scale(0.8)' },
          '50%': { transform: 'rotate(180deg) scale(1.2)' },
          '75%': { transform: 'rotate(270deg) scale(0.9)' },
          '100%': { transform: 'rotate(360deg) scale(1)' },
        },
        bounceIn: {
          '0%': { transform: 'scale(0.3)', opacity: '0' },
          '50%': { transform: 'scale(1.05)' },
          '70%': { transform: 'scale(0.9)' },
          '100%': { transform: 'scale(1)', opacity: '1' },
        },
        rouletteSpin: {
          '0%': { transform: 'rotate(0deg)' },
          '100%': { transform: 'rotate(1440deg)' },
        },
        shimmer: {
          '0%': { backgroundPosition: '-200% 0' },
          '100%': { backgroundPosition: '200% 0' },
        },
        glow: {
          '0%, 100%': { filter: 'brightness(1)' },
          '50%': { filter: 'brightness(1.3) saturate(1.5)' },
        },
      },
      backgroundImage: {
        'casino-gradient': 'linear-gradient(135deg, #0a0a0f 0%, #12121a 50%, #1a1a2e 100%)',
        'gold-gradient': 'linear-gradient(135deg, #f5c518, #e8a020, #f5c518)',
        'green-gradient': 'linear-gradient(135deg, #00c853, #00a844)',
        'card-gradient': 'linear-gradient(145deg, #1a1a2e, #12121a)',
        'shimmer-gradient': 'linear-gradient(90deg, transparent, rgba(245,197,24,0.2), transparent)',
      },
    },
  },
  plugins: [],
}
