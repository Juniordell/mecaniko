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
        // Ink scale — cool, not pure neutral (from design system)
        'ink-12': '#0E1014',
        'ink-11': '#1A1D23',
        'ink-10': '#242830',
        'ink-9': '#353A44',
        'ink-8': '#4A5260',
        'ink-7': '#6B7384',
        'ink-6': '#8B92A1',
        'ink-5': '#ADB3BE',
        'ink-4': '#CDD1D9',
        'ink-3': '#E4E6EB',
        'ink-2': '#EFF1F4',
        'ink-1': '#F7F8FA',
        'ink-0': '#FCFCFD',

        // Brand
        accent: '#E5B935',
        'accent-bright': '#F2C94C',
        'accent-soft': '#FBF1D6',
        'accent-deep': '#8A6F1A',

        // Sidebar — deep indigo-tinted ink
        'sidebar-bg': '#16181D',
        'sidebar-bg-2': '#1C1F26',
        'sidebar-line': '#262A33',
        'sidebar-text': '#C5C9D2',
        'sidebar-mute': '#7A8090',
        'sidebar-faint': '#4E5360',

        // Surfaces (cool-tinted)
        bg: '#F7F8FA',
        surface: '#FFFFFF',
        'surface-2': '#F2F3F6',
        'surface-3': '#EBEDF1',
        line: '#E4E6EB',
        'line-soft': '#EEF0F3',

        // Semantic
        green: '#16A34A',
        'green-soft': '#DCFCE7',
        'green-deep': '#14532D',
        blue: '#2563EB',
        'blue-soft': '#DBEAFE',
        'blue-deep': '#1E40AF',
        red: '#DC2626',
        'red-soft': '#FEE2E2',
        'red-deep': '#991B1B',
        violet: '#7C3AED',
        'violet-soft': '#EDE9FE',
        orange: '#EA580C',
        'orange-soft': '#FFEDD5',
        'amber-soft': '#FBF1D6',

        // Legacy aliases — keep existing pages working until migrated
        gunmetal: '#0E1014',
        yellow: '#F2C94C',
        'yellow-deep': '#E5B935',
        offwhite: '#F2F3F6',
        ink: '#242830',
        body: '#353A44',
        mute: '#6B7384',
        faint: '#8B92A1',
      },
      fontFamily: {
        sans: ['Inter', 'sans-serif'],
        mono: ['JetBrains Mono', 'ui-monospace', 'monospace'],
      },
      boxShadow: {
        'mk-xs': '0 1px 2px rgba(14,16,20,0.04)',
        'mk-sm': '0 1px 3px rgba(14,16,20,0.06), 0 1px 2px rgba(14,16,20,0.04)',
        'mk-md': '0 4px 12px -4px rgba(14,16,20,0.10), 0 2px 4px -2px rgba(14,16,20,0.05)',
        'mk-lg': '0 12px 28px -8px rgba(14,16,20,0.18), 0 4px 8px -4px rgba(14,16,20,0.08)',
        'mk-xl': '0 24px 48px -12px rgba(14,16,20,0.25)',
      },
      borderRadius: {
        'mk-sm': '5px',
        'mk-md': '7px',
        'mk-lg': '10px',
        'mk-xl': '14px',
      },
    },
  },
  plugins: [],
}

export default config
