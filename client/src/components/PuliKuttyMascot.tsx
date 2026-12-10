import { X } from 'lucide-react';
import React, { Component, Suspense, useCallback, useEffect, useState } from 'react';

const PuliKuttyCanvas = React.lazy(() => import('./PuliKuttyCanvas'));

const BUBBLE_DISMISSED_KEY = 'puli_kutty_bubble_dismissed';

/**
 * Lightweight static SVG fallback shown while the 3D GLB loads,
 * when WebGL is unavailable, or when prefers-reduced-motion is enabled.
 */
function PuliKuttyStaticFallback() {
  return (
    <svg
      viewBox="0 0 180 220"
      className="h-full w-full drop-shadow-md"
      role="img"
      aria-label="Puli Kutty mascot"
    >
      <defs>
        <radialGradient id="podGrad" cx="38%" cy="32%" r="68%">
          <stop offset="0%" stopColor="#B86B3B" />
          <stop offset="55%" stopColor="#8D4B24" />
          <stop offset="100%" stopColor="#5D2D13" />
        </radialGradient>
        <linearGradient id="leafGrad" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#56A366" />
          <stop offset="100%" stopColor="#2F663B" />
        </linearGradient>
      </defs>

      {/* Soft ground shadow */}
      <ellipse cx="90" cy="204" rx="42" ry="8" fill="#3B1F16" opacity="0.16" />

      {/* Cute feet */}
      <ellipse cx="70" cy="194" rx="15" ry="9" fill="#693317" />
      <ellipse cx="108" cy="194" rx="15" ry="9" fill="#693317" />

      {/* Pointing left arm */}
      <path
        d="M52 120 C34 114, 24 106, 18 98"
        stroke="#8D4B24"
        strokeWidth="14"
        strokeLinecap="round"
        fill="none"
      />
      <circle cx="17" cy="97" r="9" fill="#A35B2E" />

      {/* Waving right arm */}
      <path
        d="M126 118 C142 104, 150 90, 154 78"
        stroke="#8D4B24"
        strokeWidth="14"
        strokeLinecap="round"
        fill="none"
      />
      <circle cx="155" cy="76" r="9" fill="#A35B2E" />

      {/* Plump curved tamarind pod body */}
      <path
        d="M78 44 C104 42, 128 60, 124 88 C132 110, 128 136, 118 152 C122 174, 102 192, 82 186 C60 182, 52 160, 58 140 C48 122, 50 96, 62 78 C58 58, 66 45, 78 44 Z"
        fill="url(#podGrad)"
      />

      {/* Leaf crown */}
      <path d="M80 46 Q74 28 68 20" stroke="#32663D" strokeWidth="4" fill="none" strokeLinecap="round" />
      <ellipse cx="58" cy="26" rx="13" ry="6" transform="rotate(-28 58 26)" fill="url(#leafGrad)" />
      <ellipse cx="88" cy="24" rx="12" ry="6" transform="rotate(26 88 24)" fill="url(#leafGrad)" />
      <ellipse cx="72" cy="16" rx="10" ry="5" transform="rotate(-8 72 16)" fill="url(#leafGrad)" />

      {/* Expressive eyes */}
      <ellipse cx="75" cy="100" rx="11" ry="13" fill="#FFFDF8" />
      <ellipse cx="105" cy="100" rx="11" ry="13" fill="#FFFDF8" />
      <circle cx="75" cy="101" r="6.5" fill="#21100A" />
      <circle cx="105" cy="101" r="6.5" fill="#21100A" />
      <circle cx="77.5" cy="98" r="2.2" fill="#FFFFFF" />
      <circle cx="107.5" cy="98" r="2.2" fill="#FFFFFF" />

      {/* Rosy cheeks */}
      <ellipse cx="62" cy="113" rx="6" ry="3.5" fill="#E27D60" opacity="0.65" />
      <ellipse cx="118" cy="113" rx="6" ry="3.5" fill="#E27D60" opacity="0.65" />

      {/* Friendly smile */}
      <path
        d="M78 117 Q90 127 102 117"
        stroke="#2B140C"
        strokeWidth="3.5"
        strokeLinecap="round"
        fill="none"
      />
    </svg>
  );
}

class WebGLErrorBoundary extends Component<
  { fallback: React.ReactNode; children: React.ReactNode },
  { hasError: boolean }
> {
  state = { hasError: false };
  static getDerivedStateFromError() {
    return { hasError: true };
  }
  render() {
    if (this.state.hasError) return this.props.fallback;
    return this.props.children;
  }
}

