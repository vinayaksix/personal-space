let sharedAudioCtx: AudioContext | null = null;

function getAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  if (sharedAudioCtx) return sharedAudioCtx;
  const Ctor =
    window.AudioContext ??
    (window as Window & { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!Ctor) return null;
  try {
    sharedAudioCtx = new Ctor();
    return sharedAudioCtx;
  } catch {
    return null;
  }
}

/**
 * Safely unlocks the Web Audio context inside a user gesture handler.
 */
export function unlockGlassAudio(): void {
  const ctx = getAudioContext();
  if (!ctx) return;
  if (ctx.state === 'suspended') {
    void ctx.resume().catch(() => {
      // Ignore autoplay lock rejections silently
    });
  }
}

/**
 * Synthesizes a crisp glass crack/shatter transient followed by a smooth frosted glass door slide.
 */
export function playGlassBreakAndSlideSound(options?: {
  muted?: boolean;
  volume?: number;
}): void {
  const muted = options?.muted ?? false;
  const masterLevel = Math.min(1, Math.max(0, options?.volume ?? 0.55));
  if (muted || masterLevel <= 0.01) return;

  const ctx = getAudioContext();
  if (!ctx) return;

  const trigger = () => {
    try {
      const now = ctx.currentTime;
      const masterGain = ctx.createGain();
      masterGain.gain.setValueAtTime(0.42 * masterLevel, now);
      masterGain.connect(ctx.destination);

      // Shared white-noise buffer for crackle transients + smooth glass slide
      const bufferSize = Math.floor(ctx.sampleRate * 0.95);
      const noiseBuffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
      const data = noiseBuffer.getChannelData(0);
      for (let i = 0; i < bufferSize; i += 1) {
        data[i] = Math.random() * 2 - 1;
      }

      // 1. Sharp glass fracture impact noise burst (0.00s -> 0.14s)
      const crackNoise = ctx.createBufferSource();
      crackNoise.buffer = noiseBuffer;
      const crackFilter = ctx.createBiquadFilter();
      crackFilter.type = 'bandpass';
      crackFilter.frequency.setValueAtTime(3400, now);
      crackFilter.frequency.exponentialRampToValueAtTime(6400, now + 0.08);
      crackFilter.Q.setValueAtTime(1.4, now);

      const crackGain = ctx.createGain();
      crackGain.gain.setValueAtTime(0.001, now);
      crackGain.gain.linearRampToValueAtTime(0.85, now + 0.004);
      crackGain.gain.exponentialRampToValueAtTime(0.001, now + 0.14);

      crackNoise.connect(crackFilter);
      crackFilter.connect(crackGain);
      crackGain.connect(masterGain);
      crackNoise.start(now);
      crackNoise.stop(now + 0.16);

      // 2. Staggered high crystalline shard chimes (0.01s -> 0.42s)
      const shardSpecs: [number, number, number, number][] = [
        [0.0, 2680, 0.24, 0.28],
        [0.025, 4120, 0.22, 0.22],
        [0.055, 3380, 0.26, 0.18],
        [0.09, 5240, 0.18, 0.14],
        [0.14, 2940, 0.24, 0.11],
      ];
      for (const [offset, freq, dur, amp] of shardSpecs) {
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(freq, now + offset);
        osc.frequency.exponentialRampToValueAtTime(freq * 0.92, now + offset + dur);
        g.gain.setValueAtTime(0.001, now + offset);
        g.gain.linearRampToValueAtTime(amp, now + offset + 0.005);
        g.gain.exponentialRampToValueAtTime(0.0008, now + offset + dur);
        osc.connect(g);
        g.connect(masterGain);
        osc.start(now + offset);
        osc.stop(now + offset + dur + 0.02);
      }

      // 3. Smooth twin glass-panel slide open sound (0.15s -> 0.85s)
      const slideNoise = ctx.createBufferSource();
      slideNoise.buffer = noiseBuffer;
      const slideFilter = ctx.createBiquadFilter();
      slideFilter.type = 'bandpass';
      slideFilter.frequency.setValueAtTime(420, now + 0.15);
      slideFilter.frequency.exponentialRampToValueAtTime(1150, now + 0.45);
      slideFilter.frequency.exponentialRampToValueAtTime(340, now + 0.86);
      slideFilter.Q.setValueAtTime(2.6, now + 0.15);

      const slideGain = ctx.createGain();
      slideGain.gain.setValueAtTime(0.0008, now + 0.15);
      slideGain.gain.linearRampToValueAtTime(0.28, now + 0.34);
      slideGain.gain.exponentialRampToValueAtTime(0.0008, now + 0.86);

      slideNoise.connect(slideFilter);
      slideFilter.connect(slideGain);
      slideGain.connect(masterGain);
      slideNoise.start(now + 0.15);
      slideNoise.stop(now + 0.88);
    } catch {
      // Fail safely without blocking animations
    }
  };

  if (ctx.state === 'suspended') {
    void ctx.resume().then(trigger).catch(() => {});
  } else {
    trigger();
  }
}
