import { lazy, Suspense, useCallback, useEffect, useRef, useState } from 'react';
import { CalendarHeart, Cloud, CloudOff, RefreshCw, RotateCcw } from 'lucide-react';
import { ASSETS } from './config/assets';
import { runViewTransition } from './utils/viewTransition';
import { MeshBackdrop } from './components/MeshBackdrop';
import { SparkleCursor } from './components/SparkleCursor';
import { ThemeToggle } from './components/ThemeToggle';
import {
  HugKissCelebration,
  type CelebrationEvent,
} from './components/HugKissCelebration';
import { SweatRunnerPreloader } from './components/SweatRunnerPreloader';
import { TermsGateModal } from './components/TermsGateModal';
import { FloatingAudioController } from './components/FloatingAudioController';
import { GlassBreakFinale } from './components/adventure/GlassBreakFinale';
import { BirthdayIslandSection } from './components/island/BirthdayIslandSection';
import { ISLAND_MISSIONS, type MissionId } from './components/island/missionData';
import type { HomeNavSection } from './components/personal/HomePageChoreography';

const BirthdayGate = lazy(() =>
  import('./components/BirthdayGate').then((m) => ({ default: m.BirthdayGate }))
);
const HomePageChoreography = lazy(() =>
  import('./components/personal/HomePageChoreography').then((m) => ({
    default: m.HomePageChoreography,
  }))
);
import { useAudio } from './context/AudioContext';
import { unlockGlassAudio } from './utils/glassSound';
import {
  exportWorkspaceJson,
  fetchCloudWorkspace,
  hasCompletedInitialNeonSync,
  loadWorkspace,
  markInitialNeonSyncDone,
  mergeWorkspaces,
  parseWorkspaceImport,
  saveCloudWorkspace,
  saveWorkspace,
  type CalendarMarkType,
  type WorkspaceBackup,
  type WorkspaceCalendarNote,
  type WorkspaceGoal,
  type WorkspaceLearningItem,
  type WorkspaceNote,
  type WorkspaceProfile,
  type WorkspaceQuickLink,
  type WorkspaceSong,
  type WorkspaceThaiGlItem,
} from './utils/storage';

type AppStage = 'island' | 'preloader' | 'gate' | 'adventure';

interface CountdownState {
  isBirthdayToday: boolean;
  turningAge: number;
  days: number;
  hours: number;
  minutes: number;
  seconds: number;
}

function getBirthdayCountdown(now: Date): CountdownState {
  const currentYear = now.getFullYear();
  const isDec8 = now.getMonth() === 11 && now.getDate() === 8;
  let targetYear = currentYear;
  const thisYearBirthday = new Date(currentYear, 11, 8, 0, 0, 0);

  if (!isDec8 && now.getTime() > thisYearBirthday.getTime()) {
    targetYear = currentYear + 1;
  }

  const target = new Date(targetYear, 11, 8, 0, 0, 0);
  const diffMs = Math.max(0, target.getTime() - now.getTime());
  const totalSeconds = Math.floor(diffMs / 1000);

  return {
    isBirthdayToday: isDec8,
    turningAge: targetYear - 2006,
    days: Math.floor(totalSeconds / 86400),
    hours: Math.floor((totalSeconds % 86400) / 3600),
    minutes: Math.floor((totalSeconds % 3600) / 60),
    seconds: totalSeconds % 60,
  };
}

function WorkspaceSkeleton() {
  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
      <p className="sr-only" role="status">
        Loading workspace
      </p>
      <div
        className="skeleton grid gap-5 lg:grid-cols-[1fr_minmax(280px,420px)_1fr]"
        aria-busy="true"
        aria-hidden="true"
      >
        <article className="glass-card space-y-3 rounded-[1.75rem] p-5">
          <h2 className="h-5 w-2/3">Loading Shows</h2>
          <p className="h-24 w-full" />
          <p className="h-12 w-full" />
        </article>
        <article className="glass-card flex flex-col items-center justify-center gap-3 rounded-[1.75rem] p-5">
          <div className="aspect-[4/5] w-56 rounded-3xl" style={{ backgroundColor: 'var(--skeleton-tone)' }} />
          <p className="h-5 w-40" />
        </article>
        <article className="glass-card space-y-3 rounded-[1.75rem] p-5">
          <h2 className="h-5 w-2/3">Loading Music</h2>
          <p className="h-24 w-full" />
          <p className="h-12 w-full" />
        </article>
      </div>
    </div>
  );
}

