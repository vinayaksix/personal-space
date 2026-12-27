import { useCallback, useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import confetti from 'canvas-confetti';
import { Sparkles } from 'lucide-react';

gsap.registerPlugin(ScrollTrigger);

export interface HugKissBurstProps {
  trigger?: number;
  autoPlay?: boolean;
  interactive?: boolean;
  variant?: 'hero' | 'compact';
  caption?: string;
  onBurst?: () => void;
  className?: string;
}

interface SparkleSpec {
  id: number;
  angle: number;
  distance: number;
  tone: 'blue' | 'pink';
  size: number;
}

const SPARKLES: readonly SparkleSpec[] = Array.from({ length: 14 }, (_, index) => ({
  id: index,
  angle: (Math.PI * 2 * index) / 14,
  distance: index % 2 === 0 ? 96 : 68,
  tone: index % 2 === 0 ? 'blue' : 'pink',
  size: index % 3 === 0 ? 22 : 16,
}));

export function HugKissBurst({
  trigger = 0,
  autoPlay = true,
  interactive = true,
  variant = 'hero',
  caption = 'Tap anywhere here for birthday confetti & chaos',
  onBurst,
  className = '',
}: HugKissBurstProps) {
  const stageRef = useRef<HTMLDivElement>(null);
  const hugRef = useRef<HTMLSpanElement>(null);
  const kissRef = useRef<HTMLSpanElement>(null);
  const ringRef = useRef<HTMLSpanElement>(null);
  const sparkleRefs = useRef<(HTMLSpanElement | null)[]>([]);
  const timelineRef = useRef<gsap.core.Timeline | null>(null);
  const idleTweenRef = useRef<gsap.core.Tween | null>(null);
  const onBurstRef = useRef(onBurst);
  const [burstCount, setBurstCount] = useState(0);

  onBurstRef.current = onBurst;

  const fireConfettiFromStage = useCallback(() => {
    const el = stageRef.current;
    if (!el || typeof window === 'undefined') return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    const rect = el.getBoundingClientRect();
    if (rect.width === 0 || rect.height === 0) return;

    const originX = Math.min(0.95, Math.max(0.05, (rect.left + rect.width / 2) / window.innerWidth));
    const originY = Math.min(0.95, Math.max(0.05, (rect.top + rect.height / 2) / window.innerHeight));

    confetti({
      particleCount: variant === 'hero' ? 60 : 36,
      spread: variant === 'hero' ? 76 : 60,
      startVelocity: variant === 'hero' ? 30 : 22,
      ticks: 150,
      origin: { x: originX, y: originY },
      colors: ['#93c5fd', '#818cf8', '#f49cbb', '#fbcfe8', '#a7f3d0', '#fffaf5'],
      disableForReducedMotion: true,
      zIndex: 9990,
    });
  }, [variant]);

  const playBurst = useCallback(
    (withConfetti: boolean) => {
      const hug = hugRef.current;
      const kiss = kissRef.current;
      const ring = ringRef.current;
      if (!hug || !kiss || !ring) return;

      const reducedMotion =
        typeof window !== 'undefined' &&
        window.matchMedia('(prefers-reduced-motion: reduce)').matches;

      timelineRef.current?.kill();
      idleTweenRef.current?.kill();

      if (reducedMotion) {
        gsap.set(hug, { x: -20, y: 0, scale: 1, rotation: 0, opacity: 1 });
        gsap.set(kiss, { x: 20, y: 0, scale: 1, rotation: 0, opacity: 1 });
        gsap.set(ring, { opacity: 0 });
        setBurstCount((c) => c + 1);
        onBurstRef.current?.();
        return;
      }

      const startOffset = variant === 'hero' ? 132 : 84;
      const meetOffset = variant === 'hero' ? 20 : 15;
      const distanceScale = variant === 'hero' ? 1 : 0.72;

      const tl = gsap.timeline();
      timelineRef.current = tl;

      tl.set(hug, {
        x: -startOffset,
        y: 0,
        scale: 0.55,
        rotation: -20,
        opacity: 0,
      });
      tl.set(kiss, {
        x: startOffset,
        y: 0,
        scale: 0.55,
        rotation: 20,
        opacity: 0,
      });
      tl.set(ring, {
        scale: 0.25,
        opacity: 0,
      });
      sparkleRefs.current.forEach((node) => {
        if (node) {
          gsap.set(node, { x: 0, y: 0, scale: 0.2, opacity: 0, rotation: 0 });
        }
      });

      tl.to(
        hug,
        {
          x: -meetOffset - 12,
          scale: 1.08,
          rotation: -4,
          opacity: 1,
          duration: 0.48,
          ease: 'power3.out',
        },
        0
      );
      tl.to(
        kiss,
        {
          x: meetOffset + 12,
          scale: 1.08,
          rotation: 4,
          opacity: 1,
          duration: 0.48,
          ease: 'power3.out',
        },
        0
      );

      tl.to(
        hug,
        {
          x: -10,
          scale: 1.24,
          rotation: 8,
          duration: 0.2,
          ease: 'back.in(1.8)',
        },
        0.48
      );
      tl.to(
        kiss,
        {
          x: 10,
          scale: 1.24,
          rotation: -8,
          duration: 0.2,
          ease: 'back.in(1.8)',
        },
        0.48
      );

      tl.add(() => {
        if (withConfetti) {
          fireConfettiFromStage();
        }
        setBurstCount((c) => c + 1);
        onBurstRef.current?.();
      }, 0.68);

      tl.fromTo(
        ring,
        { scale: 0.25, opacity: 0.85 },
        { scale: variant === 'hero' ? 2.6 : 2.0, opacity: 0, duration: 0.65, ease: 'power2.out' },
        0.68
      );

      sparkleRefs.current.forEach((node, idx) => {
        if (!node) return;
        const spec = SPARKLES[idx];
        const targetX = Math.cos(spec.angle) * spec.distance * distanceScale;
        const targetY = Math.sin(spec.angle) * spec.distance * distanceScale;
        tl.fromTo(
          node,
          { x: 0, y: 0, scale: 0.3, opacity: 1, rotation: -30 },
          {
            x: targetX,
            y: targetY,
            scale: 1.1,
            opacity: 0,
            rotation: idx % 2 === 0 ? 110 : -110,
            duration: 0.78,
            ease: 'power3.out',
          },
          0.68
        );
      });

      tl.to(
        hug,
        {
          x: -meetOffset,
          scale: 1,
          rotation: -4,
          duration: 0.55,
          ease: 'elastic.out(1, 0.55)',
        },
        0.7
      );
      tl.to(
        kiss,
        {
          x: meetOffset,
          scale: 1,
          rotation: 4,
          duration: 0.55,
          ease: 'elastic.out(1, 0.55)',
          onComplete: () => {
            idleTweenRef.current = gsap.to([hug, kiss], {
              y: -5,
              duration: 1.8,
              repeat: -1,
              yoyo: true,
              ease: 'sine.inOut',
              stagger: 0.25,
            });
          },
        },
        0.7
      );
    },
    [fireConfettiFromStage, variant]
  );

  useEffect(() => {
    if (!autoPlay) return;
    const el = stageRef.current;
    if (!el) return;

    const ctx = gsap.context(() => {
      ScrollTrigger.create({
        trigger: el,
        start: 'top 88%',
        once: true,
        onEnter: () => {
          playBurst(true);
        },
      });
    }, stageRef);

    return () => {
      ctx.revert();
      timelineRef.current?.kill();
      idleTweenRef.current?.kill();
    };
  }, [autoPlay, playBurst]);

  useEffect(() => {
    if (trigger > 0) {
      playBurst(true);
    }
  }, [trigger, playBurst]);

  const isHero = variant === 'hero';

  return (
    <div className={`flex flex-col items-center gap-3 ${className}`}>
      <div
        ref={stageRef}
        role={interactive ? 'button' : undefined}
        tabIndex={interactive ? 0 : undefined}
        data-cursor={interactive ? 'interactive' : undefined}
        aria-label={interactive ? 'Replay birthday confetti burst' : 'Birthday celebration'}
        onClick={interactive ? () => playBurst(true) : undefined}
        onKeyDown={
          interactive
            ? (e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  playBurst(true);
                }
              }
            : undefined
        }
        className={`relative flex items-center justify-center overflow-visible rounded-3xl select-none ${
          interactive ? 'cursor-pointer transition-transform duration-200 hover:scale-[1.02] active:scale-[0.98]' : ''
        } ${isHero ? 'h-36 w-full max-w-md px-6' : 'h-28 w-full px-4'}`}
        style={{
          background:
            'linear-gradient(135deg, rgba(30, 58, 138, 0.55) 0%, rgba(46, 16, 101, 0.58) 50%, rgba(190, 24, 93, 0.42) 100%)',
          border: '1px solid rgba(251, 191, 36, 0.36)',
          boxShadow:
            'inset 0 1px 0 rgba(251, 191, 36, 0.16), 0 16px 36px -14px rgba(5, 6, 18, 0.72)',
        }}
      >
        {/* Center pastel shockwave ring */}
        <span
          ref={ringRef}
          aria-hidden="true"
          className="pointer-events-none absolute h-20 w-20 rounded-full opacity-0"
          style={{
            border: '1.5px solid rgba(244, 156, 187, 0.72)',
            boxShadow:
              '0 0 16px rgba(147, 197, 253, 0.35), inset 0 0 14px rgba(252, 231, 243, 0.45)',
          }}
        />

        {/* Radiating soft blue-pink sparkles (✨) */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 flex items-center justify-center"
        >
          {SPARKLES.map((sparkle, index) => (
            <span
              key={sparkle.id}
              ref={(el) => {
                sparkleRefs.current[index] = el;
              }}
              className="absolute opacity-0"
              style={{
                fontSize: `${isHero ? sparkle.size : Math.round(sparkle.size * 0.82)}px`,
                filter:
                  sparkle.tone === 'blue'
                    ? 'drop-shadow(0 2px 6px rgba(147, 197, 253, 0.65))'
                    : 'drop-shadow(0 2px 6px rgba(244, 156, 187, 0.65))',
              }}
            >
              ✨
            </span>
          ))}
        </div>

        {/* 🤗 Soft Powder Blue Aura */}
        <span
          ref={hugRef}
          aria-hidden="true"
          className={`relative z-10 inline-flex items-center justify-center rounded-full ${
            isHero ? 'h-20 w-20 text-5xl sm:text-6xl' : 'h-14 w-14 text-4xl'
          }`}
          style={{
            background:
              'radial-gradient(circle, rgba(147, 197, 253, 0.52) 0%, rgba(219, 234, 254, 0.24) 64%, transparent 76%)',
            filter: 'drop-shadow(0 4px 10px rgba(129, 140, 248, 0.32))',
          }}
        >
          🥳
        </span>

        {/* 🎉 Vintage Rose Aura */}
        <span
          ref={kissRef}
          aria-hidden="true"
          className={`relative z-10 inline-flex items-center justify-center rounded-full ${
            isHero ? 'h-20 w-20 text-5xl sm:text-6xl' : 'h-14 w-14 text-4xl'
          }`}
          style={{
            background:
              'radial-gradient(circle, rgba(244, 156, 187, 0.52) 0%, rgba(252, 231, 243, 0.24) 64%, transparent 76%)',
            filter: 'drop-shadow(0 4px 10px rgba(244, 156, 187, 0.36))',
          }}
        >
          🎉
        </span>
      </div>

      {interactive && (
        <div className="flex flex-wrap items-center justify-center gap-2.5 text-xs" style={{ color: 'var(--text-secondary)' }}>
          <span>{caption}</span>
          <button
            type="button"
            onClick={() => playBurst(true)}
            data-cursor="interactive"
            className="glass-pill interactive-pill inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold hover:border-[#fbcfe8]"
            style={{ color: 'var(--text-primary)' }}
          >
            <Sparkles className="h-3.5 w-3.5" style={{ color: 'var(--accent-pink-text)' }} />
            <span>Send Birthday Sparkle</span>
            {burstCount > 0 && (
              <span
                className="rounded-full px-1.5 py-0.5 text-[10px] font-bold"
                style={{
                  backgroundColor: 'var(--badge-rose-bg)',
                  color: 'var(--badge-rose-text)',
                }}
              >
                ×{burstCount}
              </span>
            )}
          </button>
        </div>
      )}
    </div>
  );
}
