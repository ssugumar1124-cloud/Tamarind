import { BRAND_CONFIG } from '../config/brand';

interface FssaiBadgeProps {
  compact?: boolean;
  dark?: boolean;
  className?: string;
}

export function FssaiBadge({ compact = false, dark = false, className = '' }: FssaiBadgeProps) {
  return (
    <span
      className={`inline-flex items-center gap-2 rounded-full border ${
        dark
          ? 'border-turmeric/40 bg-white/95 text-tamarind shadow-sm'
          : 'border-cardamom/25 bg-white/95 text-tamarind shadow-2xs'
      } ${compact ? 'px-2.5 py-0.5 text-[10px]' : 'px-3 py-1 text-xs'} font-bold ${className}`}
    >
      <img
        src="/images/fssai-logo.png"
        alt="FSSAI"
        className={compact ? 'h-3.5 w-auto object-contain' : 'h-5 w-auto object-contain'}
      />
      <span className="text-cardamom">Lic. No. {BRAND_CONFIG.fssaiNumber}</span>
    </span>
  );
}
