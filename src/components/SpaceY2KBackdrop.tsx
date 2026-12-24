import React from 'react';

interface SpaceY2KBackdropProps {
  subtle?: boolean;
}

export function Y2KStarGlyph({
  size = 18,
  color = 'currentColor',
  className = '',
}: {
  size?: number;
  color?: string;
  className?: string;
}) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden="true"
      className={className}
    >
      <path
        d="M12 0L14.1 9.9L24 12L14.1 14.1L12 24L9.9 14.1L0 12L9.9 9.9L12 0Z"
        fill={color}
      />
    </svg>
  );
}

/** Razor-sharp 8-point Y2K chrome starburst */
export function Y2KChromeBurst({
  size = 44,
  color = '#F3F4F6',
  accent = '#38BDF8',
  className = '',
}: {
  size?: number;
  color?: string;
  accent?: string;
  className?: string;
}) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      fill="none"
      aria-hidden="true"
      className={className}
    >
      <path
        d="M32 2L35.2 26.8L60 32L35.2 37.2L32 62L28.8 37.2L4 32L28.8 26.8L32 2Z"
        fill={color}
      />
      <path
        d="M12 12L30.5 29.5L52 12L34.5 30.5L52 52L33.5 34.5L12 52L29.5 33.5L12 12Z"
        fill={accent}
        opacity="0.82"
      />
      <rect x="29.5" y="29.5" width="5" height="5" transform="rotate(45 32 32)" fill="#090A0E" />
    </svg>
  );
}

/** Single large Y2K wireframe meridian globe object */
export function Y2KWireframeGlobe({
  size = 76,
  stroke = '#F3F4F6',
  accent = '#38BDF8',
  className = '',
}: {
  size?: number;
  stroke?: string;
  accent?: string;
  className?: string;
}) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 84 84"
      fill="none"
      aria-hidden="true"
      className={className}
    >
      <defs>
        <radialGradient id="y2kGlobeLight" cx="35%" cy="30%" r="70%">
          <stop offset="0%" stopColor="#38BDF8" stopOpacity="0.28" />
          <stop offset="60%" stopColor="#2E90FA" stopOpacity="0.08" />
          <stop offset="100%" stopColor="#090A0E" stopOpacity="0" />
        </radialGradient>
      </defs>
      <g transform="rotate(-14 42 42)">
        <circle cx="42" cy="42" r="28" fill="url(#y2kGlobeLight)" stroke={stroke} strokeWidth="1.2" />
        <ellipse cx="42" cy="42" rx="16" ry="28" stroke={stroke} strokeWidth="1" opacity="0.85" />
        <ellipse cx="42" cy="42" rx="6.5" ry="28" stroke={accent} strokeWidth="1" opacity="0.95" />
        <line x1="14" y1="42" x2="70" y2="42" stroke={stroke} strokeWidth="1" />
        <path d="M17.5 29C27 32.5 57 32.5 66.5 29" stroke={stroke} strokeWidth="0.9" opacity="0.75" />
        <path d="M17.5 55C27 51.5 57 51.5 66.5 55" stroke={stroke} strokeWidth="0.9" opacity="0.75" />
        <ellipse cx="42" cy="42" rx="39" ry="11" stroke={accent} strokeWidth="1.25" />
      </g>
    </svg>
  );
}

/** Y2K Cyber-Chrome Tribal Wing / Bracket Accent for flanking display typography */
export function Y2KChromeWing({
  flip = false,
  className = '',
  stroke = '#F3F4F6',
  accent = '#2E90FA',
}: {
  flip?: boolean;
  className?: string;
  stroke?: string;
  accent?: string;
}) {
  return (
    <svg
      width="92"
      height="36"
      viewBox="0 0 92 36"
      fill="none"
      aria-hidden="true"
      className={className}
      style={flip ? { transform: 'scaleX(-1)' } : undefined}
    >
      <path
        d="M2 18C18 16 32 10 48 4C41 12 36 16 26 18C44 18 68 15 90 12C70 20 50 23 28 22C38 25 46 28 54 33C34 29 18 24 2 18Z"
        fill={stroke}
      />
      <path
        d="M14 18C32 18 54 15 84 12.5"
        stroke={accent}
        strokeWidth="1.2"
      />
    </svg>
  );
}

/** Y2K Precision Target Reticle / Crosshair Object */
export function Y2KTargetReticle({
  size = 56,
  stroke = '#A1A6B3',
  accent = '#38BDF8',
  className = '',
}: {
  size?: number;
  stroke?: string;
  accent?: string;
  className?: string;
}) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 60 60"
      fill="none"
      aria-hidden="true"
      className={className}
    >
      <circle cx="30" cy="30" r="22" stroke={stroke} strokeWidth="1" strokeDasharray="4 4" />
      <circle cx="30" cy="30" r="13" stroke={accent} strokeWidth="1.2" />
      <line x1="30" y1="2" x2="30" y2="14" stroke={stroke} strokeWidth="1.2" />
      <line x1="30" y1="46" x2="30" y2="58" stroke={stroke} strokeWidth="1.2" />
      <line x1="2" y1="30" x2="14" y2="30" stroke={stroke} strokeWidth="1.2" />
      <line x1="46" y1="30" x2="58" y2="30" stroke={stroke} strokeWidth="1.2" />
      <path d="M30 23L31.4 28.6L37 30L31.4 31.4L30 37L28.6 31.4L23 30L28.6 28.6L30 23Z" fill="#F3F4F6" />
    </svg>
  );
}

