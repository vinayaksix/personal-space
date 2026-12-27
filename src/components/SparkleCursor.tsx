import { useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { ASSETS, getPhotoById, PHOTOS } from '../config/assets';

const SPARKLE_COLORS = ['#fbbf24', '#f472b6', '#60a5fa', '#faf7f2'] as const;
const PHOTO_POOL_SIZE = 6;
const MAX_RIPPLES = 8;

interface PhotoPoolSlot {
  el: HTMLDivElement;
  img: HTMLImageElement;
  xTo: gsap.QuickToFunc;
  yTo: gsap.QuickToFunc;
  fadeTween: gsap.core.Tween | null;
}

export function SparkleCursor() {
  const logoRef = useRef<HTMLDivElement>(null);
  const trailLayerRef = useRef<HTMLDivElement>(null);
  const [cursorImgFailed, setCursorImgFailed] = useState(false);

  useEffect(() => {
    if (typeof window === 'undefined') return;

    const reducedMotionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
    const finePointerQuery = window.matchMedia('(pointer: fine)');
    const layer = trailLayerRef.current;
    const logo = logoRef.current;
    if (!layer) return;

    const flowerPhoto = getPhotoById('flowers') ?? PHOTOS[0];

    let activeRipples = 0;
    let lastTouchX = -999;
    let lastTouchY = -999;
    let lastTouchTime = 0;

    const spawnTouchSparkleRipple = (x: number, y: number, isDrag = false) => {
      if (reducedMotionQuery.matches || activeRipples >= MAX_RIPPLES) return;

      activeRipples += 1;
      const ripple = document.createElement('span');
      ripple.setAttribute('aria-hidden', 'true');
      ripple.style.position = 'fixed';
      ripple.style.left = '0px';
      ripple.style.top = '0px';
      const size = isDrag ? 40 : 52;
      ripple.style.width = `${size}px`;
      ripple.style.height = `${size}px`;
      ripple.style.borderRadius = '9999px';
      ripple.style.border = '2px solid rgba(251, 191, 36, 0.85)';
      ripple.style.boxShadow =
        '0 0 18px rgba(244, 114, 182, 0.65), inset 0 0 10px rgba(30, 58, 138, 0.45)';
      ripple.style.pointerEvents = 'none';
      ripple.style.willChange = 'transform, opacity';
      layer.appendChild(ripple);

      gsap.fromTo(
        ripple,
        {
          x: x - size / 2,
          y: y - size / 2,
          scale: 0.25,
          opacity: 0.92,
        },
        {
          scale: isDrag ? 1.6 : 1.95,
          opacity: 0,
          duration: isDrag ? 0.52 : 0.65,
          ease: 'power2.out',
          onComplete: () => {
            ripple.remove();
            activeRipples = Math.max(0, activeRipples - 1);
          },
        }
      );

      const count = isDrag ? 3 : 6;
      for (let i = 0; i < count; i += 1) {
        const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.45;
        const distance = (isDrag ? 18 : 26) + Math.random() * 24;
        const sparkle = document.createElement('span');
        const color = SPARKLE_COLORS[i % SPARKLE_COLORS.length];
        sparkle.textContent = i % 2 === 0 ? '✨' : '✦';
        sparkle.setAttribute('aria-hidden', 'true');
        sparkle.style.position = 'fixed';
        sparkle.style.left = '0px';
        sparkle.style.top = '0px';
        sparkle.style.fontSize = i % 2 === 0 ? '13px' : '12px';
        sparkle.style.color = color;
        sparkle.style.textShadow = `0 0 8px ${color}`;
        sparkle.style.pointerEvents = 'none';
        sparkle.style.willChange = 'transform, opacity';
        layer.appendChild(sparkle);

        gsap.fromTo(
          sparkle,
          {
            x: x - 6,
            y: y - 6,
            scale: 0.35,
            opacity: 0.95,
          },
          {
            x: x - 6 + Math.cos(angle) * distance,
            y: y - 6 + Math.sin(angle) * distance,
            scale: 1,
            opacity: 0,
            rotation: (Math.random() - 0.5) * 70,
            duration: 0.58,
            ease: 'power3.out',
            onComplete: () => {
              sparkle.remove();
            },
          }
        );
      }
    };

    const handlePointerDown = (event: PointerEvent) => {
      if (event.pointerType === 'touch') {
        lastTouchX = event.clientX;
        lastTouchY = event.clientY;
        lastTouchTime = performance.now();
        spawnTouchSparkleRipple(event.clientX, event.clientY, false);
      }
    };

    const handleTouchMove = (event: TouchEvent) => {
      const touch = event.touches[0];
      if (!touch) return;
      const now = performance.now();
      const dist = Math.hypot(touch.clientX - lastTouchX, touch.clientY - lastTouchY);
      if (dist < 44 || now - lastTouchTime < 75) return;
      lastTouchX = touch.clientX;
      lastTouchY = touch.clientY;
      lastTouchTime = now;
      spawnTouchSparkleRipple(touch.clientX, touch.clientY, true);
    };

    window.addEventListener('pointerdown', handlePointerDown, { passive: true });
    window.addEventListener('touchmove', handleTouchMove, { passive: true });

    if (!logo) {
      return () => {
        window.removeEventListener('pointerdown', handlePointerDown);
        window.removeEventListener('touchmove', handleTouchMove);
      };
    }

    // Capped photo trail pool using ONLY Memory 17 ("pic 17.jpeg")
    const pool: PhotoPoolSlot[] = [];
    if (!reducedMotionQuery.matches) {
      for (let i = 0; i < PHOTO_POOL_SIZE; i += 1) {
        const card = document.createElement('div');
        card.setAttribute('aria-hidden', 'true');
        card.className = 'polaroid-frame pointer-events-none fixed top-0 left-0 rounded-sm';
        card.style.width = '50px';
        card.style.padding = '3px 3px 9px';
        card.style.opacity = '0';
        card.style.willChange = 'transform, opacity';

        const img = document.createElement('img');
        img.src = flowerPhoto.src;
        img.alt = '';
        img.decoding = 'async';
        img.style.width = '100%';
        img.style.height = '44px';
        img.style.objectFit = 'cover';
        img.style.borderRadius = '2px';
        img.style.display = 'block';
        img.onerror = () => {
          if (img.src !== PHOTOS[0].src) {
            img.src = PHOTOS[0].src;
          }
        };

        card.appendChild(img);
        layer.appendChild(card);

        pool.push({
          el: card,
          img,
          xTo: gsap.quickTo(card, 'x', { duration: 0.42, ease: 'power3.out' }),
          yTo: gsap.quickTo(card, 'y', { duration: 0.42, ease: 'power3.out' }),
          fadeTween: null,
        });
      }
    }

    // Immediately visible high-contrast cursor logo on desktop
    if (finePointerQuery.matches) {
      document.documentElement.classList.add('has-custom-cursor');
      gsap.set(logo, {
        x: window.innerWidth * 0.5,
        y: window.innerHeight * 0.48,
        opacity: 1,
      });
    } else {
      gsap.set(logo, { opacity: 0 });
    }

    const logoX = gsap.quickTo(logo, 'x', {
      duration: reducedMotionQuery.matches ? 0.01 : 0.12,
      ease: 'power3.out',
    });
    const logoY = gsap.quickTo(logo, 'y', {
      duration: reducedMotionQuery.matches ? 0.01 : 0.12,
      ease: 'power3.out',
    });

    let hasMoved = false;
    let lastPhotoX = -999;
    let lastPhotoY = -999;
    let lastPhotoTime = 0;
    let poolIndex = 0;

    const spawnFlowerThumbnail = (x: number, y: number) => {
      if (pool.length === 0) return;
      const slot = pool[poolIndex % PHOTO_POOL_SIZE];
      poolIndex += 1;

      slot.fadeTween?.kill();
      if (slot.img.src !== flowerPhoto.src) {
        slot.img.src = flowerPhoto.src;
      }

      const tilt = (Math.random() - 0.5) * 24;
      const driftX = (Math.random() - 0.5) * 22;
      const driftY = 16 + Math.random() * 14;

      gsap.set(slot.el, {
        x: x + 20,
        y: y + 20,
        scale: 0.72,
        rotation: tilt * 0.7,
        opacity: 0,
      });

      slot.xTo(x + 20 + driftX);
      slot.yTo(y + 20 + driftY);

      slot.fadeTween = gsap.to(slot.el, {
        scale: 0.98,
        rotation: tilt,
        opacity: 0.92,
        duration: 0.22,
        ease: 'power2.out',
        onComplete: () => {
          slot.fadeTween = gsap.to(slot.el, {
            scale: 0.76,
            opacity: 0,
            duration: 0.65,
            delay: 0.2,
            ease: 'power2.in',
          });
        },
      });
    };

    const handlePointerMove = (event: PointerEvent) => {
      if (event.pointerType === 'touch') return;

      const { clientX, clientY } = event;
      if (!hasMoved) {
        hasMoved = true;
        document.documentElement.classList.add('has-custom-cursor');
        gsap.set(logo, { x: clientX, y: clientY, opacity: 1 });
      } else {
        gsap.set(logo, { opacity: 1 });
        logoX(clientX);
        logoY(clientY);
      }

      const target = event.target as HTMLElement | null;
      const interactive = Boolean(
        target?.closest('a, button, input, textarea, select, [role="button"], [data-cursor="interactive"]')
      );
      gsap.to(logo, {
        scale: interactive ? 1.16 : 1,
        duration: 0.16,
        overwrite: 'auto',
      });

      const suppressTrail = Boolean(target?.closest('input, textarea, [role="dialog"]'));
      if (suppressTrail) return;

      const now = performance.now();
      const dist = Math.hypot(clientX - lastPhotoX, clientY - lastPhotoY);
      if (dist >= 72 && now - lastPhotoTime >= 115) {
        lastPhotoX = clientX;
        lastPhotoY = clientY;
        lastPhotoTime = now;
        spawnFlowerThumbnail(clientX, clientY);
      }
    };

    const handleMouseLeave = () => {
      hasMoved = false;
      gsap.to(logo, { opacity: 0, duration: 0.18, overwrite: 'auto' });
    };

    window.addEventListener('pointermove', handlePointerMove, { passive: true });
    document.addEventListener('mouseleave', handleMouseLeave);

    return () => {
      document.documentElement.classList.remove('has-custom-cursor');
      window.removeEventListener('pointerdown', handlePointerDown);
      window.removeEventListener('touchmove', handleTouchMove);
      window.removeEventListener('pointermove', handlePointerMove);
      document.removeEventListener('mouseleave', handleMouseLeave);
      pool.forEach((slot) => {
        slot.fadeTween?.kill();
        slot.el.remove();
      });
    };
  }, []);

  return (
    <>
      <div
        ref={trailLayerRef}
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-[99990] overflow-hidden"
      />

      {/* High-contrast Custom Cursor Logo (z-index: 99999, pointer-events: none) */}
      <div
        ref={logoRef}
        aria-hidden="true"
        className="pointer-events-none fixed top-0 left-0 flex items-start"
        style={{ zIndex: 99999, willChange: 'transform, opacity' }}
      >
        <svg
          width="20"
          height="20"
          viewBox="0 0 20 20"
          className="-mt-0.5 -ml-0.5 shrink-0 drop-shadow-[0_2px_6px_rgba(0,0,0,0.75)]"
        >
          <path
            d="M2 2 L16 8 L9.5 10.5 L7 17 Z"
            fill="#fbbf24"
            stroke="#faf7f2"
            strokeWidth="1.8"
            strokeLinejoin="round"
          />
        </svg>

        <div
          className="-ml-1.5 mt-2.5 flex h-12 w-12 items-center justify-center rounded-full border-2 border-[#fbbf24] bg-[#2e1065] p-0.5 shadow-[0_0_20px_rgba(244,114,182,0.8),0_6px_16px_rgba(0,0,0,0.7)]"
        >
          {!cursorImgFailed ? (
            <div className="h-full w-full overflow-hidden rounded-full">
              <img
                src={ASSETS.avatars.cursor.src}
                alt="Sudiksha cursor logo"
                onError={() => setCursorImgFailed(true)}
                className="h-full w-full scale-[1.55] object-cover object-center"
              />
            </div>
          ) : (
            <span className="text-xl leading-none">💖</span>
          )}
        </div>
      </div>
    </>
  );
}