export default function App() {
  const mainRef = useRef<HTMLDivElement>(null);
  const homeHeaderRef = useRef<HTMLElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const celebrationIdRef = useRef(0);
  const cloudConfiguredRef = useRef(false);
  const cloudHydratedRef = useRef(false);
  const cloudSyncTimerRef = useRef<number | null>(null);
  const pendingCloudSaveRef = useRef(false);
  const skipNextCloudSaveRef = useRef(false);

  const { volume, crossfadeToAmbient } = useAudio();

  const [stage, setStage] = useState<AppStage>('preloader');
  const [exitingStage, setExitingStage] = useState<AppStage | null>(null);
  const [homeSection, setHomeSection] = useState<HomeNavSection>('home');
  const [termsAccepted, setTermsAccepted] = useState(false);
  const [finaleActive, setFinaleActive] = useState(false);
  const [islandSnapshotUrl, setIslandSnapshotUrl] = useState<string | null>(null);
  const viewExitTimerRef = useRef<number | null>(null);
  const [celebrationEvent, setCelebrationEvent] = useState<CelebrationEvent | null>(null);
  const [countdown, setCountdown] = useState<CountdownState>(() =>
    getBirthdayCountdown(new Date())
  );
  const [workspace, setWorkspace] = useState<WorkspaceBackup>(() => loadWorkspace());
  const latestWorkspaceRef = useRef(workspace);
  latestWorkspaceRef.current = workspace;

  const [noteInput, setNoteInput] = useState('');
  const [noteMood, setNoteMood] = useState<WorkspaceNote['mood']>('pink');
  const [goalInput, setGoalInput] = useState('');
  const [calendarDate, setCalendarDate] = useState('2026-12-08');
  const [calendarText, setCalendarText] = useState('');
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [cloudSyncStatus, setCloudSyncStatus] = useState<'checking' | 'synced' | 'saving' | 'local'>(
    'checking'
  );
  const [cloudCacheSource, setCloudCacheSource] = useState<'redis' | 'neon' | null>(null);

  // Purely event-driven celebration trigger (never called from timers)
  const triggerCelebration = useCallback((payload: Omit<CelebrationEvent, 'id'>) => {
    celebrationIdRef.current += 1;
    setCelebrationEvent({
      ...payload,
      id: celebrationIdRef.current,
    });
  }, []);

  useEffect(() => {
    const timer = window.setInterval(() => {
      setCountdown(getBirthdayCountdown(new Date()));
    }, 1000);
    return () => window.clearInterval(timer);
  }, []);

  // Hydrate & attach any existing localStorage data into Neon Postgres on load
  useEffect(() => {
    let active = true;
    void fetchCloudWorkspace().then((res) => {
      if (!active || !res || !res.configured || !res.workspace) {
        cloudHydratedRef.current = true;
        setCloudSyncStatus('local');
        return;
      }

      cloudConfiguredRef.current = true;
      setCloudCacheSource(res.cache ?? 'neon');
      const cloudWs = res.workspace;
      const shouldAttachLocal = !hasCompletedInitialNeonSync() || Boolean(res.seeded);

      setWorkspace((currentLocal) => {
        const nextWs = shouldAttachLocal ? mergeWorkspaces(currentLocal, cloudWs) : cloudWs;
        saveWorkspace(nextWs);
        if (shouldAttachLocal) {
          setCloudSyncStatus('saving');
          void saveCloudWorkspace(nextWs).then((ok) => {
            if (ok) markInitialNeonSyncDone();
            if (active) setCloudSyncStatus(ok ? 'synced' : 'local');
          });
        } else {
          markInitialNeonSyncDone();
          setCloudSyncStatus('synced');
        }
        return nextWs;
      });

      cloudHydratedRef.current = true;
    });

    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    saveWorkspace(workspace);
    if (!cloudConfiguredRef.current || !cloudHydratedRef.current) return;
    if (skipNextCloudSaveRef.current) {
      skipNextCloudSaveRef.current = false;
      return;
    }

    pendingCloudSaveRef.current = true;
    setCloudSyncStatus('saving');
    if (cloudSyncTimerRef.current !== null) {
      window.clearTimeout(cloudSyncTimerRef.current);
    }
    cloudSyncTimerRef.current = window.setTimeout(() => {
      cloudSyncTimerRef.current = null;
      pendingCloudSaveRef.current = false;
      void saveCloudWorkspace(workspace).then((ok) => {
        setCloudSyncStatus(ok ? 'synced' : 'local');
      });
    }, 650);

    return () => {
      if (cloudSyncTimerRef.current !== null) {
        window.clearTimeout(cloudSyncTimerRef.current);
      }
    };
  }, [workspace]);

  // Flush pending cloud edits on tab hide/close and refresh from Neon when returning to tab
  useEffect(() => {
    const flushPendingSave = () => {
      if (!cloudConfiguredRef.current || !pendingCloudSaveRef.current) return;
      if (cloudSyncTimerRef.current !== null) {
        window.clearTimeout(cloudSyncTimerRef.current);
        cloudSyncTimerRef.current = null;
      }
      pendingCloudSaveRef.current = false;
      void saveCloudWorkspace(latestWorkspaceRef.current, { keepalive: true });
    };

    const handleVisibilityChange = () => {
      if (document.visibilityState === 'hidden') {
        flushPendingSave();
        return;
      }
      if (
        document.visibilityState === 'visible' &&
        cloudConfiguredRef.current &&
        cloudHydratedRef.current &&
        !pendingCloudSaveRef.current
      ) {
        void fetchCloudWorkspace().then((res) => {
          if (!res || !res.configured || !res.workspace || pendingCloudSaveRef.current) return;
          skipNextCloudSaveRef.current = true;
          saveWorkspace(res.workspace);
          setWorkspace(res.workspace);
          setCloudCacheSource(res.cache ?? 'neon');
          setCloudSyncStatus('synced');
        });
      }
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);
    window.addEventListener('pagehide', flushPendingSave);
    return () => {
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      window.removeEventListener('pagehide', flushPendingSave);
    };
  }, []);

  const animateStageSwap = useCallback(
    (nextStage: AppStage, afterSwap?: () => void) => {
      if (viewExitTimerRef.current !== null) {
        window.clearTimeout(viewExitTimerRef.current);
      }
      const reducedMotion =
        typeof window !== 'undefined' &&
        window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      if (reducedMotion || stage === nextStage) {
        setStage(nextStage);
        setExitingStage(null);
        afterSwap?.();
        return;
      }
      setExitingStage(stage);
      const exitDurationMs = stage === 'adventure' ? 360 : 240;
      viewExitTimerRef.current = window.setTimeout(() => {
        setStage(nextStage);
        setExitingStage(null);
        viewExitTimerRef.current = null;
        afterSwap?.();
      }, exitDurationMs);
    },
    [stage]
  );

  useEffect(() => {
    return () => {
      if (viewExitTimerRef.current !== null) {
        window.clearTimeout(viewExitTimerRef.current);
      }
    };
  }, []);

  const handleEnterAdventure = () => {
    setHomeSection('home');
    animateStageSwap('adventure', () => {
      window.scrollTo({ top: 0, behavior: 'auto' });
    });
  };

  const handleReplayIntro = () => {
    setFinaleActive(false);
    animateStageSwap('preloader');
  };

  const handleTriggerGlassFinale = () => {
    unlockGlassAudio();
    try {
      const canvasEl = document.querySelector('canvas');
      setIslandSnapshotUrl(canvasEl ? canvasEl.toDataURL('image/jpeg', 0.9) : null);
    } catch {
      setIslandSnapshotUrl(null);
    }
    setFinaleActive(true);
  };

  const handleEnterIslandClean = () => {
    animateStageSwap('island', () => {
      window.scrollTo({ top: 0, behavior: 'auto' });
    });
  };

  const handleFinaleRevealNext = () => {
    setHomeSection('home');
    setExitingStage(null);
    setStage('adventure');
    void crossfadeToAmbient(0.2);
    window.requestAnimationFrame(() => {
      window.scrollTo({ top: 0, behavior: 'auto' });
    });
  };

  const handleCompleteMission = (missionId: MissionId) => {
    const mission = ISLAND_MISSIONS.find((m) => m.id === missionId);
    const alreadyDone = workspace.completedMissions.includes(missionId);
    if (!alreadyDone) {
      setWorkspace((prev) => ({
        ...prev,
        completedMissions: [...prev.completedMissions, missionId],
      }));
    }
    if (mission) {
      triggerCelebration({
        category: 'milestone',
        title: `${mission.shortLabel} Completed!`,
        caption: `You finished the ${mission.title} on Sudiksha's birthday island.`,
      });
    }
  };

  const handleUnlockAllMissions = () => {
    setWorkspace((prev) => ({
      ...prev,
      completedMissions: ISLAND_MISSIONS.map((m) => m.id),
    }));
  };

  const handleAddNote = (event: React.FormEvent) => {
    event.preventDefault();
    const trimmed = noteInput.trim();
    if (!trimmed) return;

    const nextNote: WorkspaceNote = {
      id: `note-${Date.now()}`,
      text: trimmed,
      mood: noteMood,
      createdAt: new Date().toISOString(),
    };

    setWorkspace((prev) => ({
      ...prev,
      notes: [nextNote, ...prev.notes],
    }));
    setNoteInput('');
    setStatusMessage('Saved privately to localStorage');
    window.setTimeout(() => setStatusMessage(null), 2600);
    triggerCelebration({
      category: 'note',
      title: 'Wish Saved to Vault',
      caption: `"${trimmed.slice(0, 64)}${trimmed.length > 64 ? '…' : ''}" is now safely kept.`,
    });
  };

  const handleDeleteNote = (id: string) => {
    setWorkspace((prev) => ({
      ...prev,
      notes: prev.notes.filter((note) => note.id !== id),
    }));
  };

  const addSongRecord = useCallback(
    (title: string, artist: string, url?: string, vibeNote?: string, imageUrl?: string) => {
      const cleanTitle = title.trim();
      if (!cleanTitle) return;
      const cleanArtist = artist.trim() || 'Favorite';

      const nextSong: WorkspaceSong = {
        id: `song-${Date.now()}`,
        title: cleanTitle,
        artist: cleanArtist,
        url,
        imageUrl,
        vibeNote,
        createdAt: new Date().toISOString(),
      };

      setWorkspace((prev) => ({
        ...prev,
        songs: [nextSong, ...prev.songs],
      }));
      triggerCelebration({
        category: 'song',
        title: 'Saved Track',
        caption: `"${cleanTitle}" by ${cleanArtist} added to Music.`,
      });
    },
    [triggerCelebration]
  );

  const handleUpdateSong = (
    id: string,
    patch: Partial<Pick<WorkspaceSong, 'url' | 'imageUrl' | 'vibeNote'>>
  ) => {
    setWorkspace((prev) => ({
      ...prev,
      songs: prev.songs.map((song) => (song.id === id ? { ...song, ...patch } : song)),
    }));
  };

  const handleDeleteSong = (id: string) => {
    setWorkspace((prev) => ({
      ...prev,
      songs: prev.songs.filter((song) => song.id !== id),
    }));
  };

  const handleAddThaiGlItem = (
    item: Omit<WorkspaceThaiGlItem, 'id' | 'createdAt'>
  ) => {
    const nextEntry: WorkspaceThaiGlItem = {
      ...item,
      id: `thai-gl-${Date.now()}`,
      createdAt: new Date().toISOString(),
    };
    setWorkspace((prev) => ({
      ...prev,
      thaiGlItems: [nextEntry, ...prev.thaiGlItems],
    }));
    triggerCelebration({
      category: 'milestone',
      title: 'Saved to Thai & GL Corner',
      caption: `"${item.title}" is now pinned on your cozy watchlist.`,
    });
  };

  const handleToggleThaiGlFavorite = (id: string) => {
    setWorkspace((prev) => ({
      ...prev,
      thaiGlItems: prev.thaiGlItems.map((item) =>
        item.id === id ? { ...item, isFavorite: !item.isFavorite } : item
      ),
    }));
  };

  const handleUpdateThaiGlRating = (id: string, rating: number) => {
    setWorkspace((prev) => ({
      ...prev,
      thaiGlItems: prev.thaiGlItems.map((item) =>
        item.id === id ? { ...item, rating } : item
      ),
    }));
  };

  const handleUpdateThaiGlItem = (
    id: string,
    patch: Partial<Pick<WorkspaceThaiGlItem, 'url' | 'imageUrl' | 'watchNote'>>
  ) => {
    setWorkspace((prev) => ({
      ...prev,
      thaiGlItems: prev.thaiGlItems.map((item) =>
        item.id === id ? { ...item, ...patch } : item
      ),
    }));
  };

  const handleDeleteThaiGlItem = (id: string) => {
    setWorkspace((prev) => ({
      ...prev,
      thaiGlItems: prev.thaiGlItems.filter((item) => item.id !== id),
    }));
  };

  const handleUpdateProfile = (patch: Partial<WorkspaceProfile>) => {
    setWorkspace((prev) => ({
      ...prev,
      profile: {
        ...prev.profile,
        ...patch,
      },
    }));
  };

  const handleAddLearningItem = (
    item: Omit<WorkspaceLearningItem, 'id' | 'createdAt'>
  ) => {
    const nextItem: WorkspaceLearningItem = {
      ...item,
      id: `learn-${Date.now()}`,
      createdAt: new Date().toISOString(),
    };
    setWorkspace((prev) => ({
      ...prev,
      learningItems: [nextItem, ...prev.learningItems],
    }));
  };

  const handleUpdateLearningProgress = (id: string, progress: number) => {
    setWorkspace((prev) => ({
      ...prev,
      learningItems: prev.learningItems.map((item) =>
        item.id === id ? { ...item, progress } : item
      ),
    }));
  };

  const handleDeleteLearningItem = (id: string) => {
    setWorkspace((prev) => ({
      ...prev,
      learningItems: prev.learningItems.filter((item) => item.id !== id),
    }));
  };

  const handleAddQuickLink = (link: Omit<WorkspaceQuickLink, 'id'>) => {
    const nextLink: WorkspaceQuickLink = {
      ...link,
      id: `qlink-${Date.now()}`,
    };
    setWorkspace((prev) => ({
      ...prev,
      quickLinks: [nextLink, ...prev.quickLinks],
    }));
  };

  const handleDeleteQuickLink = (id: string) => {
    setWorkspace((prev) => ({
      ...prev,
      quickLinks: prev.quickLinks.filter((l) => l.id !== id),
    }));
  };

  const handleAddGoal = (event: React.FormEvent) => {
    event.preventDefault();
    const title = goalInput.trim();
    if (!title) return;

    const nextGoal: WorkspaceGoal = {
      id: `goal-${Date.now()}`,
      title,
      completed: false,
      createdAt: new Date().toISOString(),
    };

    setWorkspace((prev) => ({
      ...prev,
      goals: [nextGoal, ...prev.goals],
    }));
    setGoalInput('');
    triggerCelebration({
      category: 'goal',
      title: 'Dream & Goal Added',
      caption: `Cheering you on for: "${title}".`,
    });
  };

  const handleToggleGoal = (goalId: string) => {
    const target = workspace.goals.find((goal) => goal.id === goalId);
    const willComplete = Boolean(target && !target.completed);

    setWorkspace((prev) => ({
      ...prev,
      goals: prev.goals.map((goal) =>
        goal.id === goalId ? { ...goal, completed: !goal.completed } : goal
      ),
    }));

    if (willComplete && target) {
      triggerCelebration({
        category: 'milestone',
        title: 'Goal Completed!',
        caption: `You checked off "${target.title}" — proud of you!`,
      });
    }
  };

  const handleDeleteGoal = (goalId: string) => {
    setWorkspace((prev) => ({
      ...prev,
      goals: prev.goals.filter((goal) => goal.id !== goalId),
    }));
  };

  const handleAddCalendarNote = (
    event: React.FormEvent,
    mark: CalendarMarkType = 'star'
  ) => {
    event.preventDefault();
    const text = calendarText.trim();
    if (!text) return;

    const nextEntry: WorkspaceCalendarNote = {
      id: `cal-${Date.now()}`,
      date: calendarDate || '2026-12-08',
      text,
      mark,
      createdAt: new Date().toISOString(),
    };

    setWorkspace((prev) => ({
      ...prev,
      calendarNotes: [nextEntry, ...prev.calendarNotes],
    }));
    setCalendarText('');
    triggerCelebration({
      category: 'calendar',
      title: 'Calendar Note Pinned',
      caption: `Saved "${text}" for ${nextEntry.date}.`,
    });
  };

  const handleDeleteCalendarNote = (id: string) => {
    setWorkspace((prev) => ({
      ...prev,
      calendarNotes: prev.calendarNotes.filter((entry) => entry.id !== id),
    }));
  };

  const handleUnlockSecret = () => {
    const secretId = 'dec-8-constellation';
    const alreadyUnlocked = workspace.unlockedSecrets.includes(secretId);
    if (!alreadyUnlocked) {
      setWorkspace((prev) => ({
        ...prev,
        unlockedSecrets: [...prev.unlockedSecrets, secretId],
      }));
    }
    triggerCelebration({
      category: 'secret',
      title: 'Dec 8 Secret Unlocked',
      caption:
        'From UP mornings to Kota nights — strong black coffee, dark chocolate, good music & a peaceful 20th year ahead, Sudiksha.',
    });
  };

  const handleImportFile = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const imported = parseWorkspaceImport(text);
      setWorkspace(imported);
      setStatusMessage(`Imported ${imported.notes.length} note(s) from JSON`);
      triggerCelebration({
        category: 'milestone',
        title: 'Backup Restored',
        caption: `Imported ${imported.notes.length} vault notes and workspace keepsakes.`,
      });
    } catch (err) {
      setStatusMessage(
        err instanceof Error ? err.message : 'Could not import JSON file'
      );
    } finally {
      event.target.value = '';
      window.setTimeout(() => setStatusMessage(null), 3200);
    }
  };

  return (
    <div ref={mainRef} className="relative min-h-dvh overflow-x-clip">
      <MeshBackdrop />
      <SparkleCursor />

      <GlassBreakFinale
        active={finaleActive}
        foregroundSnapshotUrl={islandSnapshotUrl}
        muted={volume <= 0.01}
        volume={volume}
        onRevealNext={handleFinaleRevealNext}
        onComplete={() => {
          setFinaleActive(false);
          setIslandSnapshotUrl(null);
        }}
      />

      {/* Event-Driven <HugKissCelebration /> (Triggered strictly by user actions) */}
      <HugKissCelebration
        event={celebrationEvent}
        onDismiss={() => setCelebrationEvent(null)}
      />

      {/* Opening Stage: Full-Screen Light Pastel 3D Birthday Island (also pre-mounts behind loading transition) */}
      {(stage === 'preloader' || stage === 'island') && (
        <div
          className={`${
            stage === 'preloader'
              ? 'pointer-events-none select-none'
              : exitingStage === 'island'
                ? 'view-animate-exit pointer-events-none'
                : 'view-animate-enter'
          }`}
        >
          <BirthdayIslandSection
            fullScreen
            completedMissions={workspace.completedMissions}
            onCompleteMission={handleCompleteMission}
            onUnlockAllMissions={handleUnlockAllMissions}
            onBreakGlassEnterHome={handleTriggerGlassFinale}
          />
        </div>
      )}

      {/* Optional Quick Theme Toggle during Preloader & Gate */}
      {(stage === 'preloader' || stage === 'gate') && (
        <div className="fixed top-4 right-4 z-[60] sm:top-6 sm:right-6">
          <ThemeToggle />
        </div>
      )}

      {/* Stage 1: Pure Loading Transition -> Reach & Put On Headphones -> Chill Vibing -> Fade to Island */}
      {stage === 'preloader' && (
        <SweatRunnerPreloader onComplete={() => setStage('island')} />
      )}

      {/* Overthinker Check + Dec 8 Terms & Conditions Right After Loading */}
      {stage === 'island' && !termsAccepted && (
        <TermsGateModal onAccept={() => setTermsAccepted(true)} />
      )}

      {/* Stage 2: Photo-Collage Birthday Gate */}
      {stage === 'gate' && (
        <div className={exitingStage === 'gate' ? 'view-animate-exit pointer-events-none' : 'view-animate-enter'}>
          <Suspense fallback={null}>
            <BirthdayGate onEnterAdventure={handleEnterAdventure} />
          </Suspense>
        </div>
      )}

      {/* Stage 3: Full-Site Home Page Built Around Sudiksha's Kathak Spin (High-Contrast Royal Midnight Theme) */}
      {stage === 'adventure' && (
        <div className={exitingStage === 'adventure' ? 'pointer-events-none select-none' : undefined}>
          <header ref={homeHeaderRef} className="sticky top-0 z-40 px-4 pt-3 sm:px-6">
            <div
              className="glass-card mx-auto flex max-w-7xl items-center justify-between gap-2 rounded-full px-4 py-2 sm:px-5"
              style={{ background: 'var(--bg-surface-strong)' }}
            >
              <button
                type="button"
                data-cursor="interactive"
                onClick={() => {
                  setHomeSection('home');
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
                className="flex shrink-0 items-center gap-2.5 text-left"
              >
                <div className="pastel-media-frame relative h-8 w-8 rounded-full border border-[#d4a96a]/65">
                  <img
                    src={ASSETS.avatars.cursor.src}
                    alt="Sudiksha crest"
                    width={32}
                    height={32}
                    decoding="async"
                    className="pastel-media-img h-full w-full scale-150 object-cover object-center"
                  />
                </div>
                <div className="hidden sm:block">
                  <p className="font-display text-base font-semibold leading-none tracking-wide">
                    Sudiksha
                  </p>
                  <p
                    className="text-[10px] font-medium tracking-wider uppercase"
                    style={{ color: 'var(--text-muted)' }}
                  >
                    Dec 8 · Workspace
                  </p>
                </div>
              </button>

              {/* Dedicated Top Navbar for Main Workspace Pages */}
              <nav
                aria-label="Primary workspace navigation"
                className="glass-pill hidden items-center gap-1 rounded-full p-1 lg:flex"
              >
                {(
                  [
                    { id: 'home', label: 'Home' },
                    { id: 'shows', label: 'Shows' },
                    { id: 'music', label: 'Music' },
                    { id: 'tasks-cal', label: 'Tasks & Cal' },
                    { id: 'career', label: 'Career' },
                    { id: 'notes', label: 'Notes' },
                  ] as const
                ).map((item) => {
                  const active = homeSection === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      data-cursor="interactive"
                      onClick={() => {
                        runViewTransition(
                          () => setHomeSection(item.id),
                          item.id === 'home' ? undefined : 'workspace-section-heading'
                        );
                        window.scrollTo({ top: 0, behavior: 'auto' });
                      }}
                      className={`rounded-full px-3 py-1 text-xs font-semibold transition-colors ${
                        active ? 'pastel-cta' : 'hover:opacity-100 opacity-85'
                      }`}
                      style={active ? undefined : { color: 'var(--text-secondary)' }}
                    >
                      {item.label}
                    </button>
                  );
                })}
              </nav>

              <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
                <button
                  type="button"
                  onClick={handleEnterIslandClean}
                  data-cursor="interactive"
                  title="Return to 3D Birthday Island"
                  className="glass-pill interactive-pill inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold hover:border-[#d4a96a]"
                  style={{ color: 'var(--text-primary)' }}
                >
                  <span>🏝️</span>
                  <span className="hidden sm:inline">3D Island</span>
                </button>

                <button
                  type="button"
                  onClick={handleReplayIntro}
                  data-cursor="interactive"
                  title="Replay Intro"
                  className="glass-pill interactive-pill inline-flex items-center gap-1.5 rounded-full px-2.5 py-1.5 text-xs font-medium hover:border-[#d4a96a]"
                  style={{ color: 'var(--text-primary)' }}
                >
                  <RotateCcw className="h-3.5 w-3.5" style={{ color: 'var(--accent-pink-text)' }} />
                  <span className="hidden xl:inline">Replay</span>
                </button>

                <div
                  className="glass-pill hidden items-center gap-1.5 rounded-full px-2.5 py-1.5 text-[11px] font-semibold tabular-nums md:inline-flex"
                  title={
                    cloudSyncStatus === 'synced'
                      ? `Synced via ${cloudCacheSource === 'redis' ? 'Redis + Neon' : 'Neon Postgres'}`
                      : cloudSyncStatus === 'local'
                        ? 'Local browser storage only (NEONDB env variable not active on this deployment)'
                        : 'Checking cloud sync'
                  }
                >
                  {cloudSyncStatus === 'saving' || cloudSyncStatus === 'checking' ? (
                    <RefreshCw className="h-3 w-3 animate-spin" style={{ color: 'var(--accent-gold-text)' }} />
                  ) : cloudSyncStatus === 'synced' ? (
                    <Cloud className="h-3 w-3 text-emerald-400" />
                  ) : (
                    <CloudOff className="h-3 w-3 text-amber-400" />
                  )}
                  <span>
                    {cloudSyncStatus === 'synced'
                      ? cloudCacheSource === 'redis'
                        ? 'Redis + Neon'
                        : 'Neon Synced'
                      : cloudSyncStatus === 'saving'
                        ? 'Syncing…'
                        : cloudSyncStatus === 'checking'
                          ? 'Connecting…'
                          : 'Local Only'}
                  </span>
                </div>

                <div className="glass-pill hidden items-center gap-1.5 rounded-full px-2.5 py-1.5 text-xs font-semibold 2xl:inline-flex">
                  <CalendarHeart className="h-3.5 w-3.5" style={{ color: 'var(--accent-pink-text)' }} />
                  <span>
                    {countdown.isBirthdayToday
                      ? `Happy ${countdown.turningAge}th!`
                      : `${countdown.days}d to ${countdown.turningAge}th`}
                  </span>
                </div>

                <ThemeToggle />
              </div>
            </div>
          </header>

          <Suspense fallback={<WorkspaceSkeleton />}>
            <HomePageChoreography
              workspace={workspace}
              activeSection={homeSection}
              onSelectSection={(sec) => {
                runViewTransition(
                  () => setHomeSection(sec),
                  sec === 'home' ? undefined : 'workspace-section-heading'
                );
                window.scrollTo({ top: 0, behavior: 'auto' });
              }}
              isExiting={exitingStage === 'adventure'}
              headerRef={homeHeaderRef}
              noteInput={noteInput}
              noteMood={noteMood}
              goalInput={goalInput}
              calendarDate={calendarDate}
              calendarText={calendarText}
              statusMessage={statusMessage}
              fileInputRef={fileInputRef}
              onChangeNoteInput={setNoteInput}
              onChangeNoteMood={setNoteMood}
              onAddNote={handleAddNote}
              onDeleteNote={handleDeleteNote}
              onAddSong={addSongRecord}
              onUpdateSong={handleUpdateSong}
              onDeleteSong={handleDeleteSong}
              onChangeGoalInput={setGoalInput}
              onAddGoal={handleAddGoal}
              onToggleGoal={handleToggleGoal}
              onDeleteGoal={handleDeleteGoal}
              onChangeCalendarDate={setCalendarDate}
              onChangeCalendarText={setCalendarText}
              onAddCalendarNote={handleAddCalendarNote}
              onDeleteCalendarNote={handleDeleteCalendarNote}
              onAddThaiGlItem={handleAddThaiGlItem}
              onToggleThaiGlFavorite={handleToggleThaiGlFavorite}
              onUpdateThaiGlRating={handleUpdateThaiGlRating}
              onUpdateThaiGlItem={handleUpdateThaiGlItem}
              onDeleteThaiGlItem={handleDeleteThaiGlItem}
              onUpdateProfile={handleUpdateProfile}
              onAddLearningItem={handleAddLearningItem}
              onUpdateLearningProgress={handleUpdateLearningProgress}
              onDeleteLearningItem={handleDeleteLearningItem}
              onAddQuickLink={handleAddQuickLink}
              onDeleteQuickLink={handleDeleteQuickLink}
              onUnlockSecret={handleUnlockSecret}
              onExportJson={() => exportWorkspaceJson(workspace)}
              onImportFile={handleImportFile}
            />
          </Suspense>

          <FloatingAudioController visible />
        </div>
      )}
    </div>
  );
}