/** Y2K Technical Barcode & Chevron Accent Strip */
export function Y2KBarcodeObject({
  className = '',
}: {
  className?: string;
}) {
  const widths = [2, 1, 4, 1, 2, 3, 1, 1, 3, 2, 1, 4, 1, 2];
  let x = 0;
  return (
    <svg
      width="92"
      height="18"
      viewBox="0 0 92 18"
      fill="none"
      aria-hidden="true"
      className={className}
    >
      {widths.map((w, i) => {
        const rectX = x;
        x += w + 2.5;
        return (
          <rect
            key={i}
            x={rectX}
            y={i % 3 === 0 ? 1 : 3}
            width={w}
            height={i % 3 === 0 ? 16 : 12}
            fill={i === 2 || i === 11 ? '#38BDF8' : '#A1A6B3'}
            opacity={i % 2 === 0 ? 0.85 : 0.45}
          />
        );
      })}
      <path d="M72 4L77 9L72 14" stroke="#F3F4F6" strokeWidth="1.3" />
      <path d="M78 4L83 9L78 14" stroke="#38BDF8" strokeWidth="1.3" />
      <path d="M84 4L89 9L84 14" stroke="#2E90FA" strokeWidth="1.3" />
    </svg>
  );
}

/** Y2K Tilted Elliptical Double-Ring Orbital Loop */
export function Y2KOrbitalLoop({
  className = '',
}: {
  className?: string;
}) {
  return (
    <svg
      width="160"
      height="64"
      viewBox="0 0 160 64"
      fill="none"
      aria-hidden="true"
      className={className}
    >
      <ellipse
        cx="80"
        cy="32"
        rx="72"
        ry="18"
        transform="rotate(-11 80 32)"
        stroke="#F3F4F6"
        strokeWidth="1.2"
        opacity="0.72"
      />
      <ellipse
        cx="80"
        cy="32"
        rx="58"
        ry="12"
        transform="rotate(7 80 32)"
        stroke="#38BDF8"
        strokeWidth="1"
        strokeDasharray="5 5"
        opacity="0.88"
      />
      <path
        d="M142 15L143.6 21.4L150 23L143.6 24.6L142 31L140.4 24.6L134 23L140.4 21.4L142 15Z"
        fill="#F3F4F6"
      />
    </svg>
  );
}

/** Three interlocking Y2K rings */
export function Y2KInterlockingRings({
  className = '',
  stroke = '#D4D7DF',
}: {
  className?: string;
  stroke?: string;
}) {
  return (
    <svg
      width="56"
      height="20"
      viewBox="0 0 56 20"
      fill="none"
      aria-hidden="true"
      className={className}
    >
      <ellipse cx="14" cy="10" rx="11" ry="7.5" stroke={stroke} strokeWidth="1" />
      <ellipse cx="28" cy="10" rx="11" ry="7.5" stroke={stroke} strokeWidth="1" />
      <ellipse cx="42" cy="10" rx="11" ry="7.5" stroke={stroke} strokeWidth="1" />
    </svg>
  );
}

/** Three Y2K wireframe globes */
export function Y2KGlobeTrio({
  className = '',
  stroke = '#D4D7DF',
}: {
  className?: string;
  stroke?: string;
}) {
  const centers = [14, 44, 74];
  return (
    <svg
      width="88"
      height="28"
      viewBox="0 0 88 28"
      fill="none"
      aria-hidden="true"
      className={className}
    >
      {centers.map((cx) => (
        <g key={cx}>
          <circle cx={cx} cy="14" r="11" stroke={stroke} strokeWidth="0.9" />
          <ellipse cx={cx} cy="14" rx="5.5" ry="11" stroke={stroke} strokeWidth="0.8" />
          <line x1={cx - 11} y1="14" x2={cx + 11} y2="14" stroke={stroke} strokeWidth="0.8" />
          <line x1={cx - 9.5} y1="9" x2={cx + 9.5} y2="9" stroke={stroke} strokeWidth="0.7" />
          <line x1={cx - 9.5} y1="19" x2={cx + 9.5} y2="19" stroke={stroke} strokeWidth="0.7" />
        </g>
      ))}
    </svg>
  );
}

/** Crisp Y2K orbital starburst motif with subtle light-catch gradient */
export function Y2KOrbitalStarSigil({
  width = 76,
  height = 46,
  className = '',
}: {
  width?: number;
  height?: number;
  className?: string;
}) {
  return (
    <svg
      width={width}
      height={height}
      viewBox="0 0 96 58"
      fill="none"
      aria-hidden="true"
      className={className}
    >
      <defs>
        <linearGradient id="y2kOrbitalSilverCobalt" x1="6" y1="48" x2="90" y2="10" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#F3F4F6" />
          <stop offset="52%" stopColor="#38BDF8" />
          <stop offset="100%" stopColor="#2E90FA" />
        </linearGradient>
      </defs>
      <ellipse
        cx="48"
        cy="29"
        rx="41"
        ry="12.5"
        transform="rotate(-14 48 29)"
        stroke="url(#y2kOrbitalSilverCobalt)"
        strokeWidth="1.75"
      />
      <path
        d="M48 4L51.5 25.2L73 29L51.5 32.8L48 54L44.5 32.8L23 29L44.5 25.2L48 4Z"
        fill="#F3F4F6"
      />
    </svg>
  );
}

/** Luminous Eclipse Horizon Seam — Arctic Cobalt/Ice Spectral Light Divider */
export function Y2KLuminousHorizonBand({ className = '' }: { className?: string }) {
  return (
    <div
      aria-hidden="true"
      className={`relative w-full py-3 sm:py-4 overflow-x-clip flex items-center justify-center ${className}`}
    >
      {/* Focused Atmospheric Cobalt-Ice Spectral Light Bloom Radiating Around The Seam */}
      <div
        className="pointer-events-none absolute inset-x-0 top-1/2 -translate-y-1/2 h-32 sm:h-40 opacity-90"
        style={{
          background:
            'radial-gradient(ellipse closest-side at 50% 50%, rgba(56, 189, 248, 0.16) 0%, rgba(46, 144, 250, 0.08) 42%, rgba(46, 144, 250, 0.025) 72%, rgba(46, 144, 250, 0) 100%)',
        }}
      />

      {/* Razor-Sharp Luminous White-Ice Light Filament */}
      <div className="relative w-full max-w-5xl mx-auto px-5 sm:px-8 flex items-center justify-center">
        <div className="y2k-horizon-beam h-px w-full" />
        {/* Central Prism Star Flare Anchored On The Horizon Beam */}
        <div className="absolute left-1/2 -translate-x-1/2 flex items-center gap-2.5 bg-[#090A0E] px-3 py-0.5 border border-[#38BDF8]/40">
          <span className="w-1.5 h-1.5 rotate-45 bg-[#38BDF8]" />
          <Y2KStarGlyph size={14} color="#F3F4F6" />
          <span className="w-1.5 h-1.5 rotate-45 bg-[#2E90FA]" />
        </div>
      </div>
    </div>
  );
}

