/** @type {import('tailwindcss').Config} */
// Expendary palette: Navy #102440, Orange #FF783D, Amber #FFCA70, Mist #EEF3FA, Cream #FFFAF7
const orange = {
  50: '#FFF4EE', 100: '#FFE6D8', 200: '#FFCDB0', 300: '#FFB08A', 400: '#FF9660',
  500: '#FF8450', 600: '#FF783D', 700: '#E8601F', 800: '#B84A15', 900: '#7F340F', 950: '#3A1B0C',
};
const navy = {
  50: '#EEF3FA', 100: '#DCE6F4', 200: '#B9CCE8', 300: '#8AA7D2', 400: '#5A7DB3',
  500: '#355891', 600: '#223F70', 700: '#183157', 800: '#102440', 900: '#0B1A30', 950: '#071122',
};

module.exports = {
  content: [
    './pages/**/*.{js,ts,jsx,tsx,mdx}',
    './components/**/*.{js,ts,jsx,tsx,mdx}',
    './app/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  theme: {
    extend: {
      fontFamily: {
        sans: ['var(--font-poppins)', 'Poppins', 'ui-sans-serif', 'system-ui', 'sans-serif'],
      },
      colors: {
        // Existing pages use blue / purple / indigo for accents: remap them to the Expendary palette.
        blue: orange,
        purple: orange,
        violet: orange,
        indigo: navy,
        brand: {
          ...orange,
          DEFAULT: '#FF783D',
          navy: '#102440',
          orange: '#FF783D',
          amber: '#FFCA70',
          mist: '#EEF3FA',
          cream: '#FFFAF7',
        },
        navy,
        income: { DEFAULT: '#10b981', light: '#ecfdf5', dark: '#059669' },
        expense: { DEFAULT: '#ef4444', light: '#fef2f2', dark: '#dc2626' },
        transfer: { DEFAULT: '#355891', light: '#EEF3FA', dark: '#223F70' },
      },
      borderRadius: { '2xl': '1rem', '3xl': '1.5rem' },
      boxShadow: {
        card: '0 1px 3px 0 rgba(16, 36, 64, 0.05), 0 1px 2px -1px rgba(16, 36, 64, 0.05)',
        soft: '0 4px 20px -2px rgba(255, 120, 61, 0.12)',
      },
    },
  },
  plugins: [],
};
