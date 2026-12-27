import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
} from 'react';
import gsap from 'gsap';
import { AUDIO_ROLES, type AudioTrackAsset } from '../config/assets';

export type ActiveAudioRole = 'birthdayParty' | 'ambientVibe';

interface AudioContextValue {
  activeRole: ActiveAudioRole;
  activeTrack: AudioTrackAsset;
  isPlaying: boolean;
  isAutoPaused: boolean;
  hasEnteredAudio: boolean;
  volume: number;
  startBirthdayParty: () => Promise<void>;
  enterWithoutSound: () => void;
  crossfadeToAmbient: (targetVolume?: number) => Promise<void>;
  crossfadeToParty: (targetVolume?: number) => Promise<void>;
  togglePlayPause: () => Promise<void>;
  setVolume: (nextVolume: number) => void;
  setExternalMediaActive: (sourceId: string, active: boolean) => void;
}

const AudioContext = createContext<AudioContextValue | null>(null);

export function AudioProvider({ children }: { children: React.ReactNode }) {
  const partyAudioRef = useRef<HTMLAudioElement | null>(null);
  const ambientAudioRef = useRef<HTMLAudioElement | null>(null);
  const fadeTweenRef = useRef<gsap.core.Tween | null>(null);
  const activeExternalElsRef = useRef<Set<HTMLMediaElement>>(new Set());
  const activeExternalIdsRef = useRef<Set<string>>(new Set());

  const [activeRole, setActiveRole] = useState<ActiveAudioRole>('birthdayParty');
  const [isPlaying, setIsPlaying] = useState(false);
  const [isAutoPaused, setIsAutoPaused] = useState(false);
  const [hasEnteredAudio, setHasEnteredAudio] = useState(false);
  const [volume, setVolumeState] = useState(0.55);

  const activeRoleRef = useRef<ActiveAudioRole>(activeRole);
  const isPlayingRef = useRef<boolean>(isPlaying);
  const isAutoPausedRef = useRef<boolean>(isAutoPaused);
  const volumeRef = useRef<number>(volume);
  const wasPlayingBeforeAutoPauseRef = useRef<boolean>(false);
  const silentModeRef = useRef<boolean>(false);

  activeRoleRef.current = activeRole;
  isPlayingRef.current = isPlaying;
  isAutoPausedRef.current = isAutoPaused;
  volumeRef.current = volume;

  const getTrackElement = useCallback((role: ActiveAudioRole) => {
    return role === 'birthdayParty' ? partyAudioRef.current : ambientAudioRef.current;
  }, []);

  const syncAutoPauseState = useCallback(() => {
    const hasExternal =
      activeExternalElsRef.current.size > 0 || activeExternalIdsRef.current.size > 0;
    const currentEl = getTrackElement(activeRoleRef.current);

    if (hasExternal) {
      if (!isAutoPausedRef.current && isPlayingRef.current) {
        wasPlayingBeforeAutoPauseRef.current = true;
        fadeTweenRef.current?.kill();
        partyAudioRef.current?.pause();
        ambientAudioRef.current?.pause();
        setIsAutoPaused(true);
        setIsPlaying(false);
      }
      return;
    }

    if (isAutoPausedRef.current) {
      setIsAutoPaused(false);
      if (wasPlayingBeforeAutoPauseRef.current && currentEl) {
        wasPlayingBeforeAutoPauseRef.current = false;
        currentEl.volume = volumeRef.current;
        currentEl
          .play()
          .then(() => setIsPlaying(true))
          .catch(() => setIsPlaying(false));
      }
    }
  }, [getTrackElement]);

  // Create managed audio instances & listen for any unmuted external audio/video (e.g. guitar.mp4)
  useEffect(() => {
    if (typeof window === 'undefined') return;

    const party = new Audio(AUDIO_ROLES.birthdayParty.src);
    party.loop = true;
    party.preload = 'none';
    party.volume = 0.55;

    const ambient = new Audio(AUDIO_ROLES.ambientVibe.src);
    ambient.loop = true;
    ambient.preload = 'none';
    ambient.volume = 0;

    partyAudioRef.current = party;
    ambientAudioRef.current = ambient;

    const isManagedElement = (target: EventTarget | null): target is HTMLMediaElement => {
      if (!(target instanceof HTMLMediaElement)) return false;
      return target !== party && target !== ambient;
    };

    const evaluateMediaElement = (el: HTMLMediaElement) => {
      const unmutedAndPlaying = !el.paused && !el.ended && !el.muted && el.volume > 0;
      if (unmutedAndPlaying) {
        activeExternalElsRef.current.add(el);
      } else {
        activeExternalElsRef.current.delete(el);
      }
      syncAutoPauseState();
    };

    const onMediaEvent = (event: Event) => {
      if (!isManagedElement(event.target)) return;
      evaluateMediaElement(event.target);
    };

    document.addEventListener('play', onMediaEvent, true);
    document.addEventListener('volumechange', onMediaEvent, true);
    document.addEventListener('pause', onMediaEvent, true);
    document.addEventListener('ended', onMediaEvent, true);

    return () => {
      fadeTweenRef.current?.kill();
      document.removeEventListener('play', onMediaEvent, true);
      document.removeEventListener('volumechange', onMediaEvent, true);
      document.removeEventListener('pause', onMediaEvent, true);
      document.removeEventListener('ended', onMediaEvent, true);
      party.pause();
      ambient.pause();
      party.src = '';
      ambient.src = '';
    };
  }, [syncAutoPauseState]);

  const enterWithoutSound = useCallback(() => {
    fadeTweenRef.current?.kill();
    partyAudioRef.current?.pause();
    ambientAudioRef.current?.pause();
    silentModeRef.current = true;
    wasPlayingBeforeAutoPauseRef.current = false;
    setActiveRole('birthdayParty');
    setHasEnteredAudio(true);
    setIsPlaying(false);
    setIsAutoPaused(false);
  }, []);

  const startBirthdayParty = useCallback(async () => {
    const party = partyAudioRef.current;
    const ambient = ambientAudioRef.current;
    if (!party || !ambient) return;

    fadeTweenRef.current?.kill();
    ambient.pause();
    ambient.volume = 0;
    silentModeRef.current = false;

    const startVol = 0.55;
    setActiveRole('birthdayParty');
    setHasEnteredAudio(true);
    setVolumeState(startVol);
    volumeRef.current = startVol;

    if (activeExternalElsRef.current.size > 0 || activeExternalIdsRef.current.size > 0) {
      wasPlayingBeforeAutoPauseRef.current = true;
      setIsAutoPaused(true);
      setIsPlaying(false);
      return;
    }

    party.volume = startVol;
    try {
      await party.play();
      setIsPlaying(true);
      setIsAutoPaused(false);
    } catch {
      setIsPlaying(false);
    }
  }, []);

  const crossfadeTracks = useCallback(
    async (toRole: ActiveAudioRole, targetVolume: number) => {
      const fromRole: ActiveAudioRole =
        toRole === 'ambientVibe' ? 'birthdayParty' : 'ambientVibe';
      const fromEl = getTrackElement(fromRole);
      const toEl = getTrackElement(toRole);
      if (!fromEl || !toEl) return;

      const clampedTarget = Math.min(1, Math.max(0, targetVolume));
      fadeTweenRef.current?.kill();
      setActiveRole(toRole);
      setHasEnteredAudio(true);
      setVolumeState(clampedTarget);
      volumeRef.current = clampedTarget;

      if (silentModeRef.current && !isPlayingRef.current) {
        fromEl.pause();
        toEl.pause();
        toEl.volume = clampedTarget;
        return;
      }

      if (activeExternalElsRef.current.size > 0 || activeExternalIdsRef.current.size > 0) {
        fromEl.pause();
        fromEl.volume = 0;
        wasPlayingBeforeAutoPauseRef.current = true;
        setIsAutoPaused(true);
        setIsPlaying(false);
        return;
      }

      if (activeRoleRef.current === toRole && isPlayingRef.current) {
        const proxy = { vol: toEl.volume };
        fadeTweenRef.current = gsap.to(proxy, {
          vol: clampedTarget,
          duration: 0.9,
          ease: 'power2.out',
          onUpdate: () => {
            toEl.volume = proxy.vol;
          },
        });
        return;
      }

      const wasFromPlaying = !fromEl.paused;
      const startFromVol = wasFromPlaying ? fromEl.volume : 0;

      toEl.volume = 0;
      try {
        await toEl.play();
        setIsPlaying(true);
        setIsAutoPaused(false);
      } catch {
        setIsPlaying(false);
        return;
      }

      const proxy = { progress: 0 };
      fadeTweenRef.current = gsap.to(proxy, {
        progress: 1,
        duration: 1.4,
        ease: 'power2.inOut',
        onUpdate: () => {
          const p = proxy.progress;
          toEl.volume = clampedTarget * p;
          if (wasFromPlaying) {
            fromEl.volume = Math.max(0, startFromVol * (1 - p));
          }
        },
        onComplete: () => {
          fromEl.pause();
          fromEl.volume = 0;
          toEl.volume = clampedTarget;
        },
      });
    },
    [getTrackElement]
  );

  const crossfadeToAmbient = useCallback(
    async (targetVolume = 0.2) => {
      await crossfadeTracks('ambientVibe', targetVolume);
    },
    [crossfadeTracks]
  );

  const crossfadeToParty = useCallback(
    async (targetVolume = 0.55) => {
      await crossfadeTracks('birthdayParty', targetVolume);
    },
    [crossfadeTracks]
  );

  const togglePlayPause = useCallback(async () => {
    const currentEl = getTrackElement(activeRoleRef.current);
    if (!currentEl) return;

    setHasEnteredAudio(true);
    fadeTweenRef.current?.kill();

    if (isPlayingRef.current) {
      currentEl.pause();
      wasPlayingBeforeAutoPauseRef.current = false;
      setIsPlaying(false);
      setIsAutoPaused(false);
    } else {
      silentModeRef.current = false;
      setIsAutoPaused(false);
      wasPlayingBeforeAutoPauseRef.current = false;
      currentEl.volume = volumeRef.current;
      try {
        await currentEl.play();
        setIsPlaying(true);
      } catch {
        setIsPlaying(false);
      }
    }
  }, [getTrackElement]);

  const setVolume = useCallback(
    (nextVolume: number) => {
      const clamped = Math.min(1, Math.max(0, nextVolume));
      fadeTweenRef.current?.kill();
      setVolumeState(clamped);
      volumeRef.current = clamped;
      const currentEl = getTrackElement(activeRoleRef.current);
      if (currentEl) {
        currentEl.volume = clamped;
      }
    },
    [getTrackElement]
  );

  const setExternalMediaActive = useCallback(
    (sourceId: string, active: boolean) => {
      if (active) {
        activeExternalIdsRef.current.add(sourceId);
      } else {
        activeExternalIdsRef.current.delete(sourceId);
      }
      syncAutoPauseState();
    },
    [syncAutoPauseState]
  );

  const activeTrack =
    activeRole === 'birthdayParty'
      ? AUDIO_ROLES.birthdayParty
      : AUDIO_ROLES.ambientVibe;

  return (
    <AudioContext.Provider
      value={{
        activeRole,
        activeTrack,
        isPlaying,
        isAutoPaused,
        hasEnteredAudio,
        volume,
        startBirthdayParty,
        enterWithoutSound,
        crossfadeToAmbient,
        crossfadeToParty,
        togglePlayPause,
        setVolume,
        setExternalMediaActive,
      }}
    >
      {children}
    </AudioContext.Provider>
  );
}

export function useAudio(): AudioContextValue {
  const ctx = useContext(AudioContext);
  if (!ctx) {
    throw new Error('useAudio must be used inside AudioProvider');
  }
  return ctx;
}
