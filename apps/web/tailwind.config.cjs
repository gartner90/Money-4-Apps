/** @type {import('tailwindcss').Config} */
module.exports = {
  darkMode: ['class'],
  content: [
    './app/**/*.{js,ts,jsx,tsx,mdx}',
    './components/**/*.{js,ts,jsx,tsx,mdx}',
    './lib/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  theme: {
    extend: {
      colors: {
        // Dark backgrounds (greenish tint)
        'bg-base': '#0a0f0d',
        'bg-elevated': '#111815',
        'bg-overlay': '#1a2421',
        'surface-accent': '#1f3a32',

        // Brand colors (emerald/green)
        'brand-900': '#064e3b',
        'brand-700': '#047857',
        'brand-500': '#10b981',
        'brand-300': '#6ee7b7',

        // Teal/cyan
        'teal-500': '#14b8a6',
        'teal-300': '#5eead4',

        // Admin blue
        'admin-blue-dark': '#0d7a8e',
        'admin-blue': '#10a0b9',
        'admin-blue-light': '#20c0d9',

        // Text colors
        'text-primary': '#ffffff',
        'text-secondary': '#a7c5bd',
        'text-muted': '#6b8079',

        // Status colors
        'success': '#10b981',
        'warning': '#f59e0b',
        'danger': '#ef4444',
      },
      backgroundImage: {
        'gradient-hero': 'linear-gradient(135deg, #064e3b 0%, #0d9488 100%)',
        'gradient-card': 'linear-gradient(180deg, #111815 0%, #0a0f0d 100%)',
      },
      backgroundColor: {
        DEFAULT: '#0a0f0d',
      },
      textColor: {
        DEFAULT: '#ffffff',
      },
    },
  },
  plugins: [require('tailwindcss-animate')],
};
