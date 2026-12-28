import { RotateCw, ShieldCheck } from 'lucide-react';
import { useRef, useState } from 'react';
import { BRAND_CONFIG } from '../config/brand';

interface Pouch3DViewerProps {
  imageSrc: string;
  alt: string;
  weightLabel: string;
  ingredients?: string;
  compact?: boolean;
}

export function Pouch3DViewer({
  imageSrc,
  alt,
  weightLabel,
  ingredients = '100% Organic Sun-Dried Seedless Tamarind (No Seeds, No Husk, No Preservatives)',
  compact = false,
}: Pouch3DViewerProps) {
  const [isBack, setIsBack] = useState(false);
  const pointerStartX = useRef<number | null>(null);

  const toggleSide = () => setIsBack((prev) => !prev);

  const handlePointerDown = (e: React.PointerEvent) => {
    pointerStartX.current = e.clientX;
  };

  const handlePointerUp = (e: React.PointerEvent) => {
    if (pointerStartX.current === null) return;
    const dx = e.clientX - pointerStartX.current;
    pointerStartX.current = null;
    if (Math.abs(dx) > 36) {
      toggleSide();
    }
  };

  return (
    <div className="space-y-2.5 select-none">
      {/* 3D Flip Stage */}
      <div
        onPointerDown={handlePointerDown}
        onPointerUp={handlePointerUp}
        onClick={toggleSide}
        role="button"
        tabIndex={0}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            toggleSide();
          }
        }}
        aria-label={
          isBack
            ? `Showing back cover label for ${weightLabel}. Tap to flip to front.`
            : `Showing front cover for ${weightLabel}. Tap or swipe to view back label.`
        }
        style={{ perspective: '1200px' }}
        className="relative aspect-[3/4] w-full cursor-pointer touch-pan-y"
      >
        <div
          style={{
            transformStyle: 'preserve-3d',
            transform: isBack ? 'rotateY(180deg)' : 'rotateY(0deg)',
            transition: 'transform 0.7s cubic-bezier(0.22, 1, 0.36, 1)',
          }}
          className="relative h-full w-full"
        >
          {/* FRONT COVER */}
          <div
            style={{ backfaceVisibility: 'hidden' }}
            className="absolute inset-0 overflow-hidden rounded-2xl bg-cream/40"
          >
            <img
              src={imageSrc}
              alt={alt}
              className="h-full w-full rounded-2xl object-contain"
            />
            <span className="absolute right-2.5 top-2.5 inline-flex items-center gap-1 rounded-full bg-tamarind/90 px-2.5 py-1 text-[10px] font-bold text-turmeric shadow">
              <RotateCw className="h-3 w-3" />
              360° Back
            </span>
          </div>

          {/* BACK COVER LABEL */}
          <div
            style={{
              backfaceVisibility: 'hidden',
              transform: 'rotateY(180deg)',
            }}
            className={`absolute inset-0 flex flex-col justify-between overflow-y-auto rounded-2xl border-2 border-tamarind/20 bg-gradient-to-b from-cream via-white to-sand/60 text-tamarind shadow-inner ${
              compact ? 'p-3.5 text-[11px]' : 'p-4 sm:p-5 text-xs'
            }`}
          >
            <div className="space-y-2 border-b border-sand pb-2.5">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <p className="text-[10px] font-bold uppercase tracking-wider text-terracotta">
                    Back Pack Details
                  </p>
                  <h4 className="font-display text-sm sm:text-base font-bold text-tamarind leading-tight">
                    {BRAND_CONFIG.name}
                  </h4>
                </div>
                <span className="shrink-0 rounded-full bg-tamarind px-2.5 py-0.5 text-[10px] font-bold text-turmeric">
                  Net Wt: {weightLabel}
                </span>
              </div>

              <p className="text-[10px] sm:text-[11px] leading-snug text-tamarind/80">
                <strong className="text-tamarind">Ingredients:</strong> {ingredients}
              </p>
            </div>

            <div className="space-y-1.5 py-2 text-[10px] sm:text-[11px] text-tamarind/85">
              <p>
                <strong className="text-tamarind">Quality:</strong> 100% Seedless • Sun-Cured • Zero
                Preservatives • Zero Added Salt
              </p>
              <p>
                <strong className="text-tamarind">Storage &amp; Shelf Life:</strong> Best before 12
                months from packaging. Keep sealed in a cool, dry place.
              </p>
              <p>
                <strong className="text-tamarind">Manufactured &amp; Packed By:</strong>{' '}
                {BRAND_CONFIG.name}, Dindigul, Tamil Nadu - 624001, India
              </p>
              <p>
                <strong className="text-tamarind">Customer Care:</strong> WhatsApp +
                {BRAND_CONFIG.whatsappNumber}
              </p>
            </div>

            <div className="flex items-center justify-between gap-2 rounded-xl border border-cardamom/30 bg-cardamom/10 px-3 py-2">
              <div className="flex items-center gap-1.5">
                <ShieldCheck className="h-4 w-4 shrink-0 text-cardamom" />
                <div>
                  <p className="text-[9px] font-bold uppercase tracking-wider text-cardamom">
                    FSSAI Lic. No.
                  </p>
                  <p className="font-mono text-xs sm:text-sm font-extrabold text-tamarind">
                    {BRAND_CONFIG.fssaiNumber}
                  </p>
                </div>
              </div>
              <span className="inline-flex items-center gap-1 rounded-full bg-white px-2 py-0.5 text-[10px] font-bold text-tamarind shadow-2xs">
                <RotateCw className="h-3 w-3 text-terracotta" />
                Front
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Clear Front / Back 360 Toggle Buttons */}
      <div className="flex items-center justify-center gap-1.5">
        <button
          type="button"
          onClick={() => setIsBack(false)}
          className={`rounded-full px-3 py-1 text-[11px] font-bold transition cursor-pointer ${
            !isBack
              ? 'bg-tamarind text-cream shadow-2xs'
              : 'border border-sand bg-white text-tamarind/70 hover:border-turmeric'
          }`}
        >
          Front Cover
        </button>
        <button
          type="button"
          onClick={() => setIsBack(true)}
          className={`inline-flex items-center gap-1 rounded-full px-3 py-1 text-[11px] font-bold transition cursor-pointer ${
            isBack
              ? 'bg-tamarind text-turmeric shadow-2xs'
              : 'border border-sand bg-white text-tamarind/70 hover:border-turmeric'
          }`}
        >
          <RotateCw className="h-3 w-3" />
          Back Label (Address &amp; FSSAI)
        </button>
      </div>
    </div>
  );
}
