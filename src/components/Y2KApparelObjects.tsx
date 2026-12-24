import React from 'react';
import { Y2KStarGlyph } from './SpaceY2KBackdrop';

/** 1. 3D Sculpted Heavyweight 480GSM Hoodie — Metallic Obsidian Volume + Ice Rim-Light */
export function Y2KHoodieObject({ className = '' }: { className?: string }) {
  return (
    <svg viewBox="0 0 132 124" fill="none" aria-hidden="true" className={className}>
      <defs>
        <filter id="garment3dLift" x="-20%" y="-20%" width="140%" height="145%">
          <feDropShadow dx="0" dy="9" stdDeviation="6" floodColor="#020408" floodOpacity="0.82" />
          <feDropShadow dx="0" dy="0" stdDeviation="5" floodColor="#38BDF8" floodOpacity="0.18" />
        </filter>
        <radialGradient id="hoodie3dKey" cx="32%" cy="22%" r="72%">
          <stop offset="0%" stopColor="#64748B" />
          <stop offset="28%" stopColor="#263248" />
          <stop offset="68%" stopColor="#101521" />
          <stop offset="100%" stopColor="#05070B" />
        </radialGradient>
        <linearGradient id="hoodie3dSleeveL" x1="14" y1="36" x2="36" y2="82" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#475569" />
          <stop offset="48%" stopColor="#1B2436" />
          <stop offset="100%" stopColor="#070A10" />
        </linearGradient>
        <linearGradient id="hoodie3dSleeveR" x1="94" y1="36" x2="116" y2="82" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#243148" />
          <stop offset="58%" stopColor="#0E1420" />
          <stop offset="100%" stopColor="#38BDF8" stopOpacity="0.45" />
        </linearGradient>
        <linearGradient id="hoodie3dRim" x1="20" y1="16" x2="112" y2="108" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#F8FAFC" stopOpacity="0.95" />
          <stop offset="45%" stopColor="#94A3B8" stopOpacity="0.65" />
          <stop offset="82%" stopColor="#38BDF8" stopOpacity="0.95" />
          <stop offset="100%" stopColor="#E0F2FE" stopOpacity="0.95" />
        </linearGradient>
        <linearGradient id="hoodiePocket3d" x1="46" y1="70" x2="86" y2="92" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#334155" />
          <stop offset="55%" stopColor="#131926" />
          <stop offset="100%" stopColor="#07090F" />
        </linearGradient>
        <radialGradient id="hoodieCavity" cx="50%" cy="60%" r="55%">
          <stop offset="0%" stopColor="#020306" />
          <stop offset="75%" stopColor="#0B101B" />
          <stop offset="100%" stopColor="#2A3B56" />
        </radialGradient>
      </defs>

      <g filter="url(#garment3dLift)">
        {/* Back 3D Extruded Depth Lip (Gives Physical Sculpted Thickness) */}
        <path
          d="M49 32L29 39L16 76L29 81L38 56V102H94V56L103 81L116 76L103 39L83 32Z"
          transform="translate(2.5 3.5)"
          fill="#04070D"
          stroke="#2E90FA"
          strokeOpacity="0.35"
          strokeWidth="1"
        />

        {/* Sculpted 3D Hood Outer Shell */}
        <path
          d="M47 29C47 15 55 9 66 9C77 9 85 15 85 29L81 37H51L47 29Z"
          fill="url(#hoodie3dKey)"
          stroke="url(#hoodie3dRim)"
          strokeWidth="1.35"
          strokeLinejoin="round"
        />
        {/* Deep 3D Hood Interior Cavity */}
        <path
          d="M53 29C53 19.5 58.5 15 66 15C73.5 15 79 19.5 79 29L76 35H56L53 29Z"
          fill="url(#hoodieCavity)"
          stroke="#38BDF8"
          strokeOpacity="0.45"
          strokeWidth="0.9"
        />
        {/* Top Hood Specular Ridge */}
        <path
          d="M54 13.5C59 10.5 70 10.5 76 13.5"
          stroke="#FFFFFF"
          strokeOpacity="0.7"
          strokeWidth="1.3"
          strokeLinecap="round"
        />

        {/* Left & Right 3D Draped Sleeves */}
        <path
          d="M49 32L29 39L16 76L29 81L38 55L42 35Z"
          fill="url(#hoodie3dSleeveL)"
          stroke="url(#hoodie3dRim)"
          strokeWidth="1.25"
          strokeLinejoin="round"
        />
        <path
          d="M83 32L103 39L116 76L103 81L94 55L90 35Z"
          fill="url(#hoodie3dSleeveR)"
          stroke="url(#hoodie3dRim)"
          strokeWidth="1.25"
          strokeLinejoin="round"
        />

        {/* Main 3D Torso Volume */}
        <path
          d="M49 32H83L93 52V101H39V52L49 32Z"
          fill="url(#hoodie3dKey)"
          stroke="url(#hoodie3dRim)"
          strokeWidth="1.35"
          strokeLinejoin="round"
        />

        {/* Draped 3D Fabric Shadow Folds (Armpits & Side Contours) */}
        <path d="M40 50C44 55 46 66 44 76" stroke="#05070C" strokeWidth="3.5" strokeLinecap="round" opacity="0.75" />
        <path d="M92 50C88 55 86 66 88 76" stroke="#05070C" strokeWidth="3.5" strokeLinecap="round" opacity="0.75" />
        {/* Chest Key-Light Specular Sheen */}
        <path
          d="M48 39C54 42 62 43 72 41"
          stroke="#E2E8F0"
          strokeOpacity="0.32"
          strokeWidth="2.4"
          strokeLinecap="round"
        />

        {/* 3D Ribbed Cuffs & Hem Band */}
        <path d="M18 70.5L30.5 75.5L29 81L16 76Z" fill="#0B111C" stroke="#38BDF8" strokeWidth="1" />
        <path d="M114 70.5L101.5 75.5L103 81L116 76Z" fill="#0B111C" stroke="#38BDF8" strokeWidth="1" />
        <rect x="39" y="93" width="54" height="8" fill="#090E18" stroke="#38BDF8" strokeOpacity="0.85" strokeWidth="1.05" />
        {[47, 56, 66, 76, 85].map((x) => (
          <line key={x} x1={x} y1="93.5" x2={x} y2="100.5" stroke="#334155" strokeWidth="0.9" />
        ))}

        {/* 3D Cast Shadow + Raised Kangaroo Pocket */}
        <path d="M49 74H83L87 91H45L49 74Z" fill="#030508" opacity="0.7" />
        <path
          d="M48 71H84L87.5 87.5H44.5L48 71Z"
          fill="url(#hoodiePocket3d)"
          stroke="#94A3B8"
          strokeOpacity="0.8"
          strokeWidth="1.1"
          strokeLinejoin="round"
        />
        <line x1="49" y1="72.5" x2="83" y2="72.5" stroke="#F8FAFC" strokeOpacity="0.45" strokeWidth="1" />

        {/* Metallic Chrome Drawstrings With Aglets */}
        <path d="M61 35C60 42 59.5 48 59 54" stroke="#F8FAFC" strokeWidth="1.4" strokeLinecap="round" />
        <path d="M71 35C72 42 72.5 48 73 54" stroke="#38BDF8" strokeWidth="1.4" strokeLinecap="round" />
        <rect x="57.7" y="53" width="2.6" height="4.5" fill="#CBD5E1" />
        <rect x="71.7" y="53" width="2.6" height="4.5" fill="#7DD3FC" />

        {/* Chrome 3D Chest Star Crest */}
        <path
          d="M66 50L67.6 56.4L74 58L67.6 59.6L66 66L64.4 59.6L58 58L64.4 56.4L66 50Z"
          fill="#FFFFFF"
        />
      </g>
    </svg>
  );
}

