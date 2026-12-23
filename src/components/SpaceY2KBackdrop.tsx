import React from 'react';

interface SpaceY2KBackdropProps {
  subtle?: boolean;
}

const STAR_NODES = [
  { x: '6%', y: '12%', size: 2, opacity: 0.7, twinkle: false },
  { x: '14%', y: '26%', size: 1.5, opacity: 0.45, twinkle: false },
  { x: '22%', y: '10%', size: 2.5, opacity: 0.85, twinkle: true, delay: '0.2s' },
  { x: '35%', y: '17%', size: 1.5, opacity: 0.35, twinkle: false },
  { x: '48%', y: '8%', size: 2, opacity: 0.6, twinkle: false },
  { x: '61%', y: '14%', size: 1.5, opacity: 0.45, twinkle: false },
  { x: '73%', y: '9%', size: 2.5, opacity: 0.8, twinkle: true, delay: '1.4s' },
  { x: '85%', y: '21%', size: 1.5, opacity: 0.45, twinkle: false },
  { x: '93%', y: '13%', size: 2, opacity: 0.7, twinkle: false },
  { x: '5%', y: '41%', size: 1.5, opacity: 0.5, twinkle: false },
  { x: '12%', y: '54%', size: 2.5, opacity: 0.8, twinkle: true, delay: '2.1s' },
  { x: '28%', y: '46%', size: 1.5, opacity: 0.35, twinkle: false },
  { x: '79%', y: '38%', size: 2, opacity: 0.65, twinkle: false },
  { x: '91%', y: '49%', size: 2.5, opacity: 0.85, twinkle: true, delay: '0.9s' },
  { x: '96%', y: '34%', size: 1.5, opacity: 0.4, twinkle: false },
  { x: '8%', y: '74%', size: 2, opacity: 0.6, twinkle: false },
  { x: '18%', y: '87%', size: 2.5, opacity: 0.75, twinkle: true, delay: '1.8s' },
  { x: '37%', y: '78%', size: 1.5, opacity: 0.35, twinkle: false },
  { x: '64%', y: '82%', size: 1.5, opacity: 0.45, twinkle: false },
  { x: '77%', y: '69%', size: 2, opacity: 0.65, twinkle: false },
  { x: '88%', y: '84%', size: 2.5, opacity: 0.8, twinkle: true, delay: '2.8s' },
  { x: '94%', y: '65%', size: 1.5, opacity: 0.4, twinkle: false },
];

const Y2K_SPARK_STARS = [
  { x: '10%', y: '20%', size: 18, color: '#F3F4F6', delay: '0s' },
  { x: '89%', y: '24%', size: 20, color: '#38BDF8', delay: '1.3s' },
  { x: '7%', y: '65%', size: 15, color: '#2E90FA', delay: '2.4s' },
  { x: '92%', y: '75%', size: 18, color: '#F3F4F6', delay: '0.7s' },
  { x: '23%', y: '90%', size: 13, color: '#A1A6B3', delay: '1.9s' },
];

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

/** Three interlocking Y2K rings inspired by the editorial lookbook poster */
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

/** Three Y2K wireframe globes inspired by the poster footer row */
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

/** Crisp Y2K glowing white orbital starburst motif */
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
          <stop offset="0%" stopColor="#FFFFFF" />
          <stop offset="52%" stopColor="#38BDF8" />
          <stop offset="100%" stopColor="#E5E7EB" />
        </linearGradient>
      </defs>
      <ellipse
        cx="48"
        cy="29"
        rx="41"
        ry="12.5"
        transform="rotate(-14 48 29)"
        stroke="url(#y2kOrbitalSilverCobalt)"
        strokeWidth="2"
      />
      <path
        d="M48 4L51.5 25.2L73 29L51.5 32.8L48 54L44.5 32.8L23 29L44.5 25.2L48 4Z"
        fill="#FFFFFF"
      />
    </svg>
  );
}

export function Y2KSectionDivider() {
  return (
    <div
      aria-hidden="true"
      className="max-w-6xl mx-auto px-6 sm:px-8 flex items-center justify-center gap-4"
    >
      <div className="h-px flex-1 bg-gradient-to-r from-transparent via-[#272A34] to-[#2E90FA]/55" />
      <div className="flex items-center gap-2.5">
        <span className="w-1 h-1 rounded-full bg-[#A1A6B3]/70" />
        <Y2KStarGlyph size={14} color="#F3F4F6" />
        <span className="w-1 h-1 rounded-full bg-[#38BDF8]/90" />
      </div>
      <div className="h-px flex-1 bg-gradient-to-l from-transparent via-[#272A34] to-[#2E90FA]/55" />
    </div>
  );
}

