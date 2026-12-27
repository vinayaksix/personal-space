import { useEffect, useMemo, useRef, useState } from 'react';
import gsap from 'gsap';
import confetti from 'canvas-confetti';
import {
  Camera,
  Maximize2,
  Minimize2,
  Sparkles,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { ASSETS, getCollagePhotos } from '../config/assets';
import { useAudio } from '../context/AudioContext';

interface BirthdayGateProps {
  onEnterAdventure: () => void;
}

interface PolaroidPlacement {
  desktopClass: string;
  rotate: number;
  scatterX: number;
  scatterY: number;
  caption: string;
}

const POLAROID_PLACEMENTS: readonly PolaroidPlacement[] = [
  {
    desktopClass: 'lg:top-[6%] lg:left-[5%]',
    rotate: -9,
    scatterX: -380,
    scatterY: -240,
    caption: '01 · Golden Hour',
  },
  {
    desktopClass: 'lg:top-[6%] lg:right-[5%]',
    rotate: 8,
    scatterX: 380,
    scatterY: -220,
    caption: '02 · Starlight Smile',
  },
  {
    desktopClass: 'lg:top-[38%] lg:left-[2.5%]',
    rotate: 6,
    scatterX: -430,
    scatterY: 30,
    caption: '03 · Warm Memories',
  },
  {
    desktopClass: 'lg:top-[38%] lg:right-[2.5%]',
    rotate: -7,
    scatterX: 430,
    scatterY: 40,
    caption: '04 · Candid Joy',
  },
  {
    desktopClass: 'lg:bottom-[6%] lg:left-[7%]',
    rotate: -5,
    scatterX: -340,
    scatterY: 260,
    caption: '05 · Keepsake Frame',
  },
  {
    desktopClass: 'lg:bottom-[6%] lg:right-[7%]',
    rotate: 9,
    scatterX: 340,
    scatterY: 260,
    caption: '06 · Main Character Energy',
  },
];

const TUNNEL_PARTICLES = Array.from({ length: 12 }, (_, idx) => ({
  id: idx,
  angle: (Math.PI * 2 * idx) / 12,
  distance: 280 + (idx % 3) * 110,
  color: idx % 3 === 0 ? '#93c5fd' : idx % 3 === 1 ? '#f49cbb' : '#a7f3d0',
}));

export function BirthdayGate({ onEnterAdventure }: BirthdayGateProps) {
  const { startBirthdayParty, enterWithoutSound } = useAudio();
  const stageRef = useRef<HTMLDivElement>(null);
  const centerCardRef = useRef<HTMLDivElement>(null);
  const polaroidRefs = useRef<(HTMLDivElement | null)[]>([]);
  const tunnelRingRef = useRef<HTMLDivElement>(null);
  const particleRefs = useRef<(HTMLSpanElement | null)[]>([]);
  const [isEntering, setIsEntering] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);

  const collagePhotos = useMemo(() => getCollagePhotos(), []);

  useEffect(() => {
    const syncFullscreen = () => {
      setIsFullscreen(Boolean(document.fullscreenElement));
    };
    document.addEventListener('fullscreenchange', syncFullscreen);
    return () => document.removeEventListener('fullscreenchange', syncFullscreen);
  }, []);

  useEffect(() => {
    const reducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    const ctx = gsap.context(() => {
      if (reducedMotion) return;

      if (centerCardRef.current) {
        gsap.fromTo(
          centerCardRef.current,
          { y: 24, scale: 0.94, opacity: 0 },
          { y: 0, scale: 1, opacity: 1, duration: 0.78, ease: 'power3.out', force3D: true }
        );
        const gateBeats = centerCardRef.current.querySelectorAll('[data-gate-beat]');
        if (gateBeats.length > 0) {
          gsap.fromTo(
            gateBeats,
            { y: 14, opacity: 0 },
            { y: 0, opacity: 1, duration: 0.45, delay: 0.16, stagger: 0.08, ease: 'power3.out', force3D: true }
          );
        }
      }

      polaroidRefs.current.forEach((card, index) => {
        if (!card) return;
        const placement = POLAROID_PLACEMENTS[index];
        gsap.fromTo(
          card,
          { scale: 0.72, opacity: 0, y: 36, rotation: placement.rotate * 1.6 },
          {
            scale: 1,
            opacity: 1,
            y: 0,
            rotation: placement.rotate,
            duration: 0.8,
            delay: 0.1 + index * 0.07,
            ease: 'back.out(1.4)',
            onComplete: () => {
              gsap.to(card, {
                y: index % 2 === 0 ? -10 : 10,
                rotation: placement.rotate + (index % 2 === 0 ? 2.5 : -2.5),
                duration: 2.8 + index * 0.3,
                repeat: -1,
                yoyo: true,
                ease: 'sine.inOut',
              });
            },
          }
        );
      });
    }, stageRef);

    return () => ctx.revert();
  }, []);

  const handleToggleFullscreen = async () => {
    try {
      if (!document.fullscreenElement) {
        await document.documentElement.requestFullscreen();
      } else {
        await document.exitFullscreen();
      }
    } catch {
      // Ignore fullscreen permission errors inside restricted sandboxes/iframes
    }
  };

  const handleStartAdventure = (withSound: boolean) => {
    if (isEntering) return;
    setIsEntering(true);

    if (withSound) {
      void startBirthdayParty();
    } else {
      enterWithoutSound();
    }

    const reducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (reducedMotion) {
      onEnterAdventure();
      return;
    }

    confetti({
      particleCount: 75,
      spread: 90,
      startVelocity: 34,
      ticks: 165,
      origin: { x: 0.5, y: 0.52 },
      colors: ['#93c5fd', '#818cf8', '#f49cbb', '#fbcfe8', '#a7f3d0', '#fffaf5'],
      disableForReducedMotion: true,
      zIndex: 9990,
    });

    const tl = gsap.timeline({
      onComplete: () => {
        onEnterAdventure();
      },
    });

    if (tunnelRingRef.current) {
      tl.fromTo(
        tunnelRingRef.current,
        { scale: 0.3, opacity: 0.78 },
        { scale: 4.5, opacity: 0, duration: 0.9, ease: 'power2.in' },
        0
      );
    }

    particleRefs.current.forEach((node, idx) => {
      if (!node) return;
      const spec = TUNNEL_PARTICLES[idx];
      tl.fromTo(
        node,
        { x: 0, y: 0, scale: 0.4, opacity: 0.95 },
        {
          x: Math.cos(spec.angle) * spec.distance,
          y: Math.sin(spec.angle) * spec.distance,
          scale: 2.4,
          opacity: 0,
          duration: 0.82,
          ease: 'power3.in',
        },
        0.04
      );
    });

    polaroidRefs.current.forEach((card, idx) => {
      if (!card) return;
      const placement = POLAROID_PLACEMENTS[idx];
      gsap.killTweensOf(card);
      tl.to(
        card,
        {
          x: placement.scatterX,
          y: placement.scatterY,
          scale: 2.15,
          rotation: placement.rotate * 3.2,
          opacity: 0,
          duration: 0.82,
          ease: 'power3.in',
        },
        0.04 * (idx % 3)
      );
    });

    if (centerCardRef.current) {
      tl.to(
        centerCardRef.current,
        {
          scale: 1.12,
          opacity: 0,
          filter: 'blur(8px)',
          duration: 0.72,
          ease: 'power2.inOut',
        },
        0.16
      );
    }
  };

  return (
    <section
      ref={stageRef}
      aria-label="Birthday Gate"
      className="relative z-20 flex min-h-dvh w-full flex-col items-center justify-center overflow-hidden px-4 py-12 sm:px-6"
    >
      {/* Photo Tunnel Radial Ring + Particle Scatter on Start */}
      <div
        ref={tunnelRingRef}
        aria-hidden="true"
        className="pointer-events-none fixed top-1/2 left-1/2 z-20 h-44 w-44 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 opacity-0"
        style={{
          borderColor: '#fbcfe8',
          boxShadow: '0 0 36px rgba(244, 156, 187, 0.35), inset 0 0 28px rgba(219, 234, 254, 0.45)',
        }}
      />

      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-20 flex items-center justify-center overflow-hidden"
      >
        {TUNNEL_PARTICLES.map((p, idx) => (
          <span
            key={p.id}
            ref={(el) => {
              particleRefs.current[idx] = el;
            }}
            className="absolute text-lg opacity-0"
            style={{ color: p.color }}
          >
            {idx % 2 === 0 ? '✦' : '✨'}
          </span>
        ))}
      </div>

      {/* Mobile & Tablet Top Polaroid Strip */}
      <div className="mb-6 grid w-full max-w-md grid-cols-3 gap-3 lg:hidden">
        {collagePhotos.slice(0, 3).map((photo, idx) => (
          <div
            key={`mobile-top-${photo.id}`}
            className="polaroid-frame rounded-sm p-1.5 pb-3"
            style={{ transform: `rotate(${POLAROID_PLACEMENTS[idx].rotate * 0.6}deg)` }}
          >
            <div className="pastel-media-frame aspect-square w-full rounded-[2px]">
              <img
                src={photo.src}
                alt={photo.title}
                width={140}
                height={140}
                loading="lazy"
                decoding="async"
                onError={(e) => {
                  if (e.currentTarget.src !== ASSETS.photos[0].src) {
                    e.currentTarget.src = ASSETS.photos[0].src;
                  }
                }}
                className="pastel-media-img h-full w-full object-cover"
              />
            </div>
          </div>
        ))}
      </div>

      {/* Desktop Floating Perimeter Polaroid Collage (6 photos) */}
      <div className="pointer-events-none fixed inset-0 hidden lg:block">
        {collagePhotos.map((photo, idx) => {
          const placement = POLAROID_PLACEMENTS[idx];
          return (
            <div
              key={photo.id}
              ref={(el) => {
                polaroidRefs.current[idx] = el;
              }}
              className={`polaroid-frame absolute w-36 rounded-sm p-2 pb-4 ${placement.desktopClass}`}
            >
              <div className="pastel-media-frame h-28 w-full rounded-[2px]">
                <img
                  src={photo.src}
                  alt={photo.title}
                  width={128}
                  height={112}
                  loading="lazy"
                  decoding="async"
                  onError={(e) => {
                    if (e.currentTarget.src !== ASSETS.photos[0].src) {
                      e.currentTarget.src = ASSETS.photos[0].src;
                    }
                  }}
                  className="pastel-media-img h-full w-full object-cover"
                />
              </div>
              <p className="font-display mt-2 text-center text-sm font-semibold italic text-[#2b211c]">
                {placement.caption}
              </p>
            </div>
          );
        })}
      </div>

      {/* Center Editorial Gate Card */}
      <div
        ref={centerCardRef}
        className="glass-card relative z-30 w-full max-w-xl rounded-[2.25rem] p-7 text-center sm:p-11"
      >
        <div
          data-gate-beat
          className="glass-pill mx-auto inline-flex items-center gap-2 rounded-full px-4 py-1.5 text-[11px] font-semibold tracking-[0.2em] uppercase"
          style={{ color: 'var(--text-primary)' }}
        >
          <Camera className="h-3.5 w-3.5" style={{ color: 'var(--accent-pink-text)' }} />
          <span>Dec 8, 2006 · Birthday Gate</span>
        </div>

        <h1 data-gate-beat className="font-display mt-6 text-4xl leading-[1.15] font-semibold tracking-tight sm:text-5xl md:text-[3.4rem]">
          <span
            className="block text-2xl font-medium sm:text-3xl"
            style={{ color: 'var(--text-primary)' }}
          >
            สุขสันต์วันเกิด
          </span>
          <span className="editorial-gradient-title mt-1 block">
            Happy Birthday Sudiksha
          </span>
        </h1>

        <p
          data-gate-beat
          className="mx-auto mt-4 max-w-md text-sm leading-relaxed sm:text-base"
          style={{ color: 'var(--text-secondary)' }}
        >
          Move across the pastel canvas to scatter Polaroid memories, then step
          inside your birthday story and private personal space.
        </p>

        {/* Action Buttons: Start with sound, Continue without sound, Fullscreen */}
        <div data-gate-beat className="mt-8 flex flex-col items-center justify-center gap-3">
          <div className="flex flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              disabled={isEntering}
              onClick={() => handleStartAdventure(true)}
              data-cursor="interactive"
              className="pastel-cta interactive-pill group inline-flex items-center gap-2.5 rounded-full px-6 py-3.5 text-sm font-semibold transition-transform hover:scale-[1.03]"
            >
              <Volume2 className="h-4 w-4 text-[#fbf5ed]" />
              <span>{isEntering ? 'Opening Story…' : 'Start with sound'}</span>
              <Sparkles className="h-4 w-4 text-[#fbf5ed] transition-transform duration-300 group-hover:rotate-12" />
            </button>

            <button
              type="button"
              disabled={isEntering}
              onClick={() => handleStartAdventure(false)}
              data-cursor="interactive"
              className="glass-pill interactive-pill inline-flex items-center gap-2 rounded-full px-5 py-3.5 text-xs font-semibold hover:border-[#d4a96a] sm:text-sm"
              style={{ color: 'var(--text-primary)' }}
            >
              <VolumeX className="h-4 w-4" style={{ color: 'var(--accent-blue-text)' }} />
              <span>Continue without sound</span>
            </button>
          </div>

          <button
            type="button"
            onClick={() => void handleToggleFullscreen()}
            data-cursor="interactive"
            className="glass-pill interactive-pill inline-flex items-center gap-1.5 rounded-full px-4 py-1.5 text-xs font-medium hover:border-[#d4a96a]"
            style={{ color: 'var(--text-secondary)' }}
          >
            {isFullscreen ? (
              <Minimize2 className="h-3.5 w-3.5" />
            ) : (
              <Maximize2 className="h-3.5 w-3.5" />
            )}
            <span>{isFullscreen ? 'Exit Fullscreen' : 'Fullscreen'}</span>
          </button>
        </div>
      </div>

      {/* Mobile & Tablet Bottom Polaroid Strip */}
      <div className="mt-6 grid w-full max-w-md grid-cols-3 gap-3 lg:hidden">
        {collagePhotos.slice(3, 6).map((photo, idx) => (
          <div
            key={`mobile-bot-${photo.id}`}
            className="polaroid-frame rounded-sm p-1.5 pb-3"
            style={{ transform: `rotate(${POLAROID_PLACEMENTS[idx + 3].rotate * 0.6}deg)` }}
          >
            <div className="pastel-media-frame aspect-square w-full rounded-[2px]">
              <img
                src={photo.src}
                alt={photo.title}
                width={140}
                height={140}
                loading="lazy"
                decoding="async"
                onError={(e) => {
                  if (e.currentTarget.src !== ASSETS.photos[0].src) {
                    e.currentTarget.src = ASSETS.photos[0].src;
                  }
                }}
                className="pastel-media-img h-full w-full object-cover"
              />
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