/** 2. 3D Sculpted Varsity Bomber Jacket — Contrast Chrome Sleeves & Glossy Snaps */
export function Y2KVarsityObject({ className = '' }: { className?: string }) {
  return (
    <svg viewBox="0 0 112 108" fill="none" aria-hidden="true" className={className}>
      <defs>
        <filter id="varsity3dLift" x="-20%" y="-20%" width="140%" height="145%">
          <feDropShadow dx="0" dy="8" stdDeviation="5" floodColor="#020408" floodOpacity="0.8" />
        </filter>
        <radialGradient id="varsityTorso3d" cx="35%" cy="24%" r="76%">
          <stop offset="0%" stopColor="#475569" />
          <stop offset="38%" stopColor="#192336" />
          <stop offset="100%" stopColor="#070A10" />
        </radialGradient>
        <linearGradient id="varsityLeatherSleeve" x1="12" y1="26" x2="36" y2="70" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#CBD5E1" stopOpacity="0.88" />
          <stop offset="35%" stopColor="#475569" />
          <stop offset="78%" stopColor="#1E293B" />
          <stop offset="100%" stopColor="#38BDF8" stopOpacity="0.55" />
        </linearGradient>
      </defs>

      <g filter="url(#varsity3dLift)">
        {/* 3D Extruded Back Silhouette */}
        <path
          d="M42 22L23 29L12 63L24 68L33 45V87H79V45L88 68L100 63L89 29L70 22Z"
          transform="translate(2 3)"
          fill="#04070D"
          stroke="#2E90FA"
          strokeOpacity="0.3"
        />

        {/* Metallic Contrast Leather Raglan Sleeves */}
        <path
          d="M42 22L23 29L12 63L24 68L34 44L42 22Z"
          fill="url(#varsityLeatherSleeve)"
          stroke="#E2E8F0"
          strokeOpacity="0.85"
          strokeWidth="1.2"
          strokeLinejoin="round"
        />
        <path
          d="M70 22L89 29L100 63L88 68L78 44L70 22Z"
          fill="url(#varsityLeatherSleeve)"
          stroke="#38BDF8"
          strokeOpacity="0.8"
          strokeWidth="1.2"
          strokeLinejoin="round"
        />

        {/* 3D Wool Body */}
        <path
          d="M42 22H70L79 44V87H33V44L42 22Z"
          fill="url(#varsityTorso3d)"
          stroke="#E2E8F0"
          strokeOpacity="0.75"
          strokeWidth="1.25"
          strokeLinejoin="round"
        />

        {/* Sleeve Specular Light Reflections */}
        <path d="M25 34L18 55" stroke="#FFFFFF" strokeOpacity="0.5" strokeWidth="1.8" strokeLinecap="round" />
        <path d="M87 34L94 55" stroke="#7DD3FC" strokeOpacity="0.4" strokeWidth="1.5" strokeLinecap="round" />

        {/* Sculpted Striped Collar */}
        <path d="M42 22C46 31 66 31 70 22L67 19C63 26 49 26 45 19Z" fill="#0B111C" stroke="#38BDF8" strokeWidth="1.3" />
        <path d="M45 21.5C49 27 63 27 67 21.5" stroke="#F8FAFC" strokeWidth="0.9" opacity="0.85" />

        {/* Center 3D Placket & Metallic Diamond Snaps */}
        <rect x="53.5" y="28" width="5" height="58" fill="#0B101A" stroke="#334155" strokeWidth="0.7" />
        {[37, 48, 59, 70].map((y) => (
          <rect
            key={y}
            x="54.2"
            y={y - 1.8}
            width="3.6"
            height="3.6"
            transform={`rotate(45 56 ${y})`}
            fill="#E0F2FE"
            stroke="#38BDF8"
            strokeWidth="0.7"
          />
        ))}

        {/* Ribbed Striped Waistband & Cuffs */}
        <rect x="33" y="80" width="46" height="7" fill="#080D16" stroke="#38BDF8" strokeWidth="1.05" />
        <line x1="33.5" y1="83.5" x2="78.5" y2="83.5" stroke="#F8FAFC" strokeOpacity="0.65" strokeWidth="0.9" />
        <path d="M14 58L25.5 62.5L24 68L12 63Z" fill="#080D16" stroke="#38BDF8" strokeWidth="1" />
        <path d="M98 58L86.5 62.5L88 68L100 63Z" fill="#080D16" stroke="#38BDF8" strokeWidth="1" />

        {/* Welt Pockets With Chrome Trim */}
        <line x1="38" y1="69" x2="46" y2="61" stroke="#F8FAFC" strokeWidth="1.5" strokeLinecap="round" />
        <line x1="74" y1="69" x2="66" y2="61" stroke="#38BDF8" strokeWidth="1.5" strokeLinecap="round" />

        {/* Embroidered Crest Patch */}
        <path d="M66.5 38L67.8 43.2L73 44.5L67.8 45.8L66.5 51L65.2 45.8L60 44.5L65.2 43.2L66.5 38Z" fill="#FFFFFF" />
      </g>
    </svg>
  );
}

