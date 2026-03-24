/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx,ts,tsx}'],
  theme: {
    extend: {
      colors: {
        sanctum: {
          bg: '#0a0a0f',
          surface: '#111620',
          card: '#161d2e',
          border: '#1e2d45',
          blue: '#63b3ed',
          green: '#68d391',
          orange: '#f6ad55',
          red: '#fc8181',
          text: '#e8eaf0',
          muted: '#8892a4',
        }
      },
      fontFamily: {
        mono: ['JetBrains Mono', 'Fira Code', 'monospace'],
        display: ['Orbitron', 'sans-serif'],
      },
      animation: {
        'pulse-slow': 'pulse 3s ease-in-out infinite',
        'flicker': 'flicker 2s linear infinite',
        'scan': 'scan 4s linear infinite',
        'cursor-blink': 'cursor-blink 1s step-end infinite',
        'waveform': 'waveform 0.5s ease-in-out infinite alternate',
      },
      keyframes: {
        flicker: {
          '0%, 100%': { opacity: '1' },
          '50%': { opacity: '0.8' },
        },
        scan: {
          '0%': { transform: 'translateY(-100%)' },
          '100%': { transform: 'translateY(100vh)' },
        },
        'cursor-blink': {
          '0%, 100%': { opacity: '1' },
          '50%': { opacity: '0' },
        },
        waveform: {
          '0%': { transform: 'scaleY(0.3)' },
          '100%': { transform: 'scaleY(1)' },
        }
      }
    }
  },
  plugins: []
}
