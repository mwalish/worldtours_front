/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        // Soft warm neutrals + ONE accent (deep acacia green). Token names are kept from the first design so every
        // existing page picks up the new look; `clay` and `accent` are the same single accent colour.
        ink: { DEFAULT: '#1c1b19', 700: '#34322f', 500: '#6b665e', 300: '#8f897f' },
        sand: { DEFAULT: '#faf9f7', 100: '#f3f1ed', 200: '#e8e4dc', 300: '#d9d3c7' },
        clay: { DEFAULT: '#14654f', 600: '#0f5140', 100: '#e5f0eb' },
        accent: { DEFAULT: '#14654f', 600: '#0f5140', 100: '#e5f0eb' },
        sector: { stay: '#14654f', transport: '#14654f', activity: '#14654f', local: '#14654f' },
      },
      fontFamily: {
        display: ['Fraunces', 'Georgia', 'serif'],
        sans: ['"Instrument Sans"', 'Inter', 'system-ui', 'sans-serif'],
      },
      boxShadow: {
        card: '0 1px 2px rgba(27,26,24,.04), 0 10px 30px -14px rgba(27,26,24,.12)',
        lift: '0 2px 4px rgba(27,26,24,.05), 0 24px 48px -20px rgba(27,26,24,.22)',
      },
      borderRadius: { '4xl': '2rem' },
    },
  },
  plugins: [],
};