/** 3. 3D Sculpted 300GSM Boxy Streetwear Tee — Draped Folds & Metallic Chest Emblem */
export function Y2KBoxyTeeObject({ className = '' }: { className?: string }) {
  return (
    <svg viewBox="0 0 112 108" fill="none" aria-hidden="true" className={className}>
      <defs>
        <filter id="tee3dLift" x="-20%" y="-20%" width="140%" height="145%">
          <feDropShadow dx="0" dy="8" stdDeviation="5" floodColor="#020408" floodOpacity="0.8" />
        </filter>
        <radialGradient id="tee3dBody" cx="30%" cy="24%" r="76%">
          <stop offset="0%" stopColor="#64748B" />
          <stop offset="32%" stopColor="#202B3F" />
          <stop offset="72%" stopColor="#0E131F" />
          <stop offset="100%" stopColor="#06080E" />
        </radialGradient>
        <linearGradient id="tee3dRim" x1="16" y1="22" x2="96" y2="88" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#F8FAFC" stopOpacity="0.92" />
          <stop offset="55%" stopColor="#94A3B8" stopOpacity="0.6" />
          <stop offset="100%" stopColor="#38BDF8" stopOpacity="0.95" />
        </linearGradient>
      </defs>

      <g filter="url(#tee3dLift)">
        {/* Extruded 3D Shadow Layer */}
        <path
          d="M41 23L22 29L12 51L27 57L33 44V86H79V44L85 57L100 51L90 29L71 23Z"
          transform="translate(2 3)"
          fill="#04070D"
          stroke="#2E90FA"
          strokeOpacity="0.3"
        />

        {/* Boxy Heavyweight Silhouette */}
        <path
          d="M41 23L22 29L12 51L27 57L33 44V86H79V44L85 57L100 51L90 29L71 23Z"
          fill="url(#tee3dBody)"
          stroke="url(#tee3dRim)"
          strokeWidth="1.3"
          strokeLinejoin="round"
        />

        {/* Draped 3D Shoulder & Torso Folds */}
        <path d="M23 33L18 46" stroke="#FFFFFF" strokeOpacity="0.36" strokeWidth="1.8" strokeLinecap="round" />
        <path d="M35 45C39 54 38 70 36 81" stroke="#05070B" strokeWidth="3" strokeLinecap="round" opacity="0.7" />
        <path d="M77 45C73 54 74 70 76 81" stroke="#05070B" strokeWidth="3" strokeLinecap="round" opacity="0.7" />

        {/* Thick 3cm Sculpted Rib Collar */}
        <path d="M41 23C45 33 67 33 71 23L68 20C64 27 48 27 44 20Z" fill="#0B111C" stroke="#38BDF8" strokeWidth="1.35" />
        <path d="M44 22C48 28.5 64 28.5 68 22" stroke="#F8FAFC" strokeOpacity="0.75" strokeWidth="0.95" />

        {/* Hem Stitch Line */}
        <line x1="33" y1="81" x2="79" y2="81" stroke="#38BDF8" strokeOpacity="0.55" strokeWidth="1" strokeDasharray="3 3" />

        {/* Embossed Chrome Orbital Graphic On Chest */}
        <ellipse
          cx="56"
          cy="54"
          rx="16"
          ry="6.5"
          transform="rotate(-14 56 54)"
          stroke="#38BDF8"
          strokeWidth="1.4"
        />
        <path
          d="M56 44L57.5 52.5L66 54L57.5 55.5L56 64L54.5 55.5L46 54L54.5 52.5L56 44Z"
          fill="#FFFFFF"
        />
      </g>
    </svg>
  );
}

