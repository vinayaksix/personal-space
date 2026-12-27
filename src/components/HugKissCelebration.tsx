import { useEffect, useRef } from 'react';
import gsap from 'gsap';

export interface CelebrationEvent {
  id: number;
  category: 'song' | 'goal' | 'calendar' | 'note' | 'milestone' | 'secret';
  title: string;
  caption: string;
}

export interface HugKissCelebrationProps {
  event: CelebrationEvent | null;
  onDismiss: () => void;
}

/**
 * Lightweight, non-blocking top-corner 🤗 and 😘 celebration.
 * Appears in the top corners when triggered, gently meets near top-center, and fades out.
 */
export function HugKissCelebration({ event, onDismiss }: HugKissCelebrationProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const hugRef = useRef<HTMLSpanElement>(null);
  const kissRef = useRef<HTMLSpanElement>(null);
  const sparkleRef = useRef<HTMLSpanElement>(null);
  const onDismissRef = useRef(onDismiss);
  onDismissRef.current = onDismiss;

  useEffect(() => {
    if (!event) return;
    const hug = hugRef.current;
    const kiss = kissRef.current;
    const sparkle = sparkleRef.current;
    if (!hug || !kiss || !sparkle) return;

    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reducedMotion) {
      const t = window.setTimeout(() => onDismissRef.current(), 900);
      return () => window.clearTimeout(t);
    }

    const tl = gsap.timeline({
      onComplete: () => {
        onDismissRef.current();
      },
    });

    tl.set(hug, { x: -160, y: 0, opacity: 0, scale: 0.75, force3D: true });
    tl.set(kiss, { x: 160, y: 0, opacity: 0, scale: 0.75, force3D: true });
    tl.set(sparkle, { opacity: 0, scale: 0.4, force3D: true });

    // Glide in from top corners toward top-center
    tl.to(
      hug,
      { x: -18, opacity: 1, scale: 1.15, duration: 0.48, ease: 'power3.out', force3D: true },
      0
    );
    tl.to(
      kiss,
      { x: 18, opacity: 1, scale: 1.15, duration: 0.48, ease: 'power3.out', force3D: true },
      0
    );

    // Gentle meet & sparkle puff
    tl.to(
      sparkle,
      { opacity: 1, scale: 1.35, duration: 0.3, ease: 'back.out(1.6)', force3D: true },
      0.42
    );

    // Fade out cleanly
    tl.to(
      [hug, kiss, sparkle],
      { opacity: 0, y: -14, scale: 0.9, duration: 0.45, ease: 'power2.in', force3D: true },
      1.05
    );

    return () => {
      tl.kill();
    };
  }, [event]);

  if (!event) return null;

  return (
    <div
      ref={containerRef}
      aria-hidden="true"
      className="pointer-events-none fixed inset-x-0 top-5 z-50 flex items-center justify-center"
    >
      <div className="relative flex items-center justify-center">
        <span
          ref={hugRef}
          className="text-4xl drop-shadow-[0_4px_12px_rgba(30,58,138,0.6)] select-none"
        >
          🥳
        </span>
        <span
          ref={sparkleRef}
          className="absolute text-2xl select-none"
        >
          ✨
        </span>
        <span
          ref={kissRef}
          className="text-4xl drop-shadow-[0_4px_12px_rgba(244,114,182,0.65)] select-none"
        >
          🎉
        </span>
      </div>
    </div>
  );
}
