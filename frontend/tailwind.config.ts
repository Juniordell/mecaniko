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
        // "Pit Wall" palette, 2026-08. Steel-biased neutrals + one gold
        // accent. MIRROR of globals.css :root (source of truth) —
        // token-parity lint enforces these stay byte-equal. See README.
        'ink-12': '#0F171B',
        'ink-11': '#17222B',
        'ink-10': '#212D36',
        'ink-9':  '#3B4750',
        'ink-8':  '#4C5862',
        'ink-7':  '#63707A',
        'ink-6':  '#8A96A0',
        'ink-5':  '#A9B3BB',
        'ink-4':  '#C6CDD3',
        'ink-3':  '#DCE2E7',
        'ink-2':  '#E9EDF0',
        'ink-1':  '#F4F7F9',
        'ink-0':  '#FAFCFD',

        // Brand
        accent: '#D9A521',
        'accent-bright': '#ECBE43',
        'accent-soft': '#FBF2D6',
        'accent-deep': '#7A5A10',

        // Sidebar — cool gunmetal (theme-independent for now)
        'sidebar-bg':    '#141A1D',
        'sidebar-bg-2':  '#1E262B',
        'sidebar-line':  '#2B353C',
        'sidebar-text':  '#C2CCD3',
        'sidebar-mute':  '#7E8C94',
        'sidebar-faint': '#556069',

        // Surfaces — steel-cool light (mirror of globals.css :root)
        bg:           '#EBEEF1',
        surface:      '#FFFFFF',
        'surface-2':  '#F5F7F9',
        'surface-3':  '#EAEEF1',
        line:         '#DCE2E7',
        'line-soft':  '#E9EDF0',

        // Semantic — cohesive, matched saturation
        green: '#15975A',
        'green-soft': '#E2F3EA',
        'green-deep': '#0C6B3F',
        blue:  '#3068D6',
        'blue-soft':  '#E4ECFB',
        'blue-deep':  '#1E4796',
        red:   '#D24048',
        'red-soft':   '#FBE7E8',
        'red-deep':   '#8E2A30',
        violet: '#6D46D9',
        'violet-soft': '#ECE6FB',
        'violet-deep': '#4B2F9E',
        orange: '#C7761A',
        'orange-soft': '#F7ECDD',
        'orange-deep': '#8A5210',
        petrol: '#0E8F82',
        'petrol-soft': '#DEF3F0',
        'petrol-deep': '#0B6A61',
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
        'mk-xs': '0 1px 2px rgba(15,23,27,0.05)',
        'mk-sm': '0 1px 3px rgba(15,23,27,0.10)',
        'mk-md': '0 6px 20px -12px rgba(15,23,27,0.28)',
        'mk-lg': '0 16px 38px -20px rgba(15,23,27,0.32)',
        'mk-xl': '0 26px 56px -26px rgba(15,23,27,0.40)',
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
