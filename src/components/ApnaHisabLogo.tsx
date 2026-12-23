interface ApnaHisabLogoProps {
  size?: number;
  showWordmark?: boolean;
  wordmarkText?: 'en' | 'ur';
  inverted?: boolean;
  className?: string;
}

/**
 * Faithful vector mark for Apna Hisab Plus:
 * Green shield, white house inside, two green leaves above the house,
 * and "Apna Hisab Plus" underneath.
 */
export function ApnaHisabLogo({
  size = 44,
  showWordmark = false,
  wordmarkText = 'en',
  inverted = false,
  className = '',
}: ApnaHisabLogoProps) {
  return (
    <div className={`inline-flex flex-col items-center justify-center shrink-0 ${className}`}>
      <svg
        width={size}
        height={size}
        viewBox="0 0 96 96"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        role="img"
        aria-label="Apna Hisab Plus logo"
      >
        {/* Outer shield shape */}
        <path
          d="M48 6L14 19V45.5C14 66.8 28.4 83.8 48 90C67.6 83.8 82 66.8 82 45.5V19L48 6Z"
          fill={inverted ? '#FFFFFF' : '#087A43'}
          stroke={inverted ? '#E8F5EC' : '#086B3C'}
          strokeWidth="2.5"
          strokeLinejoin="round"
        />
        {/* Inner subtle shield rim */}
        <path
          d="M48 11.5L19.5 22.5V45.5C19.5 63.6 31.6 78.2 48 83.8C64.4 78.2 76.5 63.6 76.5 45.5V22.5L48 11.5Z"
          fill={inverted ? '#087A43' : '#0B7A43'}
          opacity={inverted ? 1 : 0.35}
        />

        {/* Two green leaves above the house */}
        <g>
          {/* Left leaf */}
          <path
            d="M47 34C40 33.5 34.5 28.5 34 21.5C41 21.8 46.5 26.8 47 34Z"
            fill={inverted ? '#7DD39F' : '#8CE2A9'}
          />
          <path
            d="M47 34C43 29.8 39 26.2 35.5 23"
            stroke="#087A43"
            strokeWidth="1.4"
            strokeLinecap="round"
          />
          {/* Right leaf */}
          <path
            d="M49 34C56 33.5 61.5 28.5 62 21.5C55 21.8 49.5 26.8 49 34Z"
            fill={inverted ? '#A7F3C0' : '#B7F0C9'}
          />
          <path
            d="M49 34C53 29.8 57 26.2 60.5 23"
            stroke="#087A43"
            strokeWidth="1.4"
            strokeLinecap="round"
          />
          {/* Center stem */}
          <path
            d="M48 37V32"
            stroke={inverted ? '#A7F3C0' : '#B7F0C9'}
            strokeWidth="2"
            strokeLinecap="round"
          />
        </g>

        {/* White house inside shield */}
        <g>
          {/* Roof */}
          <path
            d="M27.5 48.5L48 33.5L68.5 48.5H63V67.5C63 69.1569 61.6569 70.5 60 70.5H36C34.3431 70.5 33 69.1569 33 67.5V48.5H27.5Z"
            fill="#FFFFFF"
          />
          {/* Arched door */}
          <path
            d="M43.5 70.5V57.5C43.5 55.0147 45.5147 53 48 53C50.4853 53 52.5 55.0147 52.5 57.5V70.5H43.5Z"
            fill="#087A43"
          />
          {/* Side windows */}
          <rect x="36.5" y="51.5" width="4.5" height="5" rx="1" fill="#087A43" opacity="0.22" />
          <rect x="55" y="51.5" width="4.5" height="5" rx="1" fill="#087A43" opacity="0.22" />
          {/* Door handle dot */}
          <circle cx="50.5" cy="62" r="0.9" fill="#FFF8F0" />
        </g>
      </svg>
      {showWordmark &&
        (wordmarkText === 'ur' ? (
          <span
            className={`font-urdu-brand font-bold leading-relaxed mt-1 whitespace-nowrap ${
              inverted ? 'text-white' : 'text-[#087A43]'
            }`}
            style={{ fontSize: Math.max(12, Math.round(size * 0.28)) }}
            dir="rtl"
          >
            اپنا حساب پلس
          </span>
        ) : (
          <span
            className={`font-bold tracking-tight mt-1 whitespace-nowrap ${
              inverted ? 'text-white' : 'text-[#087A43]'
            }`}
            style={{ fontSize: Math.max(12, Math.round(size * 0.24)) }}
          >
            Apna Hisab Plus
          </span>
        ))}
    </div>
  );
}
