interface OttoAvatarProps {
  size?: 'sm' | 'md' | 'lg';
  className?: string;
  alt?: string;
}

const sizeClasses = {
  sm: 'w-7 h-7',
  md: 'w-12 h-12',
  lg: 'w-24 h-24',
};

/**
 * OttoAvatar — Pure inline SVG mascot for OttoAI.
 * Rendered 100% in vector code (no PNG/image dependencies):
 * - Large perfect pink circle body (#f78fb3) with darker pink stroke (#e05688)
 * - Four small, rounded tentacle bumps at the bottom edge
 * - Two small solid black dot eyes (.)
 * - Greek epsilon symbol (ε) mouth right below and between the eyes
 * - Scalable via size prop ("sm" | "md" | "lg") and className
 */
export default function OttoAvatar({
  size = 'md',
  className = '',
  alt = 'OttoAI Mascot',
}: OttoAvatarProps) {
  return (
    <svg
      viewBox="0 0 100 100"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={`${sizeClasses[size]} shrink-0 select-none ${className}`}
      role="img"
      aria-label={alt}
    >
      {/* Outer Stroke Outline Layer */}
      <g
        fill="#f78fb3"
        stroke="#e05688"
        strokeWidth="2.8"
        strokeLinejoin="round"
        strokeLinecap="round"
      >
        {/* 4 Bottom Rounded Tentacle Bumps */}
        <circle cx="28" cy="78" r="8.5" />
        <circle cx="42.5" cy="82.5" r="8.5" />
        <circle cx="57.5" cy="82.5" r="8.5" />
        <circle cx="72" cy="78" r="8.5" />
        {/* Main Body Circle */}
        <circle cx="50" cy="46" r="38" />
      </g>

      {/* Inner Fill Layer (seamlessly covers internal intersecting strokes) */}
      <g fill="#f78fb3">
        <circle cx="28" cy="78" r="8.5" />
        <circle cx="42.5" cy="82.5" r="8.5" />
        <circle cx="57.5" cy="82.5" r="8.5" />
        <circle cx="72" cy="78" r="8.5" />
        <circle cx="50" cy="46" r="38" />
      </g>

      {/* Cheerful Soft Cheek Blushes */}
      <ellipse cx="32" cy="53" rx="4.5" ry="2.5" fill="#f43f5e" opacity="0.3" />
      <ellipse cx="68" cy="53" rx="4.5" ry="2.5" fill="#f43f5e" opacity="0.3" />

      {/* Eyes: Two small solid black dots */}
      <circle cx="39" cy="48" r="2.8" fill="#1e1e1e" />
      <circle cx="61" cy="48" r="2.8" fill="#1e1e1e" />

      {/* Mouth: The Greek epsilon symbol ε right below and between the eyes */}
      <path
        d="M 52.8 51.2 C 51 50.2 47.5 50.8 47.5 53.2 C 47.5 55 49.5 55.2 51.2 55.2 C 49.5 55.2 47.5 55.4 47.5 57.2 C 47.5 59.6 51 60.2 52.8 59.2"
        fill="none"
        stroke="#1e1e1e"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />

      {/* Subtle Head Highlight */}
      <circle cx="34" cy="27" r="4" fill="white" opacity="0.35" />
    </svg>
  );
}
