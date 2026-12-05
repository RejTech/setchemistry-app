/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        paper: '#fbfaf7',
        ink: '#1f2320',
        muted: '#6d716a',
        line: '#e7e3db',
        teal: {
          50: '#eef8f5',
          100: '#d6efe8',
          200: '#a9dfd3',
          300: '#74c7b7',
          400: '#42a996',
          500: '#218d7b',
          600: '#157f6d',
          700: '#12655a',
          800: '#115147',
          900: '#0f423b',
        },
        flame: {
          50: '#fff7ed',
          100: '#ffedd5',
          200: '#fed7aa',
          300: '#fdba74',
          400: '#fb923c',
          500: '#f97316',
          600: '#ea580c',
          700: '#c2410c',
        },
      },
      fontFamily: {
        sans: [
          '"Inter"',
          '"PingFang SC"',
          '"Microsoft YaHei"',
          'system-ui',
          'sans-serif',
        ],
        equation: ['Georgia', '"Times New Roman"', 'serif'],
      },
      borderRadius: {
        '2xl': '1.125rem',
        '3xl': '1.5rem',
      },
      boxShadow: {
        card: '0 1px 2px rgba(31,35,32,0.04), 0 12px 32px -24px rgba(31,35,32,0.25)',
        lift: '0 18px 50px -28px rgba(31,35,32,0.35)',
      },
    },
  },
  plugins: [],
};