/** 4. 3D Sculpted Technical Wide-Leg Cargo Pants — Volumetric Pockets & Specular Pleats */
export function Y2KCargoPantsObject({ className = '' }: { className?: string }) {
  return (
    <svg viewBox="0 0 96 112" fill="none" aria-hidden="true" className={className}>
      <defs>
        <filter id="cargo3dLift" x="-20%" y="-20%" width="140%" height="145%">
          <feDropShadow dx="0" dy="8" stdDeviation="5" floodColor="#020408" floodOpacity="0.8" />
        </filter>
        <linearGradient id="cargoLeg3d" x1="20" y1="16" x2="78" y2="96" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#475569" />
          <stop offset="35%" stopColor="#1B2537" />
          <stop offset="75%" stopColor="#0D121D" />
          <stop offset="100%" stopColor="#06080E" />
        </linearGradient>
      </defs>

      <g filter="url(#cargo3dLift)">
        {/* Back 3D Extruded Depth */}
        <path
          d="M27 16H69L76 96H54L48 51L42 96H20L27 16Z"
          transform="translate(2 3)"
          fill="#04070D"
          stroke="#2E90FA"
          strokeOpacity="0.3"
        />

        {/* Sculpted Wide-Leg Pants */}
        <path
          d="M27 16H69L76 96H54L48 51L42 96H20L27 16Z"
          fill="url(#cargoLeg3d)"
          stroke="#CBD5E1"
          strokeOpacity="0.8"
          strokeWidth="1.2"
          strokeLinejoin="round"
        />

        {/* Vertical 3D Leg Crease Highlights */}
        <line x1="33" y1="26" x2="29" y2="90" stroke="#E2E8F0" strokeOpacity="0.22" strokeWidth="2.2" />
        <line x1="63" y1="26" x2="67" y2="90" stroke="#38BDF8" strokeOpacity="0.22" strokeWidth="2" />

        {/* Structured Waistband & Chrome Buckle */}
        <rect x="26.5" y="16" width="43" height="8" fill="#0B111C" stroke="#38BDF8" strokeWidth="1.15" />
        <rect x="44" y="17.2" width="8" height="5.6" fill="#E2E8F0" stroke="#38BDF8" strokeWidth="0.9" />

        {/* 3D Bellows Cargo Pockets With Flap Shadows */}
        <path d="M22.5 47H33.5V67H21L22.5 47Z" fill="#0C1320" stroke="#38BDF8" strokeWidth="1.15" />
        <path d="M22.2 47H33.5V53H21.8Z" fill="#26344B" stroke="#E2E8F0" strokeOpacity="0.7" strokeWidth="0.9" />
        <path d="M73.5 47H62.5V67H75L73.5 47Z" fill="#0C1320" stroke="#38BDF8" strokeWidth="1.15" />
        <path d="M73.8 47H62.5V53H74.2Z" fill="#26344B" stroke="#E2E8F0" strokeOpacity="0.7" strokeWidth="0.9" />

        {/* Articulated Knee Darts & Hem Cinch */}
        <path d="M22 74H42" stroke="#04070D" strokeWidth="2" />
        <path d="M54 74H74" stroke="#04070D" strokeWidth="2" />
        <line x1="20.5" y1="90" x2="42.5" y2="90" stroke="#38BDF8" strokeOpacity="0.75" strokeWidth="1.05" />
        <line x1="53.5" y1="90" x2="75.5" y2="90" stroke="#38BDF8" strokeOpacity="0.75" strokeWidth="1.05" />
      </g>
    </svg>
  );
}

