import React, { useEffect, useMemo, useRef, useState } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import {
  CheckCircle2,
  Circle,
  Download,
  KeyRound,
  Plus,
  StickyNote,
  Target,
  Trash2,
  Upload,
} from 'lucide-react';
import { ASSETS, getDancePoses, getPhotoById } from '../../config/assets';
import { useTheme } from '../../context/ThemeContext';
import { useDebouncedValue } from '../../utils/useDebouncedValue';
import { useNamastePoseUrl } from '../../utils/namastePose';
import { runViewTransition } from '../../utils/viewTransition';
import type {
  CalendarMarkType,
  WorkspaceBackup,
  WorkspaceLearningItem,
  WorkspaceNote,
  WorkspaceProfile,
  WorkspaceQuickLink,
  WorkspaceSong,
  WorkspaceThaiGlItem,
} from '../../utils/storage';
import { CareerLearningPanel } from './CareerLearningPanel';
import { ListControlsBar } from './ListControlsBar';
import { MusicGuitarSection } from './MusicGuitarSection';
import { ThaiBillieCalendar } from './ThaiBillieCalendar';
import { ThaiGlCorner } from './ThaiGlCorner';

gsap.registerPlugin(ScrollTrigger);

export type HomeNavSection = 'home' | 'shows' | 'music' | 'tasks-cal' | 'career' | 'notes';

interface HomePageChoreographyProps {
  workspace: WorkspaceBackup;
  activeSection?: HomeNavSection;
  onSelectSection?: (section: HomeNavSection) => void;
  isExiting?: boolean;
  headerRef?: React.RefObject<HTMLElement | null>;
  noteInput: string;
  noteMood: WorkspaceNote['mood'];
  goalInput: string;
  calendarDate: string;
  calendarText: string;
  statusMessage: string | null;
  fileInputRef: React.RefObject<HTMLInputElement | null>;
  onChangeNoteInput: (v: string) => void;
  onChangeNoteMood: (m: WorkspaceNote['mood']) => void;
  onAddNote: (e: React.FormEvent) => void;
  onDeleteNote: (id: string) => void;
  onAddSong: (
    title: string,
    artist: string,
    url?: string,
    vibeNote?: string,
    imageUrl?: string
  ) => void;
  onUpdateSong: (
    id: string,
    patch: Partial<Pick<WorkspaceSong, 'url' | 'imageUrl' | 'vibeNote'>>
  ) => void;
  onDeleteSong: (id: string) => void;
  onChangeGoalInput: (v: string) => void;
  onAddGoal: (e: React.FormEvent) => void;
  onToggleGoal: (id: string) => void;
  onDeleteGoal: (id: string) => void;
  onChangeCalendarDate: (v: string) => void;
  onChangeCalendarText: (v: string) => void;
  onAddCalendarNote: (e: React.FormEvent, mark?: CalendarMarkType) => void;
  onDeleteCalendarNote: (id: string) => void;
  onAddThaiGlItem: (item: Omit<WorkspaceThaiGlItem, 'id' | 'createdAt'>) => void;
  onToggleThaiGlFavorite: (id: string) => void;
  onUpdateThaiGlRating: (id: string, rating: number) => void;
  onUpdateThaiGlItem: (
    id: string,
    patch: Partial<Pick<WorkspaceThaiGlItem, 'url' | 'imageUrl' | 'watchNote'>>
  ) => void;
  onDeleteThaiGlItem: (id: string) => void;
  onUpdateProfile: (patch: Partial<WorkspaceProfile>) => void;
  onAddLearningItem: (item: Omit<WorkspaceLearningItem, 'id' | 'createdAt'>) => void;
  onUpdateLearningProgress: (id: string, progress: number) => void;
  onDeleteLearningItem: (id: string) => void;
  onAddQuickLink: (link: Omit<WorkspaceQuickLink, 'id'>) => void;
  onDeleteQuickLink: (id: string) => void;
  onUnlockSecret: () => void;
  onExportJson: () => void;
  onImportFile: (e: React.ChangeEvent<HTMLInputElement>) => void;
}

const ACTS = [
  { id: 'namaste', label: 'Namaste', scrollTarget: 0.0 },
  { id: 'swirl', label: 'Photo Swirl', scrollTarget: 0.21 },
  { id: 'entertainment', label: 'Shows & Music', scrollTarget: 0.41 },
  { id: 'tasks-cal', label: 'Tasks & Calendar', scrollTarget: 0.65 },
  { id: 'career-notes', label: 'Career & Notes', scrollTarget: 0.9 },
] as const;

const MOBILE_TOOLS = [
  { id: 'shows', label: 'Shows' },
  { id: 'music', label: 'Music' },
  { id: 'tasks', label: 'Tasks' },
  { id: 'calendar', label: 'Calendar' },
  { id: 'career', label: 'Career' },
  { id: 'notes', label: 'Notes' },
] as const;

type MobileToolId = (typeof MOBILE_TOOLS)[number]['id'];

function clamp01(v: number) {
  return Math.max(0, Math.min(1, v));
}

function easeOutCubic(t: number) {
  return 1 - Math.pow(1 - t, 3);
}

function easeInCubic(t: number) {
  return t * t * t;
}

interface WingState {
  visible: boolean;
  txPct: number;
  tyPx: number;
  rotDeg: number;
  scale: number;
  opacity: number;
}

/**
 * Slides side tools horizontally from outside viewport -> calm flank -> swirls inward to center on exit.
 */
function computeActWing(
  p: number,
  side: 'left' | 'right',
  [enterStart, enterEnd, exitStart, exitEnd]: [number, number, number, number],
  stayOpenAtEnd = false
): WingState {
  const dir = side === 'left' ? -1 : 1;

  if (p < enterStart) {
    return { visible: false, txPct: dir * 120, tyPx: 0, rotDeg: dir * 4, scale: 0.92, opacity: 0 };
  }

  if (p <= enterEnd) {
    const t = easeOutCubic(clamp01((p - enterStart) / (enterEnd - enterStart)));
    return {
      visible: true,
      txPct: dir * 115 * (1 - t),
      tyPx: 0,
      rotDeg: dir * 4 * (1 - t),
      scale: 0.92 + 0.08 * t,
      opacity: t,
    };
  }

  if (stayOpenAtEnd || p <= exitStart) {
    return { visible: true, txPct: 0, tyPx: 0, rotDeg: 0, scale: 1, opacity: 1 };
  }

  if (p < exitEnd) {
    const t = easeInCubic(clamp01((p - exitStart) / (exitEnd - exitStart)));
    return {
      visible: true,
      // Swirl back toward her spinning dance center and dissolve cleanly
      txPct: -dir * 26 * t,
      tyPx: -26 * t,
      rotDeg: -dir * 14 * t,
      scale: 1 - 0.36 * t,
      opacity: 1 - t,
    };
  }

  return { visible: false, txPct: -dir * 30, tyPx: -28, rotDeg: -dir * 15, scale: 0.62, opacity: 0 };
}

