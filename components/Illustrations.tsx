/** Illustrations vectorielles maison, dans la palette de la charte (aucune dépendance externe). */

export function TruckScene({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 520 320" className={className} role="img" aria-label="Camion GhaDi sur la route avec des colis à bord">
      <defs>
        <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#0D2552" />
          <stop offset="1" stopColor="#071A3E" />
        </linearGradient>
      </defs>
      <rect width="520" height="320" rx="28" fill="url(#sky)" />
      {/* Atlas */}
      <path d="M0 210 L80 150 L130 180 L210 110 L290 170 L350 130 L430 190 L520 140 L520 320 L0 320Z" fill="#10409A" opacity="0.55" />
      <path d="M190 128 L210 110 L232 128 L220 124 L210 132 L200 124Z" fill="#FDF8F3" opacity="0.8" />
      {/* soleil */}
      <circle cx="420" cy="78" r="30" fill="#F47B20" />
      {/* route */}
      <path d="M0 262 C 140 250, 300 268, 520 246 L520 320 L0 320Z" fill="#F6E3CC" />
      <path d="M0 290 C 140 278, 300 296, 520 274" stroke="#fff" strokeWidth="5" strokeDasharray="22 18" fill="none" />
      {/* camion */}
      <g transform="translate(118 150)">
        <rect x="0" y="0" width="190" height="96" rx="10" fill="#FDF8F3" />
        <rect x="0" y="0" width="190" height="16" rx="8" fill="#0B3B91" />
        {/* colis dans la remorque ouverte */}
        <g transform="translate(16 30)">
          <rect width="46" height="44" rx="9" fill="#0B3B91" />
          <rect x="19" width="8" height="18" rx="3" fill="#F47B20" />
          <rect x="54" y="8" width="38" height="36" rx="8" fill="#10409A" />
          <rect x="69" y="8" width="7" height="14" rx="3" fill="#F47B20" />
          <rect x="100" y="14" width="30" height="30" rx="7" fill="#0B3B91" />
          <rect x="112" y="14" width="6" height="11" rx="2" fill="#F47B20" />
        </g>
        <path d="M190 22 H246 L276 58 V96 H190Z" fill="#F47B20" />
        <path d="M200 32 H240 L262 58 H200Z" fill="#071A3E" opacity="0.85" />
        <rect x="190" y="84" width="88" height="12" rx="4" fill="#B4520A" />
        <circle cx="50" cy="100" r="20" fill="#071A3E" />
        <circle cx="50" cy="100" r="8" fill="#ECD2B2" />
        <circle cx="236" cy="100" r="20" fill="#071A3E" />
        <circle cx="236" cy="100" r="8" fill="#ECD2B2" />
      </g>
      {/* flèche de la marque */}
      <path d="M70 120 C 120 70, 220 60, 300 76" stroke="#F47B20" strokeWidth="7" strokeLinecap="round" fill="none" />
      <path d="M288 62 L306 77 L286 90" stroke="#F47B20" strokeWidth="7" strokeLinecap="round" strokeLinejoin="round" fill="none" />
    </svg>
  );
}

export function HandoverScene({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 320 220" className={className} role="img" aria-label="Remise d'un colis contre un code à 6 chiffres">
      <rect width="320" height="220" rx="24" fill="#F6E3CC" />
      <g transform="translate(118 64)">
        <rect width="84" height="80" rx="16" fill="#0B3B91" />
        <rect x="35" width="14" height="32" rx="5" fill="#F47B20" />
      </g>
      <g transform="translate(24 150)">
        <rect width="272" height="48" rx="14" fill="#fff" />
        {["4", "8", "2", "9", "1", "3"].map((d, i) => (
          <g key={i} transform={`translate(${14 + i * 42} 8)`}>
            <rect width="34" height="32" rx="8" fill="#FDF8F3" stroke="#ECD2B2" />
            <text x="17" y="22" textAnchor="middle" fontSize="17" fontWeight="800" fill="#071A3E" fontFamily="inherit">{d}</text>
          </g>
        ))}
      </g>
      <path d="M40 60 C 70 30, 110 30, 120 70" stroke="#F47B20" strokeWidth="5" fill="none" strokeLinecap="round" />
      <path d="M280 60 C 250 30, 210 30, 200 70" stroke="#0B3B91" strokeWidth="5" fill="none" strokeLinecap="round" />
    </svg>
  );
}