/** 5. 3D Sculpted 6-Panel Studio Cap — Glossy Dome Crown & Curved Chrome-Lit Visor */
export function Y2KStudioCapObject({ className = '' }: { className?: string }) {
  return (
    <svg viewBox="0 0 108 86" fill="none" aria-hidden="true" className={className}>
      <defs>
        <filter id="cap3dLift" x="-20%" y="-20%" width="140%" height="145%">
          <feDropShadow dx="0" dy="8" stdDeviation="5" floodColor="#020408" floodOpacity="0.8" />
        </filter>
        <radialGradient id="capDome3d" cx="38%" cy="28%" r="68%">
          <stop offset="0%" stopColor="#64748B" />
          <stop offset="35%" stopColor="#1E293B" />
          <stop offset="80%" stopColor="#0C111C" />
          <stop offset="100%" stopColor="#05070C" />
        </radialGradient>
        <linearGradient id="capVisor3d" x1="20" y1="48" x2="98" y2="64" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#334155" />
          <stop offset="48%" stopColor="#111827" />
          <stop offset="85%" stopColor="#38BDF8" stopOpacity="0.65" />
          <stop offset="100%" stopColor="#E0F2FE" stopOpacity="0.9" />
        </linearGradient>
      </defs>

      <g filter="url(#cap3dLift)">
        {/* 3D Sculpted Dome Crown */}
        <path
          d="M19 52C19 28 34 16 53 16C72 16 84 28 84 52H19Z"
          fill="url(#capDome3d)"
          stroke="#CBD5E1"
          strokeOpacity="0.85"
          strokeWidth="1.25"
          strokeLinejoin="round"
        />
        {/* Specular Crown Highlight Arc */}
        <path
          d="M31 28C38 21 49 19 60 20.5"
          stroke="#FFFFFF"
          strokeOpacity="0.52"
          strokeWidth="2.2"
          strokeLinecap="round"
        />

        {/* Metallic Top Crown Button */}
        <rect x="50.5" y="12.5" width="5" height="5" transform="rotate(45 53 15)" fill="#E0F2FE" stroke="#38BDF8" strokeWidth="0.9" />

        {/* 6-Panel Stitched Seam Lines */}
        <path d="M53 16C42 26 37 38 36 52" stroke="#090D16" strokeWidth="1.4" />
        <path d="M53 16C64 26 69 38 70 52" stroke="#090D16" strokeWidth="1.4" />

        {/* Under-Visor Shadow Rim */}
        <path
          d="M21 55C40 52 67 53 95 60C88 68 68 70 47 66C32 63 23 59 21 55Z"
          fill="#030509"
        />
        {/* Curved 3D Streetwear Visor */}
        <path
          d="M19 52C39 47 68 47 98 57C91 65 71 67 49 63C33 61 23 56 19 52Z"
          fill="url(#capVisor3d)"
          stroke="#38BDF8"
          strokeWidth="1.35"
          strokeLinejoin="round"
        />
        <path
          d="M32 54.5C50 52 71 53.5 90 59.5"
          stroke="#FFFFFF"
          strokeOpacity="0.55"
          strokeWidth="1"
          strokeDasharray="4 3"
        />

        {/* Raised 3D Metallic Star Embroidery */}
        <path d="M61 28L62.3 33.2L67.5 34.5L62.3 35.8L61 41L59.7 35.8L54.5 34.5L59.7 33.2L61 28Z" fill="#FFFFFF" />
      </g>
    </svg>
  );
}

