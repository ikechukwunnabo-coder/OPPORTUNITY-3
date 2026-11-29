export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        navy: '#142B4A',
        'deep-navy': '#0B1F36',
        ivory: '#F8F5EE',
        gold: '#C9A45C',
        white: '#FFFFFF',
        success: '#16834A',
        warning: '#D99A26',
        error: '#C63C3C',
        line: '#E5DFD3',
        ink: '#334155',
      },
      fontFamily: {
        sans: ['Inter Variable', 'Inter', 'system-ui', 'sans-serif'],
      },
      boxShadow: {
        card: '0 1px 2px rgba(20, 43, 74, 0.06)',
        lift: '0 10px 30px rgba(11, 31, 54, 0.12)',
        panel: '0 18px 45px rgba(11, 31, 54, 0.10)',
      },
      borderRadius: {
        card: '14px',
        panel: '10px',
      },
      maxWidth: {
        app: '1440px',
      },
    },
  },
  plugins: [],
}