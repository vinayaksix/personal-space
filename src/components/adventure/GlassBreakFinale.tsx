import { useEffect, useRef } from 'react';
import gsap from 'gsap';
import confetti from 'canvas-confetti';
import { playGlassBreakAndSlideSound } from '../../utils/glassSound';

interface GlassBreakFinaleProps {
  active: boolean;
  foregroundSnapshotUrl?: string | null;
  muted?: boolean;
  volume?: number;
  onRevealNext: () => void;
  onComplete: () => void;
}

interface ShardSpec {
  id: number;
  clip: string;
  origin: string;
  popX: number;
  popY: number;
  fallX: number;
  rot: number;
  popDelay: number;
  fallDelay: number;
  fallDuration: number;
  tone: 'indigo' | 'plum' | 'rose';
}

// 18 organic radial shards tessellating 100% of the viewport around impact center (50%, 50%):
// inner splinter triangles, mid-ring angular wedges, and uneven outer perimeter panes.
const SHARDS: readonly ShardSpec[] = [
  // Inner ring radiating directly from center impact (50%, 50%)
  {
    id: 0,
    clip: 'polygon(50% 50%, 29% 24%, 52% 18%)',
    origin: '44% 31%',
    popX: -12,
    popY: -22,
    fallX: -48,
    rot: -44,
    popDelay: 0.01,
    fallDelay: 0.14,
    fallDuration: 0.72,
    tone: 'indigo',
  },
  {
    id: 1,
    clip: 'polygon(50% 50%, 52% 18%, 78% 28%)',
    origin: '60% 32%',
    popX: 18,
    popY: -18,
    fallX: 62,
    rot: 38,
    popDelay: 0.015,
    fallDelay: 0.16,
    fallDuration: 0.76,
    tone: 'rose',
  },
  {
    id: 2,
    clip: 'polygon(50% 50%, 78% 28%, 82% 55%)',
    origin: '70% 44%',
    popX: 26,
    popY: -6,
    fallX: 84,
    rot: 48,
    popDelay: 0.02,
    fallDelay: 0.15,
    fallDuration: 0.7,
    tone: 'plum',
  },
  {
    id: 3,
    clip: 'polygon(50% 50%, 82% 55%, 74% 80%)',
    origin: '69% 62%',
    popX: 22,
    popY: 16,
    fallX: 74,
    rot: -36,
    popDelay: 0.01,
    fallDelay: 0.13,
    fallDuration: 0.68,
    tone: 'indigo',
  },
  {
    id: 4,
    clip: 'polygon(50% 50%, 74% 80%, 48% 82%)',
    origin: '57% 71%',
    popX: 10,
    popY: 24,
    fallX: 34,
    rot: 29,
    popDelay: 0.005,
    fallDelay: 0.12,
    fallDuration: 0.66,
    tone: 'rose',
  },
  {
    id: 5,
    clip: 'polygon(50% 50%, 48% 82%, 22% 74%)',
    origin: '40% 69%',
    popX: -14,
    popY: 22,
    fallX: -46,
    rot: -42,
    popDelay: 0.01,
    fallDelay: 0.13,
    fallDuration: 0.71,
    tone: 'plum',
  },
  {
    id: 6,
    clip: 'polygon(50% 50%, 22% 74%, 19% 44%)',
    origin: '30% 56%',
    popX: -24,
    popY: 8,
    fallX: -82,
    rot: -52,
    popDelay: 0.02,
    fallDelay: 0.15,
    fallDuration: 0.75,
    tone: 'indigo',
  },
  {
    id: 7,
    clip: 'polygon(50% 50%, 19% 44%, 29% 24%)',
    origin: '33% 39%',
    popX: -20,
    popY: -12,
    fallX: -66,
    rot: 34,
    popDelay: 0.015,
    fallDelay: 0.17,
    fallDuration: 0.79,
    tone: 'rose',
  },

  // Outer uneven glass panes & edge splinters matching exact inner seam loop
  {
    id: 8,
    clip: 'polygon(0% 0%, 46% 0%, 29% 24%)',
    origin: '25% 8%',
    popX: -14,
    popY: -16,
    fallX: -38,
    rot: -26,
    popDelay: 0.04,
    fallDelay: 0.22,
    fallDuration: 0.92,
    tone: 'plum',
  },
  {
    id: 9,
    clip: 'polygon(46% 0%, 52% 18%, 29% 24%)',
    origin: '42% 14%',
    popX: -4,
    popY: -20,
    fallX: -18,
    rot: 22,
    popDelay: 0.03,
    fallDelay: 0.19,
    fallDuration: 0.84,
    tone: 'indigo',
  },
  {
    id: 10,
    clip: 'polygon(46% 0%, 100% 0%, 78% 28%, 52% 18%)',
    origin: '69% 12%',
    popX: 16,
    popY: -16,
    fallX: 54,
    rot: 28,
    popDelay: 0.045,
    fallDelay: 0.24,
    fallDuration: 0.94,
    tone: 'indigo',
  },
  {
    id: 11,
    clip: 'polygon(100% 0%, 100% 52%, 82% 55%, 78% 28%)',
    origin: '90% 34%',
    popX: 22,
    popY: -8,
    fallX: 76,
    rot: -24,
    popDelay: 0.05,
    fallDelay: 0.23,
    fallDuration: 0.88,
    tone: 'rose',
  },
  {
    id: 12,
    clip: 'polygon(100% 52%, 100% 100%, 74% 80%, 82% 55%)',
    origin: '89% 72%',
    popX: 20,
    popY: 14,
    fallX: 68,
    rot: 32,
    popDelay: 0.035,
    fallDelay: 0.18,
    fallDuration: 0.78,
    tone: 'plum',
  },
  {
    id: 13,
    clip: 'polygon(100% 100%, 55% 100%, 48% 82%, 74% 80%)',
    origin: '69% 90%',
    popX: 12,
    popY: 18,
    fallX: 42,
    rot: -19,
    popDelay: 0.025,
    fallDelay: 0.15,
    fallDuration: 0.74,
    tone: 'indigo',
  },
  {
    id: 14,
    clip: 'polygon(55% 100%, 0% 100%, 48% 82%)',
    origin: '34% 94%',
    popX: -10,
    popY: 20,
    fallX: -28,
    rot: 21,
    popDelay: 0.025,
    fallDelay: 0.14,
    fallDuration: 0.72,
    tone: 'rose',
  },
  {
    id: 15,
    clip: 'polygon(0% 100%, 22% 74%, 48% 82%)',
    origin: '23% 85%',
    popX: -16,
    popY: 16,
    fallX: -52,
    rot: -31,
    popDelay: 0.03,
    fallDelay: 0.17,
    fallDuration: 0.77,
    tone: 'plum',
  },
  {
    id: 16,
    clip: 'polygon(0% 100%, 0% 48%, 19% 44%, 22% 74%)',
    origin: '10% 66%',
    popX: -20,
    popY: 10,
    fallX: -68,
    rot: -27,
    popDelay: 0.04,
    fallDelay: 0.2,
    fallDuration: 0.86,
    tone: 'indigo',
  },
  {
    id: 17,
    clip: 'polygon(0% 48%, 0% 0%, 29% 24%, 19% 44%)',
    origin: '12% 29%',
    popX: -18,
    popY: -12,
    fallX: -58,
    rot: 25,
    popDelay: 0.045,
    fallDelay: 0.25,
    fallDuration: 0.95,
    tone: 'rose',
  },
];

