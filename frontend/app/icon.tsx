import { ImageResponse } from 'next/og'

/**
 * Favicon — generated at build/runtime from the same SVG geometry as
 * the in-app MecanikoIcon. Next 14's app-router convention: an
 * `icon.tsx` in the root app folder is auto-discovered as the site
 * favicon, so this replaces the old `/favicon.ico` reference (which
 * never existed on disk).
 *
 * Output: 32×32 PNG injected into <head> as
 *   <link rel="icon" type="image/png" sizes="32x32" href="/icon">
 *
 * The colors are the warm-paper palette: ink-12 ink + accent yellow on
 * the paper bg. At 32px the wrench detail compresses to a recognizable
 * silhouette without rendering as noise.
 */

export const size = { width: 32, height: 32 }
export const contentType = 'image/png'

export default function Icon() {
  return new ImageResponse(
    (
      <div
        style={{
          width: '100%',
          height: '100%',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          background: '#FAF9F5',
          borderRadius: '6px',
        }}
      >
        <svg width="28" height="28" viewBox="0 0 64 64" fill="none">
          <circle cx="32" cy="32" r="25" stroke="#1C1F23" strokeWidth="3" fill="none" />
          <rect x="25.5" y="14" width="13" height="14" rx="3.5" fill="#1C1F23" />
          <circle cx="32" cy="20" r="2.4" fill="#FAF9F5" />
          <rect x="30.4" y="27" width="3.2" height="18" fill="#1C1F23" />
          <rect x="33.6" y="38" width="3.6" height="2.6" fill="#1C1F23" />
          <rect x="33.6" y="42.5" width="3" height="2.4" fill="#1C1F23" />
          <path
            d="M 38 48 Q 46 47 47 40"
            stroke="#E5B935"
            strokeWidth="3.2"
            fill="none"
            strokeLinecap="round"
          />
        </svg>
      </div>
    ),
    size,
  )
}
