/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        ink: {
          DEFAULT: '#171717',
          50: '#F6F6F6',
          100: '#E7E7E7',
          200: '#CFCFCF',
          300: '#A8A8A8',
          400: '#7A7A7A',
          500: '#525252',
          600: '#3B3B3B',
          700: '#2A2A2A',
          800: '#1F1F1F',
          900: '#171717',
        },
        gold: {
          DEFAULT: '#C9A34E',
          50: '#FBF6EA',
          100: '#F6EBD2',
          200: '#EDD7A6',
          300: '#E0BF78',
          400: '#D5AE5F',
          500: '#C9A34E',
          600: '#A8853A',
          700: '#84672C',
          800: '#5F4A20',
          900: '#3E3015',
        },
        cream: {
          DEFAULT: '#FFF9F0',
          50: '#FFFDF9',
          100: '#FFF9F0',
          200: '#F7EFE1',
          300: '#EFE3CF',
        },
        line: '#E9E0D2',
        muted: '#7A7065',
      },
      fontFamily: {
        display: ['"Playfair Display"', 'Georgia', 'serif'],
        sans: ['Manrope', 'ui-sans-serif', 'system-ui', 'sans-serif'],
      },
      boxShadow: {
        soft: '0 10px 40px -12px rgba(23, 23, 23, 0.12)',
        lux: '0 24px 70px -24px rgba(23, 23, 23, 0.35)',
        gold: '0 12px 30px -12px rgba(201, 163, 78, 0.55)',
      },
      keyframes: {
        shimmer: { '100%': { transform: 'translateX(100%)' } },
        float: {
          '0%, 100%': { transform: 'translateY(0)' },
          '50%': { transform: 'translateY(-10px)' },
        },
      },
      animation: {
        shimmer: 'shimmer 1.6s infinite',
        float: 'float 6s ease-in-out infinite',
      },
    },
  },
  plugins: [],
};
