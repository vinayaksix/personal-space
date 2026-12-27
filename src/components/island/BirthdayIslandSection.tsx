import React, { Component, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import confetti from 'canvas-confetti';
import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  CheckCircle2,
  Circle,
  Compass,
  Flame,
  MapPin,
  Maximize2,
  Minimize2,
  Music,
  Pause,
  Play,
  Sparkles,
  Utensils,
  Volume2,
  Wind,
  ZoomIn,
} from 'lucide-react';
import { ASSETS } from '../../config/assets';
import { useAudio } from '../../context/AudioContext';
import { useTheme } from '../../context/ThemeContext';
import { ThemeToggle } from '../ThemeToggle';
import {
  IslandWorldScene,
  type BalloonPhase3D,
  type CakeGagPhase,
  type CakeStage3D,
  type MoveInput,
} from './IslandWorldScene';
import {
  BALLOON_ROUTE_STOPS,
  COFFEE_SPOT,
  ISLAND_CANVASES,
  ISLAND_MISSIONS,
  RELAX_SPOT,
  type IslandCanvasSpot,
  type IslandMission,
  type MissionId,
} from './missionData';
import { CoffeeBuilderPanel, type CoffeeBrewPhase } from './CoffeeBuilderPanel';

class CanvasErrorBoundary extends Component<
  { children: React.ReactNode; fallback: React.ReactNode },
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

function useAnimatedPresence<T>(value: T | null): {
  activeValue: T | null;
  isExiting: boolean;
} {
  const [cached, setCached] = useState<T | null>(value);
  const [exiting, setExiting] = useState(false);

  useEffect(() => {
    if (value !== null) {
      setCached(value);
      setExiting(false);
    } else if (cached !== null) {
      setExiting(true);
      const timer = window.setTimeout(() => {
        setCached(null);
        setExiting(false);
      }, 210);
      return () => window.clearTimeout(timer);
    }
  }, [value, cached]);

  return { activeValue: value ?? cached, isExiting: value === null && exiting };
}

interface InlineScratchStripProps {
  revealed: boolean;
  onReveal: () => void;
}

