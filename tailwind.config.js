/** Les couleurs pointent vers des variables CSS (src/index.css) : le thème sombre
 *  change les valeurs sans toucher aux composants. */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        paper: 'var(--bg)', card: 'var(--card)', line: 'var(--border)',
        primary: 'var(--primary)', soft: 'var(--primary-soft)', onprimary: 'var(--on-primary)',
        brick: 'var(--brick)', ochre: 'var(--ochre)', sage: 'var(--sage)', sagesoft: 'var(--sage-soft)',
        ink: 'var(--text)', muted: 'var(--muted)',
      },
      fontFamily: {
        serif: ['"Fraunces Variable"', 'Georgia', 'serif'],
        sans: ['"Inter Tight Variable"', 'system-ui', 'sans-serif'],
        mono: ['"JetBrains Mono Variable"', 'ui-monospace', 'monospace'],
      },
      borderRadius: { card: '18px' },
      boxShadow: {
        warm: '0 18px 36px -34px var(--shadow)',
        warmlg: '0 24px 40px -30px var(--shadow)',
      },
      keyframes: { rise: { from: { opacity: 0, transform: 'translateY(10px)' }, to: { opacity: 1, transform: 'none' } } },
      animation: { rise: 'rise .45s ease both' },
    },
  },
  plugins: [],
};
