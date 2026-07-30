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
        'ink-12': '#101417',
        'ink-11': '#171C20',
        'ink-10': '#242B31',
        'ink-9':  '#35414A',
        'ink-8':  '#4A5661',
        'ink-7':  '#5F6C76',
        'ink-6':  '#89949E',
        'ink-5':  '#B4BBC3',
        'ink-4':  '#D2D7DE',
        'ink-3':  '#E1E6EC',
        'ink-2':  '#EBEFF4',
        'ink-1':  '#F5F7FA',
        'ink-0':  '#FBFCFD',

        // Brand
        accent: '#E8B735',
        'accent-bright': '#F6C84B',
        'accent-soft': '#FFF4D3',
        'accent-deep': '#73551A',

        // Sidebar — same warm gunmetal as landing's --dark-bg
        'sidebar-bg':    '#141615',
        'sidebar-bg-2':  '#1D211F',
        'sidebar-line':  '#2D332F',
        'sidebar-text':  '#D8DED8',
        'sidebar-mute':  '#8F9A92',
        'sidebar-faint': '#69736C',

        // Surfaces — crisp cool light (mirror of globals.css :root)
        bg:           '#F7F8FA',
        surface:      '#FFFFFF',
        'surface-2':  '#F2F4F7',
        'surface-3':  '#E7EBF0',
        line:         '#DDE3EA',
        'line-soft':  '#EEF2F6',

        // Semantic
        green: '#0F9F6E',
        'green-soft': '#DDF8EC',
        'green-deep': '#075B3F',
        blue:  '#2563EB',
        'blue-soft':  '#E2EBFF',
        'blue-deep':  '#1E3A8A',
        red:   '#D92D20',
        'red-soft':   '#FEE4E2',
        'red-deep':   '#912018',
        violet: '#7C3AED',
        'violet-soft': '#F0E7FF',
        'violet-deep': '#5B21B6',
        orange: '#E66A21',
        'orange-soft': '#FFF0E6',
        'orange-deep': '#9A3412',
        petrol: '#0F766E',
        'petrol-soft': '#DDF7F3',
        'petrol-deep': '#115E59',
      },
      fontFamily: {
        // Mirror of globals.css --sans / --mono. Fonts are loaded via
        // next/font in app/layout.tsx, which exposes these CSS variables.
        sans: ['var(--font-sans)', '-apple-system', 'BlinkMacSystemFont', 'Segoe UI', 'Roboto', 'sans-serif'],
        mono: ['var(--font-mono)', 'ui-monospace', 'JetBrains Mono', 'monospace'],
      },
      boxShadow: {
        // Mirror of globals.css --shadow-* (redesign 2026-05-17):
        // flatter + crisper, near-black ink.
        'mk-xs': '0 1px 1px rgba(16,20,23,0.04)',
        'mk-sm': '0 1px 2px rgba(16,20,23,0.07)',
        'mk-md': '0 8px 18px -12px rgba(16,20,23,0.26)',
        'mk-lg': '0 18px 38px -24px rgba(16,20,23,0.35)',
        'mk-xl': '0 24px 52px -26px rgba(16,20,23,0.45)',
      },
      borderRadius: {
        // Tightened in the redesign (8/6/4 → 6/5/3): chip < control < card
        'mk-sm': '4px',
        'mk-md': '6px',
        'mk-lg': '8px',
        'mk-pill': '999px',
      },
      zIndex: {
        // Mirror of globals.css --z-* ladder (tokenized 2026-07-30).
        sticky: 'var(--z-sticky)',
        popover: 'var(--z-popover)',
        overlay: 'var(--z-overlay)',
        modal: 'var(--z-modal)',
        toast: 'var(--z-toast)',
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
