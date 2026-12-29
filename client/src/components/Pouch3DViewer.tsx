import { RotateCw } from 'lucide-react';
import { useRef, useState } from 'react';
import { resolveTamarindBackImage } from '../lib/images';
import { FssaiBadge } from './FssaiBadge';

interface Pouch3DViewerProps {
  imageSrc: string;
  backImageSrc?: string;
  alt: string;
  weightLabel: string;
  backLabel?: string;
  ingredients?: string;
  compact?: boolean;
}

export function Pouch3DViewer({
  imageSrc,
  backImageSrc,
  alt,
  weightLabel,
  backLabel = 'Back',
}: Pouch3DViewerProps) {
  const [isBack, setIsBack] = useState(false);
  const pointerStartX = useRef<number | null>(null);
  const resolvedBackImage = backImageSrc || resolveTamarindBackImage(weightLabel);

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
            ? `Showing back cover image for ${weightLabel}. Tap to flip to front.`
            : `Showing front cover image for ${weightLabel}. Tap or swipe to view back cover.`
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
          {/* FRONT COVER IMAGE */}
          <div
            style={{ backfaceVisibility: 'hidden' }}
            className="absolute inset-0 overflow-hidden rounded-2xl bg-cream/40"
          >
            <img
              src={imageSrc}
              alt={`${alt} front cover`}
              decoding="async"
              className="h-full w-full rounded-2xl object-contain"
            />
            <span className="absolute right-2.5 top-2.5 inline-flex items-center gap-1 rounded-full bg-tamarind/90 px-2.5 py-1 text-[10px] font-bold text-turmeric shadow">
              <RotateCw className="h-3 w-3" />
              {backLabel}
            </span>
            <FssaiBadge compact className="absolute bottom-2.5 left-2.5 backdrop-blur" />
          </div>

          {/* BACK COVER IMAGE */}
          <div
            style={{
              backfaceVisibility: 'hidden',
              transform: 'rotateY(180deg)',
            }}
            className="absolute inset-0 overflow-hidden rounded-2xl bg-cream/40"
          >
            <img
              src={resolvedBackImage}
              alt={`${alt} ${backLabel.toLowerCase()} view`}
              loading="lazy"
              decoding="async"
              className="h-full w-full rounded-2xl object-contain"
            />
            <span className="absolute right-2.5 top-2.5 inline-flex items-center gap-1 rounded-full bg-white/95 px-2.5 py-1 text-[10px] font-bold text-tamarind shadow">
              <RotateCw className="h-3 w-3 text-terracotta" />
              Front
            </span>
            <FssaiBadge compact className="absolute bottom-2.5 left-2.5 backdrop-blur" />
          </div>
        </div>
      </div>

      {/* Clear Front / Back Toggle Buttons */}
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
          Front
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
          {backLabel}
        </button>
      </div>
    </div>
  );
}
