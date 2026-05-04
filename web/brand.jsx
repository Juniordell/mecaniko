/* Mecaniko logo + icon — React components
   Adapts to light/dark backgrounds.
*/

const MecanikoIcon = ({ size = 36, color = '#1C1F23', accent = '#F2C94C', bg = 'transparent' }) => {
  // Solid gunmetal "key" silhouette with a yellow torque arc accent.
  // Reads cleanly on light AND dark backgrounds.
  const inkHole = bg === 'transparent' ? null : bg;
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
      {bg !== 'transparent' && <circle cx="32" cy="32" r="30" fill={bg}/>}

      {/* outer ring — uses the primary ink color, not yellow */}
      <circle cx="32" cy="32" r="25" stroke={color} strokeWidth="2.4" fill="none"/>

      {/* key head */}
      <rect x="25.5" y="14" width="13" height="14" rx="3.5" fill={color}/>
      {/* punched hole — uses bg or transparent cutout */}
      <circle cx="32" cy="20" r="2.4" fill={inkHole || '#FAF9F5'}/>

      {/* shaft */}
      <rect x="30.4" y="27" width="3.2" height="18" fill={color}/>
      {/* notch teeth */}
      <rect x="33.6" y="38" width="3.6" height="2.6" fill={color}/>
      <rect x="33.6" y="42.5" width="3" height="2.4" fill={color}/>

      {/* yellow torque arc — the only accent */}
      <path
        d="M 38 48 Q 46 47 47 40"
        stroke={accent}
        strokeWidth="2.6"
        fill="none"
        strokeLinecap="round"
      />
    </svg>
  );
};

const MecanikoWordmark = ({ color = '#1C1F23', accent = '#E5B935', size = 22 }) => (
  <span
    style={{
      fontFamily: 'Inter, sans-serif',
      fontWeight: 700,
      fontSize: size,
      letterSpacing: '-0.018em',
      color,
      lineHeight: 1,
    }}
  >
    mecani<span style={{ color: accent }}>k</span>o
  </span>
);

const MecanikoLockup = ({ color = '#1C1F23', accent = '#E5B935', iconSize = 32, wordSize = 22 }) => {
  // Auto-tune accent for icon — keep the deeper yellow on light bg, brighter on dark
  const iconAccent = color === '#1C1F23' || color === 'var(--gunmetal)' ? '#E5B935' : '#F2C94C';
  return (
    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 10 }}>
      <MecanikoIcon size={iconSize} color={color} accent={iconAccent} />
      <MecanikoWordmark color={color} accent={accent} size={wordSize} />
    </span>
  );
};

window.MecanikoIcon = MecanikoIcon;
window.MecanikoWordmark = MecanikoWordmark;
window.MecanikoLockup = MecanikoLockup;
