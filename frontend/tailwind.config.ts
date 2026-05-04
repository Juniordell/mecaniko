import type { Config } from 'tailwindcss'

const config: Config = {
  content: [
    './app/**/*.{js,ts,jsx,tsx,mdx}',
    './components/**/*.{js,ts,jsx,tsx,mdx}',
    './hooks/**/*.{js,ts,jsx,tsx}',
  ],
  theme: {
    extend: {
      colors: {
        gunmetal: '#1C1F23',
        yellow: '#F2C94C',
        'yellow-deep': '#E5B935',
        offwhite: '#F4F3F0',
        bg: '#FAF9F5',
        surface: '#FFFFFF',
        'surface-2': '#F4F2EC',
        ink: '#2A2E34',
        body: '#4A5159',
        mute: '#6B7280',
        faint: '#9AA0A6',
        line: '#E6E4DE',
        'line-soft': '#EFEDE7',
        green: '#1E9E5E',
        'green-soft': '#E8F4ED',
        red: '#C73E47',
        blue: '#2A6FB7',
        'blue-soft': '#E6EFF8',
        'amber-soft': '#FBF1D6',
      },
      fontFamily: {
        sans: ['Inter', 'sans-serif'],
        mono: ['JetBrains Mono', 'ui-monospace', 'monospace'],
      },
    },
  },
  plugins: [],
}

export default config