function InlineScratchStrip({ revealed, onReveal }: InlineScratchStripProps) {
  const { isDark } = useTheme();
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const drawingRef = useRef(false);
  const doneRef = useRef(false);
  const [scratchPct, setScratchPct] = useState(0);

  useEffect(() => {
    doneRef.current = revealed;
    if (revealed) {
      setScratchPct(100);
    } else {
      setScratchPct(0);
    }
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    if (revealed) {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      return;
    }

    // Metallic champagne-gold -> antique rose gradient foil with subtle shimmer dust
    const grad = ctx.createLinearGradient(0, 0, canvas.width, canvas.height);
    grad.addColorStop(0, '#e8c488');
    grad.addColorStop(0.32, '#f5deb3');
    grad.addColorStop(0.68, '#d887a0');
    grad.addColorStop(1, '#9b445e');
    ctx.globalCompositeOperation = 'source-over';
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // Subtle diagonal satin foil sheen & metallic flecks
    ctx.save();
    for (let i = -canvas.height; i < canvas.width + canvas.height; i += 28) {
      ctx.strokeStyle = 'rgba(255, 250, 240, 0.14)';
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.moveTo(i, 0);
      ctx.lineTo(i - canvas.height * 0.45, canvas.height);
      ctx.stroke();
    }
    for (let s = 0; s < 55; s += 1) {
      const sx = ((s * 97) % canvas.width);
      const sy = ((s * 61) % canvas.height);
      ctx.fillStyle = s % 2 === 0 ? 'rgba(255,255,255,0.28)' : 'rgba(65, 32, 48, 0.14)';
      ctx.beginPath();
      ctx.arc(sx, sy, (s % 3) + 0.8, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();

    // Embossed foil prompt
    ctx.fillStyle = 'rgba(42, 22, 32, 0.86)';
    ctx.font = '700 18px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('✨ Scratch Foil to Unwrap Your Dec 8 Wish ✨', canvas.width / 2, canvas.height / 2 - 8);

    ctx.fillStyle = 'rgba(42, 22, 32, 0.68)';
    ctx.font = '600 12px sans-serif';
    ctx.fillText('Swipe or drag across the metallic card', canvas.width / 2, canvas.height / 2 + 18);
  }, [revealed]);

  const scratchAt = (clientX: number, clientY: number) => {
    const canvas = canvasRef.current;
    if (!canvas || doneRef.current) return;
    const rect = canvas.getBoundingClientRect();
    const x = ((clientX - rect.left) / rect.width) * canvas.width;
    const y = ((clientY - rect.top) / rect.height) * canvas.height;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.globalCompositeOperation = 'destination-out';
    ctx.beginPath();
    ctx.arc(x, y, 28, 0, Math.PI * 2);
    ctx.fill();

    const data = ctx.getImageData(0, 0, canvas.width, canvas.height).data;
    let cleared = 0;
    const step = 16;
    for (let i = 3; i < data.length; i += 4 * step) {
      if (data[i] < 40) cleared++;
    }
    const ratio = cleared / (data.length / (4 * step));
    setScratchPct(Math.min(100, Math.round((ratio / 0.34) * 100)));
    if (ratio > 0.34 && !doneRef.current) {
      doneRef.current = true;
      onReveal();
    }
  };

  return (
    <div className="space-y-2">
      <div
        className="relative h-44 w-full overflow-hidden rounded-3xl border-2 p-5 text-center shadow-xl sm:h-48 sm:p-6"
        style={{
          background: isDark
            ? 'linear-gradient(145deg, #271b38 0%, #1c1429 60%, #2f182d 100%)'
            : 'linear-gradient(145deg, #fffaf0 0%, #f9efe1 60%, #f6e4ea 100%)',
          borderColor: isDark ? 'rgba(232, 196, 136, 0.58)' : 'rgba(201, 155, 91, 0.72)',
        }}
      >
        {/* Subtle Inner Stationery Heirloom Frame */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-2.5 rounded-2xl border border-dashed"
          style={{
            borderColor: isDark ? 'rgba(232, 196, 136, 0.32)' : 'rgba(155, 68, 94, 0.28)',
          }}
        />

        <div className="relative z-0 flex h-full flex-col items-center justify-center gap-2 px-2">
          <span
            className="text-[10px] font-bold tracking-[0.24em] uppercase"
            style={{ color: isDark ? '#e8c488' : '#9b445e' }}
          >
            สุขสันต์วันเกิดนะ · Dec 8, 2006
          </span>
          <p
            className="font-display max-w-lg text-xl leading-snug font-bold sm:text-2xl"
            style={{ color: isDark ? '#fbf5ed' : '#231a16' }}
          >
            Happy 20th Birthday, Sudiksha
          </p>
          <p
            className="max-w-md text-xs leading-relaxed font-medium italic sm:text-sm"
            style={{ color: isDark ? '#e6d5df' : '#5a4a42' }}
          >
            Hope you stay happy, a little chaotic, and full of the things you love.
          </p>
        </div>

        {!revealed && (
          <canvas
            ref={canvasRef}
            width={560}
            height={200}
            onPointerDown={(e) => {
              drawingRef.current = true;
              e.currentTarget.setPointerCapture(e.pointerId);
              scratchAt(e.clientX, e.clientY);
            }}
            onPointerMove={(e) => {
              if (!drawingRef.current) return;
              scratchAt(e.clientX, e.clientY);
            }}
            onPointerUp={() => {
              drawingRef.current = false;
            }}
            onPointerCancel={() => {
              drawingRef.current = false;
            }}
            data-cursor="interactive"
            className="absolute inset-0 z-10 h-full w-full cursor-crosshair touch-none"
          />
        )}
      </div>

      {!revealed && (
        <div className="flex items-center justify-between px-1 text-[10px] font-semibold" style={{ color: 'var(--text-muted)' }}>
          <span>Rub across the metallic gold foil</span>
          <span className="tabular-nums" style={{ color: 'var(--accent-gold-text)' }}>
            {scratchPct}% revealed
          </span>
        </div>
      )}
    </div>
  );
}

interface BirthdayIslandSectionProps {
  fullScreen?: boolean;
  completedMissions: readonly string[];
  onCompleteMission: (missionId: MissionId) => void;
  onUnlockAllMissions: () => void;
  onBreakGlassEnterHome: () => void;
}

export function BirthdayIslandSection({
  fullScreen = false,
  completedMissions,
  onCompleteMission,
  onUnlockAllMissions,
  onBreakGlassEnterHome,
}: BirthdayIslandSectionProps) {
  const { isDark } = useTheme();
  const {
    isPlaying,
    togglePlayPause,
    startBirthdayParty,
    activeRole,
    crossfadeToAmbient,
    crossfadeToParty,
  } = useAudio();

  const moveInputRef = useRef<MoveInput>({ x: 0, z: 0 });
  const walkTargetRef = useRef<[number, number] | null>(null);
  const padOriginRef = useRef<{ x: number; y: number; active: boolean }>({
    x: 0,
    y: 0,
    active: false,
  });
  const landingTimerRef = useRef<number | null>(null);
  const cakeGagTimersRef = useRef<number[]>([]);

  const [nearbyMissionId, setNearbyMissionId] = useState<MissionId | null>(null);
  const [nearbyCanvas, setNearbyCanvas] = useState<IslandCanvasSpot | null>(null);
  const [unlockedCanvasIds, setUnlockedCanvasIds] = useState<string[]>([]);
  const [selectedMissionId, setSelectedMissionId] = useState<MissionId | null>('photo-frame');
  const [zoomedCanvas, setZoomedCanvas] = useState<IslandCanvasSpot | null>(null);
  const [zoomedStationId, setZoomedStationId] = useState<'cake-cut' | 'gift-scratch' | 'coffee-bar' | null>(null);
  const [nearbyCoffee, setNearbyCoffee] = useState(false);
  const [coffeeBrewPhase, setCoffeeBrewPhase] = useState<CoffeeBrewPhase>('building');
  const [cakeStage, setCakeStage] = useState<CakeStage3D>('unlit');
  const [cakeGagPhase, setCakeGagPhase] = useState<CakeGagPhase>('none');
  const [hasFaceIcing, setHasFaceIcing] = useState(false);
  const [isDancingOnFloor, setIsDancingOnFloor] = useState(true);
  const [isRelaxing, setIsRelaxing] = useState(false);
  const [jumpSignal, setJumpSignal] = useState(0);
  const [giftOpened, setGiftOpened] = useState(false);
  const [balloonPhase, setBalloonPhase] = useState<BalloonPhase3D>('idle');
  const [balloonCityIndex, setBalloonCityIndex] = useState(0);
  const [balloonAutoPlay, setBalloonAutoPlay] = useState(true);
  const [flightThrustActive, setFlightThrustActive] = useState(false);
  const [flightLegProgress, setFlightLegProgress] = useState(0);
  const [cloudWipeProgress, setCloudWipeProgress] = useState(0);
  const [showCityTerrain, setShowCityTerrain] = useState(false);
  const wipeActiveRef = useRef(false);
  const wipeTargetRef = useRef<{ type: 'enter-cities' | 'set-city' | 'return-island'; cityIdx?: number } | null>(null);
  const flightLegProgressRef = useRef(0);
  const balloonCityIndexRef = useRef(0);
  balloonCityIndexRef.current = balloonCityIndex;
  const onCompleteMissionRef = useRef(onCompleteMission);
  onCompleteMissionRef.current = onCompleteMission;
  const flightThrustRef = useRef(false);
  flightThrustRef.current = flightThrustActive;

  const [skippedToFinale, setSkippedToFinale] = useState(false);
  const [isBrowserFullscreen, setIsBrowserFullscreen] = useState(false);

  const clearCakeGagTimers = useCallback(() => {
    cakeGagTimersRef.current.forEach((id) => window.clearTimeout(id));
    cakeGagTimersRef.current = [];
  }, []);

  useEffect(() => {
    const syncFs = () => setIsBrowserFullscreen(Boolean(document.fullscreenElement));
    document.addEventListener('fullscreenchange', syncFs);
    return () => {
      document.removeEventListener('fullscreenchange', syncFs);
      if (landingTimerRef.current) window.clearTimeout(landingTimerRef.current);
      clearCakeGagTimers();
    };
  }, [clearCakeGagTimers]);

  const completedCount = useMemo(
    () => ISLAND_MISSIONS.filter((m) => completedMissions.includes(m.id)).length,
    [completedMissions]
  );
  const allCompleted = completedCount === ISLAND_MISSIONS.length;
  const readyForHome = allCompleted || skippedToFinale;

  const promptedMission = useMemo(() => {
    if (nearbyCanvas) {
      return ISLAND_MISSIONS.find((m) => m.id === nearbyCanvas.missionId) ?? null;
    }
    const targetId = nearbyMissionId ?? selectedMissionId;
    return ISLAND_MISSIONS.find((m) => m.id === targetId) ?? null;
  }, [nearbyCanvas, nearbyMissionId, selectedMissionId]);

  const unlockCanvasSpot = useCallback((spot: IslandCanvasSpot) => {
    setUnlockedCanvasIds((prev) => {
      if (prev.includes(spot.id)) return prev;
      if (!window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
        confetti({
          particleCount: 36,
          spread: 62,
          origin: { y: 0.48 },
          colors: ['#fbbf24', '#f472b6', '#1e3a8a', '#faf7f2'],
        });
      }
      return [...prev, spot.id];
    });
  }, []);

  const handleNearbyCanvasChange = useCallback(
    (spot: IslandCanvasSpot | null) => {
      setNearbyCanvas(spot);
      if (spot) {
        unlockCanvasSpot(spot);
      }
    },
    [unlockCanvasSpot]
  );

  const handleOpenCanvasZoom = useCallback(
    (spot: IslandCanvasSpot) => {
      setIsRelaxing(false);
      unlockCanvasSpot(spot);
      setZoomedStationId(null);
      setZoomedCanvas(spot);
      setSelectedMissionId(spot.missionId);
      if (spot.kind === 'dance') {
        setIsDancingOnFloor(true);
        if (activeRole !== 'birthdayParty') {
          void crossfadeToParty(0.55);
        } else if (!isPlaying) {
          void startBirthdayParty();
        }
      }
    },
    [unlockCanvasSpot, activeRole, crossfadeToParty, isPlaying, startBirthdayParty]
  );

  const triggerCloudWipe = useCallback(
    (target: { type: 'enter-cities' | 'set-city' | 'return-island'; cityIdx?: number }) => {
      if (wipeActiveRef.current) return;
      wipeActiveRef.current = true;
      wipeTargetRef.current = target;
      setCloudWipeProgress(0.02);

      let switched = false;
      const start = performance.now();
      // 2.3s total wipe: ~0.58s close-in -> ~1.15s 100% pure clouds (swap at midpoint) -> ~0.58s part
      const durationMs = 2300;

      const step = (now: number) => {
        const p = Math.min(1, (now - start) / durationMs);
        setCloudWipeProgress(p);

        if (p >= 0.5 && !switched && wipeTargetRef.current) {
          switched = true;
          const action = wipeTargetRef.current;
          if (action.type === 'enter-cities') {
            setShowCityTerrain(true);
            balloonCityIndexRef.current = 0;
            setBalloonCityIndex(0);
            flightLegProgressRef.current = 0;
            setFlightLegProgress(0);
            setBalloonPhase('cruising');
          } else if (action.type === 'set-city') {
            const nextIdx = action.cityIdx ?? 0;
            setShowCityTerrain(true);
            setBalloonPhase('cruising');
            balloonCityIndexRef.current = nextIdx;
            setBalloonCityIndex(nextIdx);
            flightLegProgressRef.current = 0;
            setFlightLegProgress(0);
          } else if (action.type === 'return-island') {
            setShowCityTerrain(false);
            setFlightThrustActive(false);
            setBalloonPhase('landing');
            onCompleteMissionRef.current('balloon-flight');
          }
        }

        if (p < 1) {
          landingTimerRef.current = window.requestAnimationFrame(step);
        } else {
          wipeActiveRef.current = false;
          wipeTargetRef.current = null;
          setCloudWipeProgress(0);
          landingTimerRef.current = null;
        }
      };

      landingTimerRef.current = window.requestAnimationFrame(step);
    },
    []
  );

  const clearBalloonTimers = useCallback(() => {
    if (landingTimerRef.current) {
      window.cancelAnimationFrame(landingTimerRef.current);
      window.clearTimeout(landingTimerRef.current);
      landingTimerRef.current = null;
    }
    wipeActiveRef.current = false;
  }, []);

  const handleBalloonLanded = useCallback(() => {
    clearBalloonTimers();
    setBalloonPhase('idle');
    setShowCityTerrain(false);
    setCloudWipeProgress(0);
    flightLegProgressRef.current = 0;
    setFlightLegProgress(0);
    onCompleteMissionRef.current('balloon-flight');
    if (!window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      confetti({
        particleCount: 65,
        spread: 75,
        origin: { y: 0.65 },
        colors: ['#fbbf24', '#f472b6', '#1e3a8a', '#faf7f2'],
      });
    }
  }, [clearBalloonTimers]);

  const startBalloonFlight = useCallback(() => {
    clearBalloonTimers();
    setZoomedCanvas(null);
    setZoomedStationId(null);
    setSelectedMissionId('balloon-flight');
    setBalloonCityIndex(0);
    flightLegProgressRef.current = 0;
    setFlightLegProgress(0);
    setCloudWipeProgress(0);
    setShowCityTerrain(false);
    setBalloonAutoPlay(true);
    setFlightThrustActive(false);
    setBalloonPhase('rising');
  }, [clearBalloonTimers]);

  const landBalloonOnIsland = useCallback(() => {
    if (balloonPhase === 'idle' || balloonPhase === 'landing') return;
    setBalloonAutoPlay(false);
    setFlightThrustActive(false);
    triggerCloudWipe({ type: 'return-island' });
  }, [balloonPhase, triggerCloudWipe]);

  // Stage 1 ascent timing -> cloud bank wipe into full-width Sikandrabad
  useEffect(() => {
    if (balloonPhase !== 'rising') return;
    const t = window.setTimeout(() => {
      triggerCloudWipe({ type: 'enter-cities' });
    }, 1650);
    return () => window.clearTimeout(t);
  }, [balloonPhase, triggerCloudWipe]);

  // Stage 2 continuous sideways flight across full-width cities via Arrow keys, Arrow button, or Auto-Cruise
  useEffect(() => {
    if (balloonPhase !== 'cruising') return;
    let rafId = 0;
    let lastTime = performance.now();

    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;

      if (!wipeActiveRef.current) {
        const rate = flightThrustRef.current ? 0.45 : balloonAutoPlay ? 0.14 : 0;
        if (rate > 0) {
          const next = Math.min(1, flightLegProgressRef.current + rate * dt);
          flightLegProgressRef.current = next;
          setFlightLegProgress(next);
          if (next >= 1) {
            const currentIdx = balloonCityIndexRef.current;
            if (currentIdx < BALLOON_ROUTE_STOPS.length - 1) {
              triggerCloudWipe({ type: 'set-city', cityIdx: currentIdx + 1 });
            } else {
              triggerCloudWipe({ type: 'return-island' });
            }
          }
        }
      }
      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafId);
  }, [balloonPhase, balloonAutoPlay, triggerCloudWipe]);

  const handleEnterRelax = useCallback(() => {
    setZoomedCanvas(null);
    setZoomedStationId(null);
    setIsRelaxing(true);
    if (isPlaying && activeRole !== 'ambientVibe') {
      void crossfadeToAmbient(0.45);
    }
  }, [isPlaying, activeRole, crossfadeToAmbient]);

  const handleExitRelax = useCallback(() => {
    setIsRelaxing(false);
  }, []);

  const handleSelectRelax = useCallback(() => {
    setZoomedCanvas(null);
    setZoomedStationId(null);
    walkTargetRef.current = [RELAX_SPOT.position[0], RELAX_SPOT.position[2]];
    setIsRelaxing(true);
    if (isPlaying && activeRole !== 'ambientVibe') {
      void crossfadeToAmbient(0.45);
    }
  }, [isPlaying, activeRole, crossfadeToAmbient]);

  const handleToggleRelaxAudio = () => {
    if (!isPlaying) {
      void crossfadeToAmbient(0.5);
    } else if (activeRole !== 'ambientVibe') {
      void crossfadeToAmbient(0.5);
    } else {
      void togglePlayPause();
    }
  };

  const handleSelectCoffee = useCallback(() => {
    setIsRelaxing(false);
    setZoomedCanvas(null);
    walkTargetRef.current = [COFFEE_SPOT.position[0], COFFEE_SPOT.position[2] + 1.2];
    setZoomedStationId('coffee-bar');
  }, []);

  const launchMissionInWorld = useCallback(
    (missionId: MissionId) => {
      setIsRelaxing(false);
      if (missionId === 'photo-frame') {
        const firstPhoto = ISLAND_CANVASES.find((c) => c.kind === 'photo');
        if (firstPhoto) {
          walkTargetRef.current = [firstPhoto.position[0], firstPhoto.position[2]];
          handleOpenCanvasZoom(firstPhoto);
        }
        return;
      }
      if (missionId === 'dance-floor') {
        const dance = ISLAND_CANVASES.find((c) => c.kind === 'dance');
        if (dance) {
          walkTargetRef.current = [dance.position[0], dance.position[2]];
          handleOpenCanvasZoom(dance);
        }
        return;
      }
      if (missionId === 'cake-cut') {
        setZoomedCanvas(null);
        setSelectedMissionId('cake-cut');
        setZoomedStationId('cake-cut');
        return;
      }
      if (missionId === 'gift-scratch') {
        setZoomedCanvas(null);
        setSelectedMissionId('gift-scratch');
        setZoomedStationId('gift-scratch');
        return;
      }
      if (missionId === 'balloon-flight') {
        startBalloonFlight();
      }
    },
    [handleOpenCanvasZoom, startBalloonFlight]
  );

  const handleSelectMission = useCallback(
    (mission: IslandMission) => {
      setSelectedMissionId(mission.id);
      walkTargetRef.current = [mission.position[0], mission.position[2]];
      launchMissionInWorld(mission.id);
    },
    [launchMissionInWorld]
  );

  const handleOpenPromptedMission = useCallback(() => {
    if (nearbyCanvas) {
      handleOpenCanvasZoom(nearbyCanvas);
      return;
    }
    if (!promptedMission) return;
    launchMissionInWorld(promptedMission.id);
  }, [nearbyCanvas, promptedMission, handleOpenCanvasZoom, launchMissionInWorld]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA') return;

      if (e.code === 'Escape') {
        if (isRelaxing) {
          setIsRelaxing(false);
          return;
        }
        if (zoomedCanvas) {
          setZoomedCanvas(null);
          return;
        }
        if (zoomedStationId) {
          setZoomedStationId(null);
          return;
        }
        if (balloonPhase !== 'idle' && balloonPhase !== 'landing') {
          landBalloonOnIsland();
          return;
        }
      }

      if (
        balloonPhase === 'cruising' &&
        (e.code === 'ArrowRight' || e.code === 'ArrowUp' || e.code === 'KeyD' || e.code === 'KeyW')
      ) {
        e.preventDefault();
        setFlightThrustActive(true);
        return;
      }

      if (
        e.code === 'Space' &&
        !zoomedCanvas &&
        !zoomedStationId &&
        balloonPhase === 'idle'
      ) {
        e.preventDefault();
        setJumpSignal((n) => n + 1);
        return;
      }

      if (
        e.code === 'KeyE' &&
        !zoomedCanvas &&
        !zoomedStationId &&
        balloonPhase === 'idle'
      ) {
        if (nearbyCoffee && !promptedMission) {
          e.preventDefault();
          handleSelectCoffee();
          return;
        }
        if (promptedMission) {
          e.preventDefault();
          handleOpenPromptedMission();
        }
      }
    };
    const onKeyUp = (e: KeyboardEvent) => {
      if (
        e.code === 'ArrowRight' ||
        e.code === 'ArrowUp' ||
        e.code === 'KeyD' ||
        e.code === 'KeyW'
      ) {
        setFlightThrustActive(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
    };
  }, [
    promptedMission,
    nearbyCoffee,
    isRelaxing,
    zoomedCanvas,
    zoomedStationId,
    balloonPhase,
    handleSelectCoffee,
    handleOpenPromptedMission,
    landBalloonOnIsland,
  ]);

  const setDirection = (x: number, z: number) => {
    walkTargetRef.current = null;
    moveInputRef.current = { x, z };
  };

  const handleToggleBrowserFullscreen = async () => {
    try {
      if (!document.fullscreenElement) {
        await document.documentElement.requestFullscreen();
      } else {
        await document.exitFullscreen();
      }
    } catch {
      // Ignore fullscreen blocks in preview panes
    }
  };

  const handleIslandAudio = () => {
    if (isPlaying) {
      void togglePlayPause();
    } else {
      void startBirthdayParty();
    }
  };

  const handleCycleCanvas = (dir: 1 | -1) => {
    if (!zoomedCanvas) return;
    const idx = ISLAND_CANVASES.findIndex((c) => c.id === zoomedCanvas.id);
    const next = ISLAND_CANVASES[(idx + dir + ISLAND_CANVASES.length) % ISLAND_CANVASES.length];
    if (next) handleOpenCanvasZoom(next);
  };

  const handleRevealGiftWish = () => {
    setGiftOpened(true);
    onCompleteMission('gift-scratch');
    if (!window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      confetti({
        particleCount: 70,
        spread: 75,
        origin: { y: 0.65 },
        colors: ['#1e3a8a', '#f472b6', '#fbbf24', '#be185d'],
      });
    }
  };

  const runCakeToFaceGag = useCallback(() => {
    clearCakeGagTimers();
    setCakeGagPhase('none');
    setHasFaceIcing(false);

    const t1 = window.setTimeout(() => {
      setCakeGagPhase('grab-slice');
    }, 450);

    const t2 = window.setTimeout(() => {
      setCakeGagPhase('smudge-face');
      setHasFaceIcing(true);
      if (!window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
        confetti({
          particleCount: 92,
          spread: 95,
          origin: { x: 0.42, y: 0.52 },
          colors: ['#f472b6', '#fffaf5', '#fbbf24', '#1e3a8a', '#2e1065'],
        });
      }
    }, 1350);

    const t3 = window.setTimeout(() => {
      setCakeGagPhase('done');
    }, 3400);

    // Keep frosting smudge visible on Sudiksha's face after sequence completes!
    cakeGagTimersRef.current = [t1, t2, t3];
  }, [clearCakeGagTimers]);

  const handleSliceCake = () => {
    setCakeStage('sliced');
    onCompleteMission('cake-cut');
    if (!window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      confetti({
        particleCount: 85,
        spread: 80,
        origin: { y: 0.6 },
        colors: ['#fbbf24', '#f472b6', '#1e3a8a', '#be185d'],
      });
    }
    runCakeToFaceGag();
  };

  const isInWorldActivityActive =
    Boolean(zoomedCanvas) || Boolean(zoomedStationId) || balloonPhase !== 'idle';

  const currentCity = BALLOON_ROUTE_STOPS[balloonCityIndex] ?? BALLOON_ROUTE_STOPS[0];

  const sceneElement = (
    <CanvasErrorBoundary
      fallback={
        <div className="flex h-full flex-col items-center justify-center gap-3 p-6 text-center text-[#faf7f2]">
          <p className="font-display text-2xl font-semibold">
            Sudiksha&apos;s Birthday Island Hub
          </p>
          <p className="max-w-md text-xs text-[#e2ddf0]">
            3D WebGL preview is unavailable on this device—select any station
            from the dock to explore each celebration step.
          </p>
        </div>
      }
    >
      <IslandWorldScene
        completedMissions={completedMissions}
        unlockedCanvasIds={unlockedCanvasIds}
        nearbyMissionId={nearbyMissionId}
        zoomedCanvas={zoomedCanvas}
        zoomedStationId={zoomedStationId}
        cakeStage={cakeStage}
        cakeGagPhase={cakeGagPhase}
        hasFaceIcing={hasFaceIcing}
        isDancingOnFloor={isDancingOnFloor}
        isRelaxing={isRelaxing}
        isMusicPlaying={isPlaying}
        coffeeBrewPhase={coffeeBrewPhase}
        jumpSignal={jumpSignal}
        giftOpened={giftOpened}
        balloonPhase={balloonPhase}
        balloonCityIndex={balloonCityIndex}
        flightThrustActive={flightThrustActive}
        flightLegProgress={flightLegProgress}
        cloudWipeProgress={cloudWipeProgress}
        showCityTerrain={showCityTerrain}
        moveInputRef={moveInputRef}
        walkTargetRef={walkTargetRef}
        onNearbyChange={setNearbyMissionId}
        onNearbyCanvasChange={handleNearbyCanvasChange}
        onNearbyCoffeeChange={setNearbyCoffee}
        onSelectBeacon={handleSelectMission}
        onSelectCanvas={handleOpenCanvasZoom}
        onSelectRelax={handleSelectRelax}
        onSelectCoffee={handleSelectCoffee}
        onEnterRelax={handleEnterRelax}
        onExitRelax={handleExitRelax}
        onBalloonLanded={handleBalloonLanded}
      />
    </CanvasErrorBoundary>
  );

  const hudBottomOffset = fullScreen ? 'bottom-20 sm:bottom-24' : 'bottom-4';
  const { activeValue: visibleCanvas, isExiting: isCanvasExiting } = useAnimatedPresence(zoomedCanvas);
  const { activeValue: visibleStation, isExiting: isStationExiting } =
    useAnimatedPresence(zoomedStationId);
  const { activeValue: visibleBalloonPhase, isExiting: isBalloonExiting } = useAnimatedPresence(
    balloonPhase !== 'idle' ? balloonPhase : null
  );

  const controlsAndOverlays = (
    <>
      {/* 1. In-World Zoomed 3D Photo Canvas OR Starlight Dance Floor HUD */}
      {visibleCanvas && (
        <div
          key={visibleCanvas.id}
          className={`island-pastel-glass ${
            isCanvasExiting ? 'panel-animate-exit pointer-events-none' : 'panel-animate-enter'
          } absolute inset-x-4 z-20 mx-auto flex max-w-xl flex-col gap-3 rounded-3xl p-4 shadow-2xl ${hudBottomOffset}`}
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <p
                className="text-[10px] font-bold tracking-widest uppercase"
                style={{ color: 'var(--accent-pink-text)' }}
              >
                {visibleCanvas.kind === 'dance' ? '3D Dance Floor Station' : '3D Photo Canvas'}
              </p>
              <h3 className="font-display text-xl font-bold" style={{ color: 'var(--text-primary)' }}>
                {visibleCanvas.title}
              </h3>
              <p className="text-xs" style={{ color: 'var(--text-secondary)' }}>
                {visibleCanvas.caption}
              </p>
            </div>

            <button
              type="button"
              data-cursor="interactive"
              onClick={() => setZoomedCanvas(null)}
              className="island-pastel-pill interactive-pill rounded-full px-3.5 py-1.5 text-xs font-semibold hover:border-[#f472b6]"
            >
              ← Back to Island
            </button>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2">
            {visibleCanvas.kind === 'dance' ? (
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  data-cursor="interactive"
                  onClick={() => setIsDancingOnFloor((prev) => !prev)}
                  className="island-pastel-cta interactive-pill inline-flex items-center gap-1.5 rounded-full px-4 py-1.5 text-xs font-semibold"
                >
                  {isDancingOnFloor ? (
                    <>
                      <Pause className="h-3.5 w-3.5" />
                      <span>Stop Dancing</span>
                    </>
                  ) : (
                    <>
                      <Play className="h-3.5 w-3.5" />
                      <span>Start Dancing 💃</span>
                    </>
                  )}
                </button>
                <span className="text-[11px] font-medium" style={{ color: 'var(--text-secondary)' }}>
                  {isDancingOnFloor ? 'Grooving on glowing tiles ✨' : 'Resting on stage'}
                </span>
              </div>
            ) : (
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  data-cursor="interactive"
                  onClick={() => handleCycleCanvas(-1)}
                  className="island-pastel-pill interactive-pill rounded-full px-3 py-1.5 text-xs font-semibold"
                >
                  ← Prev Photo
                </button>
                <button
                  type="button"
                  data-cursor="interactive"
                  onClick={() => handleCycleCanvas(1)}
                  className="island-pastel-pill interactive-pill rounded-full px-3 py-1.5 text-xs font-semibold"
                >
                  Next Photo →
                </button>
              </div>
            )}

            <button
              type="button"
              data-cursor="interactive"
              onClick={() => {
                onCompleteMission(visibleCanvas.missionId);
                setZoomedCanvas(null);
              }}
              className="island-pastel-cta interactive-pill inline-flex items-center gap-1.5 rounded-full px-4 py-1.5 text-xs font-semibold"
            >
              <CheckCircle2 className="h-3.5 w-3.5" />
              <span>Mark Explored</span>
            </button>
          </div>
        </div>
      )}

      {/* 2. In-World 3D Cake Cut HUD (Directly Over Zoomed 3D Cake) */}
      {visibleStation === 'cake-cut' && (
        <div
          className={`island-pastel-glass ${
            isStationExiting ? 'panel-animate-exit pointer-events-none' : 'panel-animate-enter'
          } absolute inset-x-4 z-20 mx-auto flex max-w-xl flex-col gap-3 rounded-3xl p-4 shadow-2xl ${hudBottomOffset}`}
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <p
                className="text-[10px] font-bold tracking-widest uppercase"
                style={{ color: 'var(--accent-pink-text)' }}
              >
                3D Birthday Cake Station
              </p>
              <h3 className="font-display text-lg font-bold sm:text-xl" style={{ color: 'var(--text-primary)' }}>
                {cakeStage === 'unlit' && 'Light the Birthday Candles'}
                {cakeStage === 'lit' && 'Make a Wish & Blow Out the Flame'}
                {cakeStage === 'blown' && 'Candles Out — Cut Your 3D Cake Slice!'}
                {cakeStage === 'sliced' && (
                  cakeGagPhase === 'grab-slice'
                    ? 'Ruko zara — Companion grabbed a slice! 👀🍰'
                    : cakeGagPhase === 'smudge-face' || cakeGagPhase === 'done'
                      ? 'Sudiksha: "Mistri maan jaao!! 😭🍰" · Caught in 4K 📸💀'
                      : 'First Slice Cut for Sudiksha! 🎂'
                )}
              </h3>
            </div>

            <button
              type="button"
              data-cursor="interactive"
              onClick={() => setZoomedStationId(null)}
              className="island-pastel-pill interactive-pill rounded-full px-3.5 py-1.5 text-xs font-semibold hover:border-[#f472b6]"
            >
              ← Back to Island
            </button>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-2">
              {cakeStage === 'unlit' && (
                <button
                  type="button"
                  data-cursor="interactive"
                  onClick={() => setCakeStage('lit')}
                  className="island-pastel-cta interactive-pill inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-xs font-semibold"
                >
                  <Flame className="h-3.5 w-3.5" />
                  <span>Light Candles</span>
                </button>
              )}

              {cakeStage === 'lit' && (
                <button
                  type="button"
                  data-cursor="interactive"
                  onClick={() => setCakeStage('blown')}
                  className="island-pastel-cta interactive-pill inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-xs font-semibold"
                >
                  <Wind className="h-3.5 w-3.5" />
                  <span>Blow Out Candles</span>
                </button>
              )}

              {cakeStage === 'blown' && (
                <button
                  type="button"
                  data-cursor="interactive"
                  onClick={handleSliceCake}
                  className="island-pastel-cta interactive-pill inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-xs font-semibold"
                >
                  <Utensils className="h-3.5 w-3.5" />
                  <span>Cut 3D Slice ✨</span>
                </button>
              )}

              {cakeStage === 'sliced' && (
                <>
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-[#818cf8]/55 bg-[#e0e7ff] px-3 py-1.5 text-xs font-semibold text-[#3730a3]">
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    <span>
                      {hasFaceIcing ? 'Frosting Smudge Active 🍰' : 'Cake Mission Celebrated'}
                    </span>
                  </span>
                  <button
                    type="button"
                    data-cursor="interactive"
                    onClick={runCakeToFaceGag}
                    className="island-pastel-cta interactive-pill rounded-full px-3 py-1.5 text-xs font-semibold"
                  >
                    Replay Cake Boop 🍰
                  </button>
                  {hasFaceIcing && (
                    <button
                      type="button"
                      data-cursor="interactive"
                      onClick={() => setHasFaceIcing(false)}
                      className="island-pastel-pill interactive-pill rounded-full px-3 py-1.5 text-xs font-semibold"
                    >
                      Wipe Smudge ✨
                    </button>
                  )}
                  <button
                    type="button"
                    data-cursor="interactive"
                    onClick={() => {
                      clearCakeGagTimers();
                      setCakeGagPhase('none');
                      setCakeStage('unlit');
                    }}
                    className="island-pastel-pill interactive-pill rounded-full px-3 py-1.5 text-xs font-semibold"
                  >
                    Relight Cake
                  </button>
                </>
              )}
            </div>
          </div>
        </div>
      )}

      {/* 3. In-World 3D Gift Scratch HUD (Large Vintage Keepsake Scratch Card) */}
      {visibleStation === 'gift-scratch' && (
        <div
          className={`island-pastel-glass ${
            isStationExiting ? 'panel-animate-exit pointer-events-none' : 'panel-animate-enter'
          } absolute inset-x-4 z-20 mx-auto flex max-w-2xl flex-col gap-3 rounded-3xl p-5 shadow-2xl ${hudBottomOffset}`}
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <p
                className="text-[10px] font-bold tracking-widest uppercase"
                style={{ color: 'var(--accent-pink-text)' }}
              >
                3D Keepsake Gift Station
              </p>
              <h3 className="font-display text-lg font-bold" style={{ color: 'var(--text-primary)' }}>
                {giftOpened ? 'Gift Unwrapped on Island ✨' : 'Scratch to Open the 3D Gift Box'}
              </h3>
            </div>

            <button
              type="button"
              data-cursor="interactive"
              onClick={() => setZoomedStationId(null)}
              className="island-pastel-pill interactive-pill rounded-full px-3.5 py-1.5 text-xs font-semibold hover:border-[#f472b6]"
            >
              ← Back to Island
            </button>
          </div>

          <InlineScratchStrip revealed={giftOpened} onReveal={handleRevealGiftWish} />

          <div className="flex items-center justify-between gap-2 text-xs">
            {!giftOpened ? (
              <button
                type="button"
                data-cursor="interactive"
                onClick={handleRevealGiftWish}
                className="island-pastel-cta interactive-pill inline-flex items-center gap-1.5 rounded-full px-4 py-1.5 text-xs font-semibold"
              >
                <Sparkles className="h-3.5 w-3.5" />
                <span>Open Gift Wish</span>
              </button>
            ) : (
              <span
                className="inline-flex items-center gap-1.5 font-semibold"
                style={{ color: 'var(--accent-pink-text)' }}
              >
                <CheckCircle2 className="h-4 w-4" />
                <span>Dec 8 Wish Unwrapped!</span>
              </span>
            )}
          </div>
        </div>
      )}

      {/* 3b. In-World 3D Subway-Style Coffee Builder HUD */}
      {visibleStation === 'coffee-bar' && (
        <div className={isStationExiting ? 'panel-animate-exit pointer-events-none' : undefined}>
          <CoffeeBuilderPanel
            brewPhase={coffeeBrewPhase}
            onBrewPhaseChange={setCoffeeBrewPhase}
            onClose={() => setZoomedStationId(null)}
            hudBottomOffset={hudBottomOffset}
          />
        </div>
      )}

      {/* 4. In-World 3D Balloon Flight: Minimal Bottom Route Progress Indicator & City Badge */}
      {visibleBalloonPhase && (
        <div
          className={`island-pastel-glass ${
            isBalloonExiting ? 'panel-animate-exit pointer-events-none' : 'panel-animate-enter'
          } absolute inset-x-3 z-20 mx-auto flex max-w-2xl flex-col gap-2.5 rounded-3xl p-3.5 shadow-2xl sm:px-5 ${hudBottomOffset}`}
        >
          <div className="flex flex-wrap items-center justify-between gap-2.5">
            <div className="flex items-center gap-2.5">
              <div
                className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full border ${
                  isDark
                    ? 'border-[#e8c488]/60 bg-[#2a2042]/90'
                    : 'border-[#5c3d63]/45 bg-[#ebe1ee]'
                }`}
              >
                <MapPin className="h-4 w-4" style={{ color: isDark ? '#e8c488' : '#5c3d63' }} />
              </div>
              <div>
                <p
                  className="text-[10px] font-bold tracking-widest uppercase"
                  style={{ color: isDark ? '#e8c488' : '#5c3d63' }}
                >
                  {balloonPhase === 'rising' && 'Stage 1 · Climbing Into Sky'}
                  {balloonPhase === 'cruising' &&
                    `Stage 2 · Flying Over ${currentCity.name} (${currentCity.altitude})`}
                  {balloonPhase === 'landing' && 'Stage 3 · Descending Gently Back to Island'}
                </p>
                <p className="text-xs" style={{ color: 'var(--text-secondary)' }}>
                  {balloonPhase === 'rising'
                    ? 'Passing through clouds as sky cities unfold below...'
                    : `${currentCity.landmark} — ${currentCity.subtitle}`}
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              {balloonPhase === 'cruising' && (
                <>
                  <button
                    type="button"
                    data-cursor="interactive"
                    onPointerDown={() => setFlightThrustActive(true)}
                    onPointerUp={() => setFlightThrustActive(false)}
                    onPointerLeave={() => setFlightThrustActive(false)}
                    onPointerCancel={() => setFlightThrustActive(false)}
                    onClick={() => {
                      if (!wipeActiveRef.current) {
                        const next = Math.min(1, flightLegProgressRef.current + 0.28);
                        flightLegProgressRef.current = next;
                        setFlightLegProgress(next);
                        if (next >= 1) {
                          if (balloonCityIndex < BALLOON_ROUTE_STOPS.length - 1) {
                            triggerCloudWipe({ type: 'set-city', cityIdx: balloonCityIndex + 1 });
                          } else {
                            triggerCloudWipe({ type: 'return-island' });
                          }
                        }
                      }
                    }}
                    className={`island-pastel-cta interactive-pill inline-flex items-center gap-1.5 rounded-full px-3.5 py-1 text-[11px] font-bold transition-transform ${
                      flightThrustActive ? 'scale-105 ring-2 ring-[#818cf8]' : ''
                    }`}
                  >
                    <ArrowRight className="h-3.5 w-3.5" />
                    <span>
                      {balloonCityIndex < BALLOON_ROUTE_STOPS.length - 1
                        ? 'Next City →'
                        : 'Return to Island →'}
                    </span>
                  </button>

                  <button
                    type="button"
                    data-cursor="interactive"
                    onClick={() => setBalloonAutoPlay((prev) => !prev)}
                    className="island-pastel-pill interactive-pill rounded-full px-3 py-1 text-[11px] font-semibold hover:border-[#f472b6]"
                  >
                    {balloonAutoPlay ? 'Pause Auto-Fly' : 'Resume Auto-Fly'}
                  </button>
                </>
              )}

              <button
                type="button"
                data-cursor="interactive"
                disabled={balloonPhase === 'landing'}
                onClick={landBalloonOnIsland}
                className="island-pastel-pill interactive-pill rounded-full px-3.5 py-1 text-[11px] font-semibold hover:border-[#f472b6] disabled:opacity-50"
              >
                {balloonPhase === 'landing' ? 'Touching Down...' : 'Land on Island 🪂'}
              </button>
            </div>
          </div>

          {/* Clean Route Progress Track Across the 4 Cities (Includes Continuous Leg Flight Progress) */}
          <div className="space-y-1.5">
            <div className="h-1.5 w-full overflow-hidden rounded-full bg-[#dfd2c6]/60">
              <div
                className="h-full rounded-full bg-gradient-to-r from-[#6f8f7b] via-[#8b6b8d] to-[#c46d85] transition-all duration-150 ease-out"
                style={{
                  width:
                    balloonPhase === 'rising'
                      ? '10%'
                      : balloonPhase === 'landing'
                        ? '100%'
                        : `${Math.min(100, ((balloonCityIndex + flightLegProgress) / BALLOON_ROUTE_STOPS.length) * 100)}%`,
                }}
              />
            </div>

            <div className="grid grid-cols-4 gap-1.5 text-center">
              {BALLOON_ROUTE_STOPS.map((stop, idx) => {
                const isCurrent = balloonPhase === 'cruising' && idx === balloonCityIndex;
                const isReached = balloonPhase === 'cruising' && idx <= balloonCityIndex;
                return (
                  <button
                    key={stop.id}
                    type="button"
                    data-cursor="interactive"
                    disabled={balloonPhase === 'landing'}
                    onClick={() => {
                      if (idx !== balloonCityIndex || balloonPhase !== 'cruising') {
                        triggerCloudWipe({ type: 'set-city', cityIdx: idx });
                      }
                    }}
                    className={`rounded-xl border px-2 py-1 text-[11px] font-semibold transition-colors ${
                      isCurrent
                        ? isDark
                          ? 'border-[#e8c488] bg-[#2a244c]/90 text-[#f3d9a8]'
                          : 'border-[#5c3d63] bg-[#ebe1ee] text-[#3f2645]'
                        : isReached
                          ? isDark
                            ? 'border-[#d887a0]/55 bg-[#4a263e]/85 text-[#f7efe6]'
                            : 'border-[#9b445e]/60 bg-[#f4dfe5] text-[#6d263d]'
                          : isDark
                            ? 'border-[#d18fa0]/25 bg-[#1a152e]/85 text-[#c2b1a8] hover:border-[#e8c488]/60'
                            : 'border-[#946c5c]/32 bg-[#fdf9f1]/95 text-[#44362f] hover:border-[#9b445e]'
                    }`}
                  >
                    <span className="block truncate">{stop.name}</span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* 5. Default Exploration Controls (D-Pad + Proximity Action Prompt) */}
      {!isInWorldActivityActive && (
        <>
          {/* On-Screen Movement D-Pad + Dedicated Jump Action */}
          <div
            className={`absolute z-20 flex items-end gap-2.5 ${
              fullScreen ? 'bottom-20 left-4 sm:bottom-24 sm:left-6' : 'bottom-3 left-3'
            }`}
          >
            <div
              aria-label="On-screen movement controls"
              onPointerDown={(e) => {
                if ((e.target as HTMLElement).closest('button')) return;
                padOriginRef.current = { x: e.clientX, y: e.clientY, active: true };
                e.currentTarget.setPointerCapture(e.pointerId);
              }}
              onPointerMove={(e) => {
                if (!padOriginRef.current.active) return;
                const dx = e.clientX - padOriginRef.current.x;
                const dy = e.clientY - padOriginRef.current.y;
                const mag = Math.hypot(dx, dy);
                if (mag > 6) {
                  setDirection(dx / mag, dy / mag);
                }
              }}
              onPointerUp={() => {
                padOriginRef.current.active = false;
                setDirection(0, 0);
              }}
              onPointerCancel={() => {
                padOriginRef.current.active = false;
                setDirection(0, 0);
              }}
              className="island-pastel-glass grid grid-cols-3 gap-1 rounded-2xl p-1.5 shadow-lg select-none"
              style={{ touchAction: 'none' }}
            >
              <span />
              <button
                type="button"
                aria-label="Walk north"
                onPointerDown={() => setDirection(0, -1)}
                onPointerUp={() => setDirection(0, 0)}
                onPointerLeave={() => setDirection(0, 0)}
                className={`flex h-8 w-8 items-center justify-center rounded-lg active:scale-95 ${
                  isDark ? 'bg-[#2a2042] text-[#f7efe6]' : 'bg-[#ebe1d4] text-[#382b24]'
                }`}
              >
                <ArrowUp className="h-4 w-4" />
              </button>
              <span />
              <button
                type="button"
                aria-label="Walk west"
                onPointerDown={() => setDirection(-1, 0)}
                onPointerUp={() => setDirection(0, 0)}
                onPointerLeave={() => setDirection(0, 0)}
                className={`flex h-8 w-8 items-center justify-center rounded-lg active:scale-95 ${
                  isDark ? 'bg-[#2a2042] text-[#f7efe6]' : 'bg-[#ebe1d4] text-[#382b24]'
                }`}
              >
                <ArrowLeft className="h-4 w-4" />
              </button>
              <button
                type="button"
                aria-label="Walk south"
                onPointerDown={() => setDirection(0, 1)}
                onPointerUp={() => setDirection(0, 0)}
                onPointerLeave={() => setDirection(0, 0)}
                className={`flex h-8 w-8 items-center justify-center rounded-lg active:scale-95 ${
                  isDark ? 'bg-[#2a2042] text-[#f7efe6]' : 'bg-[#ebe1d4] text-[#382b24]'
                }`}
              >
                <ArrowDown className="h-4 w-4" />
              </button>
              <button
                type="button"
                aria-label="Walk east"
                onPointerDown={() => setDirection(1, 0)}
                onPointerUp={() => setDirection(0, 0)}
                onPointerLeave={() => setDirection(0, 0)}
                className={`flex h-8 w-8 items-center justify-center rounded-lg active:scale-95 ${
                  isDark ? 'bg-[#2a2042] text-[#f7efe6]' : 'bg-[#ebe1d4] text-[#382b24]'
                }`}
              >
                <ArrowRight className="h-4 w-4" />
              </button>
            </div>

            <button
              type="button"
              data-cursor="interactive"
              aria-label="Jump"
              onClick={() => setJumpSignal((n) => n + 1)}
              className="island-pastel-cta flex h-12 items-center gap-1.5 rounded-2xl px-4 text-xs font-bold shadow-lg transition-transform hover:scale-105 active:scale-95"
            >
              <ArrowUp className="h-4 w-4" />
              <span>Jump</span>
              <kbd className="hidden rounded border border-white/40 bg-white/25 px-1.5 py-0.5 text-[9px] text-white sm:inline">
                Space
              </kbd>
            </button>
          </div>

          {isRelaxing ? (
            <div
              className={`panel-animate-enter absolute z-20 flex max-w-xs flex-col items-end gap-2 ${
                fullScreen ? 'right-4 bottom-20 sm:right-6 sm:bottom-24' : 'right-3 bottom-3 sm:right-4 sm:bottom-4'
              }`}
            >
              <div className="island-pastel-glass rounded-2xl p-3 shadow-2xl">
                <div className="flex items-center justify-between gap-3">
                  <div
                    className="flex items-center gap-1.5 text-xs font-bold"
                    style={{ color: 'var(--accent-pink-text)' }}
                  >
                    <Music className="h-3.5 w-3.5" style={{ color: isDark ? '#e8c488' : '#5c3d63' }} />
                    <span>Chill Meadow · ♪ ♫</span>
                  </div>
                  <button
                    type="button"
                    data-cursor="interactive"
                    onClick={handleExitRelax}
                    className="island-pastel-pill rounded-full px-2.5 py-0.5 text-[10px] font-semibold hover:border-[#d4a96a]"
                  >
                    Stand Up
                  </button>
                </div>
                <p className="mt-1 text-[11px] leading-snug" style={{ color: 'var(--text-secondary)' }}>
                  Slow breath, soft music, cozy spot on the blanket — just good energy. Move or Jump anytime to stand.
                </p>
                <button
                  type="button"
                  data-cursor="interactive"
                  onClick={handleToggleRelaxAudio}
                  className="island-pastel-cta interactive-pill mt-2.5 inline-flex w-full items-center justify-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold"
                >
                  <Music className="h-3.5 w-3.5" />
                  <span>
                    {isPlaying && activeRole === 'ambientVibe'
                      ? 'Pause Humming Track'
                      : 'Play Soft Music ♫'}
                  </span>
                </button>
              </div>
            </div>
          ) : nearbyCoffee && !promptedMission ? (
            <div
              className={`panel-animate-enter absolute z-20 flex max-w-xs flex-col items-end gap-2 ${
                fullScreen ? 'right-4 bottom-20 sm:right-6 sm:bottom-24' : 'right-3 bottom-3 sm:right-4 sm:bottom-4'
              }`}
            >
              <div className="island-pastel-glass rounded-2xl p-3 shadow-2xl">
                <div
                  className="flex items-center gap-2 text-xs font-bold"
                  style={{ color: isDark ? '#e8c488' : '#5c3d63' }}
                >
                  <span>☕</span>
                  <span>{COFFEE_SPOT.title}</span>
                </div>
                <p className="mt-1 text-[11px] leading-snug" style={{ color: 'var(--text-secondary)' }}>
                  {COFFEE_SPOT.caption}
                </p>
                <button
                  type="button"
                  data-cursor="interactive"
                  onClick={handleSelectCoffee}
                  className="island-pastel-cta interactive-pill mt-2.5 inline-flex w-full items-center justify-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold"
                >
                  <Play className="h-3.5 w-3.5" />
                  <span>Craft Custom Coffee ☕</span>
                </button>
              </div>
            </div>
          ) : (
            promptedMission && (
            <div
              key={nearbyCanvas?.id ?? promptedMission.id}
              className={`panel-animate-enter absolute z-20 flex max-w-xs flex-col items-end gap-2 ${
                fullScreen ? 'right-4 bottom-20 sm:right-6 sm:bottom-24' : 'right-3 bottom-3 sm:right-4 sm:bottom-4'
              }`}
            >
              <div className="island-pastel-glass rounded-2xl p-3 shadow-2xl">
                <div
                  className="flex items-center gap-2 text-xs font-bold"
                  style={{ color: isDark ? '#e8c488' : '#5c3d63' }}
                >
                  <span>{promptedMission.emoji}</span>
                  <span>{nearbyCanvas ? nearbyCanvas.title : promptedMission.title}</span>
                </div>
                <p className="mt-1 text-[11px] leading-snug" style={{ color: 'var(--text-secondary)' }}>
                  {nearbyCanvas ? nearbyCanvas.caption : promptedMission.description}
                </p>
                <button
                  type="button"
                  data-cursor="interactive"
                  onClick={handleOpenPromptedMission}
                  className="island-pastel-cta interactive-pill mt-2.5 inline-flex w-full items-center justify-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold"
                >
                  {nearbyCanvas?.kind === 'dance' || promptedMission.id === 'dance-floor' ? (
                    <>
                      <Play className="h-3.5 w-3.5" />
                      <span>Dance on Floor 🪩</span>
                    </>
                  ) : nearbyCanvas || promptedMission.id === 'photo-frame' ? (
                    <>
                      <ZoomIn className="h-3.5 w-3.5" />
                      <span>Zoom Into Canvas</span>
                    </>
                  ) : (
                    <>
                      <Play className="h-3.5 w-3.5" />
                      <span>Start 3D Mission</span>
                    </>
                  )}
                </button>
              </div>
            </div>
            )
          )}
        </>
      )}
    </>
  );

  if (fullScreen) {
    return (
      <section
        aria-label="Full-Screen 3D Birthday Island"
        className={`relative h-dvh w-screen overflow-hidden transition-colors duration-300 ${
          isDark ? 'bg-[#0f0c1d]' : 'bg-[#c6d7de]'
        }`}
      >
        <div className="relative isolate z-0 h-full w-full">
          {sceneElement}
          {controlsAndOverlays}
        </div>

        {/* Top Floating Theme-Aware HUD Header */}
        <header className="pointer-events-none fixed inset-x-0 top-0 z-30 flex flex-wrap items-center justify-between gap-2 p-3 sm:p-5">
          <div className="pointer-events-auto island-pastel-glass flex items-center gap-2.5 rounded-full px-3.5 py-2">
            <div className="h-8 w-8 overflow-hidden rounded-full border border-[#d4a66a]/70">
              <img
                src={ASSETS.avatars.cursor.src}
                alt="Sudiksha crest"
                className="h-full w-full scale-150 object-cover object-center"
              />
            </div>
            <div>
              <p
                className="font-display text-base font-bold leading-none sm:text-lg"
                style={{ color: 'var(--text-primary)' }}
              >
                Sudiksha&apos;s Birthday Island
              </p>
              <p
                className="text-[10px] font-semibold tracking-wider uppercase"
                style={{ color: isDark ? '#e8c488' : '#9b445e' }}
              >
                WASD / Arrows · Space Jump · Click Stations · {completedCount}/5 Missions
              </p>
            </div>
          </div>

          <div className="pointer-events-auto flex flex-wrap items-center gap-2">
            {hasFaceIcing && (
              <button
                type="button"
                data-cursor="interactive"
                onClick={() => setHasFaceIcing(false)}
                className="island-pastel-pill interactive-pill inline-flex items-center gap-1 rounded-full px-3 py-1.5 text-[11px] font-semibold hover:border-[#d4a96a]"
                style={{ color: 'var(--accent-pink-text)' }}
              >
                <span>Wipe Smudge 🍰</span>
              </button>
            )}

            <button
              type="button"
              data-cursor="interactive"
              onClick={handleIslandAudio}
              className="island-pastel-pill interactive-pill inline-flex items-center gap-1.5 rounded-full px-3 py-2 text-xs font-semibold"
            >
              {isPlaying ? (
                <Pause className="h-3.5 w-3.5" style={{ color: 'var(--accent-pink-text)' }} />
              ) : (
                <Volume2 className="h-3.5 w-3.5" style={{ color: 'var(--accent-blue-text)' }} />
              )}
              <span className="hidden sm:inline">{isPlaying ? 'Pause Music' : 'Play Music'}</span>
            </button>

            <button
              type="button"
              data-cursor="interactive"
              onClick={() => void handleToggleBrowserFullscreen()}
              className="island-pastel-pill interactive-pill inline-flex items-center gap-1.5 rounded-full px-3 py-2 text-xs font-semibold"
            >
              {isBrowserFullscreen ? (
                <Minimize2 className="h-3.5 w-3.5" />
              ) : (
                <Maximize2 className="h-3.5 w-3.5" />
              )}
              <span className="hidden md:inline">
                {isBrowserFullscreen ? 'Exit Fullscreen' : 'Fullscreen'}
              </span>
            </button>

            {!readyForHome ? (
              <button
                type="button"
                data-cursor="interactive"
                onClick={() => {
                  setSkippedToFinale(true);
                  onUnlockAllMissions();
                }}
                className="island-pastel-pill interactive-pill rounded-full px-3.5 py-2 text-xs font-semibold hover:border-[#f472b6]"
              >
                Complete / Skip to Finale
              </button>
            ) : (
              <button
                type="button"
                data-cursor="interactive"
                onClick={onBreakGlassEnterHome}
                className="island-pastel-cta interactive-pill inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-xs font-semibold shadow-md"
              >
                <Sparkles className="h-3.5 w-3.5" />
                <span>Click to Break Glass &amp; Enter Home</span>
              </button>
            )}

            <ThemeToggle />
          </div>
        </header>

        {/* Bottom Floating Pastel Mission & Station Quick-Jump Dock */}
        <div className="pointer-events-none fixed inset-x-0 bottom-3 z-30 flex justify-center px-3 sm:bottom-5">
          <div className="pointer-events-auto island-pastel-glass flex max-w-full flex-wrap items-center justify-center gap-1.5 rounded-full px-3 py-2 sm:gap-2 sm:px-4">
            {ISLAND_MISSIONS.map((mission) => {
              const done = completedMissions.includes(mission.id);
              const isSelected = !isRelaxing && (nearbyMissionId ?? selectedMissionId) === mission.id;
              return (
                <button
                  key={mission.id}
                  type="button"
                  data-cursor="interactive"
                  onClick={() => handleSelectMission(mission)}
                  className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-semibold transition-colors sm:text-xs ${
                    done
                      ? isDark
                        ? 'border-[#e8c488]/70 bg-[#2a244c]/90 text-[#f3d9a8]'
                        : 'border-[#5c3d63]/55 bg-[#ebe1ee] text-[#3f2645]'
                      : isSelected
                        ? isDark
                          ? 'border-[#d887a0] bg-[#8d3552]/65 text-[#f7efe6]'
                          : 'border-[#9b445e] bg-[#f4dfe5] text-[#6d263d]'
                        : isDark
                          ? 'border-[#d18fa0]/30 bg-[#1a152e]/88 text-[#e4d6c8] hover:border-[#e8c488]'
                          : 'border-[#946c5c]/32 bg-[#fdf9f1]/95 text-[#3b2d26] hover:border-[#9b445e]'
                  }`}
                >
                  <span>{done ? '✅' : mission.emoji}</span>
                  <span className="hidden sm:inline">{mission.shortLabel}</span>
                </button>
              );
            })}

            <button
              type="button"
              data-cursor="interactive"
              onClick={handleSelectCoffee}
              className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-semibold transition-colors sm:text-xs ${
                zoomedStationId === 'coffee-bar'
                  ? isDark
                    ? 'border-[#e8c488] bg-[#8d3552]/65 text-[#f7efe6]'
                    : 'border-[#9b445e] bg-[#f4dfe5] text-[#6d263d]'
                  : isDark
                    ? 'border-[#d18fa0]/30 bg-[#1a152e]/88 text-[#e4d6c8] hover:border-[#e8c488]'
                    : 'border-[#946c5c]/32 bg-[#fdf9f1]/95 text-[#3b2d26] hover:border-[#9b445e]'
              }`}
            >
              <span>☕</span>
              <span className="hidden sm:inline">Coffee</span>
            </button>

            <button
              type="button"
              data-cursor="interactive"
              onClick={handleSelectRelax}
              className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-semibold transition-colors sm:text-xs ${
                isRelaxing
                  ? isDark
                    ? 'border-[#d887a0] bg-[#402d54]/90 text-[#f3d9a8]'
                    : 'border-[#5f7c6b] bg-[#e2ece5] text-[#284233]'
                  : isDark
                    ? 'border-[#d18fa0]/30 bg-[#1a152e]/88 text-[#e4d6c8] hover:border-[#e8c488]'
                    : 'border-[#946c5c]/32 bg-[#fdf9f1]/95 text-[#3b2d26] hover:border-[#5f7c6b]'
              }`}
            >
              <span>🎧</span>
              <span className="hidden sm:inline">Chill</span>
            </button>

            {readyForHome && (
              <button
                type="button"
                data-cursor="interactive"
                onClick={onBreakGlassEnterHome}
                className="island-pastel-cta interactive-pill ml-1 inline-flex items-center gap-1.5 rounded-full px-3.5 py-1 text-xs font-semibold"
              >
                <Sparkles className="h-3 w-3" />
                <span>Break Glass → Home</span>
              </button>
            )}
          </div>
        </div>
      </section>
    );
  }

  return (
    <section
      aria-label="Open-World 3D Birthday Island"
      className="glass-card rounded-[2rem] p-5 sm:p-8"
    >
      <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
        <div>
          <div className="glass-pill inline-flex items-center gap-2 rounded-full px-3 py-1 text-[11px] font-semibold tracking-wider uppercase">
            <Compass className="h-3.5 w-3.5" style={{ color: 'var(--accent-gold-text)' }} />
            <span>Open-World 3D Birthday Island</span>
          </div>
          <h2 className="font-display mt-2 text-2xl font-semibold sm:text-3xl">
            Explore the Island &amp; Play All 5 Missions in 3D
          </h2>
          <p className="mt-1 text-xs sm:text-sm" style={{ color: 'var(--text-secondary)' }}>
            Walk with{' '}
            <kbd className="themed-input rounded border px-1.5 py-0.5 text-[10px]">
              WASD
            </kbd>{' '}
            /{' '}
            <kbd className="themed-input rounded border px-1.5 py-0.5 text-[10px]">
              Arrows
            </kbd>{' '}
            or click any glowing 3D station.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="glass-pill rounded-full px-3.5 py-2 text-xs font-semibold">
            <span>{completedCount} / 5 Missions Completed</span>
          </div>
          {!readyForHome && (
            <button
              type="button"
              data-cursor="interactive"
              onClick={() => {
                setSkippedToFinale(true);
                onUnlockAllMissions();
              }}
              className="glass-pill interactive-pill rounded-full px-3.5 py-2 text-xs font-semibold hover:border-[#d4a96a]"
              style={{ color: 'var(--text-secondary)' }}
            >
              Complete / Skip to Finale
            </button>
          )}
        </div>
      </div>

      <div className="mt-4 flex flex-wrap items-center gap-2">
        {ISLAND_MISSIONS.map((mission) => {
          const done = completedMissions.includes(mission.id);
          const isSelected = !isRelaxing && (nearbyMissionId ?? selectedMissionId) === mission.id;
          return (
            <button
              key={mission.id}
              type="button"
              data-cursor="interactive"
              onClick={() => handleSelectMission(mission)}
              className={`glass-pill interactive-pill inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold ${
                isSelected ? 'border-[#d4a96a] ring-1 ring-[#d4a96a]/40' : ''
              }`}
              style={{ color: 'var(--text-primary)' }}
            >
              {done ? (
                <CheckCircle2 className="h-3.5 w-3.5" style={{ color: 'var(--accent-gold-text)' }} />
              ) : (
                <Circle className="h-3.5 w-3.5" style={{ color: 'var(--accent-pink-text)' }} />
              )}
              <span>{mission.shortLabel}</span>
            </button>
          );
        })}
        <button
          type="button"
          data-cursor="interactive"
          onClick={handleSelectCoffee}
          className={`glass-pill interactive-pill inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold ${
            zoomedStationId === 'coffee-bar' ? 'border-[#d4a96a] ring-1 ring-[#d4a96a]/40' : ''
          }`}
          style={{ color: 'var(--text-primary)' }}
        >
          <span>☕</span>
          <span>Coffee</span>
        </button>
        <button
          type="button"
          data-cursor="interactive"
          onClick={handleSelectRelax}
          className={`glass-pill interactive-pill inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold ${
            isRelaxing ? 'border-[#9b445e] ring-1 ring-[#9b445e]/45' : ''
          }`}
          style={{ color: 'var(--text-primary)' }}
        >
          <span>🎧</span>
          <span>Chill</span>
        </button>
      </div>

      <div
        className={`relative isolate z-0 mt-5 h-[440px] w-full overflow-hidden rounded-3xl border sm:h-[520px] ${
          isDark ? 'border-[#d18fa0]/35 bg-[#0f0c1d]' : 'border-[#946c5c]/35 bg-[#c6d7de]'
        }`}
      >
        {sceneElement}
        <div className="island-pastel-pill pointer-events-none absolute top-3 left-3 z-10 rounded-full px-3 py-1 text-[11px] font-medium">
          <span>WASD / Arrows · Click station to zoom · Press E to play</span>
        </div>
        {controlsAndOverlays}
      </div>

      <div className="island-pastel-glass mt-5 rounded-3xl p-4 sm:p-5">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <p
              className="text-xs font-bold tracking-wider uppercase"
              style={{ color: 'var(--accent-pink-text)' }}
            >
              Mission Checklist ({completedCount}/5)
            </p>
            <div className="mt-2 flex flex-wrap gap-2">
              {ISLAND_MISSIONS.map((mission) => {
                const done = completedMissions.includes(mission.id);
                return (
                  <button
                    key={mission.id}
                    type="button"
                    data-cursor="interactive"
                    onClick={() => handleSelectMission(mission)}
                    className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold transition-colors ${
                      done
                        ? isDark
                          ? 'border-[#e8c488]/65 bg-[#2a244c]/90 text-[#f3d9a8]'
                          : 'border-[#5c3d63]/55 bg-[#ebe1ee] text-[#3f2645]'
                        : isDark
                          ? 'border-[#d18fa0]/30 bg-[#1a152e]/85 text-[#e4d6c8] hover:border-[#e8c488]'
                          : 'border-[#946c5c]/35 bg-[#fdf9f1]/90 text-[#3b2d26] hover:border-[#9b445e]'
                    }`}
                  >
                    <span>{done ? '✅' : mission.emoji}</span>
                    <span>{mission.shortLabel}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {readyForHome && (
            <button
              type="button"
              data-cursor="interactive"
              onClick={onBreakGlassEnterHome}
              className="island-pastel-cta interactive-pill inline-flex shrink-0 items-center justify-center gap-2 rounded-full px-6 py-3.5 text-sm font-semibold shadow-md"
            >
              <Sparkles className="h-4 w-4" />
              <span>Click to Break Glass &amp; Enter Home</span>
            </button>
          )}
        </div>
      </div>
    </section>
  );
}