/** Space Object 1: Luminescent Shaded Ringed Planet (Catches Ice-Cobalt Light) */
function Y2KSpaceSaturn({ className = '' }: { className?: string }) {
  return (
    <svg width="168" height="112" viewBox="0 0 168 112" fill="none" aria-hidden="true" className={className}>
      <defs>
        <radialGradient id="saturnLitSphere" cx="30%" cy="28%" r="72%">
          <stop offset="0%" stopColor="#F3F4F6" stopOpacity="0.92" />
          <stop offset="28%" stopColor="#38BDF8" stopOpacity="0.68" />
          <stop offset="62%" stopColor="#2E90FA" stopOpacity="0.34" />
          <stop offset="100%" stopColor="#090A0E" stopOpacity="0.95" />
        </radialGradient>
        <radialGradient id="saturnHalo" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#38BDF8" stopOpacity="0.28" />
          <stop offset="55%" stopColor="#2E90FA" stopOpacity="0.1" />
          <stop offset="100%" stopColor="#090A0E" stopOpacity="0" />
        </radialGradient>
        <linearGradient id="saturnRingLit" x1="14" y1="74" x2="154" y2="34" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#2E90FA" stopOpacity="0.35" />
          <stop offset="45%" stopColor="#F3F4F6" stopOpacity="0.95" />
          <stop offset="78%" stopColor="#38BDF8" stopOpacity="0.85" />
          <stop offset="100%" stopColor="#2E90FA" stopOpacity="0.25" />
        </linearGradient>
      </defs>

      <circle cx="84" cy="56" r="52" fill="url(#saturnHalo)" />
      <path
        d="M16 74C11 60 40 41 80 30C120 19 152 22 157 36"
        stroke="#38BDF8"
        strokeWidth="1.1"
        strokeDasharray="5 4"
        opacity="0.65"
      />
      <circle cx="84" cy="56" r="28" fill="url(#saturnLitSphere)" stroke="#38BDF8" strokeOpacity="0.7" strokeWidth="1" />
      <path d="M58 49C70 53 97 49 110 44" stroke="#F3F4F6" strokeWidth="0.9" opacity="0.55" />
      <path d="M57 61C71 64 98 61 111 56" stroke="#38BDF8" strokeWidth="0.85" opacity="0.5" />
      <path
        d="M157 36C162 50 133 69 93 80C53 91 21 88 16 74"
        stroke="url(#saturnRingLit)"
        strokeWidth="1.75"
      />
      <path
        d="M146 39C150 50 126 65 91 75C57 84 31 81 27 71"
        stroke="#38BDF8"
        strokeWidth="1"
        opacity="0.78"
      />
      <rect x="136" y="15" width="6" height="6" transform="rotate(45 139 18)" fill="#F3F4F6" />
      <path d="M139 9L140.2 16.8L148 18L140.2 19.2L139 27L137.8 19.2L130 18L137.8 16.8L139 9Z" fill="#38BDF8" opacity="0.7" />
    </svg>
  );
}

/** Space Object 2: Luminous Eclipse Ring & Silver-Ice Corona */
function Y2KSpaceEclipse({ className = '' }: { className?: string }) {
  return (
    <svg width="132" height="132" viewBox="0 0 132 132" fill="none" aria-hidden="true" className={className}>
      <defs>
        <radialGradient id="eclipseCorona" cx="56%" cy="44%" r="50%">
          <stop offset="44%" stopColor="#38BDF8" stopOpacity="0.45" />
          <stop offset="68%" stopColor="#2E90FA" stopOpacity="0.16" />
          <stop offset="100%" stopColor="#090A0E" stopOpacity="0" />
        </radialGradient>
        <linearGradient id="eclipseRim" x1="36" y1="96" x2="96" y2="36" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#2E90FA" stopOpacity="0.3" />
          <stop offset="55%" stopColor="#38BDF8" stopOpacity="0.9" />
          <stop offset="100%" stopColor="#F3F4F6" stopOpacity="1" />
        </linearGradient>
      </defs>

      <circle cx="66" cy="66" r="58" fill="url(#eclipseCorona)" />
      <circle cx="66" cy="66" r="46" stroke="#272A34" strokeWidth="0.9" strokeDasharray="3 6" />
      <circle cx="66" cy="66" r="32" fill="#090A0E" stroke="url(#eclipseRim)" strokeWidth="1.8" />
      <path
        d="M89 29L91.6 41.4L104 44L91.6 46.6L89 59L86.4 46.6L74 44L86.4 41.4L89 29Z"
        fill="#F3F4F6"
      />
      <line x1="69" y1="44" x2="109" y2="44" stroke="#38BDF8" strokeWidth="0.9" opacity="0.8" />
      <line x1="66" y1="8" x2="66" y2="18" stroke="#38BDF8" strokeWidth="1.2" />
      <line x1="66" y1="114" x2="66" y2="124" stroke="#A1A6B3" strokeWidth="1" opacity="0.7" />
      <line x1="8" y1="66" x2="18" y2="66" stroke="#A1A6B3" strokeWidth="1" opacity="0.7" />
      <line x1="114" y1="66" x2="124" y2="66" stroke="#38BDF8" strokeWidth="1.2" />
    </svg>
  );
}

