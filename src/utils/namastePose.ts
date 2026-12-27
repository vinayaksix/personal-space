import { useEffect, useState } from 'react';
import { ASSETS } from '../config/assets';

let cachedNamasteUrl: string | null = null;
let pendingPromise: Promise<string> | null = null;

/**
 * Extracts panel 1 (Sudiksha's standing Namaste / Pranaam opening pose)
 * from `public/dance/the flow .png` onto a square celestial backdrop with soft
 * horizontal feathering so it transitions seamlessly into the circular dance frames.
 */
export function loadNamastePoseUrl(): Promise<string> {
  if (cachedNamasteUrl) return Promise.resolve(cachedNamasteUrl);
  if (pendingPromise) return pendingPromise;

  pendingPromise = new Promise<string>((resolve) => {
    if (typeof document === 'undefined') {
      resolve(ASSETS.dance[0].src);
      return;
    }

    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.src = ASSETS.dance[0].src; // public/dance/the flow .png

    img.onload = () => {
      try {
        const size = 720;
        const out = document.createElement('canvas');
        out.width = size;
        out.height = size;
        const ctx = out.getContext('2d');
        if (!ctx) {
          resolve(ASSETS.dance[1].src);
          return;
        }

        // Rich twilight indigo-plum backdrop matching the individual dance frames
        const bgGrad = ctx.createRadialGradient(
          size * 0.5,
          size * 0.44,
          40,
          size * 0.5,
          size * 0.5,
          size * 0.54
        );
        bgGrad.addColorStop(0, '#441f7a');
        bgGrad.addColorStop(0.5, '#251452');
        bgGrad.addColorStop(1, '#110a29');
        ctx.fillStyle = bgGrad;
        ctx.fillRect(0, 0, size, size);

        // Soft rose/blue nebula glow flanking the center panel
        const glowLeft = ctx.createRadialGradient(size * 0.2, size * 0.55, 10, size * 0.2, size * 0.55, size * 0.36);
        glowLeft.addColorStop(0, 'rgba(96, 165, 250, 0.24)');
        glowLeft.addColorStop(1, 'rgba(96, 165, 250, 0)');
        ctx.fillStyle = glowLeft;
        ctx.fillRect(0, 0, size, size);

        const glowRight = ctx.createRadialGradient(size * 0.8, size * 0.48, 10, size * 0.8, size * 0.48, size * 0.38);
        glowRight.addColorStop(0, 'rgba(244, 114, 182, 0.28)');
        glowRight.addColorStop(1, 'rgba(244, 114, 182, 0)');
        ctx.fillStyle = glowRight;
        ctx.fillRect(0, 0, size, size);

        // Isolate panel 1 (0..452px) onto an offscreen canvas with soft side feathering
        const panelW = Math.floor(img.width / 6) - 6;
        const srcY = Math.round(img.height * 0.11);
        const srcH = Math.round(img.height * 0.77);

        const panelCanvas = document.createElement('canvas');
        const drawH = Math.round(size * 0.94);
        const drawW = Math.round(drawH * (panelW / srcH));
        panelCanvas.width = drawW;
        panelCanvas.height = drawH;
        const pCtx = panelCanvas.getContext('2d');
        if (pCtx) {
          pCtx.drawImage(img, 4, srcY, panelW, srcH, 0, 0, drawW, drawH);

          // Softly feather left/right edges into the matching twilight backdrop
          pCtx.globalCompositeOperation = 'destination-in';
          const mask = pCtx.createLinearGradient(0, 0, drawW, 0);
          mask.addColorStop(0, 'rgba(0,0,0,0)');
          mask.addColorStop(0.11, 'rgba(0,0,0,1)');
          mask.addColorStop(0.89, 'rgba(0,0,0,1)');
          mask.addColorStop(1, 'rgba(0,0,0,0)');
          pCtx.fillStyle = mask;
          pCtx.fillRect(0, 0, drawW, drawH);

          const destX = Math.round((size - drawW) / 2);
          const destY = Math.round((size - drawH) / 2) + 8;
          ctx.drawImage(panelCanvas, destX, destY);
        }

        cachedNamasteUrl = out.toDataURL('image/jpeg', 0.92);
        resolve(cachedNamasteUrl);
      } catch {
        resolve(ASSETS.dance[1].src);
      }
    };

    img.onerror = () => {
      resolve(ASSETS.dance[1].src);
    };
  });

  return pendingPromise;
}

export function useNamastePoseUrl(): string | null {
  const [url, setUrl] = useState<string | null>(() => cachedNamasteUrl);

  useEffect(() => {
    let active = true;
    void loadNamastePoseUrl().then((resolved) => {
      if (active) setUrl(resolved);
    });
    return () => {
      active = false;
    };
  }, []);

  return url;
}
