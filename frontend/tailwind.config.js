/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx,ts,tsx}'],
  theme: {
    extend: {
      colors: {
        bg: {
          base:     '#07080B',
          card:     '#0F1117',
          elevated: '#13161E',
          border:   '#1A1D27',
          hover:    '#181B24',
        },
        accent: {
          DEFAULT: '#4F8CFF',
          hover:   '#6BA3FF',
          dim:     'rgba(79,140,255,0.10)',
          glow:    'rgba(79,140,255,0.30)',
        },
        cyan: {
          DEFAULT: '#22D3EE',
          dim:     'rgba(34,211,238,0.10)',
          glow:    'rgba(34,211,238,0.25)',
        },
        purple: {
          DEFAULT: '#A78BFA',
          dim:     'rgba(167,139,250,0.10)',
          glow:    'rgba(167,139,250,0.25)',
        },
        tx: {
          primary:   '#F0F4FF',
          secondary: '#8E99B5',
          muted:     '#505870',
          disabled:  '#30374A',
        },
        success: { DEFAULT: '#22C55E', dim: 'rgba(34,197,94,0.10)'  },
        warning: { DEFAULT: '#F59E0B', dim: 'rgba(245,158,11,0.10)' },
        danger:  { DEFAULT: '#EF4444', dim: 'rgba(239,68,68,0.10)'  },
        info:    { DEFAULT: '#38BDF8', dim: 'rgba(56,189,248,0.10)' },
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', 'sans-serif'],
        mono: ['JetBrains Mono', 'Fira Code', 'monospace'],
      },
      fontSize: {
        '2xs': ['0.65rem', { lineHeight: '1rem' }],
      },
      borderRadius: {
        '2xl': '1rem',
        '3xl': '1.5rem',
      },
      boxShadow: {
        card:        '0 2px 8px rgba(0,0,0,0.6), 0 0 0 1px rgba(255,255,255,0.04)',
        'card-hover':'0 12px 40px rgba(0,0,0,0.7), 0 0 0 1px rgba(79,140,255,0.18)',
        accent:      '0 0 24px rgba(79,140,255,0.35)',
        'accent-lg': '0 0 60px rgba(79,140,255,0.25)',
        cyan:        '0 0 24px rgba(34,211,238,0.30)',
        purple:      '0 0 24px rgba(167,139,250,0.30)',
        glow:        '0 0 40px rgba(79,140,255,0.15)',
        'glow-sm':   '0 0 16px rgba(79,140,255,0.20)',
      },
      animation: {
        'pulse-slow':    'pulse 3s ease-in-out infinite',
        'pulse-fast':    'pulse 1.2s ease-in-out infinite',
        'fade-in':       'fadeIn 0.4s ease-out',
        'slide-up':      'slideUp 0.45s ease-out',
        'slide-in-right':'slideInRight 0.4s ease-out',
        'spin-slow':     'spin 8s linear infinite',
        'spin-reverse':  'spinReverse 12s linear infinite',
        'blink':         'blink 1.2s step-end infinite',
        'float':         'float 6s ease-in-out infinite',
        'float-slow':    'float 9s ease-in-out infinite',
        'scan':          'scan 2s ease-in-out infinite',
        'shimmer':       'shimmer 2.5s linear infinite',
        'border-flow':   'borderFlow 3s linear infinite',
        'count-up':      'countUp 0.6s ease-out forwards',
        'glow-pulse':    'glowPulse 2.5s ease-in-out infinite',
        'orbit':         'orbit 20s linear infinite',
      },
      keyframes: {
        fadeIn:       { from: { opacity: 0 },                           to: { opacity: 1 } },
        slideUp:      { from: { opacity: 0, transform: 'translateY(16px)' }, to: { opacity: 1, transform: 'translateY(0)' } },
        slideInRight: { from: { opacity: 0, transform: 'translateX(20px)' }, to: { opacity: 1, transform: 'translateX(0)' } },
        spinReverse:  { from: { transform: 'rotate(360deg)' },          to: { transform: 'rotate(0deg)' } },
        blink:        { '0%,100%': { opacity: 1 },                      '50%': { opacity: 0 } },
        float: {
          '0%,100%': { transform: 'translateY(0px)' },
          '50%':     { transform: 'translateY(-8px)' },
        },
        scan: {
          '0%':   { transform: 'translateY(-100%)', opacity: 0 },
          '20%':  { opacity: 1 },
          '80%':  { opacity: 1 },
          '100%': { transform: 'translateY(100%)', opacity: 0 },
        },
        shimmer: {
          '0%':   { backgroundPosition: '-200% 0' },
          '100%': { backgroundPosition: '200% 0' },
        },
        borderFlow: {
          '0%,100%': { borderColor: 'rgba(79,140,255,0.3)' },
          '50%':     { borderColor: 'rgba(79,140,255,0.8)' },
        },
        glowPulse: {
          '0%,100%': { boxShadow: '0 0 12px rgba(79,140,255,0.2)' },
          '50%':     { boxShadow: '0 0 28px rgba(79,140,255,0.5)' },
        },
        orbit: {
          from: { transform: 'rotate(0deg) translateX(120px) rotate(0deg)' },
          to:   { transform: 'rotate(360deg) translateX(120px) rotate(-360deg)' },
        },
      },
    },
  },
  plugins: [],
}