/** Space Object 3: Illuminated Retro-Futuristic Orbital Satellite */
function Y2KSpaceSatellite({ className = '' }: { className?: string }) {
  return (
    <svg width="118" height="78" viewBox="0 0 118 78" fill="none" aria-hidden="true" className={className}>
      <defs>
        <linearGradient id="solarPanelSheen" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#38BDF8" stopOpacity="0.34" />
          <stop offset="50%" stopColor="#2E90FA" stopOpacity="0.14" />
          <stop offset="100%" stopColor="#111319" stopOpacity="0.9" />
        </linearGradient>
      </defs>
      <g transform="rotate(-18 59 39)">
        <rect x="7" y="29" width="33" height="18" fill="url(#solarPanelSheen)" stroke="#38BDF8" strokeWidth="1.1" />
        <line x1="18" y1="29" x2="18" y2="47" stroke="#38BDF8" strokeOpacity="0.45" strokeWidth="0.8" />
        <line x1="29" y1="29" x2="29" y2="47" stroke="#38BDF8" strokeOpacity="0.45" strokeWidth="0.8" />
        <line x1="7" y1="38" x2="40" y2="38" stroke="#F3F4F6" strokeWidth="0.7" opacity="0.55" />
        <line x1="40" y1="38" x2="48" y2="38" stroke="#F3F4F6" strokeWidth="1.5" />
        <polygon points="48,28 69,28 73,38 69,48 48,48 44,38" fill="#111319" stroke="#F3F4F6" strokeWidth="1.2" />
        <rect x="54.5" y="34" width="8" height="8" transform="rotate(45 58.5 38)" fill="#38BDF8" fillOpacity="0.28" stroke="#38BDF8" strokeWidth="1" />
        <line x1="73" y1="38" x2="81" y2="38" stroke="#F3F4F6" strokeWidth="1.5" />
        <rect x="81" y="29" width="33" height="18" fill="url(#solarPanelSheen)" stroke="#38BDF8" strokeWidth="1.1" />
        <line x1="92" y1="29" x2="92" y2="47" stroke="#38BDF8" strokeOpacity="0.45" strokeWidth="0.8" />
        <line x1="103" y1="29" x2="103" y2="47" stroke="#38BDF8" strokeOpacity="0.45" strokeWidth="0.8" />
        <line x1="81" y1="38" x2="114" y2="38" stroke="#F3F4F6" strokeWidth="0.7" opacity="0.55" />
        <line x1="58.5" y1="28" x2="58.5" y2="18" stroke="#F3F4F6" strokeWidth="1.1" />
        <path d="M51 18C53.5 13 63.5 13 66 18" stroke="#F3F4F6" strokeWidth="1.1" />
        <path d="M47 11.5C53 6 64 6 70 11.5" stroke="#38BDF8" strokeWidth="1" strokeDasharray="3 2" />
      </g>
    </svg>
  );
}

/** Space Object 4: Luminous Shooting Comet with Gradient Light Trail */
function Y2KSpaceComet({ flip = false, className = '' }: { flip?: boolean; className?: string }) {
  return (
    <svg
      width="148"
      height="58"
      viewBox="0 0 148 58"
      fill="none"
      aria-hidden="true"
      className={className}
      style={flip ? { transform: 'scaleX(-1)' } : undefined}
    >
      <defs>
        <linearGradient id="cometTailGrad" x1="18" y1="40" x2="144" y2="6" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#F3F4F6" stopOpacity="0.95" />
          <stop offset="30%" stopColor="#38BDF8" stopOpacity="0.82" />
          <stop offset="68%" stopColor="#2E90FA" stopOpacity="0.35" />
          <stop offset="100%" stopColor="#2E90FA" stopOpacity="0" />
        </linearGradient>
        <radialGradient id="cometHeadAura" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#F3F4F6" stopOpacity="0.65" />
          <stop offset="50%" stopColor="#38BDF8" stopOpacity="0.25" />
          <stop offset="100%" stopColor="#090A0E" stopOpacity="0" />
        </radialGradient>
      </defs>

      <circle cx="18" cy="40" r="16" fill="url(#cometHeadAura)" />
      <line x1="20" y1="40" x2="144" y2="6" stroke="url(#cometTailGrad)" strokeWidth="2" />
      <line x1="24" y1="44" x2="124" y2="19" stroke="url(#cometTailGrad)" strokeWidth="1.1" opacity="0.8" />
      <line x1="16" y1="35" x2="108" y2="10" stroke="#38BDF8" strokeWidth="0.9" strokeDasharray="5 4" opacity="0.6" />
      <path
        d="M18 25L20.8 37.2L33 40L20.8 42.8L18 55L15.2 42.8L3 40L15.2 37.2L18 25Z"
        fill="#F3F4F6"
      />
    </svg>
  );
}

/** Space Object 5: Illuminated Spiral Nebula / Galaxy */
function Y2KSpaceSpiralGalaxy({ className = '' }: { className?: string }) {
  return (
    <svg width="136" height="84" viewBox="0 0 136 84" fill="none" aria-hidden="true" className={className}>
      <defs>
        <radialGradient id="galaxyCoreLight" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#F3F4F6" stopOpacity="0.55" />
          <stop offset="35%" stopColor="#38BDF8" stopOpacity="0.26" />
          <stop offset="70%" stopColor="#2E90FA" stopOpacity="0.1" />
          <stop offset="100%" stopColor="#090A0E" stopOpacity="0" />
        </radialGradient>
      </defs>
      <g transform="rotate(-16 68 42)">
        <ellipse cx="68" cy="42" rx="56" ry="24" fill="url(#galaxyCoreLight)" />
        <path
          d="M68 42C78 32 98 30 114 38C125 44 123 57 107 62C86 69 52 67 31 55"
          stroke="#F3F4F6"
          strokeWidth="1.15"
          strokeDasharray="6 4"
          opacity="0.85"
        />
        <path
          d="M68 42C58 52 38 54 22 46C11 40 13 27 29 22C50 15 84 17 105 29"
          stroke="#38BDF8"
          strokeWidth="1.2"
          strokeDasharray="5 4"
          opacity="0.9"
        />
        <ellipse cx="68" cy="42" rx="25" ry="10" stroke="#2E90FA" strokeWidth="0.95" opacity="0.85" />
        <path
          d="M68 29L70.2 39.8L81 42L70.2 44.2L68 55L65.8 44.2L55 42L65.8 39.8L68 29Z"
          fill="#F3F4F6"
        />
      </g>
    </svg>
  );
}

