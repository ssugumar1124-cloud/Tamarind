import { BRAND_CONFIG } from '../config/brand';

interface FssaiBadgeProps {
  compact?: boolean;
  dark?: boolean;
  className?: string;
}

export function FssaiBadge({ compact = false, dark = false, className = '' }: FssaiBadgeProps) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border ${
        dark
          ? 'border-turmeric/40 bg-white/10 text-cream'
          : 'border-cardamom/25 bg-white/95 text-tamarind shadow-2xs'
      } ${compact ? 'px-2 py-0.5 text-[10px]' : 'px-3 py-1 text-xs'} font-bold ${className}`}
    >
      <svg
        viewBox="0 0 64 28"
        className={compact ? 'h-3.5 w-8 shrink-0' : 'h-4 w-9 shrink-0'}
        aria-hidden="true"
      >
        {/* Orange & green food-safety leaf swooshes */}
        <path
          d="M6 19 C14 7, 30 4, 46 8 C34 9, 20 13, 12 21 Z"
          fill="#E87722"
        />
        <path
          d="M14 23 C24 13, 40 11, 56 14 C42 15, 28 18, 19 25 Z"
          fill="#2F7D32"
        />
        <text
          x="32"
          y="20"
          textAnchor="middle"
          fontSize="11"
          fontWeight="800"
          fontFamily="system-ui, -apple-system, sans-serif"
          fill={dark ? '#FAF6F0' : '#3B1F16'}
          letterSpacing="0.4"
        >
          fssai
        </text>
      </svg>
      <span className={dark ? 'text-turmeric' : 'text-cardamom'}>
        Lic. {BRAND_CONFIG.fssaiNumber}
      </span>
    </span>
  );
}
