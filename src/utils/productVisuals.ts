// High-resolution embedded studio SVG product photography & visual assets
// Guarantees zero broken images in any sandbox or offline environment

function svgToDataUri(svg: string): string {
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg.trim())}`;
}

export const STUDIO_VISUALS = {
  panjabiRoyalNavy: svgToDataUri(`
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 600" width="800" height="600">
      <defs>
        <linearGradient id="bg1" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stop-color="#F8FAFC"/>
          <stop offset="100%" stop-color="#E2E8F0"/>
        </linearGradient>
        <linearGradient id="garment1" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="#1E1B4B"/>
          <stop offset="100%" stop-color="#0F172A"/>
        </linearGradient>
        <linearGradient id="gold1" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stop-color="#F59E0B"/>
          <stop offset="100%" stop-color="#B45309"/>
        </linearGradient>
      </defs>
      <rect width="800" height="600" fill="url(#bg1)"/>
      <ellipse cx="400" cy="520" rx="220" ry="26" fill="#CBD5E1" opacity="0.55"/>
      <path d="M275 150 L345 120 L455 120 L525 150 L585 270 L530 295 L495 215 L495 495 L305 495 L305 215 L270 295 L215 270 Z" fill="url(#garment1)" stroke="#312E81" stroke-width="3"/>
      <path d="M360 120 L400 155 L440 120" fill="none" stroke="url(#gold1)" stroke-width="6"/>
      <rect x="387" y="152" width="26" height="145" rx="4" fill="#1E1B4B" stroke="url(#gold1)" stroke-width="3"/>
      <circle cx="400" cy="180" r="4" fill="#F59E0B"/>
      <circle cx="400" cy="215" r="4" fill="#F59E0B"/>
      <circle cx="400" cy="250" r="4" fill="#F59E0B"/>
      <text x="400" y="562" font-family="Plus Jakarta Sans, sans-serif" font-size="15" font-weight="600" fill="#475569" text-anchor="middle" letter-spacing="2">ROYAL INDIGO ZARI SILK PANJABI</text>
    </svg>
  `),

  jamdaniSaree: svgToDataUri(`
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 600" width="800" height="600">
      <defs>
        <linearGradient id="bg2" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stop-color="#FAF8F5"/>
          <stop offset="100%" stop-color="#EFECE6"/>
        </linearGradient>
        <linearGradient id="silk2" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stop-color="#311042"/>
          <stop offset="50%" stop-color="#4C1D95"/>
          <stop offset="100%" stop-color="#1E1B4B"/>
        </linearGradient>
      </defs>
      <rect width="800" height="600" fill="url(#bg2)"/>
      <rect x="170" y="380" width="460" height="90" rx="12" fill="#E2DDD3"/>
      <path d="M210 175 C290 140, 510 140, 590 175 L610 385 C500 410, 300 410, 190 385 Z" fill="url(#silk2)"/>
      <path d="M202 335 L598 335 L605 375 L195 375 Z" fill="#D97706" opacity="0.88"/>
      <g fill="#FDE68A" opacity="0.85">
        <polygon points="280,230 292,248 280,266 268,248"/>
        <polygon points="360,215 372,233 360,251 348,233"/>
        <polygon points="440,215 452,233 440,251 428,233"/>
        <polygon points="520,230 532,248 520,266 508,248"/>
        <polygon points="320,280 332,298 320,316 308,298"/>
        <polygon points="400,275 412,293 400,311 388,293"/>
        <polygon points="480,280 492,298 480,316 468,298"/>
      </g>
      <text x="400" y="545" font-family="Plus Jakarta Sans, sans-serif" font-size="15" font-weight="600" fill="#57534E" text-anchor="middle" letter-spacing="2">DHAKAI MUSLIN JAMDANI WEAVE</text>
    </svg>
  `),

  leatherMessengerBag: svgToDataUri(`
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 600" width="800" height="600">
      <defs>
        <linearGradient id="bg3" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stop-color="#F8FAFC"/>
          <stop offset="100%" stop-color="#E2E8F0"/>
        </linearGradient>
        <linearGradient id="leather" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="#9A3412"/>
          <stop offset="100%" stop-color="#7C2D12"/>
        </linearGradient>
        <linearGradient id="flap" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="#B45309"/>
          <stop offset="100%" stop-color="#78350F"/>
        </linearGradient>
      </defs>
      <rect width="800" height="600" fill="url(#bg3)"/>
      <ellipse cx="400" cy="485" rx="230" ry="24" fill="#CBD5E1" opacity="0.6"/>
      <path d="M330 185 C330 120, 470 120, 470 185" fill="none" stroke="#78350F" stroke-width="16" stroke-linecap="round"/>
      <rect x="220" y="185" width="360" height="275" rx="24" fill="url(#leather)" stroke="#431407" stroke-width="3"/>
      <path d="M220 205 Q220 185 244 185 L556 185 Q580 185 580 205 L580 325 Q400 355 220 325 Z" fill="url(#flap)" stroke="#431407" stroke-width="2"/>
      <rect x="285" y="255" width="28" height="125" rx="6" fill="#451A03"/>
      <rect x="487" y="255" width="28" height="125" rx="6" fill="#451A03"/>
      <rect x="281" y="325" width="36" height="24" rx="4" fill="#F59E0B"/>
      <rect x="483" y="325" width="36" height="24" rx="4" fill="#F59E0B"/>
      <text x="400" y="545" font-family="Plus Jakarta Sans, sans-serif" font-size="15" font-weight="600" fill="#475569" text-anchor="middle" letter-spacing="2">FULL-GRAIN COGNAC LEATHER BRIEFCASE</text>
    </svg>
  `),

  wirelessHeadphones: svgToDataUri(`
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 600" width="800" height="600">
      <defs>
        <linearGradient id="bg4" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stop-color="#F1F5F9"/>
          <stop offset="100%" stop-color="#E2E8F0"/>
        </linearGradient>
        <linearGradient id="metal4" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stop-color="#1E293B"/>
          <stop offset="100%" stop-color="#0F172A"/>
        </linearGradient>
      </defs>
      <rect width="800" height="600" fill="url(#bg4)"/>
      <ellipse cx="400" cy="495" rx="185" ry="20" fill="#CBD5E1" opacity="0.65"/>
      <path d="M260 320 C260 140, 540 140, 540 320" fill="none" stroke="url(#metal4)" stroke-width="28" stroke-linecap="round"/>
      <path d="M275 300 C275 160, 525 160, 525 300" fill="none" stroke="#6366F1" stroke-width="4" opacity="0.6"/>
      <rect x="225" y="290" width="68" height="145" rx="34" fill="url(#metal4)" stroke="#475569" stroke-width="3"/>
      <rect x="507" y="290" width="68" height="145" rx="34" fill="url(#metal4)" stroke="#475569" stroke-width="3"/>
      <rect x="275" y="302" width="26" height="120" rx="13" fill="#334155"/>
      <rect x="499" y="302" width="26" height="120" rx="13" fill="#334155"/>
      <text x="400" y="545" font-family="Plus Jakarta Sans, sans-serif" font-size="15" font-weight="600" fill="#475569" text-anchor="middle" letter-spacing="2">KENAX PRO ANC STUDIO HEADPHONES</text>
    </svg>
  `),

  smartChronographWatch: svgToDataUri(`
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 600" width="800" height="600">
      <rect width="800" height="600" fill="#F8FAFC"/>
      <ellipse cx="400" cy="505" rx="160" ry="18" fill="#CBD5E1" opacity="0.6"/>
      <rect x="355" y="105" width="90" height="390" rx="14" fill="#1E293B"/>
      <circle cx="400" cy="300" r="112" fill="#CBD5E1" stroke="#0F172A" stroke-width="8"/>
      <circle cx="400" cy="300" r="95" fill="#0F172A"/>
      <circle cx="400" cy="300" r="84" fill="none" stroke="#4F46E5" stroke-width="2" stroke-dasharray="6 8"/>
      <line x1="400" y1="300" x2="400" y2="235" stroke="#F8FAFC" stroke-width="6" stroke-linecap="round"/>
      <line x1="400" y1="300" x2="452" y2="300" stroke="#818CF8" stroke-width="5" stroke-linecap="round"/>
      <circle cx="400" cy="300" r="7" fill="#F59E0B"/>
      <text x="400" y="548" font-family="Plus Jakarta Sans, sans-serif" font-size="15" font-weight="600" fill="#475569" text-anchor="middle" letter-spacing="2">SAPPHIRE CHRONOGRAPH TITANIUM WATCH</text>
    </svg>
  `),

  ceramicTeaSet: svgToDataUri(`
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 600" width="800" height="600">
      <rect width="800" height="600" fill="#FAF8F5"/>
      <rect x="160" y="425" width="480" height="28" rx="8" fill="#B45309"/>
      <path d="M280 260 Q215 260 215 320 Q215 375 280 375" fill="none" stroke="#E7E5E4" stroke-width="18"/>
      <path d="M460 300 C495 290, 525 250, 540 245" fill="none" stroke="#E7E5E4" stroke-width="18" stroke-linecap="round"/>
      <ellipse cx="370" cy="340" rx="105" ry="88" fill="#F5F5F4" stroke="#D6D3D1" stroke-width="4"/>
      <rect x="330" y="238" width="80" height="20" rx="8" fill="#A8A29E"/>
      <circle cx="370" cy="230" r="12" fill="#78350F"/>
      <rect x="525" y="345" width="75" height="80" rx="14" fill="#F5F5F4" stroke="#D6D3D1" stroke-width="4"/>
      <text x="400" y="540" font-family="Plus Jakarta Sans, sans-serif" font-size="15" font-weight="600" fill="#57534E" text-anchor="middle" letter-spacing="2">ARTISANAL STONEWARE CERAMIC TEA SET</text>
    </svg>
  `),

  amberSkincareSerum: svgToDataUri(`
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 600" width="800" height="600">
      <rect width="800" height="600" fill="#F8FAFC"/>
      <rect x="250" y="445" width="300" height="45" rx="8" fill="#E2E8F0"/>
      <rect x="372" y="135" width="56" height="50" rx="16" fill="#0F172A"/>
      <rect x="362" y="182" width="76" height="24" rx="4" fill="#D97706"/>
      <rect x="335" y="206" width="130" height="240" rx="26" fill="#9A3412" stroke="#7C2D12" stroke-width="3"/>
      <rect x="348" y="260" width="104" height="135" rx="6" fill="#FAF8F5"/>
      <text x="400" y="318" font-family="Plus Jakarta Sans, sans-serif" font-size="16" font-weight="700" fill="#0F172A" text-anchor="middle">KENAX LAB</text>
      <text x="400" y="344" font-family="Plus Jakarta Sans, sans-serif" font-size="11" font-weight="500" fill="#64748B" text-anchor="middle">NIACINAMIDE 10%</text>
      <text x="400" y="545" font-family="Plus Jakarta Sans, sans-serif" font-size="15" font-weight="600" fill="#475569" text-anchor="middle" letter-spacing="2">BOTANICAL RADIANCE SERUM 50ML</text>
    </svg>
  `),

  oxfordSneaker: svgToDataUri(`
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 600" width="800" height="600">
      <rect width="800" height="600" fill="#F8FAFC"/>
      <ellipse cx="400" cy="465" rx="240" ry="20" fill="#CBD5E1" opacity="0.6"/>
      <path d="M185 395 L615 395 C625 395 630 435 605 440 L195 440 C175 440 175 395 185 395 Z" fill="#FFFFFF" stroke="#CBD5E1" stroke-width="3"/>
      <path d="M195 395 L215 265 L335 265 L415 335 L585 345 C610 350 615 395 615 395 Z" fill="#1E1B4B" stroke="#312E81" stroke-width="3"/>
      <path d="M275 315 L445 375" stroke="#6366F1" stroke-width="10" stroke-linecap="round"/>
      <text x="400" y="540" font-family="Plus Jakarta Sans, sans-serif" font-size="15" font-weight="600" fill="#475569" text-anchor="middle" letter-spacing="2">APEX URBAN CRAFT LEATHER SNEAKER</text>
    </svg>
  `),

  poloShirtsCollection: svgToDataUri(`
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 600 600" width="600" height="600">
      <defs>
        <radialGradient id="tableBg" cx="50%" cy="50%" r="65%">
          <stop offset="0%" stop-color="#F1ECE4"/>
          <stop offset="60%" stop-color="#E5DEC9"/>
          <stop offset="100%" stop-color="#D7CEB5"/>
        </radialGradient>
        <linearGradient id="navyPolo" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stop-color="#1E2A4A"/>
          <stop offset="50%" stop-color="#141E36"/>
          <stop offset="100%" stop-color="#0B1323"/>
        </linearGradient>
        <linearGradient id="whitePolo" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stop-color="#FFFFFF"/>
          <stop offset="60%" stop-color="#F8FAFC"/>
          <stop offset="100%" stop-color="#E2E8F0"/>
        </linearGradient>
        <linearGradient id="olivePolo" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stop-color="#707A48"/>
          <stop offset="45%" stop-color="#586334"/>
          <stop offset="100%" stop-color="#3F4722"/>
        </linearGradient>
        <filter id="softPoloShadow" x="-10%" y="-10%" width="130%" height="130%">
          <feDropShadow dx="0" dy="12" stdDeviation="16" flood-color="#2D2924" flood-opacity="0.32"/>
        </filter>
        <filter id="layerShadow" x="-10%" y="-10%" width="130%" height="130%">
          <feDropShadow dx="-4" dy="8" stdDeviation="10" flood-color="#000000" flood-opacity="0.25"/>
        </filter>
      </defs>

      <!-- Background: Studio surface texture -->
      <rect width="600" height="600" fill="url(#tableBg)"/>
      <g opacity="0.12" stroke="#8C826F" stroke-width="1">
        <line x1="0" y1="150" x2="600" y2="150"/>
        <line x1="0" y1="300" x2="600" y2="300"/>
        <line x1="0" y1="450" x2="600" y2="450"/>
      </g>

      <!-- 1. White Polo (Top Center Layer) -->
      <g filter="url(#softPoloShadow)">
        <path d="M 230 70 L 370 70 L 440 180 L 430 350 L 220 350 L 190 180 Z" fill="url(#whitePolo)" stroke="#D6D3CD" stroke-width="1.5"/>
        <!-- White Collar -->
        <path d="M 270 75 L 300 135 L 330 75 Z" fill="#F1F5F9" stroke="#CBD5E1" stroke-width="1.5"/>
        <path d="M 240 75 L 300 135 L 300 185 L 260 85 Z" fill="#FFFFFF" stroke="#E2E8F0" stroke-width="1"/>
        <path d="M 360 75 L 300 135 L 300 185 L 340 85 Z" fill="#F8FAFC" stroke="#E2E8F0" stroke-width="1"/>
      </g>

      <!-- 2. Navy Blue Polo (Left Layer) -->
      <g filter="url(#layerShadow)">
        <path d="M 110 160 L 250 150 L 310 270 L 290 520 L 90 510 L 80 270 Z" fill="url(#navyPolo)" stroke="#0E1729" stroke-width="1.5"/>
        <!-- Navy Collar -->
        <path d="M 140 160 L 195 240 L 175 160 Z" fill="#253359" stroke="#101A2F" stroke-width="1.5"/>
        <path d="M 250 155 L 195 240 L 215 155 Z" fill="#1C2744" stroke="#101A2F" stroke-width="1.5"/>
        <!-- Navy Placket & Buttons -->
        <rect x="188" y="235" width="16" height="85" rx="3" fill="#18223C" stroke="#2E3C63" stroke-width="1"/>
        <circle cx="196" cy="252" r="3.5" fill="#E2E8F0"/>
        <circle cx="196" cy="275" r="3.5" fill="#E2E8F0"/>
        <circle cx="196" cy="298" r="3.5" fill="#E2E8F0"/>
      </g>

      <!-- 3. Olive Green Polo (Front-Right Foreground Layer) -->
      <g filter="url(#layerShadow)">
        <path d="M 260 210 L 460 200 L 530 330 L 490 560 L 240 550 L 230 320 Z" fill="url(#olivePolo)" stroke="#353C1B" stroke-width="2"/>
        <!-- Olive Collar -->
        <path d="M 300 215 L 375 315 L 340 210 Z" fill="#66723F" stroke="#3B441D" stroke-width="2"/>
        <path d="M 450 205 L 375 315 L 410 205 Z" fill="#505A2F" stroke="#3B441D" stroke-width="2"/>
        <!-- Olive Placket with Dark Tag & Buttons -->
        <rect x="366" y="308" width="22" height="110" rx="4" fill="#444C27" stroke="#2E3516" stroke-width="1.5"/>
        <rect x="369" y="320" width="16" height="24" rx="2" fill="#222710"/>
        <circle cx="377" cy="365" r="4" fill="#C5BA9E"/>
        <circle cx="377" cy="395" r="4" fill="#C5BA9E"/>
      </g>

      <!-- 4. Vintage Brown Leather Wristwatch (Bottom Left) -->
      <g filter="url(#layerShadow)">
        <!-- Watch Strap -->
        <path d="M 125 380 L 155 490" stroke="#78350F" stroke-width="22" stroke-linecap="round"/>
        <path d="M 125 380 L 155 490" stroke="#9A3412" stroke-width="16" stroke-linecap="round"/>
        <!-- Stitching -->
        <path d="M 122 385 L 150 485" stroke="#FDE68A" stroke-width="1.5" stroke-dasharray="3 3"/>
        <path d="M 130 380 L 158 480" stroke="#FDE68A" stroke-width="1.5" stroke-dasharray="3 3"/>
        <!-- Watch Case & Dial -->
        <circle cx="140" cy="435" r="28" fill="#F8FAFC" stroke="#D97706" stroke-width="4"/>
        <circle cx="140" cy="435" r="23" fill="#FFFFFF"/>
        <line x1="140" y1="435" x2="140" y2="420" stroke="#0F172A" stroke-width="2.5" stroke-linecap="round"/>
        <line x1="140" y1="435" x2="152" y2="440" stroke="#0F172A" stroke-width="2" stroke-linecap="round"/>
        <circle cx="140" cy="435" r="3" fill="#D97706"/>
      </g>
    </svg>
  `),
};