/** Space Object 6: Astronomical Constellation Star Map with Illuminated Nodes */
function Y2KConstellation({ className = '' }: { className?: string }) {
  return (
    <svg width="144" height="102" viewBox="0 0 144 102" fill="none" aria-hidden="true" className={className}>
      <polyline
        points="16,80 50,54 78,66 104,28 132,18"
        stroke="#38BDF8"
        strokeOpacity="0.65"
        strokeWidth="1"
        strokeDasharray="3 3"
      />
      <line x1="50" y1="54" x2="38" y2="20" stroke="#2E90FA" strokeOpacity="0.7" strokeWidth="0.9" strokeDasharray="3 3" />
      <line x1="78" y1="66" x2="116" y2="80" stroke="#A1A6B3" strokeOpacity="0.6" strokeWidth="0.9" strokeDasharray="3 3" />
      {[
        [16, 80, '#F3F4F6', 6],
        [50, 54, '#38BDF8', 9],
        [38, 20, '#A1A6B3', 5],
        [78, 66, '#F3F4F6', 7],
        [104, 28, '#38BDF8', 10],
        [132, 18, '#F3F4F6', 6],
        [116, 80, '#2E90FA', 6],
      ].map(([cx, cy, fill, s], idx) => {
        const x = Number(cx);
        const y = Number(cy);
        const r = Number(s);
        return (
          <path
            key={idx}
            d={`M${x} ${y - r}L${x + r * 0.22} ${y - r * 0.22}L${x + r} ${y}L${x + r * 0.22} ${y + r * 0.22}L${x} ${y + r}L${x - r * 0.22} ${y + r * 0.22}L${x - r} ${y}L${x - r * 0.22} ${y - r * 0.22}Z`}
            fill={String(fill)}
          />
        );
      })}
    </svg>
  );
}

/** Space Object 7: Vertical Planetary Alignment with Lit Central World */
function Y2KPlanetaryAlignment({ className = '' }: { className?: string }) {
  return (
    <svg width="84" height="136" viewBox="0 0 84 136" fill="none" aria-hidden="true" className={className}>
      <defs>
        <radialGradient id="alignPlanetLit" cx="35%" cy="30%" r="70%">
          <stop offset="0%" stopColor="#F3F4F6" stopOpacity="0.8" />
          <stop offset="45%" stopColor="#38BDF8" stopOpacity="0.45" />
          <stop offset="100%" stopColor="#111319" stopOpacity="0.95" />
        </radialGradient>
      </defs>
      <line x1="42" y1="4" x2="42" y2="132" stroke="#272A34" strokeWidth="1" />
      <circle cx="42" cy="24" r="10" fill="#111319" stroke="#38BDF8" strokeOpacity="0.8" strokeWidth="1" />
      <circle cx="42" cy="68" r="21" fill="url(#alignPlanetLit)" stroke="#F3F4F6" strokeOpacity="0.85" strokeWidth="1.2" />
      <ellipse cx="42" cy="68" rx="36" ry="8.5" transform="rotate(-18 42 68)" stroke="#38BDF8" strokeWidth="1.15" />
      <circle cx="42" cy="112" r="7.5" fill="#111319" stroke="#2E90FA" strokeWidth="1.1" />
      <rect x="39.5" y="109.5" width="5" height="5" transform="rotate(45 42 112)" fill="#F3F4F6" />
    </svg>
  );
}

/** Sweeping Celestial Orbital Band (used at multiple scroll depths so curves never distort) */
function CelestialOrbitalBand({
  idSuffix,
  flip = false,
}: {
  idSuffix: string;
  flip?: boolean;
}) {
  return (
    <svg
      className="w-full h-[540px] sm:h-[760px]"
      viewBox="0 0 1440 760"
      preserveAspectRatio="xMidYMid slice"
      fill="none"
      style={flip ? { transform: 'scaleX(-1)' } : undefined}
    >
      <defs>
        <linearGradient id={`orbitSweepA-${idSuffix}`} x1="0" y1="100" x2="1440" y2="660" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#38BDF8" stopOpacity="0.06" />
          <stop offset="32%" stopColor="#F3F4F6" stopOpacity="0.30" />
          <stop offset="65%" stopColor="#38BDF8" stopOpacity="0.34" />
          <stop offset="100%" stopColor="#2E90FA" stopOpacity="0.05" />
        </linearGradient>
        <linearGradient id={`orbitSweepB-${idSuffix}`} x1="1440" y1="80" x2="0" y2="700" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#2E90FA" stopOpacity="0.06" />
          <stop offset="40%" stopColor="#38BDF8" stopOpacity="0.28" />
          <stop offset="72%" stopColor="#A1A6B3" stopOpacity="0.22" />
          <stop offset="100%" stopColor="#2E90FA" stopOpacity="0.04" />
        </linearGradient>
        <linearGradient id={`diagonalRay-${idSuffix}`} x1="120" y1="0" x2="1320" y2="760" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#38BDF8" stopOpacity="0" />
          <stop offset="45%" stopColor="#38BDF8" stopOpacity="0.20" />
          <stop offset="52%" stopColor="#F3F4F6" stopOpacity="0.32" />
          <stop offset="60%" stopColor="#2E90FA" stopOpacity="0.15" />
          <stop offset="100%" stopColor="#2E90FA" stopOpacity="0" />
        </linearGradient>
      </defs>

      <circle cx="720" cy="380" r="490" stroke={`url(#orbitSweepA-${idSuffix})`} strokeWidth="1" opacity="0.6" />
      <ellipse
        cx="720"
        cy="360"
        rx="800"
        ry="210"
        transform="rotate(-14 720 360)"
        stroke={`url(#orbitSweepA-${idSuffix})`}
        strokeWidth="1.05"
      />
      <ellipse
        cx="720"
        cy="400"
        rx="720"
        ry="190"
        transform="rotate(11 720 400)"
        stroke={`url(#orbitSweepB-${idSuffix})`}
        strokeWidth="1"
        strokeDasharray="6 10"
      />
      <line x1="160" y1="0" x2="1280" y2="760" stroke={`url(#diagonalRay-${idSuffix})`} strokeWidth="1" />
      <rect x="195" y="254" width="6" height="6" transform="rotate(45 198 257)" fill="#38BDF8" opacity="0.78" />
      <rect x="1238" y="486" width="6" height="6" transform="rotate(45 1241 489)" fill="#F3F4F6" opacity="0.72" />
      <rect x="304" y="538" width="5" height="5" transform="rotate(45 306.5 540.5)" fill="#2E90FA" opacity="0.75" />
      <rect x="1130" y="206" width="5" height="5" transform="rotate(45 1132.5 208.5)" fill="#38BDF8" opacity="0.72" />
    </svg>
  );
}