/**
 * Floating 3D Metallic Y2K Apparel Constellation Arc
 * Cleanly crowns the Y2K swoosh wordmark without colliding with top-corner planets.
 */
export function Y2KHeroApparelArc({ className = '' }: { className?: string }) {
  return (
    <div
      aria-hidden="true"
      className={`relative w-full max-w-2xl mx-auto pt-3 pb-3 sm:pt-4 sm:pb-4 select-none pointer-events-none ${className}`}
    >
      {/* Sweeping Chrome-Ice Trajectory Arc Behind The 5 Sculpted 3D Garments */}
      <svg
        viewBox="0 0 720 130"
        fill="none"
        className="absolute inset-x-0 top-1/2 -translate-y-1/2 w-full h-auto opacity-80"
      >
        <defs>
          <linearGradient id="apparel3dArc" x1="40" y1="115" x2="680" y2="115" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#2E90FA" stopOpacity="0" />
            <stop offset="22%" stopColor="#38BDF8" stopOpacity="0.55" />
            <stop offset="50%" stopColor="#F8FAFC" stopOpacity="0.85" />
            <stop offset="78%" stopColor="#38BDF8" stopOpacity="0.55" />
            <stop offset="100%" stopColor="#2E90FA" stopOpacity="0" />
          </linearGradient>
        </defs>
        <path d="M44 112Q360 14 676 112" stroke="url(#apparel3dArc)" strokeWidth="1.25" />
        <rect x="148" y="71" width="5" height="5" transform="rotate(45 150.5 73.5)" fill="#38BDF8" />
        <rect x="567" y="71" width="5" height="5" transform="rotate(45 569.5 73.5)" fill="#38BDF8" />
      </svg>

      {/* 5 3D Sculpted Garments Spaced Cleanly Along The Orbital Arc */}
      <div className="relative z-10 flex items-end justify-center gap-2 sm:gap-5 md:gap-7 px-3">
        <div className="relative translate-y-2.5 sm:translate-y-3.5 -rotate-10 shrink-0">
          <Y2KCargoPantsObject className="w-11 sm:w-14 md:w-16 h-auto" />
        </div>

        <div className="relative translate-y-0.5 sm:translate-y-1 -rotate-5 shrink-0">
          <Y2KVarsityObject className="w-14 sm:w-19 md:w-22 h-auto" />
        </div>

        <div className="relative -translate-y-1.5 sm:-translate-y-2 shrink-0">
          <Y2KHoodieObject className="w-20 sm:w-26 md:w-30 h-auto" />
        </div>

        <div className="relative translate-y-0.5 sm:translate-y-1 rotate-5 shrink-0">
          <Y2KBoxyTeeObject className="w-14 sm:w-19 md:w-22 h-auto" />
        </div>

        <div className="relative translate-y-2.5 sm:translate-y-3.5 rotate-10 shrink-0">
          <Y2KStudioCapObject className="w-12 sm:w-16 md:w-18 h-auto" />
        </div>
      </div>

      {/* Twin Crisp Sparkle Accents Framing The Upper Arc */}
      <Y2KStarGlyph size={9} color="#38BDF8" className="absolute left-[19%] top-1 opacity-80" />
      <Y2KStarGlyph size={9} color="#38BDF8" className="absolute right-[19%] top-1 opacity-80" />
    </div>
  );
}
