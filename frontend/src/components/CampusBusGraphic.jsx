const CampusBusGraphic = ({ className = '' }) => (
  <div className={`inline-flex items-center justify-center ${className}`} aria-hidden="true">
    <svg
      viewBox="0 0 340 220"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className="w-64 sm:w-72 md:w-80 h-auto drop-shadow-[0_14px_28px_rgba(15,39,68,0.22)]"
    >
      <defs>
        <linearGradient id="isoRoadGrad" x1="20" y1="30" x2="320" y2="200" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#1e3a8a" stopOpacity="0.92" />
          <stop offset="100%" stopColor="#0f2744" stopOpacity="0.96" />
        </linearGradient>
        <linearGradient id="isoBusTop" x1="115" y1="45" x2="235" y2="120" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#fff7ed" />
          <stop offset="100%" stopColor="#fed7aa" />
        </linearGradient>
        <linearGradient id="isoBusSide" x1="110" y1="80" x2="225" y2="155" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#fdba74" />
          <stop offset="100%" stopColor="#fb923c" />
        </linearGradient>
        <linearGradient id="isoCanopy" x1="40" y1="65" x2="145" y2="120" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#38bdf8" stopOpacity="0.82" />
          <stop offset="100%" stopColor="#0284c7" stopOpacity="0.62" />
        </linearGradient>
        <linearGradient id="isoBeam" x1="255" y1="158" x2="310" y2="190" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#fef08a" stopOpacity="0.85" />
          <stop offset="100%" stopColor="#fef08a" stopOpacity="0" />
        </linearGradient>
      </defs>

      {/* Isometric Road Slab */}
      <polygon
        points="10,48 92,14 330,152 248,196"
        fill="url(#isoRoadGrad)"
        stroke="#60a5fa"
        strokeOpacity="0.28"
        strokeWidth="1.5"
      />

      {/* Animated Center Dashed Lane Line */}
      <line
        x1="46"
        y1="44"
        x2="296"
        y2="184"
        stroke="#93c5fd"
        strokeOpacity="0.65"
        strokeWidth="2.5"
        strokeDasharray="10 10"
        className="lp-iso-road-dash"
      />

      {/* Stylized Trees along Road */}
      <g opacity="0.9">
        <line x1="238" y1="54" x2="238" y2="70" stroke="#1e3a8a" strokeWidth="3" />
        <circle cx="238" cy="46" r="11" fill="#1d4ed8" />
        <circle cx="235" cy="43" r="6" fill="#3b82f6" opacity="0.6" />

        <line x1="268" y1="71" x2="268" y2="87" stroke="#1e3a8a" strokeWidth="3" />
        <circle cx="268" cy="63" r="11" fill="#1d4ed8" />
        <circle cx="265" cy="60" r="6" fill="#3b82f6" opacity="0.6" />

        <line x1="298" y1="88" x2="298" y2="104" stroke="#1e3a8a" strokeWidth="3" />
        <circle cx="298" cy="80" r="11" fill="#1d4ed8" />
        <circle cx="295" cy="77" r="6" fill="#3b82f6" opacity="0.6" />
      </g>

      {/* Isometric Bus Stop Shelter */}
      <g>
        {/* Platform base */}
        <polygon points="34,126 116,174 134,165 52,117" fill="#1e3a8a" opacity="0.85" />
        {/* Bench */}
        <polygon points="50,124 102,154 108,150 56,120" fill="#60a5fa" />
        {/* Support poles */}
        <line x1="48" y1="82" x2="48" y2="124" stroke="#93c5fd" strokeWidth="2.5" />
        <line x1="112" y1="119" x2="112" y2="161" stroke="#93c5fd" strokeWidth="2.5" />
        {/* Translucent Blue Canopy */}
        <polygon
          points="36,76 62,62 146,110 120,124"
          fill="url(#isoCanopy)"
          stroke="#bae6fd"
          strokeWidth="1.2"
        />
      </g>

      {/* Animated Isometric Shuttle Bus */}
      <g className="lp-iso-bus-move">
        {/* Ground shadow */}
        <polygon points="102,102 222,171 258,153 138,84" fill="#09192e" opacity="0.48" />

        {/* Headlight beams */}
        <polygon points="244,158 298,176 286,192 238,166" fill="url(#isoBeam)" className="lp-iso-headlight" />
        <polygon points="262,148 314,166 304,180 256,155" fill="url(#isoBeam)" className="lp-iso-headlight" />

        {/* Bus Left Side Body */}
        <polygon points="104,76 226,146 226,170 104,100" fill="url(#isoBusSide)" />

        {/* Bus Front Face */}
        <polygon points="226,146 264,127 264,151 226,170" fill="#fed7aa" />

        {/* Bus Roof */}
        <polygon points="104,76 142,57 264,127 226,146" fill="url(#isoBusTop)" />

        {/* Roof AC Units */}
        <polygon points="134,72 152,63 166,71 148,80" fill="#1e3a8a" />
        <polygon points="204,112 222,103 236,111 218,120" fill="#1e3a8a" />

        {/* Side Windows Strip */}
        <polygon points="112,84 218,145 218,157 112,96" fill="#1e293b" />
        {/* Window pillars */}
        <line x1="138" y1="98" x2="138" y2="112" stroke="#fdba74" strokeWidth="2" />
        <line x1="164" y1="113" x2="164" y2="127" stroke="#fdba74" strokeWidth="2" />
        <line x1="190" y1="128" x2="190" y2="142" stroke="#fdba74" strokeWidth="2" />

        {/* Front Windshield */}
        <polygon points="231,146 259,132 259,144 231,158" fill="#0f172a" />
        {/* Destination LED Bar */}
        <polygon points="236,139 255,130 255,133 236,142" fill="#38bdf8" />

        {/* Headlights */}
        <circle cx="233" cy="162" r="2.6" fill="#fef08a" />
        <circle cx="258" cy="149" r="2.6" fill="#fef08a" />

        {/* Wheels */}
        <ellipse cx="132" cy="116" rx="7" ry="10" transform="rotate(-18 132 116)" fill="#0f172a" />
        <ellipse cx="132" cy="116" rx="3.5" ry="5" transform="rotate(-18 132 116)" fill="#e2e8f0" />

        <ellipse cx="204" cy="158" rx="7" ry="10" transform="rotate(-18 204 158)" fill="#0f172a" />
        <ellipse cx="204" cy="158" rx="3.5" ry="5" transform="rotate(-18 204 158)" fill="#e2e8f0" />
      </g>
    </svg>
  </div>
);

export default CampusBusGraphic;
