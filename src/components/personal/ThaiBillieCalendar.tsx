import React, { useMemo, useRef, useState } from 'react';
import gsap from 'gsap';
import {
  CalendarHeart,
  ChevronLeft,
  ChevronRight,
  Headphones,
  Plus,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { useTheme } from '../../context/ThemeContext';
import type { CalendarMarkType, WorkspaceCalendarNote } from '../../utils/storage';

interface ThaiBillieCalendarProps {
  entries: readonly WorkspaceCalendarNote[];
  selectedDate: string;
  draftText: string;
  onSelectDate: (isoDate: string) => void;
  onChangeDraftText: (text: string) => void;
  onAddEntry: (e: React.FormEvent, mark: CalendarMarkType) => void;
  onDeleteEntry: (id: string) => void;
}

const MONTHS_META = [
  { en: 'January', short: 'Jan', th: 'มกราคม', billie: 'Ocean Eyes' },
  { en: 'February', short: 'Feb', th: 'กุมภาพันธ์', billie: 'WILDFLOWER' },
  { en: 'March', short: 'Mar', th: 'มีนาคม', billie: 'CHIHIRO' },
  { en: 'April', short: 'Apr', th: 'เมษายน', billie: 'L’AMOUR DE MA VIE' },
  { en: 'May', short: 'May', th: 'พฤษภาคม', billie: 'lovely' },
  { en: 'June', short: 'Jun', th: 'มิถุนายน', billie: 'when the party’s over' },
  { en: 'July', short: 'Jul', th: 'กรกฎาคม', billie: 'Happier Than Ever' },
  { en: 'August', short: 'Aug', th: 'สิงหาคม', billie: 'bury a friend' },
  { en: 'September', short: 'Sep', th: 'กันยายน', billie: 'BLUE' },
  { en: 'October', short: 'Oct', th: 'ตุลาคม', billie: 'Halley’s Comet' },
  { en: 'November', short: 'Nov', th: 'พฤศจิกายน', billie: 'i love you' },
  { en: 'December', short: 'Dec', th: 'ธันวาคม', billie: 'BIRDS OF A FEATHER' },
] as const;

const WEEKDAYS = [
  { th: 'อา', en: 'Sun' },
  { th: 'จ', en: 'Mon' },
  { th: 'อ', en: 'Tue' },
  { th: 'พ', en: 'Wed' },
  { th: 'พฤ', en: 'Thu' },
  { th: 'ศ', en: 'Fri' },
  { th: 'ส', en: 'Sat' },
] as const;

const MARK_OPTIONS: {
  id: CalendarMarkType;
  label: string;
  glyph: string;
  quickText: string;
}[] = [
  { id: 'star', label: 'Star', glyph: '★', quickText: 'Important' },
  { id: 'coffee', label: 'Coffee', glyph: '☕', quickText: 'Black coffee & chill' },
  { id: 'music', label: 'Billie', glyph: '🎧', quickText: 'Vibe & music night' },
  { id: 'birthday', label: 'Special', glyph: '🎂', quickText: 'Special day' },
];

function parseIsoParts(iso: string): { year: number; month: number; day: number } {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso);
  if (!m) return { year: 2026, month: 11, day: 8 };
  return {
    year: Number(m[1]),
    month: Math.min(11, Math.max(0, Number(m[2]) - 1)),
    day: Math.min(31, Math.max(1, Number(m[3]))),
  };
}

function toIsoDate(year: number, monthIndex: number, day: number): string {
  const mm = String(monthIndex + 1).padStart(2, '0');
  const dd = String(day).padStart(2, '0');
  return `${year}-${mm}-${dd}`;
}

function getMarkGlyph(mark?: CalendarMarkType): string {
  if (mark === 'birthday') return '🎂';
  if (mark === 'coffee') return '☕';
  if (mark === 'music') return '🎧';
  return '★';
}

