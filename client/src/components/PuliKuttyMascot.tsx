import { X } from 'lucide-react';
import React, { Component, Suspense, useCallback, useEffect, useState } from 'react';

const PuliKuttyCanvas = React.lazy(() => import('./PuliKuttyCanvas'));

const BUBBLE_DISMISSED_KEY = 'puli_kutty_bubble_dismissed';

const TAMIL_MESSAGES = [
  'விதை இல்லா புளி — சமையலுக்கு சூப்பர் சுவை!',
  'தர்மபுரி ஆர்கானிக் புளி — 100% நேச்சுரல்!',
  '250g, 500g, 1kg — இப்பவே ஆர்டர் பண்ணுங்க!',
  'ஹாய்! என்னைத் தொட்டா சுத்தி ஆடுவேன்!',
];

interface Waypoint {
  x: number;
  y: number;
  alignRight: boolean;
}

function getSafeWaypoints(): Waypoint[] {
  if (typeof window === 'undefined') {
    return [{ x: 16, y: 420, alignRight: false }];
  }
  const vw = window.innerWidth;
  const vh = window.innerHeight;
  const isMobile = vw < 640;
  const mascotW = isMobile ? 104 : 132;
  const mascotH = isMobile ? 128 : 156;
  const padX = isMobile ? 10 : 22;

  const leftX = padX;
  const rightX = Math.max(padX, vw - mascotW - padX);
  const topY = isMobile ? 84 : 96;
  const midY = Math.max(topY + 20, Math.round(vh * 0.44));
  const bottomLeftY = Math.max(topY + 40, vh - mascotH - 20);
  const bottomRightY = Math.max(topY + 40, vh - mascotH - 92); // clear of WhatsApp button

  return [
    { x: leftX, y: bottomLeftY, alignRight: false },
    { x: leftX, y: midY, alignRight: false },
    { x: rightX, y: midY, alignRight: true },
    { x: rightX, y: bottomRightY, alignRight: true },
    { x: rightX, y: topY, alignRight: true },
  ];
}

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
  const [isHidden, setIsHidden] = useState(false);

  const [waypointIndex, setWaypointIndex] = useState(0);
  const [waypoints, setWaypoints] = useState<Waypoint[]>(() => getSafeWaypoints());
  const [isMoving, setIsMoving] = useState(false);
  const [moveDirection, setMoveDirection] = useState<-1 | 0 | 1>(0);
  const [tapTrigger, setTapTrigger] = useState(0);
  const [messageIndex, setMessageIndex] = useState(0);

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

  useEffect(() => {
    const handleResize = () => setWaypoints(getSafeWaypoints());
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  // Defer 3D chunk & GLB download slightly so Hero image & text paint first
  useEffect(() => {
    if (reducedMotion) return;
    const timer = window.setTimeout(() => setShouldLoad3D(true), 250);
    return () => window.clearTimeout(timer);
  }, [reducedMotion]);

  const roamToNextSpot = useCallback(() => {
    setWaypoints((currentWaypoints) => {
      const nextIdx = (waypointIndex + 1 + Math.floor(Math.random() * (currentWaypoints.length - 1))) % currentWaypoints.length;
      const from = currentWaypoints[waypointIndex] ?? currentWaypoints[0];
      const to = currentWaypoints[nextIdx] ?? currentWaypoints[0];
      setMoveDirection(to.x < from.x ? -1 : to.x > from.x ? 1 : 0);
      setIsMoving(true);
      setWaypointIndex(nextIdx);
      return currentWaypoints;
    });
  }, [waypointIndex]);

  // Stop walking pose once the 2.4s glide finishes
  useEffect(() => {
    if (!isMoving) return;
    const stopTimer = window.setTimeout(() => {
      setIsMoving(false);
      setMoveDirection(0);
    }, 2350);
    return () => window.clearTimeout(stopTimer);
  }, [isMoving, waypointIndex]);

  // Roam automatically from place to place every 5.2 seconds
  useEffect(() => {
    if (reducedMotion || isHidden) return;
    const interval = window.setInterval(() => {
      roamToNextSpot();
    }, 5200);
    return () => window.clearInterval(interval);
  }, [reducedMotion, isHidden, roamToNextSpot]);

  // Occasional Tamil speech bubble
  useEffect(() => {
    if (bubbleDismissed || isHidden) {
      setBubbleVisible(false);
      return;
    }

    let hideTimer = 0;
    const initialTimer = window.setTimeout(() => {
      setBubbleVisible(true);
      hideTimer = window.setTimeout(() => setBubbleVisible(false), 5500);
    }, 1800);

    const interval = window.setInterval(() => {
      setMessageIndex((prev) => (prev + 1) % TAMIL_MESSAGES.length);
      setBubbleVisible(true);
      window.clearTimeout(hideTimer);
      hideTimer = window.setTimeout(() => setBubbleVisible(false), 5000);
    }, 22000);

    return () => {
      window.clearTimeout(initialTimer);
      window.clearTimeout(hideTimer);
      window.clearInterval(interval);
    };
  }, [bubbleDismissed, isHidden]);

  const handleTapMascot = () => {
    setTapTrigger((prev) => prev + 1);
    setMessageIndex((prev) => (prev + 1) % TAMIL_MESSAGES.length);
    setBubbleDismissed(false);
    setBubbleVisible(true);
    roamToNextSpot();
  };

  const handleDismissBubble = (e: React.MouseEvent) => {
    e.stopPropagation();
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

  if (isHidden) {
    return (
      <button
        type="button"
        onClick={() => setIsHidden(false)}
        className="fixed bottom-5 left-4 z-30 rounded-full border border-sand bg-white/95 px-3 py-2 text-xs font-bold text-tamarind shadow-lg backdrop-blur hover:bg-cream cursor-pointer"
      >
        Show Puli Kutty
      </button>
    );
  }

  const show3D = shouldLoad3D && !reducedMotion && !webglFailed;
  const activePos = waypoints[waypointIndex] ?? waypoints[0];

  return (
    <div
      style={{
        transform: `translate3d(${activePos.x}px, ${activePos.y}px, 0)`,
        transition: reducedMotion
          ? 'none'
          : 'transform 2.4s cubic-bezier(0.34, 1.22, 0.64, 1)',
      }}
      className="pointer-events-none fixed left-0 top-0 z-30 flex flex-col items-center select-none will-change-transform"
    >
      {/* Dismissible Tamil speech bubble */}
      {bubbleVisible && !bubbleDismissed && (
        <div
          role="status"
          className={`pointer-events-auto relative mb-1.5 w-[180px] sm:w-[210px] rounded-2xl border border-turmeric/50 bg-white/95 px-3 py-2 pr-6 text-[11px] sm:text-xs font-semibold leading-snug text-tamarind shadow-lg backdrop-blur ${
            activePos.alignRight ? 'self-end' : 'self-start'
          }`}
        >
          <span>{TAMIL_MESSAGES[messageIndex]}</span>
          <button
            type="button"
            onClick={handleDismissBubble}
            aria-label="Close Puli Kutty message"
            className="absolute right-1 top-1 rounded-full p-1 text-tamarind/50 hover:bg-sand hover:text-tamarind cursor-pointer"
          >
            <X className="h-3 w-3" />
          </button>
        </div>
      )}

      {/* Interactive 3D Mascot Stage */}
      <div
        role="button"
        tabIndex={0}
        onClick={handleTapMascot}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') handleTapMascot();
        }}
        aria-label="Tap Puli Kutty to jump and move"
        className="pointer-events-auto relative h-28 w-24 sm:h-36 sm:w-28 cursor-pointer touch-manipulation active:scale-95 transition-transform"
      >
        {/* Soft ground shadow */}
        <div
          className={`pointer-events-none absolute bottom-1 left-1/2 h-2.5 w-14 -translate-x-1/2 rounded-full bg-tamarind/20 blur-[3px] transition-transform duration-300 ${
            isMoving ? 'scale-75 opacity-60' : 'scale-100 opacity-90'
          }`}
        />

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
                  isMoving={isMoving}
                  moveDirection={moveDirection}
                  tapTrigger={tapTrigger}
                  onError={handle3DError}
                  onLoaded={handle3DLoaded}
                />
              </div>
            </Suspense>
          </WebGLErrorBoundary>
        )}
      </div>

      <div className="pointer-events-auto mt-0.5 flex items-center gap-1 rounded-full border border-sand bg-white/95 px-2 py-0.5 shadow-sm backdrop-blur">
        <button
          type="button"
          onClick={handleTapMascot}
          className="text-[9px] sm:text-[10px] font-bold uppercase tracking-wider text-tamarind/80 cursor-pointer"
        >
          {isMoving ? 'Hopping...' : 'Puli Kutty • Tap'}
        </button>
        <button
          type="button"
          onClick={() => setIsHidden(true)}
          aria-label="Hide Puli Kutty"
          className="rounded-full p-0.5 text-tamarind/40 hover:text-tamarind cursor-pointer"
        >
          <X className="h-2.5 w-2.5" />
        </button>
      </div>
    </div>
  );
}
