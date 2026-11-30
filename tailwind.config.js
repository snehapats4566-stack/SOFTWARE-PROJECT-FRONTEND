/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ['./src/**/*.{html,ts}'],
  theme: {
    extend: {
      colors: {
        canvas: 'var(--color-canvas)',
        magenta: 'var(--color-magenta)',
        violet: 'var(--color-violet)',
        neon: 'var(--color-green)',
        cyan: 'var(--color-cyan)',
        ember: 'var(--color-orange)',
      },
      fontFamily: {
        display: ['"Space Grotesk"', 'system-ui', 'sans-serif'],
        sans: ['Inter', 'system-ui', 'sans-serif'],
      },
      boxShadow: {
        glow: '0 0 40px color-mix(in srgb, var(--color-accent) 35%, transparent)',
      },
    },
  },
  plugins: [],
};