export function ThaiBillieCalendar({
  entries,
  selectedDate,
  draftText,
  onSelectDate,
  onChangeDraftText,
  onAddEntry,
  onDeleteEntry,
}: ThaiBillieCalendarProps) {
  const { isDark } = useTheme();
  const initialParts = parseIsoParts(selectedDate || '2026-12-08');
  const [viewYear, setViewYear] = useState(initialParts.year);
  const [viewMonth, setViewMonth] = useState(initialParts.month);
  const [markType, setMarkType] = useState<CalendarMarkType>('star');
  const [notesScope, setNotesScope] = useState<'day' | 'month'>('day');
  const [isFlipping, setIsFlipping] = useState(false);

  const pageSheetRef = useRef<HTMLDivElement>(null);

  const todayIso = useMemo(() => {
    const now = new Date();
    return toIsoDate(now.getFullYear(), now.getMonth(), now.getDate());
  }, []);

  const entriesByDate = useMemo(() => {
    const map = new Map<string, WorkspaceCalendarNote[]>();
    entries.forEach((entry) => {
      const list = map.get(entry.date) ?? [];
      list.push(entry);
      map.set(entry.date, list);
    });
    return map;
  }, [entries]);

  const monthPrefix = `${viewYear}-${String(viewMonth + 1).padStart(2, '0')}-`;
  const monthEntries = useMemo(
    () => entries.filter((entry) => entry.date.startsWith(monthPrefix)),
    [entries, monthPrefix]
  );

  const monthMeta = MONTHS_META[viewMonth] ?? MONTHS_META[11];
  const thaiBuddhistYear = viewYear + 543;

  const calendarCells = useMemo(() => {
    const firstWeekday = new Date(viewYear, viewMonth, 1).getDay();
    const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();
    const cells: (number | null)[] = [];
    for (let i = 0; i < firstWeekday; i += 1) cells.push(null);
    for (let d = 1; d <= daysInMonth; d += 1) cells.push(d);
    while (cells.length % 7 !== 0) cells.push(null);
    return cells;
  }, [viewYear, viewMonth]);

  const flipToTarget = (nextYear: number, nextMonth: number, dirHint?: -1 | 1) => {
    if (isFlipping) return;
    if (nextYear === viewYear && nextMonth === viewMonth) return;

    const delta = dirHint ?? (nextYear * 12 + nextMonth > viewYear * 12 + viewMonth ? 1 : -1);
    const sheet = pageSheetRef.current;
    const reducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (!sheet || reducedMotion) {
      setViewYear(nextYear);
      setViewMonth(nextMonth);
      return;
    }

    setIsFlipping(true);
    gsap.killTweensOf(sheet);

    const tl = gsap.timeline({
      onComplete: () => {
        setIsFlipping(false);
      },
    });

    tl.to(sheet, {
      rotateX: delta > 0 ? 78 : -78,
      y: delta > 0 ? -10 : 10,
      scaleY: 0.92,
      opacity: 0.14,
      transformPerspective: 900,
      transformOrigin: 'top center',
      duration: 0.17,
      ease: 'power2.in',
      force3D: true,
    })
      .call(() => {
        setViewYear(nextYear);
        setViewMonth(nextMonth);
      })
      .fromTo(
        sheet,
        {
          rotateX: delta > 0 ? -56 : 56,
          y: delta > 0 ? 8 : -8,
          scaleY: 0.94,
          opacity: 0.15,
          transformPerspective: 900,
          transformOrigin: 'top center',
        },
        {
          rotateX: 0,
          y: 0,
          scaleY: 1,
          opacity: 1,
          duration: 0.34,
          ease: 'back.out(1.25)',
          force3D: true,
        }
      );
  };

  const flipMonth = (delta: -1 | 1) => {
    let nextMonth = viewMonth + delta;
    let nextYear = viewYear;
    if (nextMonth < 0) {
      nextMonth = 11;
      nextYear -= 1;
    } else if (nextMonth > 11) {
      nextMonth = 0;
      nextYear += 1;
    }
    flipToTarget(nextYear, nextMonth, delta);
  };

  const jumpToDate = (iso: string) => {
    const p = parseIsoParts(iso);
    onSelectDate(iso);
    flipToTarget(p.year, p.month);
  };

  const selectedEntries = entriesByDate.get(selectedDate) ?? [];
  const selectedParts = parseIsoParts(selectedDate);
  const selectedMeta = MONTHS_META[selectedParts.month] ?? MONTHS_META[11];

  const shownList = notesScope === 'day' ? selectedEntries : monthEntries;

  return (
    <section
      aria-label="Thai and Billie Block Calendar"
      className="glass-card flex flex-col gap-2 rounded-[1.75rem] p-3.5 sm:p-4"
    >
      {/* Brass Desk-Calendar Binding Rings + Quick Jump Pills */}
      <div className="flex items-center justify-between gap-2 px-1">
        <div aria-hidden="true" className="flex items-center gap-2.5">
          {[0, 1, 2, 3, 4].map((idx) => (
            <span
              key={idx}
              className="h-2.5 w-2 rounded-full border shadow-sm"
              style={{
                backgroundColor: isDark ? '#e8c488' : '#c99b5b',
                borderColor: isDark ? '#fbf5ed' : '#5a4332',
              }}
            />
          ))}
        </div>

        <div className="flex items-center gap-1">
          <button
            type="button"
            data-cursor="interactive"
            onClick={() => jumpToDate(todayIso)}
            className="glass-pill rounded-full px-2 py-0.5 text-[10px] font-semibold hover:border-[#8be0be]"
            style={{ color: isDark ? '#9be8c7' : '#255c4a' }}
          >
            Today
          </button>
          <button
            type="button"
            data-cursor="interactive"
            onClick={() => jumpToDate('2026-12-08')}
            className="glass-pill inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-semibold hover:border-[#d4a96a]"
            style={{ color: 'var(--accent-pink-text)' }}
          >
            <CalendarHeart className="h-2.5 w-2.5" />
            <span>Dec 8</span>
          </button>
        </div>
      </div>

      {/* Block Calendar Header (Thai Month + Billie Eilish Track Stamp + Page Flip Nav) */}
      <div
        className={`relative overflow-hidden rounded-2xl border px-3.5 py-2.5 shadow-sm ${
          isDark
            ? 'border-[#74b49b]/45 bg-gradient-to-br from-[#101c26] via-[#1c1632] to-[#112423]'
            : 'border-[#3c6e5c]/35 bg-gradient-to-br from-[#f6efe2] via-[#fffaf0] to-[#e4efe9]'
        }`}
      >
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0 flex-1">
            <div className="flex items-baseline gap-2">
              <h2
                className="font-display text-lg font-bold tracking-tight sm:text-xl"
                style={{ color: isDark ? '#fbf5ed' : '#231a16' }}
              >
                {monthMeta.en}
              </h2>
              <span
                className="text-sm font-semibold whitespace-nowrap"
                style={{ color: isDark ? '#8be0be' : '#2d6a56' }}
              >
                {monthMeta.th}
              </span>
            </div>
            <div className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[10px] font-semibold">
              <span className="whitespace-nowrap" style={{ color: 'var(--accent-gold-text)' }}>
                {viewYear} · พ.ศ. {thaiBuddhistYear}
              </span>
              <span
                className="inline-flex items-center gap-1"
                style={{ color: isDark ? '#9be8c7' : '#255c4a' }}
              >
                <Headphones className="h-2.5 w-2.5 shrink-0" />
                <span>{monthMeta.billie}</span>
              </span>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-1">
            <button
              type="button"
              data-cursor="interactive"
              onClick={() => flipMonth(-1)}
              aria-label="Previous calendar page"
              className="themed-input rounded-xl border p-1.5 transition-transform hover:scale-105 hover:border-[#8be0be]"
            >
              <ChevronLeft className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              data-cursor="interactive"
              onClick={() => flipMonth(1)}
              aria-label="Next calendar page"
              className="themed-input rounded-xl border p-1.5 transition-transform hover:scale-105 hover:border-[#8be0be]"
            >
              <ChevronRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      </div>

      {/* 3D Page-Flipping Block Sheet */}
      <div style={{ perspective: '900px' }}>
        <div
          ref={pageSheetRef}
          className={`rounded-2xl border p-2.5 shadow-inner ${
            isDark
              ? 'border-[#e8c488]/25 bg-[#121024]/90'
              : 'border-[#946c5c]/30 bg-[#fffcf6]/95'
          }`}
          style={{ willChange: 'transform, opacity' }}
        >
          {/* Thai + English Day Headers */}
          <div className="mb-1.5 grid grid-cols-7 gap-1 text-center">
            {WEEKDAYS.map((wd, idx) => (
              <div key={idx} className="flex flex-col items-center leading-tight">
                <span
                  className="text-[9px] font-bold"
                  style={{ color: idx === 0 ? 'var(--accent-pink-text)' : isDark ? '#8be0be' : '#2d6a56' }}
                >
                  {wd.th}
                </span>
                <span className="text-[8px] font-semibold opacity-55">{wd.en}</span>
              </div>
            ))}
          </div>

          {/* Interactive Date Block Grid */}
          <div className="grid grid-cols-7 gap-1">
            {calendarCells.map((day, cellIdx) => {
              if (day === null) {
                return <div key={`empty-${cellIdx}`} className="h-9 rounded-xl opacity-0" />;
              }

              const iso = toIsoDate(viewYear, viewMonth, day);
              const dayEntries = entriesByDate.get(iso) ?? [];
              const isDec8 = viewMonth === 11 && day === 8;
              const isToday = iso === todayIso;
              const isSelected = selectedDate === iso;
              const isMarked = dayEntries.length > 0 || isDec8;
              const topMark = dayEntries[0]?.mark ?? (isDec8 ? 'birthday' : undefined);

              return (
                <button
                  key={iso}
                  type="button"
                  data-cursor="interactive"
                  onClick={() => {
                    onSelectDate(iso);
                    setNotesScope('day');
                  }}
                  title={
                    dayEntries.length > 0
                      ? dayEntries.map((e) => e.text).join(' · ')
                      : isDec8
                        ? 'Birthday · Dec 8'
                        : undefined
                  }
                  aria-label={`${monthMeta.en} ${day}, ${viewYear}${isMarked ? ' (marked)' : ''}`}
                  className={`relative flex h-9 flex-col items-center justify-center rounded-xl border text-[11px] font-bold tabular-nums transition-all ${
                    isSelected
                      ? isDark
                        ? 'scale-[1.05] border-[#8be0be] bg-[#1f3b35] text-[#ecfdf5] shadow-md ring-1 ring-[#8be0be]/65'
                        : 'scale-[1.05] border-[#2d6a56] bg-[#2d6a56] text-[#fffaf2] shadow-md ring-1 ring-[#2d6a56]/40'
                      : isMarked
                        ? isDark
                          ? 'border-[#d4a96a]/70 bg-[#341f42]/92 text-[#fbf5ed] hover:border-[#8be0be]'
                          : 'border-[#c46d85]/65 bg-[#f7e4ea] text-[#4a1e2e] hover:border-[#2d6a56]'
                        : isToday
                          ? isDark
                            ? 'border-[#8be0be]/60 bg-[#1a2832]/85 text-[#e2f5ee]'
                            : 'border-[#2d6a56]/60 bg-[#e6f2ed] text-[#1f4d3e]'
                          : isDark
                            ? 'border-[#e8c488]/12 bg-[#1b1730]/75 text-[#d8cce0] hover:border-[#8be0be]/50'
                            : 'border-[#946c5c]/20 bg-[#f5ede2]/80 text-[#382b24] hover:border-[#2d6a56]/55'
                  }`}
                >
                  <span className="leading-none">{day}</span>
                  {isMarked && (
                    <span aria-hidden="true" className="mt-0.5 text-[9px] leading-none">
                      {getMarkGlyph(topMark)}
                    </span>
                  )}
                  {dayEntries.length > 1 && (
                    <span
                      aria-hidden="true"
                      className="absolute top-0.5 right-1 text-[7px] font-extrabold"
                      style={{ color: isDark ? '#e8c488' : '#9b445e' }}
                    >
                      +{dayEntries.length - 1}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Easy One-Tap Mark Composer for Selected Date */}
      <form
        onSubmit={(e) => {
          onAddEntry(e, markType);
          setNotesScope('day');
        }}
        className="themed-subcard space-y-1.5 rounded-2xl border p-2.5 text-xs"
      >
        <div className="flex items-center justify-between gap-2">
          <span
            className="text-[10px] font-bold whitespace-nowrap"
            style={{ color: isDark ? '#8be0be' : '#2d6a56' }}
          >
            {selectedMeta.short} {selectedParts.day} · {selectedMeta.th}
          </span>

          <div className="flex items-center gap-1">
            {MARK_OPTIONS.map((opt) => {
              const active = markType === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  data-cursor="interactive"
                  onClick={() => {
                    setMarkType(opt.id);
                    if (!draftText.trim()) {
                      onChangeDraftText(opt.quickText);
                    }
                  }}
                  title={`Mark as ${opt.label}`}
                  className={`rounded-lg border px-1.5 py-0.5 text-[10px] font-semibold transition-all ${
                    active
                      ? isDark
                        ? 'border-[#8be0be] bg-[#1f3b35] text-[#ecfdf5]'
                        : 'border-[#2d6a56] bg-[#2d6a56] text-[#fffaf2]'
                      : 'border-transparent opacity-70 hover:opacity-100'
                  }`}
                >
                  {opt.glyph}
                </button>
              );
            })}
          </div>
        </div>

        <div className="flex gap-1.5">
          <input
            type="text"
            value={draftText}
            onChange={(e) => onChangeDraftText(e.target.value)}
            placeholder="Add mark or event..."
            className="themed-input min-w-0 flex-1 rounded-xl border px-2.5 py-1.5 text-xs outline-none"
          />
          <button
            type="submit"
            data-cursor="interactive"
            className="pastel-cta interactive-pill inline-flex shrink-0 items-center gap-1 rounded-xl px-2.5 py-1.5 text-xs font-semibold"
          >
            <Plus className="h-3.5 w-3.5" />
            <span>Mark</span>
          </button>
        </div>
      </form>

      {/* Marks Switcher (Selected Day vs All Month Marks) */}
      <div className="flex items-center justify-between gap-2 px-0.5">
        <div className="glass-pill inline-flex rounded-full p-0.5 text-[10px] font-semibold">
          <button
            type="button"
            data-cursor="interactive"
            onClick={() => setNotesScope('day')}
            className={`rounded-full px-2.5 py-0.5 transition-colors ${
              notesScope === 'day'
                ? isDark
                  ? 'bg-[#1f3b35] text-[#9be8c7]'
                  : 'bg-[#2d6a56] text-[#fffaf2]'
                : 'opacity-85 hover:opacity-100'
            }`}
            style={
              notesScope === 'day'
                ? undefined
                : { color: isDark ? '#e4d6c8' : '#231a16' }
            }
          >
            {selectedMeta.short} {selectedParts.day} ({selectedEntries.length})
          </button>
          <button
            type="button"
            data-cursor="interactive"
            onClick={() => setNotesScope('month')}
            className={`rounded-full px-2.5 py-0.5 transition-colors ${
              notesScope === 'month'
                ? isDark
                  ? 'bg-[#1f3b35] text-[#9be8c7]'
                  : 'bg-[#2d6a56] text-[#fffaf2]'
                : 'opacity-85 hover:opacity-100'
            }`}
            style={
              notesScope === 'month'
                ? undefined
                : { color: isDark ? '#e4d6c8' : '#231a16' }
            }
          >
            {monthMeta.short} Marks ({monthEntries.length})
          </button>
        </div>

        {entries.length > 0 && (
          <span className="inline-flex items-center gap-1 text-[10px]" style={{ color: 'var(--text-muted)' }}>
            <Sparkles className="h-2.5 w-2.5" style={{ color: isDark ? '#8be0be' : '#2d6a56' }} />
            <span>{entries.length} saved</span>
          </span>
        )}
      </div>

      {/* Marks List */}
      <div className="thin-scroll flex max-h-[82px] flex-col gap-1.5 overflow-y-auto pr-1 text-[11px]">
        {shownList.length > 0 ? (
          shownList.map((entry) => (
            <div
              key={entry.id}
              className="themed-subcard flex items-center justify-between gap-2 rounded-xl border px-2.5 py-1.5"
            >
              <button
                type="button"
                data-cursor="interactive"
                onClick={() => jumpToDate(entry.date)}
                className="flex min-w-0 flex-1 items-center gap-1.5 text-left hover:underline"
              >
                <span className="shrink-0">{getMarkGlyph(entry.mark)}</span>
                <span className="shrink-0 text-[10px] font-bold" style={{ color: 'var(--accent-gold-text)' }}>
                  {entry.date.slice(5)}
                </span>
                <span className="truncate font-medium">{entry.text}</span>
              </button>
              <button
                type="button"
                data-cursor="interactive"
                aria-label={`Remove mark on ${entry.date}`}
                onClick={() => onDeleteEntry(entry.id)}
                className="shrink-0 rounded p-0.5 opacity-60 hover:opacity-100"
              >
                <Trash2 className="h-3 w-3" />
              </button>
            </div>
          ))
        ) : (
          <p className="px-1 text-[10px]" style={{ color: 'var(--text-muted)' }}>
            Tap any day block above or pick a mark symbol (`★ ☕ 🎧 🎂`) to pin a date.
          </p>
        )}
      </div>
    </section>
  );
}
