import { ImageResponse } from 'next/og'

/**
 * Apple touch icon — same geometry as icon.tsx but at 180×180 with
 * the rounded-square iOS chrome. Replaces the old
 * `/apple-touch-icon.png` reference (which never existed on disk).
 */

export const size = { width: 180, height: 180 }
export const contentType = 'image/png'

export default function AppleIcon() {
  return new ImageResponse(
    (
      <div
        style={{
          width: '100%',
          height: '100%',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          background: '#F7F8FA',
          borderRadius: '40px',
        }}
      >
        <svg width="148" height="148" viewBox="0 0 64 64" fill="none">
          <circle cx="32" cy="32" r="25" stroke="#141615" strokeWidth="2.4" fill="none" />
          <rect x="25.5" y="14" width="13" height="14" rx="3.5" fill="#141615" />
          <circle cx="32" cy="20" r="2.4" fill="#F7F8FA" />
          <rect x="30.4" y="27" width="3.2" height="18" fill="#141615" />
          <rect x="33.6" y="38" width="3.6" height="2.6" fill="#141615" />
          <rect x="33.6" y="42.5" width="3" height="2.4" fill="#141615" />
          <path
            d="M 38 48 Q 46 47 47 40"
            stroke="#E8B735"
            strokeWidth="2.8"
            fill="none"
            strokeLinecap="round"
          />
        </svg>
      </div>
    ),
    size,
  )
}
