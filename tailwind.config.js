/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ['./src/**/*.{js,jsx,ts,tsx}'],
  presets: [require('nativewind/preset')],
  theme: {
    extend: {
      colors: {
        brand: {
          50: '#f1f5f9',
          100: '#dce5f0',
          500: '#2c5282',
          600: '#1e3a5f',
          700: '#0f2540',
        },
      },
    },
  },
  plugins: [],
};
