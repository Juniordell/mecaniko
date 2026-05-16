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
        // Ink scale — warm/paper hue (matches landing's gunmetal #1C1F23).
        // Migrated 2026-05-07 (Sprint 2.1) from the cool palette so app
        // shares temperature with the landing.
        'ink-12': '#1C1F23',
        'ink-11': '#2A2E34',
        'ink-10': '#3B3F45',
        'ink-9':  '#4A5159',
        'ink-8':  '#5A626A',
        'ink-7':  '#5F6470',
        // Source of truth: globals.css :root --ink-6 (#8A9099, bumped from
        // #9AA0A6). Keep this mirror in sync — see primitives/README.md.
        'ink-6':  '#8A9099',
        'ink-5':  '#B8BCC2',
        'ink-4':  '#D2D0CA',
        'ink-3':  '#E1DFD9',
        'ink-2':  '#ECEAE3',
        'ink-1':  '#F4F2EC',
        'ink-0':  '#FAF9F5',

        // Brand
        accent: '#E5B935',
        'accent-bright': '#F2C94C',
        'accent-soft': '#FBF1D6',
        'accent-deep': '#8A6F1A',

        // Sidebar — same warm gunmetal as landing's --dark-bg
        'sidebar-bg':    '#1C1F23',
        'sidebar-bg-2':  '#2A2E34',
        'sidebar-line':  '#353A40',
        'sidebar-text':  '#B8BCC2',
        'sidebar-mute':  '#6B7280',
        'sidebar-faint': '#5A626A',

        // Surfaces — paper-warm
        bg:           '#FAF9F5',
        surface:      '#FFFFFF',
        'surface-2':  '#F4F2EC',
        'surface-3':  '#EBE9E0',
        line:         '#E6E4DE',
        'line-soft':  '#EFEDE7',

        // Semantic
        green: '#16A34A',
        'green-soft': '#DCFCE7',
        'green-deep': '#14532D',
        blue:  '#2563EB',
        'blue-soft':  '#DBEAFE',
        'blue-deep':  '#1E40AF',
        red:   '#DC2626',
        'red-soft':   '#FEE2E2',
        'red-deep':   '#991B1B',
        violet: '#7C3AED',
        'violet-soft': '#EDE9FE',
        orange: '#EA580C',
        'orange-soft': '#FFEDD5',
      },
      fontFamily: {
        sans: ['Inter', 'sans-serif'],
        mono: ['JetBrains Mono', 'ui-monospace', 'monospace'],
      },
      boxShadow: {
        'mk-xs': '0 1px 2px rgba(28,31,35,0.04)',
        'mk-sm': '0 1px 3px rgba(28,31,35,0.06), 0 1px 2px rgba(28,31,35,0.04)',
        'mk-md': '0 4px 12px -4px rgba(28,31,35,0.10), 0 2px 4px -2px rgba(28,31,35,0.05)',
        'mk-lg': '0 12px 28px -8px rgba(28,31,35,0.18), 0 4px 8px -4px rgba(28,31,35,0.08)',
        'mk-xl': '0 24px 48px -12px rgba(28,31,35,0.25)',
      },
      borderRadius: {
        // 3-step scale (Sprint 2.2): chip/tag/badge < button/control < card/modal
        'mk-sm': '4px',
        'mk-md': '6px',
        'mk-lg': '8px',
        'mk-pill': '999px',
      },
      fontSize: {
        // Sprint 2.3: typography scale. Forbidden: text-[Xpx] arbitrary.
        meta:    ['10px', { lineHeight: '1.4' }],
        micro:   ['11px', { lineHeight: '1.4' }],
        caption: ['12px', { lineHeight: '1.5' }],
        body:    ['13px', { lineHeight: '1.5' }],
        section: ['14px', { lineHeight: '1.4' }],
        lead:    ['15px', { lineHeight: '1.4' }],
        h3:      ['17px', { lineHeight: '1.3' }],
        h2:      ['20px', { lineHeight: '1.2' }],
        h1:      ['22px', { lineHeight: '1.15' }],
      },
      height: {
        // Sprint 2.4: control heights. Forbidden: h-[Xpx] arbitrary.
        'control-sm':    '26px',  // .btn--sm
        'control':       '32px',  // .btn, .input default, sidebar search
        'control-lg':    '38px',  // .btn--lg, form inputs in modals
        'control-touch': '44px',  // mobile-friendly CTA hero
      },
      width: {
        'control-sm':    '26px',
        'control':       '32px',
        'control-lg':    '38px',
        'control-touch': '44px',
      },
      minHeight: {
        'control-sm':    '26px',
        'control':       '32px',
        'control-lg':    '38px',
        'control-touch': '44px',
      },
      minWidth: {
        'control-sm':    '26px',
        'control':       '32px',
        'control-lg':    '38px',
        'control-touch': '44px',
      },
    },
  },
  plugins: [],
}

export default config