function applyWingNode(el: HTMLDivElement | null, state: WingState) {
  if (!el) return;
  el.style.transform = `translate3d(${state.txPct.toFixed(2)}%, calc(-50% + ${state.tyPx.toFixed(1)}px), 0) rotate(${state.rotDeg.toFixed(2)}deg) scale(${state.scale.toFixed(3)})`;
  el.style.opacity = state.opacity.toFixed(3);
  el.style.visibility = state.visible && state.opacity > 0.01 ? 'visible' : 'hidden';
  el.style.pointerEvents = state.visible && state.opacity > 0.2 ? 'auto' : 'none';
}

export function HomePageChoreography({
  workspace,
  activeSection = 'home',
  onSelectSection,
  isExiting = false,
  headerRef,
  noteInput,
  noteMood,
  goalInput,
  calendarDate,
  calendarText,
  statusMessage,
  fileInputRef,
  onChangeNoteInput,
  onChangeNoteMood,
  onAddNote,
  onDeleteNote,
  onAddSong,
  onUpdateSong,
  onDeleteSong,
  onChangeGoalInput,
  onAddGoal,
  onToggleGoal,
  onDeleteGoal,
  onChangeCalendarDate,
  onChangeCalendarText,
  onAddCalendarNote,
  onDeleteCalendarNote,
  onAddThaiGlItem,
  onToggleThaiGlFavorite,
  onUpdateThaiGlRating,
  onUpdateThaiGlItem,
  onDeleteThaiGlItem,
  onUpdateProfile,
  onAddLearningItem,
  onUpdateLearningProgress,
  onDeleteLearningItem,
  onAddQuickLink,
  onDeleteQuickLink,
  onUnlockSecret,
  onExportJson,
  onImportFile,
}: HomePageChoreographyProps) {
  const { isDark } = useTheme();
  const namasteUrl = useNamastePoseUrl();
  const dancePoses = useMemo(() => getDancePoses(), []);
  const orbitPhotos = useMemo(() => {
    const numbered = ASSETS.photos.filter((p) => p.id.startsWith('pic-'));
    const extras = ['flowers', 'skyshot']
      .map((id) => getPhotoById(id))
      .filter((p): p is NonNullable<typeof p> => Boolean(p));
    return [...numbered, ...extras].slice(0, 16);
  }, []);

  const worldRef = useRef<HTMLDivElement>(null);
  const trackRef = useRef<HTMLDivElement>(null);
  const dancerEntranceRef = useRef<HTMLDivElement>(null);
  const dancerStageRef = useRef<HTMLDivElement>(null);
  const kathakMaskRef = useRef<HTMLDivElement>(null);
  const namasteImgRef = useRef<HTMLImageElement>(null);
  const danceImgRefs = useRef<(HTMLImageElement | null)[]>([]);
  const orbitBackdropRef = useRef<HTMLDivElement>(null);
  const navPillRef = useRef<HTMLElement>(null);
  const orbitCardRefs = useRef<(HTMLDivElement | null)[]>([]);
  const entLeftRef = useRef<HTMLDivElement>(null);
  const entRightRef = useRef<HTMLDivElement>(null);
  const taskLeftRef = useRef<HTMLDivElement>(null);
  const calRightRef = useRef<HTMLDivElement>(null);
  const careerLeftRef = useRef<HTMLDivElement>(null);
  const notesRightRef = useRef<HTMLDivElement>(null);

  const targetScrollRef = useRef(0);
  const smoothScrollRef = useRef(0);
  const flowPhaseRef = useRef(0);
  const namasteStateRef = useRef(true);
  const actIndexStateRef = useRef(0);
  const stepIdxStateRef = useRef(0);

  const [isNamasteOpener, setIsNamasteOpener] = useState(true);
  const [activeActIndex, setActiveActIndex] = useState(0);
  const [activeStepIdx, setActiveStepIdx] = useState(0);
  const [mobileTool, setMobileTool] = useState<MobileToolId>('shows');
  const [goalSearchInput, setGoalSearchInput] = useState('');
  const debouncedGoalSearch = useDebouncedValue(goalSearchInput, 200);
  const [goalPage, setGoalPage] = useState(1);
  const [noteSearchInput, setNoteSearchInput] = useState('');
  const debouncedNoteSearch = useDebouncedValue(noteSearchInput, 200);
  const [notePage, setNotePage] = useState(1);

  // Master 60-120fps Compositor Loop: Smooth Scroll Damping + Direct GPU DOM Updates (Zero Per-Frame React Re-renders)
  useEffect(() => {
    if (activeSection !== 'home' || dancePoses.length === 0) return;

    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const poseCount = Math.max(1, dancePoses.length);

    const applyFrame = (p: number, flow: number) => {
      const isNamaste = p < 0.075;
      if (namasteStateRef.current !== isNamaste) {
        namasteStateRef.current = isNamaste;
        setIsNamasteOpener(isNamaste);
      }

      const nextActIdx =
        p < 0.075 ? 0 : p < 0.29 ? 1 : p < 0.535 ? 2 : p < 0.775 ? 3 : 4;
      if (actIndexStateRef.current !== nextActIdx) {
        actIndexStateRef.current = nextActIdx;
        setActiveActIndex(nextActIdx);
      }

      const vw = window.innerWidth;
      const vh = window.innerHeight;
      const enterBloom = easeOutCubic(clamp01((p - 0.075) / 0.11));
      const sideFocus = easeOutCubic(clamp01((p - 0.27) / 0.09));
      const bloom = enterBloom * (1 - sideFocus * 0.18);

      const rxBase = Math.min(vw * (0.34 - sideFocus * 0.105), 460 - sideFocus * 135);
      const ryBase = Math.min(vh * (0.31 - sideFocus * 0.03), 290);

      if (orbitBackdropRef.current) {
        orbitBackdropRef.current.style.opacity = enterBloom.toFixed(3);
      }

      orbitCardRefs.current.forEach((card, idx) => {
        if (!card) return;
        const baseAngle = (idx / orbitPhotos.length) * Math.PI * 2;
        const theta = baseAngle + p * Math.PI * 2 * 2.8 + flow * 0.065;
        const ringFactor = 0.72 + (idx % 3) * 0.17;
        const rx = rxBase * ringFactor * enterBloom;
        const ry = ryBase * (0.76 + ((idx + 1) % 3) * 0.15) * enterBloom;

        const x = Math.cos(theta) * rx;
        const depth = Math.sin(theta);
        const y = depth * ry + Math.sin(theta * 2 + idx) * 18 * enterBloom;
        const scale =
          (0.45 + 0.55 * enterBloom) * (0.68 + (depth + 1) * 0.2) * (1 - sideFocus * 0.12);
        const rot = Math.cos(theta) * 6 * enterBloom;
        const nearCore = Math.hypot(x, y) < Math.min(vw, vh) * 0.19;
        const opacity = bloom * (0.46 + ((depth + 1) * 0.5) * 0.54) * (nearCore ? 0.2 : 1);

        card.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0) scale(${scale.toFixed(3)}) rotate(${rot.toFixed(1)}deg)`;
        card.style.opacity = opacity.toFixed(3);
        card.style.zIndex = nearCore ? '2' : depth > 0 ? '13' : '5';
      });

      const danceProgress = clamp01((p - 0.05) / 0.95);
      const namasteBlend = easeOutCubic(clamp01((p - 0.05) / 0.05));
      const continuousPhase = (danceProgress * poseCount * 1.9 + flow) % poseCount;
      const poseIdxA = Math.floor(continuousPhase) % poseCount;
      const poseIdxB = (poseIdxA + 1) % poseCount;
      const frac = continuousPhase - Math.floor(continuousPhase);
      const blend = frac * frac * (3 - 2 * frac);

      if (stepIdxStateRef.current !== poseIdxA) {
        stepIdxStateRef.current = poseIdxA;
        setActiveStepIdx(poseIdxA);
      }

      if (namasteImgRef.current) {
        namasteImgRef.current.style.opacity = (1 - namasteBlend).toFixed(3);
      }

      danceImgRefs.current.forEach((img, idx) => {
        if (!img) return;
        let frameOpacity = 0;
        if (namasteBlend > 0.005) {
          if (idx === poseIdxA) frameOpacity = (1 - blend) * namasteBlend;
          else if (idx === poseIdxB) frameOpacity = blend * namasteBlend;
        }
        const frameScale = idx === poseIdxA ? 1.0 + blend * 0.015 : 1.015 - blend * 0.015;
        img.style.opacity = frameOpacity.toFixed(3);
        img.style.transform = `scale(${frameScale.toFixed(3)})`;
      });

      if (kathakMaskRef.current) {
        const yaw = isNamaste ? 0 : Math.sin(continuousPhase * Math.PI) * 3.5;
        const bob = isNamaste ? 0 : Math.sin(continuousPhase * Math.PI * 2) * 2.5;
        kathakMaskRef.current.style.transform = `translate3d(0, ${bob.toFixed(1)}px, 0) rotateY(${yaw.toFixed(2)}deg)`;
      }

      if (dancerStageRef.current) {
        const breath = 1 + enterBloom * Math.sin(p * Math.PI * 4) * 0.012;
        dancerStageRef.current.style.transform = `scale(${breath.toFixed(3)})`;
      }

      applyWingNode(entLeftRef.current, computeActWing(p, 'left', [0.29, 0.36, 0.48, 0.545]));
      applyWingNode(entRightRef.current, computeActWing(p, 'right', [0.29, 0.36, 0.48, 0.545]));
      applyWingNode(taskLeftRef.current, computeActWing(p, 'left', [0.535, 0.6, 0.72, 0.785]));
      applyWingNode(calRightRef.current, computeActWing(p, 'right', [0.535, 0.6, 0.72, 0.785]));
      applyWingNode(careerLeftRef.current, computeActWing(p, 'left', [0.775, 0.84, 1.0, 1.0], true));
      applyWingNode(notesRightRef.current, computeActWing(p, 'right', [0.775, 0.84, 1.0, 1.0], true));
    };

    applyFrame(targetScrollRef.current, flowPhaseRef.current);

    let rafId = 0;
    let lastTs = performance.now();

    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - lastTs) / 1000);
      lastTs = now;

      if (!reducedMotion) {
        // Exponential velocity smoothing eliminates wheel notch jitter completely
        const lerpAlpha = 1 - Math.exp(-dt * 11);
        smoothScrollRef.current += (targetScrollRef.current - smoothScrollRef.current) * lerpAlpha;
        if (Math.abs(targetScrollRef.current - smoothScrollRef.current) < 0.00025) {
          smoothScrollRef.current = targetScrollRef.current;
        }
        if (smoothScrollRef.current >= 0.06) {
          flowPhaseRef.current = (flowPhaseRef.current + dt * 0.44) % poseCount;
        }
        applyFrame(smoothScrollRef.current, flowPhaseRef.current);
      } else {
        applyFrame(targetScrollRef.current, flowPhaseRef.current);
      }

      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);

    const track = trackRef.current;
    let ctx: gsap.Context | null = null;
    if (track) {
      ctx = gsap.context(() => {
        ScrollTrigger.create({
          trigger: track,
          start: 'top top',
          end: 'bottom bottom',
          scrub: false,
          onUpdate: (self) => {
            targetScrollRef.current = self.progress;
          },
        });
      }, worldRef);
    }

    return () => {
      window.cancelAnimationFrame(rafId);
      ctx?.revert();
    };
  }, [activeSection, dancePoses.length, orbitPhotos.length]);

  // Smooth mobile step transition without per-frame re-renders
  useEffect(() => {
    if (activeSection !== 'home' || dancePoses.length === 0) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const mql = window.matchMedia('(min-width: 1024px)');
    if (mql.matches) return;
    const timer = window.setInterval(() => {
      setActiveStepIdx((prev) => (prev + 1) % dancePoses.length);
    }, 1150);
    return () => window.clearInterval(timer);
  }, [activeSection, dancePoses.length]);

  const jumpToAct = (scrollTarget: number) => {
    const track = trackRef.current;
    if (!track) return;
    const maxScroll = Math.max(0, track.offsetHeight - window.innerHeight);
    window.scrollTo({
      top: track.offsetTop + maxScroll * scrollTarget,
      behavior: 'smooth',
    });
  };

  // Planned Arrival Sequence: Namaste Centerpiece -> Header -> Bottom Chapter Jump Pill
  useEffect(() => {
    const root = worldRef.current;
    if (!root) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    const ctx = gsap.context(() => {
      const tl = gsap.timeline({ defaults: { ease: 'power3.out' } });

      if (dancerEntranceRef.current) {
        tl.fromTo(
          dancerEntranceRef.current,
          { opacity: 0, scale: 0.86, y: 20 },
          { opacity: 1, scale: 1, y: 0, duration: 0.72, ease: 'back.out(1.2)', force3D: true },
          0
        );
      }

      if (headerRef?.current) {
        tl.fromTo(
          headerRef.current,
          { opacity: 0, y: -16 },
          { opacity: 1, y: 0, duration: 0.48, force3D: true },
          0.18
        );
      }

      if (navPillRef.current) {
        tl.fromTo(
          navPillRef.current,
          { opacity: 0, y: 16 },
          { opacity: 1, y: 0, duration: 0.46, force3D: true },
          0.28
        );
      }
    }, worldRef);

    return () => ctx.revert();
  }, [headerRef]);

  // Coordinated Exit Handoff when returning to Island or Intro Replay
  useEffect(() => {
    if (!isExiting) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    const tl = gsap.timeline({ defaults: { ease: 'power2.in', overwrite: 'auto' } });
    if (headerRef?.current) {
      tl.to(headerRef.current, { opacity: 0, y: -16, duration: 0.24, force3D: true }, 0);
    }
    if (navPillRef.current) {
      tl.to(navPillRef.current, { opacity: 0, y: 16, duration: 0.22, force3D: true }, 0);
    }
    if (dancerEntranceRef.current) {
      tl.to(dancerEntranceRef.current, { opacity: 0, scale: 0.88, duration: 0.28, force3D: true }, 0.06);
    }
    if (orbitBackdropRef.current) {
      tl.to(orbitBackdropRef.current, { opacity: 0, scale: 1.04, duration: 0.3, force3D: true }, 0.08);
    }

    return () => {
      tl.kill();
    };
  }, [isExiting, headerRef]);

  // ScrollTrigger + RAF loop consolidated cleanly above

  const completedGoalsCount = workspace.goals.filter((g) => g.completed).length;
  const goalPct =
    workspace.goals.length > 0 ? Math.round((completedGoalsCount / workspace.goals.length) * 100) : 0;

  const GOALS_PAGE_SIZE = 5;
  const filteredGoals = useMemo(() => {
    const q = debouncedGoalSearch.trim().toLowerCase();
    if (!q) return workspace.goals;
    return workspace.goals.filter((g) => g.title.toLowerCase().includes(q));
  }, [debouncedGoalSearch, workspace.goals]);
  const totalGoalPages = Math.max(1, Math.ceil(filteredGoals.length / GOALS_PAGE_SIZE));
  const safeGoalPage = Math.min(goalPage, totalGoalPages);
  const pagedGoals = useMemo(
    () => filteredGoals.slice((safeGoalPage - 1) * GOALS_PAGE_SIZE, safeGoalPage * GOALS_PAGE_SIZE),
    [filteredGoals, safeGoalPage]
  );

  const NOTES_PAGE_SIZE = 4;
  const filteredNotes = useMemo(() => {
    const q = debouncedNoteSearch.trim().toLowerCase();
    if (!q) return workspace.notes;
    return workspace.notes.filter(
      (n) => n.text.toLowerCase().includes(q) || n.mood.toLowerCase().includes(q)
    );
  }, [debouncedNoteSearch, workspace.notes]);
  const totalNotePages = Math.max(1, Math.ceil(filteredNotes.length / NOTES_PAGE_SIZE));
  const safeNotePage = Math.min(notePage, totalNotePages);
  const pagedNotes = useMemo(
    () => filteredNotes.slice((safeNotePage - 1) * NOTES_PAGE_SIZE, safeNotePage * NOTES_PAGE_SIZE),
    [filteredNotes, safeNotePage]
  );

  useEffect(() => {
    setGoalPage(1);
  }, [debouncedGoalSearch]);

  useEffect(() => {
    setNotePage(1);
  }, [debouncedNoteSearch]);

  // Shared Reusable Tasks Card
  const renderTasksCard = () => (
    <section
      aria-label="Tasks & Goals"
      className="glass-card flex flex-col gap-3 rounded-[1.75rem] p-4 sm:p-5"
    >
      <div className="flex items-center justify-between">
        <div>
          <span
            className="inline-flex items-center gap-1.5 text-[10px] font-bold tracking-widest uppercase"
            style={{ color: 'var(--accent-gold-text)' }}
          >
            <Target className="h-3.5 w-3.5" />
            <span>Tasks &amp; Goals</span>
          </span>
          <h2 className="font-display mt-0.5 text-xl font-semibold sm:text-2xl">
            Daily &amp; 20th Year
          </h2>
        </div>
        <span className="glass-pill rounded-full px-2.5 py-1 text-[10px] font-bold" style={{ color: 'var(--accent-pink-text)' }}>
          {completedGoalsCount}/{workspace.goals.length} ({goalPct}%)
        </span>
      </div>

      {/* Visual Progress Track */}
      <div
        className="h-1.5 w-full overflow-hidden rounded-full"
        style={{ backgroundColor: isDark ? 'rgba(255,255,255,0.08)' : 'rgba(92,61,99,0.12)' }}
      >
        <div
          className="h-full rounded-full transition-all duration-300"
          style={{
            width: `${goalPct}%`,
            background: 'linear-gradient(90deg, #e8c488 0%, #c46d85 100%)',
          }}
        />
      </div>

      <form onSubmit={onAddGoal} className="flex gap-1.5 text-xs">
        <input
          type="text"
          value={goalInput}
          onChange={(e) => onChangeGoalInput(e.target.value)}
          placeholder="Add a goal or task..."
          className="themed-input min-w-0 flex-1 rounded-xl border px-3 py-2 text-xs outline-none"
        />
        <button
          type="submit"
          data-cursor="interactive"
          className="pastel-cta interactive-pill inline-flex shrink-0 items-center gap-1 rounded-xl px-3 py-2 text-xs font-semibold"
        >
          <Plus className="h-3.5 w-3.5" />
          <span>Add</span>
        </button>
      </form>

      <ListControlsBar
        query={goalSearchInput}
        onChangeQuery={setGoalSearchInput}
        placeholder="Filter tasks..."
        page={safeGoalPage}
        totalPages={totalGoalPages}
        totalMatches={filteredGoals.length}
        onPageChange={setGoalPage}
      />

      <ul className="thin-scroll flex max-h-[38dvh] flex-col gap-2 overflow-y-auto pr-1 text-xs">
        {pagedGoals.map((goal) => (
          <li
            key={goal.id}
            className="themed-subcard flex items-center justify-between gap-2 rounded-2xl border px-3 py-2.5"
          >
            <button
              type="button"
              data-cursor="interactive"
              onClick={() => onToggleGoal(goal.id)}
              className="flex min-w-0 flex-1 items-center gap-2 text-left"
            >
              {goal.completed ? (
                <CheckCircle2 className="h-4 w-4 shrink-0" style={{ color: 'var(--accent-gold-text)' }} />
              ) : (
                <Circle className="h-4 w-4 shrink-0" style={{ color: 'var(--accent-pink-text)' }} />
              )}
              <span className={goal.completed ? 'line-through opacity-60' : 'font-medium'}>
                {goal.title}
              </span>
            </button>
            <button
              type="button"
              data-cursor="interactive"
              aria-label={`Delete ${goal.title}`}
              onClick={() => onDeleteGoal(goal.id)}
              className="shrink-0 rounded-lg p-1 opacity-60 hover:opacity-100"
            >
              <Trash2 className="h-3.5 w-3.5" />
            </button>
          </li>
        ))}
        {pagedGoals.length === 0 && (
          <li className="themed-subcard rounded-2xl border px-3 py-3 text-center opacity-75">
            No matching tasks found.
          </li>
        )}
      </ul>
    </section>
  );

  // Shared Reusable Thai x Billie Block Calendar Card
  const renderCalendarCard = () => (
    <ThaiBillieCalendar
      entries={workspace.calendarNotes}
      selectedDate={calendarDate}
      draftText={calendarText}
      onSelectDate={onChangeCalendarDate}
      onChangeDraftText={onChangeCalendarText}
      onAddEntry={(e, mark) => onAddCalendarNote(e, mark)}
      onDeleteEntry={onDeleteCalendarNote}
    />
  );

  // Shared Reusable Personal Notes & Workspace Backup Card
  const renderNotesBackupCard = () => (
    <section
      aria-label="Notes & Backup"
      className="glass-card flex flex-col gap-3 rounded-[1.75rem] p-4 sm:p-5"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <span
            className="inline-flex items-center gap-1.5 text-[10px] font-bold tracking-widest uppercase"
            style={{ color: 'var(--accent-pink-text)' }}
          >
            <StickyNote className="h-3.5 w-3.5" />
            <span>Personal Space</span>
          </span>
          <h2 className="font-display mt-0.5 text-xl font-semibold sm:text-2xl">
            Notes &amp; Keepsakes
          </h2>
        </div>

        <button
          type="button"
          data-cursor="interactive"
          onClick={onUnlockSecret}
          className="glass-pill interactive-pill inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[10px] font-semibold hover:border-[#d4a96a]"
        >
          <KeyRound className="h-3 w-3" style={{ color: 'var(--accent-gold-text)' }} />
          <span>Dec 8 Note</span>
        </button>
      </div>

      <form onSubmit={onAddNote} className="themed-subcard space-y-2 rounded-2xl border p-3 text-xs">
        <input
          type="text"
          value={noteInput}
          onChange={(e) => onChangeNoteInput(e.target.value)}
          placeholder="Write a quick note..."
          className="themed-input w-full rounded-xl border px-2.5 py-1.5 text-xs outline-none"
        />
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5">
            {(['pink', 'blue', 'purple'] as const).map((mood) => (
              <button
                key={mood}
                type="button"
                data-cursor="interactive"
                onClick={() => onChangeNoteMood(mood)}
                aria-label={`Select ${mood} note color`}
                className={`h-5 w-5 rounded-full border transition-transform ${
                  noteMood === mood ? 'scale-110 border-[#d4a96a] ring-2 ring-[#9b445e]/50' : 'opacity-75'
                }`}
                style={{
                  background:
                    mood === 'pink' ? '#c46d85' : mood === 'blue' ? '#6b85a8' : '#856c96',
                }}
              />
            ))}
          </div>
          <button
            type="submit"
            data-cursor="interactive"
            className="pastel-cta interactive-pill inline-flex items-center gap-1 rounded-xl px-3 py-1.5 text-xs font-semibold"
          >
            <Plus className="h-3.5 w-3.5" />
            <span>Save</span>
          </button>
        </div>
      </form>

      {statusMessage && (
        <p className="text-[11px] font-medium" style={{ color: 'var(--accent-gold-text)' }}>
          {statusMessage}
        </p>
      )}

      <ListControlsBar
        query={noteSearchInput}
        onChangeQuery={setNoteSearchInput}
        placeholder="Search notes..."
        page={safeNotePage}
        totalPages={totalNotePages}
        totalMatches={filteredNotes.length}
        onPageChange={setNotePage}
      />

      <ul className="thin-scroll flex max-h-[24dvh] flex-col gap-2 overflow-y-auto pr-1 text-xs">
        {pagedNotes.map((note) => {
          const dotColor =
            note.mood === 'blue' ? '#6b85a8' : note.mood === 'purple' ? '#856c96' : '#c46d85';
          return (
            <li
              key={note.id}
              className="themed-subcard flex items-start justify-between gap-2 rounded-2xl border px-3 py-2.5"
              style={{ borderLeftWidth: '3px', borderLeftColor: dotColor }}
            >
              <p className="leading-snug">{note.text}</p>
              <button
                type="button"
                data-cursor="interactive"
                aria-label="Delete note"
                onClick={() => onDeleteNote(note.id)}
                className="shrink-0 rounded-lg p-1 opacity-60 hover:opacity-100"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            </li>
          );
        })}
        {pagedNotes.length === 0 && (
          <li className="themed-subcard rounded-2xl border px-3 py-3 text-center opacity-75">
            No matching notes found.
          </li>
        )}
      </ul>

      <div className="flex flex-wrap items-center gap-2 pt-1">
        <button
          type="button"
          data-cursor="interactive"
          onClick={onExportJson}
          className="glass-pill interactive-pill inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl px-3 py-2 text-[11px] font-semibold hover:border-[#60a5fa]"
        >
          <Download className="h-3.5 w-3.5 text-[#60a5fa]" />
          <span>Export Backup</span>
        </button>
        <button
          type="button"
          data-cursor="interactive"
          onClick={() => fileInputRef.current?.click()}
          className="glass-pill interactive-pill inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl px-3 py-2 text-[11px] font-semibold hover:border-[#c46d85]"
        >
          <Upload className="h-3.5 w-3.5" style={{ color: 'var(--accent-pink-text)' }} />
          <span>Import Backup</span>
        </button>
        <input
          ref={fileInputRef}
          type="file"
          accept="application/json,.json"
          onChange={onImportFile}
          className="sr-only"
          aria-label="Import workspace backup"
        />
      </div>
    </section>
  );

  // Dedicated Top-Navbar Full-Page Views (Shows, Music, Tasks & Cal, Career, Notes)
  if (activeSection !== 'home') {
    return (
      <div
        id="workspace-section-heading"
        tabIndex={-1}
        ref={worldRef}
        className="panel-animate-enter relative z-20 mx-auto max-w-4xl px-4 pt-6 pb-28 outline-none sm:px-6"
      >
        {onSelectSection && (
          <div className="mb-4 flex items-center justify-between gap-3">
            <button
              type="button"
              data-cursor="interactive"
              onClick={() => onSelectSection('home')}
              className="glass-pill interactive-pill inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-semibold hover:border-[#d4a96a]"
            >
              <span>← Back to Kathak Home</span>
            </button>
          </div>
        )}

        {activeSection === 'shows' && (
          <ThaiGlCorner
            items={workspace.thaiGlItems}
            onAddItem={onAddThaiGlItem}
            onToggleFavorite={onToggleThaiGlFavorite}
            onUpdateRating={onUpdateThaiGlRating}
            onUpdateItem={onUpdateThaiGlItem}
            onDeleteItem={onDeleteThaiGlItem}
          />
        )}
        {activeSection === 'music' && (
          <MusicGuitarSection
            songs={workspace.songs}
            onAddSong={onAddSong}
            onUpdateSong={onUpdateSong}
            onDeleteSong={onDeleteSong}
          />
        )}
        {activeSection === 'tasks-cal' && (
          <div className="grid gap-5 md:grid-cols-2">
            {renderTasksCard()}
            {renderCalendarCard()}
          </div>
        )}
        {activeSection === 'career' && (
          <CareerLearningPanel
            profile={workspace.profile}
            learningItems={workspace.learningItems}
            quickLinks={workspace.quickLinks}
            onUpdateProfile={onUpdateProfile}
            onAddLearningItem={onAddLearningItem}
            onUpdateLearningProgress={onUpdateLearningProgress}
            onDeleteLearningItem={onDeleteLearningItem}
            onAddQuickLink={onAddQuickLink}
            onDeleteQuickLink={onDeleteQuickLink}
          />
        )}
        {activeSection === 'notes' && renderNotesBackupCard()}
      </div>
    );
  }

  return (
    <div ref={worldRef} className="relative w-full">
      {/* ================= DESKTOP PINNED SCROLL STAGE (lg+) ================= */}
      <div ref={trackRef} className="relative hidden lg:block" style={{ height: '460vh' }}>
        <div className="sticky top-0 h-dvh w-full overflow-hidden">
          {/* 1. 16-Photo Swirl Orbit Around Center Kathak Frames (~60% Viewport Stage) */}
          <div
            ref={orbitBackdropRef}
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 z-[10] flex items-center justify-center overflow-hidden"
            style={{ opacity: 0 }}
          >
            <div
              className="absolute inset-0"
              style={{
                background:
                  'radial-gradient(circle at 50% 50%, rgba(190, 24, 93, 0.14) 0%, rgba(42, 39, 82, 0.1) 46%, transparent 74%)',
              }}
            />
            {orbitPhotos.map((photo, idx) => (
              <div
                key={photo.id}
                ref={(el) => {
                  orbitCardRefs.current[idx] = el;
                }}
                className="themed-subcard absolute h-[clamp(108px,16dvh,160px)] w-[clamp(86px,10dvw,128px)] overflow-hidden rounded-2xl border p-1.5 shadow-2xl"
                style={{ willChange: 'transform, opacity' }}
              >
                <img
                  src={photo.src}
                  alt={photo.title}
                  width={128}
                  height={160}
                  loading={idx < 6 ? 'eager' : 'lazy'}
                  decoding="async"
                  className="h-[84%] w-full rounded-xl object-cover"
                />
                <p
                  className="mt-0.5 truncate text-center text-[9px] font-semibold"
                  style={{ color: 'var(--accent-gold-text)' }}
                >
                  {photo.title}
                </p>
              </div>
            ))}
          </div>

          {/* 2. FRAMELESS Centered Kathak Stage (NO circle border; organic cosmic glow & fluent continuous motion) */}
          <div
            ref={dancerEntranceRef}
            className="pointer-events-none absolute inset-0 z-[14] flex flex-col items-center justify-center px-4"
          >
            <div
              ref={dancerStageRef}
              className="relative flex h-[min(62dvh,620px)] w-[clamp(280px,42dvw,620px)] min-h-[300px] flex-col items-center justify-center"
              style={{ perspective: '950px', willChange: 'transform' }}
            >
              {/* Soft Ambient Cosmic Aura Glow (No hard ring) */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-6 opacity-80 blur-2xl"
                style={{
                  background:
                    'radial-gradient(ellipse at 50% 48%, rgba(216,135,160,0.28) 0%, rgba(76,58,136,0.22) 48%, transparent 76%)',
                }}
              />

              {/* Frameless Organic Feathered Kathak Stage */}
              <div
                ref={kathakMaskRef}
                className="relative h-full w-full overflow-hidden"
                style={{
                  WebkitMaskImage:
                    'radial-gradient(ellipse 46% 49% at 50% 48%, rgba(0,0,0,1) 44%, rgba(0,0,0,0.7) 68%, rgba(0,0,0,0) 97%)',
                  maskImage:
                    'radial-gradient(ellipse 46% 49% at 50% 48%, rgba(0,0,0,1) 44%, rgba(0,0,0,0.7) 68%, rgba(0,0,0,0) 97%)',
                  willChange: 'transform',
                }}
              >
                {/* Serene Namaste Opening Pose (smoothly dissolves into Dance on scroll) */}
                {namasteUrl && (
                  <img
                    ref={namasteImgRef}
                    src={namasteUrl}
                    alt="Sudiksha Namaste opening Kathak pose"
                    width={560}
                    height={640}
                    fetchPriority="high"
                    loading="eager"
                    decoding="async"
                    className="absolute inset-0 h-full w-full object-contain object-center"
                    style={{ opacity: 1, willChange: 'opacity' }}
                  />
                )}

                {/* Fluent Dance Video (if kathak.mp4 is supplied) or Smooth Fractional Cross-Dissolve Frames */}
                {!isNamasteOpener && ASSETS.videos.kathak.availableInInitialScan ? (
                  <video
                    src={ASSETS.videos.kathak.src}
                    autoPlay
                    loop
                    muted
                    playsInline
                    className="absolute inset-0 h-full w-full object-contain object-center"
                  />
                ) : (
                  dancePoses.map((pose, idx) => (
                    <img
                      key={pose.id}
                      ref={(el) => {
                        danceImgRefs.current[idx] = el;
                      }}
                      src={pose.src}
                      alt={pose.title}
                      width={560}
                      height={640}
                      decoding="async"
                      loading={idx < 3 ? 'eager' : 'lazy'}
                      className="absolute inset-0 h-full w-full object-contain object-center"
                      style={{
                        opacity: 0,
                        willChange: 'opacity, transform',
                      }}
                    />
                  ))
                )}
              </div>

              {/* Clean Minimal Greeting Pill on Namaste Opener Only */}
              <div
                className="glass-card -mt-8 flex flex-col items-center gap-0.5 rounded-full px-5 py-2 text-center transition-[opacity,transform] duration-300"
                style={{
                  opacity: isNamasteOpener ? 1 : 0,
                  transform: isNamasteOpener ? 'translate3d(0,0,0)' : 'translate3d(0,12px,0)',
                }}
              >
                <span className="font-display text-lg font-bold tracking-wide" style={{ color: 'var(--text-primary)' }}>
                  Sudiksha · Personal Space
                </span>
                <span className="text-[10px] font-semibold tracking-widest uppercase" style={{ color: 'var(--accent-gold-text)' }}>
                  Scroll to dance &amp; swirl memories ↓
                </span>
              </div>

              {/* 6 Kathak Dance Steps Rhythm Strip (Appears Once She Dances) */}
              {!isNamasteOpener && (
                <div
                  className="pointer-events-auto -mt-4 flex items-center gap-1.5 rounded-full border px-2.5 py-1.5 shadow-xl backdrop-blur-md transition-opacity duration-300"
                  style={{
                    backgroundColor: isDark ? 'rgba(21, 17, 38, 0.88)' : 'rgba(253, 249, 241, 0.94)',
                    borderColor: isDark ? 'rgba(232, 196, 136, 0.42)' : 'rgba(148, 108, 92, 0.35)',
                  }}
                >
                  {dancePoses.map((pose, idx) => {
                    const active = idx === activeStepIdx;
                    return (
                      <button
                        key={pose.id}
                        type="button"
                        data-cursor="interactive"
                        onClick={() => {
                          flowPhaseRef.current = idx;
                          setActiveStepIdx(idx);
                        }}
                        aria-label={`Jump to ${pose.title}`}
                        className={`h-8 w-8 overflow-hidden rounded-full border transition-all duration-200 sm:h-9 sm:w-9 ${
                          active
                            ? 'scale-105 border-[#d4a96a] ring-2 ring-[#9b445e]/60'
                            : 'border-[#d18fa0]/35 opacity-65 hover:opacity-100'
                        }`}
                      >
                        <img
                          src={pose.src}
                          alt={pose.title}
                          width={36}
                          height={36}
                          loading="lazy"
                          decoding="async"
                          className="h-full w-full object-cover object-top"
                        />
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          </div>

          {/* 3. Always-Mounted GPU-Accelerated Side-Sliding Flanking Act Panels (Zero Mount Hitch) */}
          {/* ACT 2: Shows (Left) & Music (Right) */}
          <div
            ref={entLeftRef}
            className="thin-scroll absolute top-[50%] left-4 z-[24] max-h-[calc(100dvh-7.5rem)] w-[clamp(256px,23dvw,345px)] overflow-y-auto rounded-[1.75rem]"
            style={{ visibility: 'hidden', opacity: 0, pointerEvents: 'none', willChange: 'transform, opacity' }}
          >
            <ThaiGlCorner
              items={workspace.thaiGlItems}
              onAddItem={onAddThaiGlItem}
              onToggleFavorite={onToggleThaiGlFavorite}
              onUpdateRating={onUpdateThaiGlRating}
              onUpdateItem={onUpdateThaiGlItem}
              onDeleteItem={onDeleteThaiGlItem}
            />
          </div>

          <div
            ref={entRightRef}
            className="thin-scroll absolute top-[50%] right-4 z-[24] max-h-[calc(100dvh-7.5rem)] w-[clamp(256px,23dvw,345px)] overflow-y-auto rounded-[1.75rem]"
            style={{ visibility: 'hidden', opacity: 0, pointerEvents: 'none', willChange: 'transform, opacity' }}
          >
            <MusicGuitarSection
              songs={workspace.songs}
              onAddSong={onAddSong}
              onUpdateSong={onUpdateSong}
              onDeleteSong={onDeleteSong}
            />
          </div>

          {/* ACT 3: Tasks (Left) & Calendar (Right) */}
          <div
            ref={taskLeftRef}
            className="thin-scroll absolute top-[50%] left-4 z-[24] max-h-[calc(100dvh-7.5rem)] w-[clamp(256px,23dvw,345px)] overflow-y-auto rounded-[1.75rem]"
            style={{ visibility: 'hidden', opacity: 0, pointerEvents: 'none', willChange: 'transform, opacity' }}
          >
            {renderTasksCard()}
          </div>

          <div
            ref={calRightRef}
            className="thin-scroll absolute top-[50%] right-4 z-[24] max-h-[calc(100dvh-7.5rem)] w-[clamp(256px,23dvw,345px)] overflow-y-auto rounded-[1.75rem]"
            style={{ visibility: 'hidden', opacity: 0, pointerEvents: 'none', willChange: 'transform, opacity' }}
          >
            {renderCalendarCard()}
          </div>

          {/* ACT 4: Career, Resume & Learning (Left) & Notes + Backup (Right) */}
          <div
            ref={careerLeftRef}
            className="thin-scroll absolute top-[50%] left-4 z-[24] max-h-[calc(100dvh-7.5rem)] w-[clamp(256px,23dvw,345px)] overflow-y-auto rounded-[1.75rem]"
            style={{ visibility: 'hidden', opacity: 0, pointerEvents: 'none', willChange: 'transform, opacity' }}
          >
            <CareerLearningPanel
              profile={workspace.profile}
              learningItems={workspace.learningItems}
              quickLinks={workspace.quickLinks}
              onUpdateProfile={onUpdateProfile}
              onAddLearningItem={onAddLearningItem}
              onUpdateLearningProgress={onUpdateLearningProgress}
              onDeleteLearningItem={onDeleteLearningItem}
              onAddQuickLink={onAddQuickLink}
              onDeleteQuickLink={onDeleteQuickLink}
            />
          </div>

          <div
            ref={notesRightRef}
            className="thin-scroll absolute top-[50%] right-4 z-[24] max-h-[calc(100dvh-7.5rem)] w-[clamp(256px,23dvw,345px)] overflow-y-auto rounded-[1.75rem]"
            style={{ visibility: 'hidden', opacity: 0, pointerEvents: 'none', willChange: 'transform, opacity' }}
          >
            {renderNotesBackupCard()}
          </div>

          {/* Bottom-Left Stage Navigator Pill */}
          <nav
            ref={navPillRef}
            aria-label="Workspace sections"
            className="glass-card fixed bottom-5 left-5 z-30 flex items-center gap-1 rounded-full px-3 py-1.5"
          >
            {ACTS.map((act, idx) => {
              const active = idx === activeActIndex;
              return (
                <button
                  key={act.id}
                  type="button"
                  data-cursor="interactive"
                  onClick={() => jumpToAct(act.scrollTarget)}
                  className={`rounded-full px-2.5 py-1 text-[11px] font-semibold transition-colors ${
                    active
                      ? isDark
                        ? 'bg-[#8d3552]/85 text-[#fbf5ed] ring-1 ring-[#e8c488]/55'
                        : 'bg-[#5c3d63] text-[#fffaf2] ring-1 ring-[#c99b5b]/70'
                      : isDark
                        ? 'text-[#e4d6c8] hover:bg-[#2a2752]/65'
                        : 'text-[#44362f] hover:bg-[#efe5d6]'
                  }`}
                >
                  {act.label}
                </button>
              );
            })}
          </nav>
        </div>
      </div>

      {/* ================= MOBILE / TABLET CLEAN STACKED WORKSPACE (< lg) ================= */}
      <div className="relative z-20 mx-auto flex max-w-2xl flex-col gap-5 px-4 pt-6 pb-28 lg:hidden">
        {/* Centered Frameless Kathak Spotlight */}
        <div className="flex flex-col items-center gap-2 py-1 text-center">
          <div
            className="relative aspect-[4/5] w-[min(72dvw,300px)] overflow-hidden"
            style={{
              WebkitMaskImage:
                'radial-gradient(ellipse 46% 49% at 50% 48%, rgba(0,0,0,1) 46%, rgba(0,0,0,0) 96%)',
              maskImage:
                'radial-gradient(ellipse 46% 49% at 50% 48%, rgba(0,0,0,1) 46%, rgba(0,0,0,0) 96%)',
            }}
          >
            {dancePoses.map((pose, idx) => (
              <img
                key={pose.id}
                src={pose.src}
                alt={pose.title}
                width={320}
                height={400}
                decoding="async"
                loading={idx === 0 ? 'eager' : 'lazy'}
                className="absolute inset-0 h-full w-full object-contain object-center transition-opacity duration-700 ease-in-out"
                style={{
                  opacity: idx === activeStepIdx ? 1 : 0,
                }}
              />
            ))}
          </div>
          <p className="font-display text-xl font-bold" style={{ color: 'var(--text-primary)' }}>
            Sudiksha · Personal Workspace
          </p>
        </div>

        {/* Clean Tool Tabs */}
        <div className="glass-pill flex flex-wrap justify-center gap-1 rounded-2xl p-1.5">
          {MOBILE_TOOLS.map((tool) => {
            const active = mobileTool === tool.id;
            return (
              <button
                key={tool.id}
                type="button"
                data-cursor="interactive"
                onClick={() => runViewTransition(() => setMobileTool(tool.id), 'mobile-tool-stage')}
                className={`rounded-xl px-3 py-1.5 text-xs font-semibold transition-colors ${
                  active
                    ? isDark
                      ? 'bg-[#8d3552]/85 text-[#fbf5ed]'
                      : 'bg-[#5c3d63] text-[#fffaf2]'
                    : ''
                }`}
                style={active ? undefined : { color: 'var(--text-secondary)' }}
              >
                {tool.label}
              </button>
            );
          })}
        </div>

        <div id="mobile-tool-stage" tabIndex={-1} className="outline-none">
          {mobileTool === 'shows' && (
            <ThaiGlCorner
              items={workspace.thaiGlItems}
              onAddItem={onAddThaiGlItem}
              onToggleFavorite={onToggleThaiGlFavorite}
              onUpdateRating={onUpdateThaiGlRating}
              onUpdateItem={onUpdateThaiGlItem}
              onDeleteItem={onDeleteThaiGlItem}
            />
          )}
          {mobileTool === 'music' && (
            <MusicGuitarSection
              songs={workspace.songs}
              onAddSong={onAddSong}
              onUpdateSong={onUpdateSong}
              onDeleteSong={onDeleteSong}
            />
          )}
          {mobileTool === 'tasks' && renderTasksCard()}
          {mobileTool === 'calendar' && renderCalendarCard()}
          {mobileTool === 'career' && (
            <CareerLearningPanel
              profile={workspace.profile}
              learningItems={workspace.learningItems}
              quickLinks={workspace.quickLinks}
              onUpdateProfile={onUpdateProfile}
              onAddLearningItem={onAddLearningItem}
              onUpdateLearningProgress={onUpdateLearningProgress}
              onDeleteLearningItem={onDeleteLearningItem}
              onAddQuickLink={onAddQuickLink}
              onDeleteQuickLink={onDeleteQuickLink}
            />
          )}
          {mobileTool === 'notes' && renderNotesBackupCard()}
        </div>
      </div>
    </div>
  );
}
