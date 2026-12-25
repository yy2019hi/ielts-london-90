/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        canvas: '#F8F7F4',
        surface: '#FFFFFF',
        ink: '#111827',
        muted: '#6B7280',
        london: {
          DEFAULT: '#1E3A8A',
          accent: '#2563EB',
          soft: '#EFF6FF',
        },
        card: {
          vocab: '#3B82F6',
          colloc: '#F59E0B',
          listen: '#10B981',
          grammar: '#8B5CF6',
          curse: '#EF4444',
        },
      },
      fontFamily: {
        sans: [
          '"Inter"',
          '"PingFang SC"',
          '"Microsoft YaHei"',
          'system-ui',
          '-apple-system',
          'sans-serif',
        ],
        serif: ['"Georgia"', '"Times New Roman"', 'serif'],
      },
      boxShadow: {
        card: '0 2px 8px -2px rgba(17, 24, 39, 0.06), 0 4px 16px -4px rgba(17, 24, 39, 0.04)',
        'card-hover': '0 10px 24px -6px rgba(30, 58, 138, 0.14), 0 4px 10px -2px rgba(17, 24, 39, 0.05)',
        tactile: '0 4px 0 0 rgba(17, 24, 39, 0.08)',
      },
    },
  },
  plugins: [],
};