export function Y2KSectionDivider() {
  return (
    <div
      aria-hidden="true"
      className="max-w-6xl mx-auto px-6 sm:px-8 flex items-center justify-center gap-4"
    >
      <div className="h-px flex-1 bg-gradient-to-r from-transparent via-[#272A34] to-[#38BDF8]/40" />
      <div className="flex items-center gap-3">
        <span className="h-px w-4 bg-[#38BDF8]" />
        <Y2KStarGlyph size={14} color="#F3F4F6" />
        <span className="h-px w-4 bg-[#38BDF8]" />
      </div>
      <div className="h-px flex-1 bg-gradient-to-l from-transparent via-[#272A34] to-[#38BDF8]/40" />
    </div>
  );
}

/** Hero 4-Point Sparkle Stars Distributed Across Full Page Scroll Height */
const HERO_FLARE_STARS = [
  { x: '5%', y: '1.5%', size: 13, color: '#F3F4F6', flare: '#38BDF8', opacity: 0.78, pulse: true, delay: '0s' },
  { x: '93%', y: '2%', size: 14, color: '#38BDF8', flare: '#38BDF8', opacity: 0.8, pulse: true, delay: '1.4s' },
  { x: '9%', y: '14%', size: 13, color: '#2E90FA', flare: '#38BDF8', opacity: 0.78, pulse: false, delay: '0s' },
  { x: '90%', y: '15%', size: 15, color: '#F3F4F6', flare: '#38BDF8', opacity: 0.86, pulse: true, delay: '0.8s' },
  { x: '11%', y: '23%', size: 12, color: '#2E90FA', flare: '#38BDF8', opacity: 0.82, pulse: false, delay: '0s' },
  { x: '87%', y: '26%', size: 15, color: '#38BDF8', flare: '#2E90FA', opacity: 0.88, pulse: true, delay: '2.1s' },
  { x: '9%', y: '34%', size: 14, color: '#F3F4F6', flare: '#38BDF8', opacity: 0.84, pulse: true, delay: '1.1s' },
  { x: '90%', y: '41%', size: 13, color: '#38BDF8', flare: '#2E90FA', opacity: 0.82, pulse: false, delay: '0s' },
  { x: '14%', y: '51%', size: 15, color: '#38BDF8', flare: '#38BDF8', opacity: 0.85, pulse: true, delay: '1.9s' },
  { x: '85%', y: '58%', size: 16, color: '#F3F4F6', flare: '#38BDF8', opacity: 0.86, pulse: true, delay: '0.4s' },
  { x: '8%', y: '69%', size: 13, color: '#2E90FA', flare: '#38BDF8', opacity: 0.82, pulse: false, delay: '0s' },
  { x: '92%', y: '75%', size: 15, color: '#38BDF8', flare: '#38BDF8', opacity: 0.86, pulse: true, delay: '1.5s' },
  { x: '16%', y: '85%', size: 12, color: '#F3F4F6', flare: '#38BDF8', opacity: 0.78, pulse: false, delay: '0s' },
  { x: '86%', y: '92%', size: 16, color: '#F3F4F6', flare: '#38BDF8', opacity: 0.88, pulse: true, delay: '0.7s' },
];

/** Deep-Space Fine Micro-Star Glints Distributed Across Full Scroll Height */
const MICRO_STAR_GLINTS = [
  { x: '4%', y: '2%', s: 4, c: '#A1A6B3', o: 0.58 },
  { x: '17%', y: '9%', s: 5, c: '#38BDF8', o: 0.68 },
  { x: '36%', y: '5%', s: 4, c: '#F3F4F6', o: 0.55 },
  { x: '62%', y: '7%', s: 5, c: '#2E90FA', o: 0.68 },
  { x: '84%', y: '14%', s: 5, c: '#A1A6B3', o: 0.55 },
  { x: '6%', y: '25%', s: 5, c: '#F3F4F6', o: 0.58 },
  { x: '22%', y: '29%', s: 4, c: '#38BDF8', o: 0.62 },
  { x: '77%', y: '31%', s: 5, c: '#F3F4F6', o: 0.56 },
  { x: '94%', y: '33%', s: 4, c: '#38BDF8', o: 0.65 },
  { x: '12%', y: '44%', s: 5, c: '#38BDF8', o: 0.6 },
  { x: '82%', y: '47%', s: 4, c: '#A1A6B3', o: 0.52 },
  { x: '5%', y: '58%', s: 5, c: '#F3F4F6', o: 0.55 },
  { x: '27%', y: '62%', s: 4, c: '#38BDF8', o: 0.58 },
  { x: '74%', y: '65%', s: 5, c: '#2E90FA', o: 0.65 },
  { x: '93%', y: '68%', s: 4, c: '#F3F4F6', o: 0.58 },
  { x: '11%', y: '77%', s: 4, c: '#A1A6B3', o: 0.52 },
  { x: '31%', y: '82%', s: 5, c: '#38BDF8', o: 0.56 },
  { x: '69%', y: '84%', s: 4, c: '#A1A6B3', o: 0.5 },
  { x: '90%', y: '88%', s: 5, c: '#38BDF8', o: 0.62 },
  { x: '18%', y: '95%', s: 4, c: '#F3F4F6', o: 0.55 },
  { x: '54%', y: '93%', s: 5, c: '#38BDF8', o: 0.56 },
  { x: '78%', y: '96%', s: 4, c: '#2E90FA', o: 0.62 },
];