const SHARD_BACKGROUNDS: Record<ShardSpec['tone'], string> = {
  indigo: 'linear-gradient(135deg, rgba(207, 227, 255, 0.9), rgba(163, 202, 255, 0.85))',
  plum: 'linear-gradient(145deg, rgba(184, 232, 207, 0.9), rgba(226, 210, 250, 0.88))',
  rose: 'linear-gradient(125deg, rgba(252, 231, 243, 0.9), rgba(244, 156, 187, 0.82))',
};

export function GlassBreakFinale({
  active,
  foregroundSnapshotUrl = null,
  muted = false,
  volume = 0.55,
  onRevealNext,
  onComplete,
}: GlassBreakFinaleProps) {
  const overlayRef = useRef<HTMLDivElement>(null);
  const leftDoorRef = useRef<HTMLDivElement>(null);
  const rightDoorRef = useRef<HTMLDivElement>(null);
  const crackRef = useRef<SVGSVGElement>(null);
  const shardRefs = useRef<(HTMLDivElement | null)[]>([]);
  const onRevealRef = useRef(onRevealNext);
  const onCompleteRef = useRef(onComplete);
  onRevealRef.current = onRevealNext;
  onCompleteRef.current = onComplete;

  useEffect(() => {
    if (!active) return;

    playGlassBreakAndSlideSound({ muted, volume });

    // Reveal the destination screen cleanly behind the opaque frosted glass doors
    onRevealRef.current();

    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reducedMotion) {
      const timer = window.setTimeout(() => onCompleteRef.current(), 320);
      return () => window.clearTimeout(timer);
    }

    confetti({
      particleCount: 78,
      spread: 105,
      startVelocity: 40,
      ticks: 165,
      origin: { x: 0.5, y: 0.5 },
      colors: ['#1e3a8a', '#60a5fa', '#be185d', '#f472b6', '#fbbf24', '#faf7f2'],
      disableForReducedMotion: true,
      zIndex: 118,
    });

    const dropDistance = window.innerHeight + 280;

    const ctx = gsap.context(() => {
      const tl = gsap.timeline({
        onComplete: () => {
          onCompleteRef.current();
        },
      });

      if (leftDoorRef.current) {
        tl.fromTo(
          leftDoorRef.current,
          { xPercent: 0, opacity: 0.98, force3D: true },
          {
            xPercent: -108,
            opacity: 0.88,
            duration: 0.78,
            ease: 'power3.inOut',
            force3D: true,
          },
          0.16
        );
      }

      if (rightDoorRef.current) {
        tl.fromTo(
          rightDoorRef.current,
          { xPercent: 0, opacity: 0.98, force3D: true },
          {
            xPercent: 108,
            opacity: 0.88,
            duration: 0.78,
            ease: 'power3.inOut',
            force3D: true,
          },
          0.16
        );
      }

      if (crackRef.current) {
        tl.fromTo(
          crackRef.current,
          { opacity: 0.98, scale: 0.86, force3D: true },
          {
            opacity: 0,
            scale: 1.08,
            duration: 0.26,
            ease: 'power2.out',
            force3D: true,
          },
          0
        );
      }

      shardRefs.current.forEach((shard, idx) => {
        const spec = SHARDS[idx];
        if (!shard || !spec) return;

        // Beat 1: Subtle outward radial pop & varied tilt right from impact center
        tl.fromTo(
          shard,
          {
            x: 0,
            y: 0,
            rotation: 0,
            scale: 1,
            opacity: 0.96,
            force3D: true,
          },
          {
            x: spec.popX,
            y: spec.popY,
            rotation: spec.rot * 0.2,
            scale: 1.025,
            opacity: 0.94,
            duration: 0.14,
            ease: 'power2.out',
            force3D: true,
          },
          spec.popDelay
        );

        // Beat 2: Gravity drop downward at staggered velocities & uneven spin
        tl.to(
          shard,
          {
            x: spec.fallX,
            y: dropDistance,
            rotation: spec.rot,
            scale: 0.92,
            opacity: 0,
            duration: spec.fallDuration,
            ease: 'power2.in',
            force3D: true,
          },
          spec.fallDelay
        );
      });
    }, overlayRef);

    return () => ctx.revert();
  }, [active, muted, volume]);

  if (!active) return null;

  return (
    <div
      ref={overlayRef}
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-[120] isolate overflow-hidden"
    >
      {/* Twin Foreground Light-Pastel Island Glass Doors That Break & Slide Open to Reveal Home Page Underneath */}
      <div
        ref={leftDoorRef}
        className="absolute inset-y-0 left-0 w-1/2 border-r border-white/75 backdrop-blur-sm"
        style={{
          backgroundImage: foregroundSnapshotUrl
            ? `linear-gradient(135deg, rgba(255, 255, 255, 0.16), rgba(207, 227, 255, 0.22)), url(${foregroundSnapshotUrl})`
            : 'linear-gradient(135deg, rgba(207, 227, 255, 0.96) 0%, rgba(168, 224, 194, 0.94) 58%, rgba(252, 231, 243, 0.95) 100%)',
          backgroundSize: foregroundSnapshotUrl ? '200% 100%, 200% 100%' : undefined,
          backgroundPosition: foregroundSnapshotUrl ? 'left center, left center' : undefined,
          backgroundRepeat: 'no-repeat',
          boxShadow: 'inset -18px 0 36px rgba(255, 255, 255, 0.35)',
          willChange: 'transform, opacity',
        }}
      >
        <div
          className="absolute inset-0 opacity-35"
          style={{
            background:
              'linear-gradient(115deg, transparent 20%, rgba(255, 255, 255, 0.55) 38%, transparent 56%)',
          }}
        />
      </div>

      <div
        ref={rightDoorRef}
        className="absolute inset-y-0 right-0 w-1/2 border-l border-white/75 backdrop-blur-sm"
        style={{
          backgroundImage: foregroundSnapshotUrl
            ? `linear-gradient(225deg, rgba(255, 255, 255, 0.16), rgba(252, 231, 243, 0.22)), url(${foregroundSnapshotUrl})`
            : 'linear-gradient(225deg, rgba(207, 227, 255, 0.96) 0%, rgba(235, 226, 248, 0.94) 55%, rgba(252, 231, 243, 0.95) 100%)',
          backgroundSize: foregroundSnapshotUrl ? '200% 100%, 200% 100%' : undefined,
          backgroundPosition: foregroundSnapshotUrl ? 'right center, right center' : undefined,
          backgroundRepeat: 'no-repeat',
          boxShadow: 'inset 18px 0 36px rgba(255, 255, 255, 0.35)',
          willChange: 'transform, opacity',
        }}
      >
        <div
          className="absolute inset-0 opacity-35"
          style={{
            background:
              'linear-gradient(115deg, transparent 42%, rgba(255, 255, 255, 0.5) 60%, transparent 78%)',
          }}
        />
      </div>

      {SHARDS.map((shard, index) => (
        <div
          key={shard.id}
          ref={(el) => {
            shardRefs.current[index] = el;
          }}
          className="absolute inset-0 z-10"
          style={{
            clipPath: shard.clip,
            transformOrigin: shard.origin,
            backgroundImage: foregroundSnapshotUrl
              ? `linear-gradient(135deg, rgba(255, 255, 255, 0.18), rgba(236, 231, 255, 0.18)), url(${foregroundSnapshotUrl})`
              : SHARD_BACKGROUNDS[shard.tone],
            backgroundSize: foregroundSnapshotUrl ? '100% 100%, 100% 100%' : undefined,
            backgroundPosition: foregroundSnapshotUrl ? 'center center, center center' : undefined,
            backgroundRepeat: 'no-repeat',
            boxShadow: 'inset 0 0 0 1.5px rgba(255, 255, 255, 0.72)',
            willChange: 'transform, opacity',
          }}
        />
      ))}

      {/* Radiating fracture lines centered at impact point (50%, 50%) */}
      <svg
        ref={crackRef}
        viewBox="0 0 100 100"
        preserveAspectRatio="none"
        className="absolute inset-0 z-20 h-full w-full"
        style={{ willChange: 'transform, opacity' }}
      >
        <g
          stroke="rgba(255, 250, 245, 0.85)"
          strokeWidth="0.28"
          strokeLinecap="round"
          fill="none"
        >
          <path d="M50 50 L29 24 L0 0" />
          <path d="M50 50 L52 18 L46 0" />
          <path d="M50 50 L78 28 L100 0" />
          <path d="M50 50 L82 55 L100 52" />
          <path d="M50 50 L74 80 L100 100" />
          <path d="M50 50 L48 82 L55 100" />
          <path d="M50 50 L22 74 L0 100" />
          <path d="M50 50 L19 44 L0 48" />
          <path d="M29 24 L52 18 L78 28 L82 55 L74 80 L48 82 L22 74 L19 44 Z" />
        </g>
        <circle cx="50" cy="50" r="1.4" fill="#fbbf24" opacity="0.9" />
      </svg>
    </div>
  );
}
