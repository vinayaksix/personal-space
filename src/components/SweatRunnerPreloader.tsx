import { useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { Headphones, Music2, Sparkles } from 'lucide-react';
import { ASSETS } from '../config/assets';

interface SweatRunnerPreloaderProps {
  onComplete: () => void;
}

type LoadingPhase = 'running' | 'putting-on' | 'vibing' | 'exiting';

function waitForImage(src: string): Promise<void> {
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => resolve();
    img.onerror = () => resolve();
    img.src = src;
  });
}

export function SweatRunnerPreloader({ onComplete }: SweatRunnerPreloaderProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const runnerWrapRef = useRef<HTMLDivElement>(null);
  const targetHeadphonesRef = useRef<HTMLDivElement>(null);
  const vibingStageRef = useRef<HTMLDivElement>(null);
  const vibingBodyRef = useRef<HTMLDivElement>(null);
  const vibingHeadRef = useRef<HTMLDivElement>(null);
  const putOnSparkleRef = useRef<HTMLDivElement>(null);
  const sweatRefs = useRef<(SVGSVGElement | null)[]>([]);
  const pulseRingRef = useRef<HTMLDivElement>(null);
  const noteRefs = useRef<(HTMLSpanElement | null)[]>([]);
  const eqBarRefs = useRef<(HTMLSpanElement | null)[]>([]);
  const onCompleteRef = useRef(onComplete);
  onCompleteRef.current = onComplete;

  const [progress, setProgress] = useState(0);
  const [phase, setPhase] = useState<LoadingPhase>('running');

  useEffect(() => {
    let cancelled = false;
    const reducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    const preloadUrls = [
      ASSETS.avatars.runningSweat.src,
      ASSETS.avatars.dancingHeadphones.src,
      ASSETS.avatars.womenWalking.src,
      ASSETS.avatars.menWalking.src,
      ASSETS.cities.sikandarabad.skySrc,
      ASSETS.cities.lakhnau.skySrc,
      ASSETS.cities.jaipur.skySrc,
      ASSETS.cities.kota.skySrc,
    ];

    let assetsLoaded = 0;
    let assetsReady = false;
    Promise.all(
      preloadUrls.map((src) =>
        waitForImage(src).then(() => {
          assetsLoaded += 1;
        })
      )
    ).then(() => {
      assetsReady = true;
    });

    const ctx = gsap.context(() => {
      const progressState = { value: 0 };
      let sprintTween: gsap.core.Tween | null = null;
      let sweatTl: gsap.core.Timeline | null = null;
      let finishTimeoutId: number | null = null;
      let vibeTimeoutId: number | null = null;

      if (!reducedMotion && runnerWrapRef.current) {
        sprintTween = gsap.to(runnerWrapRef.current, {
          y: -4.5,
          rotation: 2.8,
          duration: 0.23,
          repeat: -1,
          yoyo: true,
          ease: 'sine.inOut',
        });

        sweatTl = gsap.timeline({ repeat: -1 });
        sweatRefs.current.forEach((drop, idx) => {
          if (!drop) return;
          sweatTl
            ?.fromTo(
              drop,
              { x: 0, y: 0, scale: 0.35, opacity: 0 },
              {
                x: -8 - idx * 4,
                y: -9 - idx * 3,
                scale: 1,
                opacity: 0.9,
                duration: 0.34,
                ease: 'power2.out',
              },
              idx * 0.22
            )
            .to(
              drop,
              {
                x: -14 - idx * 5,
                y: -3,
                scale: 0.45,
                opacity: 0,
                duration: 0.28,
                ease: 'power1.in',
              },
              idx * 0.22 + 0.34
            );
        });
      }

      if (!reducedMotion && targetHeadphonesRef.current) {
        gsap.to(targetHeadphonesRef.current, {
          y: -4,
          duration: 0.85,
          repeat: -1,
          yoyo: true,
          ease: 'sine.inOut',
        });
      }

      const startExitToIsland = () => {
        if (cancelled) return;
        setPhase('exiting');
        if (containerRef.current && !reducedMotion) {
          gsap.to(containerRef.current, {
            opacity: 0,
            scale: 1.015,
            duration: 0.62,
            ease: 'power2.inOut',
            onComplete: () => {
              if (!cancelled) onCompleteRef.current();
            },
          });
        } else {
          onCompleteRef.current();
        }
      };

      const startMusicVibing = () => {
        if (cancelled) return;
        setPhase('vibing');

        if (!reducedMotion) {
          // Relaxed chill head-bob (gentle downward beat nod)
          if (vibingHeadRef.current) {
            gsap.to(vibingHeadRef.current, {
              y: 3.5,
              duration: 0.48,
              repeat: -1,
              yoyo: true,
              ease: 'sine.inOut',
            });
          }

          // Subtle calm shoulder & body sway (chilled groove, not full dance-floor motion)
          if (vibingBodyRef.current) {
            gsap.fromTo(
              vibingBodyRef.current,
              { rotation: -2.1, scale: 1 },
              {
                rotation: 2.1,
                scale: 1.018,
                duration: 0.96,
                repeat: -1,
                yoyo: true,
                ease: 'sine.inOut',
              }
            );
          }

          if (pulseRingRef.current) {
            gsap.fromTo(
              pulseRingRef.current,
              { scale: 0.9, opacity: 0.48 },
              {
                scale: 1.24,
                opacity: 0,
                duration: 1.25,
                repeat: -1,
                ease: 'sine.out',
              }
            );
          }

          noteRefs.current.forEach((note, idx) => {
            if (!note) return;
            gsap.fromTo(
              note,
              { y: 4, opacity: 0.15, scale: 0.85 },
              {
                y: -14 - idx * 3,
                opacity: 0.88,
                scale: 1,
                duration: 1.05,
                repeat: -1,
                yoyo: true,
                ease: 'sine.inOut',
                delay: idx * 0.3,
              }
            );
          });

          eqBarRefs.current.forEach((bar, idx) => {
            if (!bar) return;
            gsap.fromTo(
              bar,
              { scaleY: 0.38 },
              {
                scaleY: idx === 1 ? 1 : 0.85,
                duration: 0.42 + idx * 0.08,
                repeat: -1,
                yoyo: true,
                ease: 'sine.inOut',
                delay: idx * 0.12,
              }
            );
          });
        }

        vibeTimeoutId = window.setTimeout(
          startExitToIsland,
          reducedMotion ? 450 : 1450
        );
      };

      const startReachAndPutOnHeadphones = () => {
        if (cancelled) return;
        sprintTween?.kill();
        sweatTl?.kill();
        setPhase('putting-on');

        if (!reducedMotion && runnerWrapRef.current && targetHeadphonesRef.current) {
          const putOnTl = gsap.timeline({
            onComplete: startMusicVibing,
          });

          // Reach destination & slow to relaxed halt cleanly in center focus
          putOnTl.to(
            runnerWrapRef.current,
            {
              left: '50%',
              y: 0,
              rotation: 0,
              duration: 0.34,
              ease: 'power2.out',
            },
            0
          );

          // Headphones lift smoothly into an arc over her head and settle down onto ears
          putOnTl.to(
            targetHeadphonesRef.current,
            {
              left: '50%',
              y: -30,
              scale: 1.16,
              rotation: -6,
              duration: 0.3,
              ease: 'power2.out',
            },
            0
          );

          putOnTl.to(
            targetHeadphonesRef.current,
            {
              y: -4,
              scale: 0.92,
              rotation: 0,
              opacity: 0,
              duration: 0.32,
              ease: 'power3.in',
            },
            0.3
          );

          // Fade running avatar cleanly as the headphones settle onto her head
          putOnTl.to(
            runnerWrapRef.current,
            {
              opacity: 0,
              duration: 0.25,
              ease: 'power2.out',
            },
            0.4
          );

          if (vibingStageRef.current) {
            putOnTl.fromTo(
              vibingStageRef.current,
              { opacity: 0, scale: 0.92 },
              {
                opacity: 1,
                scale: 1,
                duration: 0.35,
                ease: 'power2.out',
              },
              0.42
            );
          }

          if (putOnSparkleRef.current) {
            putOnTl.fromTo(
              putOnSparkleRef.current,
              { scale: 0.6, opacity: 0 },
              {
                scale: 1.25,
                opacity: 0.9,
                duration: 0.24,
                ease: 'power2.out',
              },
              0.5
            ).to(
              putOnSparkleRef.current,
              {
                scale: 1.45,
                opacity: 0,
                duration: 0.28,
                ease: 'power1.out',
              },
              0.74
            );
          }
        } else {
          if (vibingStageRef.current) {
            gsap.set(vibingStageRef.current, { opacity: 1, scale: 1 });
          }
          finishTimeoutId = window.setTimeout(startMusicVibing, 240);
        }
      };

      // Smoothly progress to 94% while scenes/assets finish loading, then lock to 100%
      const progressTween = gsap.to(progressState, {
        value: 94,
        duration: reducedMotion ? 0.65 : 1.95,
        ease: 'power2.out',
        onUpdate: () => {
          const assetBonus = Math.min(4, Math.round((assetsLoaded / preloadUrls.length) * 4));
          const display = Math.min(96, Math.round(progressState.value + (assetsReady ? 2 : assetBonus * 0.4)));
          setProgress(display);
        },
        onComplete: () => {
          const finalizeLoad = () => {
            if (cancelled) return;
            gsap.to(progressState, {
              value: 100,
              duration: reducedMotion ? 0.15 : 0.3,
              ease: 'power1.out',
              onUpdate: () => setProgress(Math.round(progressState.value)),
              onComplete: startReachAndPutOnHeadphones,
            });
          };

          if (assetsReady) {
            finalizeLoad();
          } else {
            // Cap wait briefly so offline/slow assets never stall transition
            const checkTimer = window.setInterval(() => {
              if (assetsReady) {
                window.clearInterval(checkTimer);
                finalizeLoad();
              }
            }, 60);
            finishTimeoutId = window.setTimeout(() => {
              window.clearInterval(checkTimer);
              finalizeLoad();
            }, 800);
          }
        },
      });

      return () => {
        progressTween.kill();
        if (finishTimeoutId !== null) window.clearTimeout(finishTimeoutId);
        if (vibeTimeoutId !== null) window.clearTimeout(vibeTimeoutId);
      };
    }, containerRef);

    return () => {
      cancelled = true;
      ctx.revert();
    };
  }, []);

  const handleSkip = () => {
    if (phase === 'exiting') return;
    setPhase('exiting');
    if (containerRef.current) {
      gsap.to(containerRef.current, {
        opacity: 0,
        duration: 0.32,
        ease: 'power2.out',
        onComplete: () => onCompleteRef.current(),
      });
    } else {
      window.requestAnimationFrame(() => onCompleteRef.current());
    }
  };

  const titleText =
    phase === 'running'
      ? 'Loading the 3D Island…'
      : phase === 'putting-on'
        ? 'Slipping on headphones…'
        : 'Vibing into Dec 8 ✨';

  const subtitleText =
    phase === 'running'
      ? 'Preloading lights, meadow flowers, and night horizons for Sudiksha.'
      : phase === 'putting-on'
        ? 'Reached the finish line — tuning in to the chill night track.'
        : 'Soft beat locked — drifting gently into the 3D Birthday Island.';

  return (
    <div
      ref={containerRef}
      role="status"
      aria-live="polite"
      aria-label="Loading Sudiksha's 3D Birthday Island"
      className="fixed inset-0 z-50 flex min-h-dvh flex-col items-center justify-center px-4 py-10 backdrop-blur-md"
      style={{ backgroundColor: 'color-mix(in srgb, var(--bg-canvas) 90%, transparent)' }}
    >
      <div className="glass-card relative w-full max-w-xl rounded-[2rem] p-7 shadow-2xl sm:p-10">
        <div className="flex items-center justify-between gap-4">
          <div className="glass-pill inline-flex items-center gap-2 rounded-full px-3.5 py-1.5 text-[11px] font-semibold tracking-[0.18em] uppercase">
            <Sparkles className="h-3.5 w-3.5" style={{ color: 'var(--accent-pink-text)' }} />
            <span>Dec 8, 2006 · Loading Transition</span>
          </div>

          <button
            type="button"
            onClick={handleSkip}
            data-cursor="interactive"
            className="text-xs font-medium underline decoration-[#f49cbb]/60 underline-offset-4 opacity-80 transition-opacity hover:opacity-100"
            style={{ color: 'var(--text-secondary)' }}
          >
            Skip
          </button>
        </div>

        <div className="mt-6 text-center">
          <h1 className="font-display text-3xl font-semibold tracking-tight sm:text-4xl">
            {titleText}
          </h1>
          <p className="mt-1.5 text-sm" style={{ color: 'var(--text-secondary)' }}>
            {subtitleText}
          </p>
        </div>

        {/* Pure Loading Track Stage */}
        <div className="relative mt-10 h-32 w-full">
          {/* Running Avatar moving smoothly from 8% -> 84% toward waiting headphones */}
          <div
            ref={runnerWrapRef}
            className={`absolute bottom-1 flex items-center justify-center ${
              phase === 'vibing' || phase === 'exiting' ? 'pointer-events-none opacity-0' : ''
            }`}
            style={{
              left: `${8 + progress * 0.76}%`,
              transform: 'translateX(-50%)',
            }}
          >
            <div className="relative h-20 w-20 sm:h-24 sm:w-24">
              {/* Animated tiny forehead sweat drops while running */}
              {[0, 1, 2].map((dropIndex) => (
                <svg
                  key={dropIndex}
                  ref={(el) => {
                    sweatRefs.current[dropIndex] = el;
                  }}
                  viewBox="0 0 16 22"
                  aria-hidden="true"
                  className="pointer-events-none absolute z-20 h-3.5 w-2.5"
                  style={{
                    top: dropIndex === 0 ? '14%' : dropIndex === 1 ? '22%' : '10%',
                    left: dropIndex === 0 ? '22%' : dropIndex === 1 ? '14%' : '32%',
                  }}
                >
                  <path
                    d="M8 1C8 1 14 9.2 14 13.8C14 17.2 11.3 20 8 20C4.7 20 2 17.2 2 13.8C2 9.2 8 1 8 1Z"
                    fill="#93c5fd"
                    stroke="#fffaf5"
                    strokeWidth="1.2"
                  />
                </svg>
              ))}

              <div
                className="pastel-media-frame h-full w-full rounded-full border-2"
                style={{
                  borderColor: 'var(--border-glass-highlight)',
                  boxShadow: '0 8px 20px -8px rgba(141, 53, 82, 0.36)',
                }}
              >
                <img
                  src={ASSETS.avatars.runningSweat.src}
                  alt={ASSETS.avatars.runningSweat.label}
                  width={96}
                  height={96}
                  fetchPriority="high"
                  decoding="async"
                  className="pastel-media-img h-full w-full scale-125 object-cover object-center"
                />
              </div>
            </div>
          </div>

          {/* Waiting Headphones Finish Marker (Lifts and settles onto Sudiksha when load completes) */}
          <div
            ref={targetHeadphonesRef}
            className={`absolute bottom-3 z-20 flex flex-col items-center ${
              phase === 'vibing' || phase === 'exiting' ? 'pointer-events-none opacity-0' : 'opacity-100'
            }`}
            style={{
              left: '89%',
              transform: 'translateX(-50%)',
            }}
          >
            <div
              className="glass-pill relative flex h-12 w-12 items-center justify-center rounded-full shadow-lg"
              style={{
                boxShadow: '0 0 24px rgba(216, 135, 160, 0.35)',
              }}
            >
              <Headphones className="h-6 w-6" style={{ color: 'var(--accent-pink-text)' }} />
            </div>
            <span
              className="mt-1 text-[10px] font-semibold tracking-wider uppercase"
              style={{ color: 'var(--text-secondary)' }}
            >
              Headphones
            </span>
          </div>

          {/* Put-On & Relaxed Chill Music Vibing Pose (Centered) */}
          <div
            ref={vibingStageRef}
            className={`absolute inset-0 flex items-center justify-center ${
              phase === 'putting-on' || phase === 'vibing' || phase === 'exiting'
                ? 'opacity-100'
                : 'pointer-events-none opacity-0'
            }`}
            style={{ opacity: 0 }}
          >
            <div className="relative flex items-center justify-center">
              <div
                ref={putOnSparkleRef}
                aria-hidden="true"
                className="pointer-events-none absolute h-28 w-28 rounded-full border-2 border-[#a5b4fc]/80 opacity-0 sm:h-32 sm:w-32"
              />
              <div
                ref={pulseRingRef}
                aria-hidden="true"
                className="pointer-events-none absolute h-24 w-24 rounded-full border border-[#f49cbb]/65 sm:h-28 sm:w-28"
              />

              <span
                ref={(el) => {
                  noteRefs.current[0] = el;
                }}
                aria-hidden="true"
                className="pointer-events-none absolute -top-2 -left-8 text-lg"
                style={{ color: 'var(--accent-blue-text)' }}
              >
                ♪
              </span>
              <span
                ref={(el) => {
                  noteRefs.current[1] = el;
                }}
                aria-hidden="true"
                className="pointer-events-none absolute -top-3 -right-8 text-lg"
                style={{ color: 'var(--accent-pink-text)' }}
              >
                ♫
              </span>

              {/* Chill shoulder/body sway outer wrapper + relaxed head-bob inner wrapper */}
              <div ref={vibingBodyRef} className="origin-bottom">
                <div
                  ref={vibingHeadRef}
                  className="pastel-media-frame relative h-24 w-24 rounded-full border-2 sm:h-28 sm:w-28"
                  style={{
                    borderColor: 'var(--border-glass-highlight)',
                    boxShadow: '0 10px 26px -8px rgba(141, 53, 82, 0.4)',
                  }}
                >
                  <img
                    src={ASSETS.avatars.dancingHeadphones.src}
                    alt="Sudiksha wearing headphones vibing calmly to music"
                    width={112}
                    height={112}
                    decoding="async"
                    className="pastel-media-img h-full w-full scale-[1.32] object-cover object-[50%_24%]"
                  />
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Refined Pastel Progress Bar (0% -> 100%) */}
        <div className="mt-4">
          <div
            className="relative h-3 w-full overflow-hidden rounded-full border p-0.5"
            style={{
              backgroundColor: 'var(--bg-subcard)',
              borderColor: 'var(--border-glass)',
            }}
          >
            <div
              className="h-full rounded-full transition-[width] duration-75"
              style={{
                width: `${progress}%`,
                background:
                  'linear-gradient(90deg, #6f8f7b 0%, #8d688a 48%, #c46d85 100%)',
              }}
            />
          </div>

          <div className="mt-2.5 flex items-center justify-between text-xs font-semibold">
            <span className="inline-flex items-center gap-2" style={{ color: 'var(--text-muted)' }}>
              {phase === 'vibing' || phase === 'exiting' ? (
                <span className="inline-flex h-3 items-end gap-0.5" aria-hidden="true">
                  {[0, 1, 2].map((idx) => (
                    <span
                      key={idx}
                      ref={(el) => {
                        eqBarRefs.current[idx] = el;
                      }}
                      className="inline-block w-1 origin-bottom rounded-full"
                      style={{ height: idx === 1 ? '12px' : '8px', backgroundColor: 'var(--accent-pink-text)' }}
                    />
                  ))}
                </span>
              ) : (
                <Music2 className="h-3.5 w-3.5" style={{ color: 'var(--accent-pink-text)' }} />
              )}
              <span>
                {phase === 'running'
                  ? 'Running & loading scenes…'
                  : phase === 'putting-on'
                    ? 'Putting on headphones…'
                    : 'Chill groove ready'}
              </span>
            </span>
            <span className="tabular-nums" style={{ color: 'var(--text-primary)' }}>
              {progress}%
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
