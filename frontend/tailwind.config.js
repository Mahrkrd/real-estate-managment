/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    './src/pages/**/*.{js,ts,jsx,tsx,mdx}',
    './src/components/**/*.{js,ts,jsx,tsx,mdx}',
    './src/app/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  theme: {
    extend: {
      colors: {
        primary: {
          DEFAULT: '#1A2A4C', // Premium Navy
          50: '#F8F9FC',
          100: '#EEF1F8',
          200: '#D9E2F0',
          300: '#C4D3E8',
          400: '#8FA8C4',
          500: '#5A7D9E',
          600: '#3D5976',
          700: '#2A3F54',
          800: '#1A2A4C',
          900: '#0F1823',
        },
        accent: {
          DEFAULT: '#FFD166', // Premium Gold
          50: '#FFFDF5',
          100: '#FFFBEB',
          200: '#FEF3D2',
          300: '#FEDAD2',
          400: '#FCC06C',
          500: '#FFD166',
          600: '#F4A534',
          700: '#D68910',
          800: '#B46D0B',
          900: '#8F5309',
        },
        background: '#FFFFFF',
        surface: '#F5F5F5',
        card: '#FFFFFF',
        text: '#222222',
        'text-light': '#666666',
      },
      fontFamily: {
        sans: ['Roboto', 'Open Sans', 'sans-serif'],
        heading: ['Montserrat', 'Poppins', 'sans-serif'],
      },
      borderRadius: {
        sm: '6px',
        md: '8px',
        lg: '12px',
        xl: '16px',
      },
      boxShadow: {
        sm: '0 1px 2px 0 rgba(0, 0, 0, 0.05)',
        md: '0 4px 6px -1px rgba(0, 0, 0, 0.1), 0 2px 4px -1px rgba(0, 0, 0, 0.06)',
        lg: '0 10px 15px -3px rgba(0, 0, 0, 0.1), 0 4px 6px -2px rgba(0, 0, 0, 0.05)',
        xl: '0 20px 25px -5px rgba(0, 0, 0, 0.1), 0 10px 10px -5px rgba(0, 0, 0, 0.04)',
      },
    },
  },
  plugins: [],
}