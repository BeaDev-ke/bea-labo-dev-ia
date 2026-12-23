import React from 'react';

export type CustomSvgAnimationArchetype =
  | 'anim_mosaique_romaine'
  | 'anim_film_noir'
  | 'anim_encre_sumie'
  | 'anim_retrowave'
  | 'anim_blocs_jouet'
  | 'anim_feutrine_brodee';

interface AnimationStyleSvgArtProps {
  archetype: CustomSvgAnimationArchetype;
  className?: string;
}

export const AnimationStyleSvgArt: React.FC<AnimationStyleSvgArtProps> = ({
  archetype,
  className = 'w-full h-full',
}) => {
  if (archetype === 'anim_mosaique_romaine') {
    return (
      <svg viewBox="0 0 240 320" className={className} role="img" aria-label="Style mosaïque romaine">
        <defs>
          <pattern id="mosaicGrid" width="12" height="12" patternUnits="userSpaceOnUse">
            <rect width="12" height="12" fill="#4A3425" />
            <rect x="1" y="1" width="10" height="10" rx="1.2" fill="#E8D3B0" fillOpacity="0.16" />
          </pattern>
        </defs>
        {/* Warm stone wall */}
        <rect width="240" height="320" fill="#DFC39B" />
        <rect width="240" height="320" fill="url(#mosaicGrid)" opacity="0.55" />
        {/* Floor */}
        <rect y="232" width="240" height="88" fill="#B67247" />
        <rect y="232" width="240" height="88" fill="url(#mosaicGrid)" opacity="0.6" />
        {/* Decorative Roman border */}
        <rect x="8" y="8" width="224" height="304" fill="none" stroke="#5A3321" strokeWidth="10" />
        <rect x="15" y="15" width="210" height="290" fill="none" stroke="#C89B3C" strokeWidth="3" strokeDasharray="8 4" />
        {/* Window arch */}
        <path d="M28 176 L28 96 A40 40 0 0 1 108 96 L108 176 Z" fill="#2E6DA4" stroke="#5A3321" strokeWidth="4" />
        <path d="M40 166 L40 98 A28 28 0 0 1 96 98 L96 166 Z" fill="#6AAAD8" />
        <line x1="68" y1="60" x2="68" y2="176" stroke="#DFC39B" strokeWidth="5" />
        <line x1="28" y1="126" x2="108" y2="126" stroke="#DFC39B" strokeWidth="5" />
        {/* Wall clock */}
        <circle cx="178" cy="78" r="24" fill="#F2E4C9" stroke="#8C4B27" strokeWidth="5" />
        <line x1="178" y1="78" x2="178" y2="62" stroke="#3D2618" strokeWidth="3" strokeLinecap="round" />
        <line x1="178" y1="78" x2="190" y2="74" stroke="#3D2618" strokeWidth="3" strokeLinecap="round" />
        {/* Desk */}
        <rect x="156" y="196" width="66" height="8" fill="#8C4B27" />
        <rect x="164" y="204" width="6" height="36" fill="#6B371C" />
        <rect x="208" y="204" width="6" height="36" fill="#6B371C" />
        {/* Monitor */}
        <rect x="176" y="166" width="32" height="24" rx="2" fill="#3D5A80" stroke="#5A3321" strokeWidth="2.5" />
        <rect x="180" y="170" width="24" height="16" fill="#A8DADC" />
        {/* Plant */}
        <rect x="34" y="210" width="22" height="22" fill="#B55239" stroke="#5A3321" strokeWidth="2" />
        <ellipse cx="38" cy="196" rx="8" ry="15" transform="rotate(-24 38 196)" fill="#4D7C4F" />
        <ellipse cx="52" cy="194" rx="8" ry="16" transform="rotate(20 52 194)" fill="#5E915B" />
        {/* Office worker walking */}
        <g transform="translate(86, 102)">
          {/* Shadow */}
          <ellipse cx="38" cy="154" rx="34" ry="8" fill="#6B371C" opacity="0.45" />
          {/* Legs */}
          <polygon points="26,86 38,88 18,144 6,140" fill="#465D75" stroke="#3D2618" strokeWidth="2" />
          <polygon points="36,86 50,86 64,142 50,146" fill="#374C61" stroke="#3D2618" strokeWidth="2" />
          {/* Shoes */}
          <rect x="2" y="140" width="20" height="8" rx="3" fill="#4A2E1B" />
          <rect x="48" y="142" width="22" height="8" rx="3" fill="#4A2E1B" />
          {/* Torso shirt */}
          <polygon points="20,38 52,38 54,88 22,88" fill="#F5EBDC" stroke="#3D2618" strokeWidth="2" />
          {/* Red terracotta tie */}
          <polygon points="44,40 49,40 51,72 46,78 42,72" fill="#B83B2A" />
          {/* Head */}
          <circle cx="38" cy="20" r="16" fill="#E3B38D" stroke="#3D2618" strokeWidth="2" />
          {/* Hair */}
          <path d="M22 18 Q24 2 42 4 Q53 6 54 16 Q42 11 22 18 Z" fill="#5A3321" />
          {/* Eye */}
          <circle cx="46" cy="19" r="2.2" fill="#2A1B12" />
          {/* Arms + paper stack */}
          <polygon points="28,46 42,50 48,78 36,82" fill="#EFE2CD" stroke="#3D2618" strokeWidth="1.5" />
          <rect x="38" y="64" width="34" height="16" fill="#FCF6EA" stroke="#5A3321" strokeWidth="2" />
          <line x1="40" y1="69" x2="70" y2="69" stroke="#C89B3C" strokeWidth="1.5" />
          <line x1="40" y1="74" x2="70" y2="74" stroke="#8C4B27" strokeWidth="1.5" />
        </g>
        {/* Subtle stone sheen overlay */}
        <rect width="240" height="320" fill="url(#mosaicGrid)" opacity="0.22" />
      </svg>
    );
  }

  if (archetype === 'anim_film_noir') {
    return (
      <svg viewBox="0 0 240 320" className={className} role="img" aria-label="Style film noir expressionniste">
        <defs>
          <linearGradient id="noirSpot" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#F5F5F5" stopOpacity="0.95" />
            <stop offset="55%" stopColor="#9A9A9A" stopOpacity="0.35" />
            <stop offset="100%" stopColor="#090909" stopOpacity="0.9" />
          </linearGradient>
        </defs>
        <rect width="240" height="320" fill="#0B0C0E" />
        {/* Dramatic Venetian blind light shafts */}
        <polygon points="0,30 165,0 240,120 240,260 0,210" fill="#1F2227" />
        {[0, 26, 52, 78, 104, 130, 156].map((y, i) => (
          <polygon
            key={i}
            points={`0,${24 + y} 128,${4 + y * 0.72} 128,${16 + y * 0.72} 0,${36 + y}`}
            fill="url(#noirSpot)"
            opacity={0.78 - i * 0.08}
          />
        ))}
        {/* Wall clock */}
        <circle cx="182" cy="76" r="24" fill="#14161A" stroke="#E5E5E5" strokeWidth="3.5" />
        <line x1="182" y1="76" x2="182" y2="59" stroke="#FFFFFF" strokeWidth="2.8" strokeLinecap="round" />
        <line x1="182" y1="76" x2="196" y2="70" stroke="#FFFFFF" strokeWidth="2.4" strokeLinecap="round" />
        {/* Perspective floor */}
        <polygon points="0,236 240,236 240,320 0,320" fill="#121417" />
        <polygon points="32,236 146,236 218,320 8,320" fill="#2A2E35" opacity="0.7" />
        {/* Desk silhouette */}
        <rect x="160" y="198" width="68" height="7" fill="#D4D4D4" />
        <rect x="168" y="205" width="7" height="44" fill="#090A0C" />
        <rect x="176" y="168" width="34" height="24" fill="#0E1013" stroke="#C8C8C8" strokeWidth="1.5" />
        {/* Long stark diagonal shadow of walker */}
        <polygon points="94,252 138,252 24,306 -12,292" fill="#000000" opacity="0.88" />
        {/* Walking noir figure with rim light */}
        <g transform="translate(76, 98)">
          {/* Coat back rim light */}
          <path d="M22,38 L52,36 L58,108 L18,108 Z" fill="#060708" stroke="#EAEAEA" strokeWidth="1.8" />
          {/* Legs */}
          <polygon points="24,104 38,104 18,154 6,150" fill="#050607" />
          <polygon points="38,104 52,104 66,152 54,156" fill="#0C0D10" stroke="#DCDCDC" strokeWidth="1" />
          {/* White collar & tie flash */}
          <polygon points="38,40 48,40 46,60 40,60" fill="#F2F2F2" />
          <polygon points="44,44 48,44 49,68 45,74 42,68" fill="#18181B" />
          {/* Head & fedora */}
          <circle cx="38" cy="24" r="14" fill="#111214" stroke="#F4F4F4" strokeWidth="1.5" />
          <ellipse cx="38" cy="14" rx="22" ry="4.5" fill="#050607" stroke="#EDEDED" strokeWidth="1.2" />
          <path d="M26,13 L30,0 L46,0 L50,13 Z" fill="#050607" />
          {/* Glowing stack of papers */}
          <polygon points="38,66 78,64 76,82 36,84" fill="#FFFFFF" stroke="#222222" strokeWidth="1.5" />
          <line x1="40" y1="71" x2="74" y2="69" stroke="#333333" strokeWidth="1.2" />
          <line x1="40" y1="76" x2="74" y2="74" stroke="#666666" strokeWidth="1.2" />
        </g>
        {/* Subtle rain/film grain lines */}
        <line x1="42" y1="0" x2="42" y2="320" stroke="#FFFFFF" strokeWidth="0.6" opacity="0.16" />
        <line x1="194" y1="0" x2="194" y2="320" stroke="#FFFFFF" strokeWidth="0.6" opacity="0.12" />
      </svg>
    );
  }

  if (archetype === 'anim_encre_sumie') {
    return (
      <svg viewBox="0 0 240 320" className={className} role="img" aria-label="Style encre de Chine sumi-e">
        <defs>
          <radialGradient id="washSoft" cx="35%" cy="30%" r="70%">
            <stop offset="0%" stopColor="#9E9A90" stopOpacity="0.28" />
            <stop offset="100%" stopColor="#F5F0E3" stopOpacity="0" />
          </radialGradient>
        </defs>
        {/* Warm rice paper */}
        <rect width="240" height="320" fill="#F4EEE0" />
        <rect width="240" height="320" fill="url(#washSoft)" />
        {/* Soft misty mountains/window wash */}
        <path d="M0 148 Q58 98 118 134 T240 112 L240 248 L0 248 Z" fill="#C9C4B7" opacity="0.45" />
        {/* Minimalist shoji window */}
        <rect x="24" y="54" width="76" height="114" fill="#FAF7EE" stroke="#2B2A28" strokeWidth="2.5" opacity="0.8" />
        <line x1="62" y1="54" x2="62" y2="168" stroke="#2B2A28" strokeWidth="1.6" opacity="0.65" />
        <line x1="24" y1="92" x2="100" y2="92" stroke="#2B2A28" strokeWidth="1.6" opacity="0.65" />
        <line x1="24" y1="130" x2="100" y2="130" stroke="#2B2A28" strokeWidth="1.6" opacity="0.65" />
        {/* Enso ink-brush clock */}
        <circle cx="176" cy="78" r="24" fill="none" stroke="#1E1D1B" strokeWidth="4.2" strokeDasharray="134 18" strokeLinecap="round" />
        <line x1="176" y1="78" x2="176" y2="62" stroke="#1E1D1B" strokeWidth="2.6" strokeLinecap="round" />
        <line x1="176" y1="78" x2="188" y2="73" stroke="#1E1D1B" strokeWidth="2.2" strokeLinecap="round" />
        {/* Bamboo stalk & leaves */}
        <path d="M206 250 Q212 195 204 140" fill="none" stroke="#2C2B27" strokeWidth="3.5" strokeLinecap="round" />
        <path d="M206 184 Q186 172 178 162 Q196 168 206 180 Z" fill="#2C2B27" opacity="0.82" />
        <path d="M207 166 Q224 152 232 146 Q216 152 207 164 Z" fill="#2C2B27" opacity="0.72" />
        <path d="M205 150 Q188 134 180 124 Q198 130 205 148 Z" fill="#3D3B35" opacity="0.8" />
        {/* Ground brushstroke */}
        <path d="M12 252 Q96 244 228 256" fill="none" stroke="#1F1E1C" strokeWidth="4.5" strokeLinecap="round" opacity="0.75" />
        {/* Walking figure in expressive ink wash */}
        <g transform="translate(80, 100)">
          <path d="M24,38 Q38,34 54,40 Q56,66 52,88 L20,88 Q20,62 24,38 Z" fill="#FFFFFF" stroke="#1B1A18" strokeWidth="3.2" />
          {/* Crimson ink tie */}
          <path d="M44,41 L48,41 L50,68 L45,74 L41,68 Z" fill="#B9382C" />
          {/* Legs */}
          <path d="M26,88 Q20,120 12,148" fill="none" stroke="#1F1E1C" strokeWidth="10" strokeLinecap="round" />
          <path d="M44,88 Q52,118 62,148" fill="none" stroke="#363430" strokeWidth="10" strokeLinecap="round" />
          {/* Head */}
          <circle cx="38" cy="20" r="14" fill="#F4EEE0" stroke="#1B1A18" strokeWidth="3" />
          <path d="M24,18 Q28,3 44,6 Q52,8 53,16 Q42,10 24,18 Z" fill="#1B1A18" />
          {/* Paper stack */}
          <path d="M36,64 L74,60 L72,78 L34,80 Z" fill="#FAF8F2" stroke="#1B1A18" strokeWidth="2.4" />
        </g>
        {/* Red hanko artist seal */}
        <rect x="20" y="274" width="24" height="24" rx="2" fill="#B9382C" />
        <path d="M25,280 H39 M32,280 V292 M26,286 H38" stroke="#F4EEE0" strokeWidth="2" strokeLinecap="round" />
      </svg>
    );
  }

  if (archetype === 'anim_retrowave') {
    return (
      <svg viewBox="0 0 240 320" className={className} role="img" aria-label="Style rétrowave années 80">
        <defs>
          <linearGradient id="retroSky" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#140826" />
            <stop offset="52%" stopColor="#431066" />
            <stop offset="100%" stopColor="#C82D80" />
          </linearGradient>
          <linearGradient id="retroSun" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#FFE169" />
            <stop offset="55%" stopColor="#FF7A59" />
            <stop offset="100%" stopColor="#FF2E93" />
          </linearGradient>
        </defs>
        <rect width="240" height="210" fill="url(#retroSky)" />
        {/* Striped neon sun */}
        <circle cx="120" cy="148" r="64" fill="url(#retroSun)" />
        {[140, 152, 163, 173, 182, 190].map((y, i) => (
          <rect key={i} x="50" y={y} width="140" height={2 + i * 0.9} fill="#6F196F" opacity="0.85" />
        ))}
        {/* Neon horizon + stars */}
        <circle cx="38" cy="34" r="1.6" fill="#FFFFFF" />
        <circle cx="198" cy="48" r="2" fill="#22D3EE" />
        <circle cx="84" cy="24" r="1.4" fill="#F9A8D4" />
        <circle cx="164" cy="26" r="1.3" fill="#FFFFFF" />
        {/* Perspective grid floor */}
        <rect y="206" width="240" height="114" fill="#120720" />
        <line x1="0" y1="206" x2="240" y2="206" stroke="#22D3EE" strokeWidth="2.5" />
        {[218, 232, 249, 269, 294].map((y, i) => (
          <line key={i} x1="0" y1={y} x2="240" y2={y} stroke="#FF2E93" strokeWidth={1 + i * 0.25} opacity="0.82" />
        ))}
        {[-60, 0, 50, 90, 120, 150, 190, 240, 300].map((x, i) => (
          <line key={i} x1="120" y1="206" x2={x} y2="320" stroke="#22D3EE" strokeWidth="1.2" opacity="0.65" />
        ))}
        {/* Wireframe wall clock */}
        <circle cx="182" cy="74" r="22" fill="#1E0C36" fillOpacity="0.6" stroke="#22D3EE" strokeWidth="2.6" />
        <line x1="182" y1="74" x2="182" y2="59" stroke="#FF2E93" strokeWidth="2.4" strokeLinecap="round" />
        <line x1="182" y1="74" x2="195" y2="70" stroke="#22D3EE" strokeWidth="2.4" strokeLinecap="round" />
        {/* Glowing desk wireframe */}
        <rect x="164" y="182" width="58" height="26" fill="none" stroke="#22D3EE" strokeWidth="1.8" opacity="0.8" />
        {/* Walking office worker rim-lit neon */}
        <g transform="translate(80, 96)">
          <polygon points="26,88 38,88 18,144 6,140" fill="#1B0A2E" stroke="#22D3EE" strokeWidth="2" />
          <polygon points="38,88 52,88 64,142 52,146" fill="#1B0A2E" stroke="#FF2E93" strokeWidth="2" />
          <polygon points="22,38 54,38 54,88 24,88" fill="#1E0C36" stroke="#22D3EE" strokeWidth="2.2" />
          <polygon points="44,41 49,41 51,70 46,76 42,70" fill="#FF2E93" />
          <circle cx="38" cy="20" r="15" fill="#1B0A2E" stroke="#FFE169" strokeWidth="2.2" />
          <path d="M23,18 Q28,3 44,5 Q53,7 53,16 Q42,10 23,18 Z" fill="#FF2E93" opacity="0.85" />
          {/* Glowing paper stack */}
          <rect x="38" y="64" width="36" height="16" rx="2" fill="#FFFFFF" stroke="#22D3EE" strokeWidth="2.2" />
          <line x1="42" y1="70" x2="70" y2="70" stroke="#FF2E93" strokeWidth="1.5" />
        </g>
      </svg>
    );
  }

  if (archetype === 'anim_blocs_jouet') {
    return (
      <svg viewBox="0 0 240 320" className={className} role="img" aria-label="Style blocs de construction jouet">
        {/* Bright sunlit playroom wall */}
        <rect width="240" height="232" fill="#DCEBFB" />
        {/* Studded wall plates */}
        {[34, 82, 130, 178].map((x) =>
          [32, 82, 132, 182].map((y) => (
            <circle key={`${x}-${y}`} cx={x} cy={y} r="5" fill="#C4DCF6" stroke="#B0CCF0" strokeWidth="1" />
          ))
        )}
        {/* Green baseplate floor */}
        <rect y="232" width="240" height="88" fill="#3FA656" />
        {[18, 52, 86, 120, 154, 188, 222].map((x) =>
          [248, 274, 300].map((y) => (
            <ellipse key={`f-${x}-${y}`} cx={x} cy={y} rx="9" ry="4" fill="#4EBC66" stroke="#2E8642" strokeWidth="1" />
          ))
        )}
        {/* Window brick frame */}
        <rect x="24" y="66" width="68" height="88" rx="4" fill="#7DD3FC" stroke="#FFFFFF" strokeWidth="8" />
        <line x1="58" y1="66" x2="58" y2="154" stroke="#FFFFFF" strokeWidth="6" />
        <line x1="24" y1="110" x2="92" y2="110" stroke="#FFFFFF" strokeWidth="6" />
        {/* Round tile wall clock */}
        <circle cx="178" cy="76" r="24" fill="#FACC15" stroke="#CA8A04" strokeWidth="4" />
        <circle cx="178" cy="76" r="18" fill="#FFFFFF" />
        <line x1="178" y1="76" x2="178" y2="63" stroke="#1E293B" strokeWidth="3" strokeLinecap="round" />
        <line x1="178" y1="76" x2="190" y2="76" stroke="#EF4444" strokeWidth="3" strokeLinecap="round" />
        {/* Brick desk */}
        <rect x="156" y="196" width="68" height="12" rx="2" fill="#EF4444" />
        <rect x="164" y="208" width="14" height="30" fill="#B91C1C" />
        <rect x="202" y="208" width="14" height="30" fill="#B91C1C" />
        {/* Brick plant */}
        <rect x="24" y="204" width="28" height="30" rx="2" fill="#EA580C" />
        <rect x="28" y="180" width="20" height="24" rx="4" fill="#16A34A" />
        <rect x="34" y="168" width="8" height="14" rx="2" fill="#22C55E" />
        {/* Toy minifigure walking */}
        <g transform="translate(80, 102)">
          {/* Stud */}
          <rect x="31" y="-2" width="14" height="7" rx="2" fill="#EAB308" />
          {/* Blocky head */}
          <rect x="22" y="5" width="32" height="30" rx="8" fill="#FACC15" stroke="#CA8A04" strokeWidth="2" />
          {/* Hair piece */}
          <path d="M20,14 Q20,2 38,2 Q56,2 56,14 Z" fill="#78350F" />
          {/* Smile & eyes */}
          <circle cx="40" cy="18" r="2.4" fill="#1E293B" />
          <circle cx="49" cy="18" r="2.4" fill="#1E293B" />
          <path d="M39,26 Q45,30 50,25" fill="none" stroke="#1E293B" strokeWidth="2.2" strokeLinecap="round" />
          {/* White shirt torso */}
          <polygon points="18,37 58,37 62,88 14,88" fill="#FFFFFF" stroke="#CBD5E1" strokeWidth="2" />
          {/* Red tie */}
          <polygon points="36,39 42,39 44,72 39,78 34,72" fill="#EF4444" />
          {/* Blue trousers */}
          <rect x="18" y="88" width="40" height="14" fill="#2563EB" />
          <rect x="14" y="100" width="20" height="46" rx="2" transform="rotate(14 24 100)" fill="#1D4ED8" />
          <rect x="40" y="100" width="20" height="46" rx="2" transform="rotate(-14 50 100)" fill="#2563EB" />
          {/* White tile papers */}
          <rect x="38" y="62" width="36" height="16" rx="2" fill="#F8FAFC" stroke="#94A3B8" strokeWidth="2" />
          <line x1="42" y1="68" x2="70" y2="68" stroke="#64748B" strokeWidth="1.8" />
          {/* C-hand */}
          <path d="M38,66 A8,8 0 1 1 38,78" fill="none" stroke="#FACC15" strokeWidth="5" strokeLinecap="round" />
        </g>
      </svg>
    );
  }

  // anim_feutrine_brodee
  return (
    <svg viewBox="0 0 240 320" className={className} role="img" aria-label="Style feutrine brodée">
      {/* Soft sage wool felt background */}
      <rect width="240" height="320" fill="#E8E1D1" />
      <rect x="10" y="10" width="220" height="300" rx="14" fill="none" stroke="#A69882" strokeWidth="2.5" strokeDasharray="7 5" />
      {/* Layered felt floor */}
      <rect y="232" width="240" height="88" fill="#B5936F" />
      <line x1="0" y1="238" x2="240" y2="238" stroke="#F6EFE2" strokeWidth="2" strokeDasharray="6 5" />
      {/* Felt window with stitched panes */}
      <rect x="24" y="60" width="76" height="106" rx="10" fill="#9BC3D8" stroke="#F6EFE2" strokeWidth="4" />
      <line x1="62" y1="60" x2="62" y2="166" stroke="#F6EFE2" strokeWidth="3.5" strokeDasharray="6 4" />
      <line x1="24" y1="112" x2="100" y2="112" stroke="#F6EFE2" strokeWidth="3.5" strokeDasharray="6 4" />
      {/* Button wall clock */}
      <circle cx="178" cy="76" r="24" fill="#E7A977" stroke="#F6EFE2" strokeWidth="3" strokeDasharray="5 4" />
      <circle cx="178" cy="76" r="17" fill="#FAF4E8" />
      <circle cx="178" cy="76" r="3" fill="#7C5638" />
      <line x1="178" y1="76" x2="178" y2="64" stroke="#7C5638" strokeWidth="2.5" strokeLinecap="round" />
      <line x1="178" y1="76" x2="188" y2="73" stroke="#7C5638" strokeWidth="2.5" strokeLinecap="round" />
      {/* Felt potted plant */}
      <rect x="26" y="206" width="26" height="28" rx="5" fill="#C9735B" stroke="#F6EFE2" strokeWidth="1.8" strokeDasharray="4 3" />
      <ellipse cx="32" cy="192" rx="9" ry="16" transform="rotate(-20 32 192)" fill="#6C9A75" stroke="#F6EFE2" strokeWidth="1.6" strokeDasharray="4 3" />
      <ellipse cx="46" cy="190" rx="9" ry="17" transform="rotate(18 46 190)" fill="#527D5B" stroke="#F6EFE2" strokeWidth="1.6" strokeDasharray="4 3" />
      {/* Felt desk */}
      <rect x="158" y="196" width="66" height="10" rx="4" fill="#8C6747" stroke="#F6EFE2" strokeWidth="1.5" strokeDasharray="4 3" />
      <rect x="166" y="206" width="8" height="32" rx="3" fill="#735339" />
      <rect x="206" y="206" width="8" height="32" rx="3" fill="#735339" />
      {/* Stitched felt office worker */}
      <g transform="translate(80, 100)">
        <ellipse cx="38" cy="152" rx="32" ry="7" fill="#735339" opacity="0.32" />
        {/* Legs */}
        <path d="M26,86 L12,144" stroke="#5E738B" strokeWidth="16" strokeLinecap="round" />
        <path d="M44,86 L58,144" stroke="#4D6075" strokeWidth="16" strokeLinecap="round" />
        {/* White stitched shirt */}
        <rect x="18" y="36" width="38" height="54" rx="12" fill="#FAF5EA" stroke="#CBBCA6" strokeWidth="2.5" strokeDasharray="5 3" />
        {/* Coral stitched tie */}
        <polygon points="44,40 49,40 50,70 46,76 42,70" fill="#D45F4C" />
        {/* Soft felt head */}
        <circle cx="38" cy="20" r="16" fill="#F0C7A8" stroke="#E0AF8C" strokeWidth="2" />
        <path d="M22,18 Q26,2 44,4 Q54,6 54,16 Q42,10 22,18 Z" fill="#6F4E37" />
        {/* Button eye & stitched smile */}
        <circle cx="46" cy="19" r="2.5" fill="#4A3222" />
        <path d="M42,26 Q46,29 50,25" fill="none" stroke="#B55A4A" strokeWidth="2" strokeLinecap="round" />
        {/* Stitched felt sheets */}
        <rect x="38" y="64" width="34" height="15" rx="4" fill="#FFFFFF" stroke="#B5936F" strokeWidth="2" strokeDasharray="4 3" />
      </g>
    </svg>
  );
};
