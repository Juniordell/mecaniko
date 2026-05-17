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
        // "Clean Operational" redesign 2026-05-17. MIRROR of
        // globals.css :root (source of truth) — token-parity lint
        // enforces these stay byte-equal. See primitives/README.md.
        'ink-12': '#0B0C0E',
        'ink-11': '#16181C',
        'ink-10': '#232629',
        'ink-9':  '#33373D',
        'ink-8':  '#474C53',
        'ink-7':  '#5B616B',
        'ink-6':  '#8B919B',
        'ink-5':  '#B4B9C0',
        'ink-4':  '#D0D3D8',
        'ink-3':  '#E1E3E7',
        'ink-2':  '#ECEEF1',
        'ink-1':  '#F4F5F7',
        'ink-0':  '#FAFBFC',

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

        // Surfaces — crisp cool light (mirror of globals.css :root)
        bg:           '#F6F7F8',
        surface:      '#FFFFFF',
        'surface-2':  '#F1F3F5',
        'surface-3':  '#E8EBED',
        line:         '#E3E5E9',
        'line-soft':  '#ECEEF1',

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
        // Mirror of globals.css --shadow-* (redesign 2026-05-17):
        // flatter + crisper, near-black ink.
        'mk-xs': '0 1px 1px rgba(11,12,14,0.04)',
        'mk-sm': '0 1px 2px rgba(11,12,14,0.06)',
        'mk-md': '0 2px 8px -2px rgba(11,12,14,0.10)',
        'mk-lg': '0 8px 20px -6px rgba(11,12,14,0.14)',
        'mk-xl': '0 16px 36px -10px rgba(11,12,14,0.20)',
      },
      borderRadius: {
        // Tightened in the redesign (8/6/4 → 6/5/3): chip < control < card
        'mk-sm': '3px',
        'mk-md': '5px',
        'mk-lg': '6px',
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
