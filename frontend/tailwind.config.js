/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      animation: {
        'fade-in': 'fadeIn 0.4s ease-out',
        'spin': 'spin 1s linear infinite',
      },
      keyframes: {
        fadeIn: {
          '0%': { opacity: '0' },
          '100%': { opacity: '1' },
        },
      },
    },
  },
  corePlugins: {
    // Disable unused features for smaller bundle
    preflight: true,
    container: false,
    float: false,
    clear: false,
    skew: false,
    caretColor: false,
    sepia: false,
    filter: false,
    backdropFilter: false,
    scroll: false,
  },
  plugins: [],
  // Purge unused styles in production
  purge: {
    enabled: process.env.NODE_ENV === 'production',
    content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
    options: {
      safelist: [
        'bg-gray-800',
        'bg-gray-700',
        'bg-blue-50',
        'text-white',
        'text-blue-800',
        'hover:bg-gray-700',
        'animate-spin'
      ]
    }
  }
}
