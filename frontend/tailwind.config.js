export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        brand: 'rgb(var(--color-brand) / <alpha-value>)',
        'brand-deep': 'rgb(var(--color-brand-deep) / <alpha-value>)',
        accent: 'rgb(var(--color-accent) / <alpha-value>)',
        'accent-on-dark': 'rgb(var(--color-accent-on-dark) / <alpha-value>)',
        'accent-on-light': 'rgb(var(--color-accent-on-light) / <alpha-value>)',
        'on-brand': 'rgb(var(--color-on-brand) / <alpha-value>)',
        'on-accent': 'rgb(var(--color-on-accent) / <alpha-value>)',
        navy: 'rgb(var(--color-brand) / <alpha-value>)',
        'deep-navy': 'rgb(var(--color-brand-deep) / <alpha-value>)',
        ivory: '#F8F5EE',
        gold: 'rgb(var(--color-accent) / <alpha-value>)',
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