export function SpaceY2KBackdrop({ subtle = false }: SpaceY2KBackdropProps) {
  return (
    <div
      aria-hidden="true"
      className={`absolute inset-0 z-0 pointer-events-none overflow-hidden select-none no-print ${
        subtle ? 'opacity-28' : 'opacity-100'
      }`}
    >
      {/* 1. Deep Obsidian Space Base (Scrolls Naturally With Full Page) */}
      <div className="absolute inset-0 bg-[#090A0E]" />

      {/* 2. Full-Page Scrolling Atmospheric Light Highlights & Polar Aurora Washes (Seamless closest-side fades — zero hard box edges) */}
      {!subtle && (
        <div className="absolute inset-0 y2k-light-breathe">
          {/* Top Zenith Cobalt-Ice Light Pool Behind Hero */}
          <div
            className="absolute -top-[180px] left-1/2 -translate-x-1/2 w-[150vw] max-w-[1600px] h-[980px]"
            style={{
              background:
                'radial-gradient(ellipse closest-side at 50% 42%, rgba(46, 144, 250, 0.17) 0%, rgba(56, 189, 248, 0.09) 34%, rgba(46, 144, 250, 0.03) 66%, rgba(46, 144, 250, 0) 100%)',
            }}
          />
          {/* Upper-Right Ice-Blue Planetary Rim Highlight */}
          <div
            className="absolute -top-[4%] -right-[160px] sm:-right-[180px] w-[620px] sm:w-[920px] h-[620px] sm:h-[920px]"
            style={{
              background:
                'radial-gradient(circle closest-side at 50% 50%, rgba(56, 189, 248, 0.15) 0%, rgba(46, 144, 250, 0.065) 40%, rgba(46, 144, 250, 0.018) 72%, rgba(46, 144, 250, 0) 100%)',
            }}
          />
          {/* Mid-Page Diagonal Polar Aurora Ribbon (Rotated Elliptical Fade — Zero Rectangular Edge) */}
          <div
            className="absolute top-[24%] left-1/2 -translate-x-1/2 -rotate-12 w-[160vw] max-w-[1800px] h-[720px] sm:h-[920px]"
            style={{
              background:
                'radial-gradient(ellipse closest-side at 50% 50%, rgba(56, 189, 248, 0.10) 0%, rgba(46, 144, 250, 0.055) 38%, rgba(46, 144, 250, 0.016) 70%, rgba(46, 144, 250, 0) 100%)',
            }}
          />
          {/* Mid-Right Spiral Nebula Light Pool */}
          <div
            className="absolute top-[40%] -right-[180px] sm:-right-[220px] w-[640px] sm:w-[960px] h-[640px] sm:h-[960px]"
            style={{
              background:
                'radial-gradient(circle closest-side at 50% 50%, rgba(56, 189, 248, 0.13) 0%, rgba(46, 144, 250, 0.055) 40%, rgba(46, 144, 250, 0.015) 72%, rgba(46, 144, 250, 0) 100%)',
            }}
          />
          {/* Lower-Left Deep Cobalt Nebula Highlight */}
          <div
            className="absolute top-[58%] -left-[180px] sm:-left-[220px] w-[660px] sm:w-[980px] h-[660px] sm:h-[980px]"
            style={{
              background:
                'radial-gradient(circle closest-side at 50% 50%, rgba(46, 144, 250, 0.15) 0%, rgba(56, 189, 248, 0.055) 42%, rgba(46, 144, 250, 0.015) 72%, rgba(46, 144, 250, 0) 100%)',
            }}
          />
          {/* Bottom Horizon Ice-Cobalt Rim Light */}
          <div
            className="absolute -bottom-[260px] left-1/2 -translate-x-1/2 w-[150vw] max-w-[1600px] h-[680px]"
            style={{
              background:
                'radial-gradient(ellipse closest-side at 50% 50%, rgba(56, 189, 248, 0.14) 0%, rgba(46, 144, 250, 0.06) 42%, rgba(46, 144, 250, 0.015) 74%, rgba(46, 144, 250, 0) 100%)',
            }}
          />
        </div>
      )}

      {/* 3. Subtle Editorial Stipple / Film Grain Texture */}
      <div className="absolute inset-0 y2k-stipple-grain opacity-[0.04]" />

      {/* 4. Multi-Depth Sweeping Orbital Arcs Distributed Vertically Down The Scroll */}
      {!subtle && (
        <>
          <div className="absolute top-[3.5%] inset-x-0 opacity-50">
            <CelestialOrbitalBand idSuffix="top" />
          </div>
          <div className="absolute top-[38%] inset-x-0 opacity-85">
            <CelestialOrbitalBand idSuffix="mid" flip />
          </div>
          <div className="absolute top-[71%] inset-x-0 opacity-85">
            <CelestialOrbitalBand idSuffix="bot" />
          </div>
        </>
      )}

      {/* 5. Deep-Space Fine Micro-Star Glints (Visible on Mobile & Desktop, Scrolls With Page) */}
      {!subtle &&
        MICRO_STAR_GLINTS.map((g, idx) => (
          <div
            key={`micro-${idx}`}
            className="absolute"
            style={{
              left: g.x,
              top: g.y,
              opacity: g.o,
            }}
          >
            <Y2KStarGlyph size={g.s} color={g.c} />
          </div>
        ))}

      {/* 6. Luminous Hero 4-Point Flare Stars (Visible on Mobile & Desktop, Scrolls With Page) */}
      {!subtle &&
        HERO_FLARE_STARS.map((star, idx) => (
          <div
            key={`hero-star-${idx}`}
            className={`absolute flex items-center justify-center ${star.pulse ? 'y2k-star-pulse' : ''}`}
            style={{
              left: star.x,
              top: star.y,
              opacity: star.opacity,
              animationDelay: star.delay,
            }}
          >
            <span
              className="absolute rounded-full pointer-events-none"
              style={{
                width: star.size * 2.5,
                height: star.size * 2.5,
                background: `radial-gradient(circle, ${star.flare}48 0%, transparent 70%)`,
              }}
            />
            <Y2KStarGlyph size={star.size} color={star.color} className="relative z-10" />
          </div>
        ))}

      {/* 7. Illuminated Deep-Space Objects (All Kept Visible Around Hero & Down Page — Spaced Clear Of Content) */}
      {!subtle && (
        <div>
          {/* Upper-Left Corner: Cobalt-Ice Solar Eclipse & Astrolabe (Clear Above/Left Of Garments) */}
          <div className="absolute left-[-28px] sm:left-[1.2%] top-[1.2%] origin-top-left scale-[0.48] sm:scale-[0.76] lg:scale-[0.94] opacity-[0.65] sm:opacity-[0.76]">
            <Y2KSpaceEclipse />
          </div>

          {/* Upper-Right Corner: Illuminated Ringed Saturn Planet (Clear Above/Right Of Garments) */}
          <div className="absolute right-[-34px] sm:right-[1%] top-[1.4%] origin-top-right scale-[0.48] sm:scale-[0.76] lg:scale-[0.94] opacity-[0.7] sm:opacity-[0.82]">
            <Y2KSpaceSaturn />
          </div>

          {/* Upper-Mid-Right: Luminous Shooting Comet */}
          <div className="absolute right-[0%] sm:right-[6%] top-[19.5%] origin-top-right scale-[0.58] sm:scale-[0.86] lg:scale-100 opacity-[0.6] sm:opacity-[0.68]">
            <Y2KSpaceComet />
          </div>

          {/* Mid-Left: Illuminated Orbital Satellite */}
          <div className="absolute left-[-16px] sm:left-[2%] top-[39%] origin-top-left scale-[0.6] sm:scale-[0.88] lg:scale-100 opacity-[0.56] sm:opacity-[0.64]">
            <Y2KSpaceSatellite />
          </div>

          {/* Mid-Right: Glowing Spiral Nebula / Galaxy */}
          <div className="absolute right-[-18px] sm:right-[2%] top-[50%] origin-top-right scale-[0.6] sm:scale-[0.88] lg:scale-100 opacity-[0.6] sm:opacity-[0.68]">
            <Y2KSpaceSpiralGalaxy />
          </div>

          {/* Lower-Left: Illuminated Astronomical Constellation Map */}
          <div className="absolute left-[-10px] sm:left-[3%] top-[62%] origin-top-left scale-[0.64] sm:scale-[0.9] lg:scale-100 opacity-[0.58] sm:opacity-[0.64]">
            <Y2KConstellation />
          </div>

          {/* Lower-Right: Lit Vertical Planetary Alignment */}
          <div className="absolute right-[-8px] sm:right-[3%] top-[73%] origin-top-right scale-[0.64] sm:scale-[0.9] lg:scale-100 opacity-[0.62] sm:opacity-[0.68]">
            <Y2KPlanetaryAlignment />
          </div>

          {/* Near-Bottom-Left: Counter-Streaking Luminous Comet */}
          <div className="absolute left-[1%] sm:left-[9%] top-[84.5%] origin-top-left scale-[0.6] sm:scale-[0.88] lg:scale-100 opacity-[0.54] sm:opacity-[0.6]">
            <Y2KSpaceComet flip />
          </div>

          {/* Near-Bottom-Right: Deep-Space Wireframe Globe */}
          <div className="absolute right-[2%] sm:right-[5%] top-[91%] origin-top-right scale-[0.66] sm:scale-95 lg:scale-100 opacity-[0.5] sm:opacity-[0.58]">
            <Y2KWireframeGlobe size={88} stroke="#A1A6B3" accent="#38BDF8" />
          </div>
        </div>
      )}

      {/* 8. Scrolling Edge Registration Crosshairs (Visible on Mobile & Desktop) */}
      {!subtle && (
        <div>
          <span className="absolute top-[8%] left-3 sm:left-6 font-mono text-[11px] text-[#A1A6B3]/55">+</span>
          <span className="absolute top-[8%] right-3 sm:right-6 font-mono text-[11px] text-[#38BDF8]/75">+</span>
          <span className="absolute top-[38%] left-3 sm:left-6 font-mono text-[11px] text-[#2E90FA]/65">+</span>
          <span className="absolute top-[38%] right-3 sm:right-6 font-mono text-[11px] text-[#A1A6B3]/55">+</span>
          <span className="absolute top-[68%] left-3 sm:left-6 font-mono text-[11px] text-[#38BDF8]/75">+</span>
          <span className="absolute top-[68%] right-3 sm:right-6 font-mono text-[11px] text-[#A1A6B3]/55">+</span>
          <span className="absolute top-[94%] left-3 sm:left-6 font-mono text-[11px] text-[#A1A6B3]/55">+</span>
          <span className="absolute top-[94%] right-3 sm:right-6 font-mono text-[11px] text-[#38BDF8]/75">+</span>
        </div>
      )}
    </div>
  );
}
