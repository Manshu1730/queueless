/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        brand: { 50: '#eff3ff', 100: '#dfe8ff', 200: '#c5d5ff', 500: '#315ef7', 600: '#244be0', 700: '#1f3fc0', 900: '#17264c' },
        ink: '#18243b',
        muted: '#76849b',
        mint: '#23b98a',
        canvas: '#f6f8fc',
      },
      fontFamily: {
        sans: ['DM Sans', 'ui-sans-serif', 'system-ui', 'sans-serif'],
        display: ['Manrope', 'DM Sans', 'ui-sans-serif', 'sans-serif'],
      },
      boxShadow: {
        soft: '0 12px 40px rgba(29, 54, 105, 0.07)',
        card: '0 4px 16px rgba(28, 47, 88, 0.045)',
      },
      keyframes: {
        'soft-pulse': { '0%, 100%': { opacity: '1', transform: 'scale(1)' }, '50%': { opacity: '.55', transform: 'scale(.88)' } },
        'rise-in': { from: { opacity: '0', transform: 'translateY(8px)' }, to: { opacity: '1', transform: 'translateY(0)' } },
      },
      animation: { 'soft-pulse': 'soft-pulse 1.8s ease-in-out infinite', 'rise-in': 'rise-in .35s ease-out both' },
    },
  },
  plugins: [],
};
