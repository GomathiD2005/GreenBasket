/**
 * @file client/tailwind.config.js
 * @description Tailwind CSS configuration for Greencart.
 * Modern Emerald (#10B981) theme with admin dashboard.
 */

/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      fontFamily: {
        sans: ['Inter', 'system-ui', '-apple-system', 'sans-serif'],
      },
      colors: {
        primary: {
          50: '#ECFDF5',
          100: '#D1FAE5',
          200: '#A7F3D0',
          300: '#6EE7B7',
          400: '#34D399',
          500: '#10B981',
          600: '#059669',
          700: '#047857',
          800: '#065F46',
          900: '#064E3B',
        },
        accent: {
          400: '#34D399',
          500: '#10B981',
          600: '#059669',
          700: '#047857',
        },
        admin: {
          bg: '#F8FAFC',
          card: '#FFFFFF',
          accent: '#10B981',
          'accent-hover': '#059669',
          surface: '#ECFDF5',
          border: '#D1FAE5',
          sidebar: '#FFFFFF',
          header: '#F8FAFC',
          hover: '#D1FAE5',
          active: '#10B981',
        },
      },
      textColor: {
        DEFAULT: '#000000',
      },
      animation: {
        'bounce-dot': 'bounceDot 1.4s infinite ease-in-out both',
        'fade-in': 'fadeIn 0.3s ease-out',
        'slide-up': 'slideUp 0.25s ease-out',
        'scale-in': 'scaleIn 0.25s ease-out',
        'pulse-ring': 'pulseRing 2s cubic-bezier(0.4, 0, 0.6, 1) infinite',
        // Unique page animations
        'hero-fade': 'heroFade 0.8s ease-out',
        'hero-slide': 'heroSlide 1s ease-out',
        'stagger-card': 'staggerCard 0.5s ease-out',
        'zoom-in': 'zoomIn 0.4s ease-out',
        'slide-in-right': 'slideInRight 0.4s ease-out',
        'card-entrance': 'cardEntrance 0.5s ease-out',
        'status-pulse': 'statusPulse 2s ease-in-out infinite',
        'spin-slow': 'spinSlow 1.5s linear infinite',
      },
      keyframes: {
        bounceDot: {
          '0%, 80%, 100%': { transform: 'scale(0)' },
          '40%': { transform: 'scale(1)' },
        },
        fadeIn: {
          '0%': { opacity: '0' },
          '100%': { opacity: '1' },
        },
        slideUp: {
          '0%': { opacity: '0', transform: 'translateY(20px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
        scaleIn: {
          '0%': { opacity: '0', transform: 'scale(0.95)' },
          '100%': { opacity: '1', transform: 'scale(1)' },
        },
        pulseRing: {
          '0%': { transform: 'scale(1)', opacity: '0.3' },
          '50%': { transform: 'scale(1.15)', opacity: '0' },
          '100%': { transform: 'scale(1)', opacity: '0.3' },
        },
        // Unique page animation keyframes
        heroFade: {
          '0%': { opacity: '0', transform: 'translateY(-30px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
        heroSlide: {
          '0%': { opacity: '0', transform: 'translateX(-50px)' },
          '100%': { opacity: '1', transform: 'translateX(0)' },
        },
        staggerCard: {
          '0%': { opacity: '0', transform: 'translateY(30px) scale(0.9)' },
          '100%': { opacity: '1', transform: 'translateY(0) scale(1)' },
        },
        zoomIn: {
          '0%': { opacity: '0', transform: 'scale(0.8)' },
          '100%': { opacity: '1', transform: 'scale(1)' },
        },
        slideInRight: {
          '0%': { opacity: '0', transform: 'translateX(30px)' },
          '100%': { opacity: '1', transform: 'translateX(0)' },
        },
        cardEntrance: {
          '0%': { opacity: '0', transform: 'translateY(20px) rotateX(-10deg)' },
          '100%': { opacity: '1', transform: 'translateY(0) rotateX(0)' },
        },
        statusPulse: {
          '0%, 100%': { opacity: '1' },
          '50%': { opacity: '0.5' },
        },
        spinSlow: {
          '0%': { transform: 'rotate(0deg)' },
          '100%': { transform: 'rotate(360deg)' },
        },
      },
      backdropBlur: {
        xs: '2px',
      },
      boxShadow: {
        'chat': '0 25px 50px rgba(0, 0, 0, 0.15)',
        'chat-hover': '0 30px 60px rgba(0, 0, 0, 0.2)',
        'button-glow': '0 0 20px rgba(16, 185, 129, 0.4)',
      },
    },
  },
  plugins: [],
};