export function SpaceY2KBackdrop({ subtle = false }: SpaceY2KBackdropProps) {
  return (
    <div
      aria-hidden="true"
      className={`fixed inset-0 z-0 pointer-events-none overflow-hidden select-none no-print ${
        subtle ? 'opacity-40' : 'opacity-100'
      }`}
    >
      {/* Rich Atmospheric Smokey Void + Deep Velvet Gradient + Electric Glacier Cobalt Glow */}
      <div
        className="absolute inset-0"
        style={{
          background:
            'radial-gradient(ellipse 90% 65% at 50% -10%, rgba(46, 144, 250, 0.18) 0%, rgba(56, 189, 248, 0.10) 35%, #090A0E 80%), radial-gradient(ellipse 70% 60% at 10% 80%, rgba(46, 144, 250, 0.12) 0%, transparent 70%), radial-gradient(ellipse 65% 55% at 90% 70%, rgba(243, 244, 246, 0.08) 0%, transparent 75%), #090A0E',
        }}
      />

      {/* Atmospheric Smoky Mist Texture Overlay */}
      <div
        className="absolute inset-0 opacity-30 mix-blend-screen"
        style={{
          backgroundImage:
            'radial-gradient(circle at 30% 30%, rgba(46, 144, 250, 0.12) 0%, transparent 50%), radial-gradient(circle at 70% 70%, rgba(56, 189, 248, 0.10) 0%, transparent 60%)',
        }}
      />

      {/* Editorial Stipple / Film Dither Grain Overlay */}
      <div className="absolute inset-0 y2k-stipple-grain opacity-[0.085] mix-blend-screen" />

      {/* Subtle Vertical Optical Light-Glass Hairlines */}
      <div
        className="absolute inset-0 opacity-[0.045]"
        style={{
          backgroundImage:
            'repeating-linear-gradient(90deg, rgba(243,244,246,0.4) 0px, rgba(243,244,246,0.4) 1px, transparent 1px, transparent 16px)',
        }}
      />

      {/* Faint Deep-Space Star Dots Field */}
      <div
        className="absolute inset-0 opacity-60"
        style={{
          backgroundImage:
            'radial-gradient(1px 1px at 17px 29px, rgba(243,244,246,0.55) 100%, transparent), radial-gradient(1px 1px at 89px 73px, rgba(243,244,246,0.35) 100%, transparent), radial-gradient(1.2px 1.2px at 143px 119px, rgba(56,189,248,0.5) 100%, transparent), radial-gradient(1px 1px at 197px 41px, rgba(212,215,223,0.4) 100%, transparent)',
          backgroundSize: '240px 180px',
        }}
      />

      {/* Curated Bright Stars */}
      {STAR_NODES.map((star, idx) => (
        <span
          key={idx}
          className={`absolute rounded-full bg-[#F3F4F6] ${star.twinkle ? 'y2k-star-pulse' : ''}`}
          style={{
            left: star.x,
            top: star.y,
            width: `${star.size}px`,
            height: `${star.size}px`,
            opacity: star.opacity,
            boxShadow:
              star.size >= 2.5
                ? '0 0 8px rgba(56, 189, 248, 0.5)'
                : undefined,
            animationDelay: star.delay,
          }}
        />
      ))}

      {/* Crisp 4-Point Y2K Chrome / Cobalt Sparkle Stars */}
      {!subtle &&
        Y2K_SPARK_STARS.map((spark, idx) => (
          <div
            key={idx}
            className="absolute y2k-star-pulse"
            style={{
              left: spark.x,
              top: spark.y,
              animationDelay: spark.delay,
            }}
          >
            <Y2KStarGlyph size={spark.size} color={spark.color} />
          </div>
        ))}

      {/* Large Y2K Tilted Elliptical Orbital Rings + Precision Meridian Crosshair */}
      {!subtle && (
        <svg
          className="absolute inset-0 w-full h-full opacity-[0.26]"
          viewBox="0 0 1440 900"
          preserveAspectRatio="xMidYMid slice"
          fill="none"
        >
          <defs>
            <linearGradient id="y2kOrbitPlatinum" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#F3F4F6" stopOpacity="0.65" />
              <stop offset="50%" stopColor="#2E90FA" stopOpacity="0.48" />
              <stop offset="100%" stopColor="#F3F4F6" stopOpacity="0.08" />
            </linearGradient>
            <linearGradient id="y2kOrbitGlacier" x1="100%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stopColor="#38BDF8" stopOpacity="0.6" />
              <stop offset="50%" stopColor="#F3F4F6" stopOpacity="0.22" />
              <stop offset="100%" stopColor="#2E90FA" stopOpacity="0.05" />
            </linearGradient>
          </defs>

          <ellipse
            cx="720"
            cy="420"
            rx="650"
            ry="195"
            transform="rotate(-14 720 420)"
            stroke="url(#y2kOrbitPlatinum)"
            strokeWidth="1"
          />
          <ellipse
            cx="720"
            cy="440"
            rx="540"
            ry="145"
            transform="rotate(9 720 440)"
            stroke="url(#y2kOrbitGlacier)"
            strokeWidth="1"
            strokeDasharray="6 8"
          />
          <line x1="720" y1="0" x2="720" y2="900" stroke="#272A34" strokeWidth="0.75" opacity="0.55" />
          <line x1="0" y1="420" x2="1440" y2="420" stroke="#272A34" strokeWidth="0.75" opacity="0.45" />
        </svg>
      )}

      {/* Technical Y2K Registration Crosshairs in Outer Viewport Corners */}
      {!subtle && (
        <div className="hidden sm:block">
          <span className="fixed top-28 left-6 font-mono text-[11px] text-[#A1A6B3]/45">+</span>
          <span className="fixed top-28 right-6 font-mono text-[11px] text-[#38BDF8]/55">+</span>
          <span className="fixed bottom-8 left-6 font-mono text-[11px] text-[#38BDF8]/55">+</span>
          <span className="fixed bottom-8 right-6 font-mono text-[11px] text-[#A1A6B3]/45">+</span>
        </div>
      )}
    </div>
  );
}