export function PuliKuttyMascot() {
  const [reducedMotion, setReducedMotion] = useState(() =>
    typeof window !== 'undefined'
      ? window.matchMedia('(prefers-reduced-motion: reduce)').matches
      : false,
  );
  const [shouldLoad3D, setShouldLoad3D] = useState(false);
  const [modelLoaded, setModelLoaded] = useState(false);
  const [webglFailed, setWebglFailed] = useState(false);

  const [bubbleDismissed, setBubbleDismissed] = useState(() => {
    try {
      return sessionStorage.getItem(BUBBLE_DISMISSED_KEY) === '1';
    } catch {
      return false;
    }
  });
  const [bubbleVisible, setBubbleVisible] = useState(false);

  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const onChange = (e: MediaQueryListEvent) => setReducedMotion(e.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  // Defer 3D chunk & GLB download slightly so Hero image & text paint first
  useEffect(() => {
    if (reducedMotion) return;
    const timer = window.setTimeout(() => setShouldLoad3D(true), 250);
    return () => window.clearTimeout(timer);
  }, [reducedMotion]);

  // Occasional Tamil speech bubble (appears briefly, then hides; respects dismissal)
  useEffect(() => {
    if (bubbleDismissed) {
      setBubbleVisible(false);
      return;
    }

    let hideTimer = 0;
    const initialTimer = window.setTimeout(() => {
      setBubbleVisible(true);
      hideTimer = window.setTimeout(() => setBubbleVisible(false), 7000);
    }, 1800);

    const interval = window.setInterval(() => {
      setBubbleVisible(true);
      window.clearTimeout(hideTimer);
      hideTimer = window.setTimeout(() => setBubbleVisible(false), 6500);
    }, 28000);

    return () => {
      window.clearTimeout(initialTimer);
      window.clearTimeout(hideTimer);
      window.clearInterval(interval);
    };
  }, [bubbleDismissed]);

  const handleDismissBubble = () => {
    setBubbleDismissed(true);
    setBubbleVisible(false);
    try {
      sessionStorage.setItem(BUBBLE_DISMISSED_KEY, '1');
    } catch {
      // ignore storage restrictions
    }
  };

  const handle3DError = useCallback(() => setWebglFailed(true), []);
  const handle3DLoaded = useCallback(() => setModelLoaded(true), []);

  const show3D = shouldLoad3D && !reducedMotion && !webglFailed;

  return (
    <div className="relative flex flex-col items-center select-none">
      {/* Dismissible occasional Tamil speech bubble */}
      {bubbleVisible && !bubbleDismissed && (
        <div
          role="status"
          className="relative mb-2 max-w-[220px] rounded-2xl border border-turmeric/45 bg-white px-3.5 py-2.5 pr-7 text-xs font-semibold leading-snug text-tamarind shadow-lg"
        >
          <span>விதை இல்லா புளி—சமையலுக்கு சூப்பர் சுவை!</span>
          <button
            type="button"
            onClick={handleDismissBubble}
            aria-label="Close Puli Kutty message"
            className="absolute right-1.5 top-1.5 rounded-full p-1 text-tamarind/50 hover:bg-sand hover:text-tamarind cursor-pointer"
          >
            <X className="h-3.5 w-3.5" />
          </button>
          <span
            aria-hidden="true"
            className="absolute -bottom-1.5 left-1/2 h-3 w-3 -translate-x-1/2 rotate-45 border-b border-r border-turmeric/45 bg-white"
          />
        </div>
      )}

      {/* Mascot Stage */}
      <div className="relative h-44 w-36 sm:h-52 sm:w-44">
        {(!show3D || !modelLoaded) && (
          <div className="absolute inset-0">
            <PuliKuttyStaticFallback />
          </div>
        )}

        {show3D && (
          <WebGLErrorBoundary fallback={null}>
            <Suspense fallback={null}>
              <div
                className={`absolute inset-0 transition-opacity duration-300 ${
                  modelLoaded ? 'opacity-100' : 'opacity-0'
                }`}
              >
                <PuliKuttyCanvas
                  reducedMotion={reducedMotion}
                  onError={handle3DError}
                  onLoaded={handle3DLoaded}
                />
              </div>
            </Suspense>
          </WebGLErrorBoundary>
        )}
      </div>

      <span className="mt-0.5 rounded-full border border-sand bg-white/90 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-tamarind/75 shadow-2xs">
        Puli Kutty
      </span>
    </div>
  );
}
