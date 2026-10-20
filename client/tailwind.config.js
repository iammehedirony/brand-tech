export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        primary: {
          DEFAULT: '#ff6a00',
          hover: '#e85d00',
          bright: '#ffa133',
          deep: '#ff3d00',
        },
        background: 'var(--bt-bg, #07070a)',
        surface: 'var(--bt-surface, rgba(255, 255, 255, 0.065))',
        foreground: 'var(--bt-text, #f4f4f6)',
        muted: 'var(--bt-muted, #a5a8b0)',
        line: 'var(--bt-border, rgba(255, 255, 255, 0.13))',
        charcoal: '#1c1c1e',
        ink: '#0a0a0a',
      },
      fontFamily: {
        sans: [
          'Poppins',
          '"Noto Sans Bengali"',
          'Inter',
          'system-ui',
          'sans-serif',
        ],
        display: [
          'Poppins',
          '"Noto Sans Bengali"',
          'Inter',
          'system-ui',
          'sans-serif',
        ],
      },
      backgroundImage: {
        'brand-gradient':
          'linear-gradient(135deg, #ffa133 0%, #ff5a00 55%, #ff3d00 100%)',
        'glass-gradient':
          'linear-gradient(145deg, rgba(255, 255, 255, 0.10), rgba(255, 255, 255, 0.035))',
        'page-glow':
          'radial-gradient(640px 480px at 8% -5%, rgba(255, 106, 0, 0.31), transparent 62%), radial-gradient(720px 560px at 105% 35%, rgba(255, 61, 0, 0.20), transparent 62%), radial-gradient(620px 520px at 25% 108%, rgba(255, 138, 0, 0.19), transparent 62%), linear-gradient(165deg, #0a0a0d, #121216)',
      },
      boxShadow: {
        glass:
          '0 12px 40px rgba(0, 0, 0, 0.35), inset 0 1px 0 rgba(255, 255, 255, 0.14)',
        glow: '0 8px 28px rgba(255, 106, 0, 0.25)',
        'glow-lg': '0 20px 56px rgba(255, 106, 0, 0.20)',
      },
      borderRadius: {
        '4xl': '2rem',
      },
      maxWidth: {
        shell: '1240px',
      },
      screens: {
        xs: '350px',
        sm: '640px',
        md: '760px',
        lg: '860px',
        xl: '960px',
        '2xl': '1240px',
      },
    },
  },
  plugins: [],
}
