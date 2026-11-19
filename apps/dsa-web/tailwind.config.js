/** @type {import('tailwindcss').Config} */
export default {
  darkMode: ['class'],
  content: [
    './index.html',
    './src/**/*.{js,ts,jsx,tsx}',
  ],
  theme: {
    container: {
      center: true,
      padding: '1.5rem',
      screens: {
        '2xl': '1400px',
      },
    },
    extend: {
      colors: {
        border: 'hsl(var(--border))',
        input: 'hsl(var(--input))',
        ring: 'hsl(var(--ring))',
        background: 'hsl(var(--background))',
        foreground: 'hsl(var(--foreground))',
        primary: {
          DEFAULT: 'hsl(var(--primary))',
          text: 'hsl(var(--primary-text))',
        },
        market: {
          up: 'hsl(var(--market-up))',
          down: 'hsl(var(--market-down))',
        },
        secondary: 'hsl(var(--secondary))',
        destructive: {
          DEFAULT: 'hsl(var(--destructive))',
          foreground: 'hsl(var(--destructive-foreground))',
        },
        muted: 'hsl(var(--muted))',
        popover: {
          DEFAULT: 'hsl(var(--popover))',
          foreground: 'hsl(var(--popover-foreground))',
        },
        card: 'hsl(var(--card))',
        success: 'hsl(var(--success))',
        warning: 'hsl(var(--warning))',
        danger: 'hsl(var(--destructive))',
        base: 'hsl(var(--background))',
        elevated: 'hsl(var(--elevated))',
        hover: 'hsl(var(--hover))',
        pressed: 'hsl(var(--pressed))',
        'secondary-text': 'hsl(var(--secondary-text))',
        'muted-text': 'hsl(var(--muted-text))',
        // 设计令牌 (Design Tokens)
        subtle: 'hsl(var(--bg-subtle-raw) / 0.05)',
        'subtle-hover': 'hsl(var(--bg-subtle-raw) / 0.1)',
      },
      borderColor: {
        subtle: 'hsl(var(--border-subtle-raw) / 0.08)',
        'subtle-hover': 'hsl(var(--border-subtle-raw) / 0.15)',
      },
      backgroundColor: {
        subtle: 'hsl(var(--bg-subtle-raw) / 0.05)',
      },
      borderRadius: {
        lg: 'var(--radius)',
        md: 'calc(var(--radius) - 2px)',
      },
      fontFamily: {
        sans: ['var(--font-sans-stack)'],
        // tabular-nums for .font-mono is declared in index.css (@layer utilities) so computed font-variant-numeric carries it.
        mono: ['var(--font-mono-stack)'],
      },
      fontSize: {
        label: '11px',
      },
      animation: {
        'fade-in': 'fadeIn 0.3s ease-out',
        'slide-up': 'slideUp 0.4s ease-out',
        'slide-in-right': 'slideInRight 0.3s ease-out',
      },
      keyframes: {
        fadeIn: {
          from: { opacity: '0' },
          to: { opacity: '1' },
        },
        slideUp: {
          from: { opacity: '0', transform: 'translateY(10px)' },
          to: { opacity: '1', transform: 'translateY(0)' },
        },
        slideInRight: {
          from: { opacity: '0', transform: 'translateX(100%)' },
          to: { opacity: '1', transform: 'translateX(0)' },
        },
      },
    },
  },
  plugins: [],
};
