import { useEffect, useRef, useState } from 'react';
import confetti from 'canvas-confetti';
import { ArrowLeft, ArrowRight, Check, Coffee, Sparkles, X } from 'lucide-react';
import { useTheme } from '../../context/ThemeContext';

export type BeanRoastId = 'dark-night' | 'smooth-medium' | 'hazelnut-caramel' | 'gentle-decaf';
export type ShotStrengthId = 'pure-black' | 'classic-single' | 'double-shot' | 'chaotic-genius';
export type MilkBaseId = 'no-milk-black' | 'whole-milk' | 'oat-milk' | 'almond-milk';
export type ToppingId =
  | 'dark-cocoa'
  | 'cadbury-fuse'
  | 'warm-cinnamon'
  | 'whipped-cloud'
  | 'caramel-swirl';

export interface CoffeeOrderState {
  bean: BeanRoastId;
  strength: ShotStrengthId;
  milk: MilkBaseId;
  toppings: ToppingId[];
}

export type CoffeeBrewPhase = 'building' | 'brewing' | 'served';

interface OptionMeta<T extends string> {
  id: T;
  name: string;
  subtitle: string;
  swatch: string;
  badge?: string;
}

const BEAN_OPTIONS: readonly OptionMeta<BeanRoastId>[] = [
  {
    id: 'dark-night',
    name: 'Dark Night Roast (Black Favorite)',
    subtitle: 'Bold bittersweet dark-chocolate notes — built for pure black coffee',
    swatch: '#221512',
    badge: 'Bold',
  },
  {
    id: 'smooth-medium',
    name: 'Smooth Medium Roast',
    subtitle: 'Clean roasted balance with warm cocoa finish',
    swatch: '#593725',
    badge: 'Classic',
  },
  {
    id: 'hazelnut-caramel',
    name: 'Hazelnut / Caramel Roast',
    subtitle: 'Toasted praline aroma with smooth roasted caramel notes',
    swatch: '#7c4a26',
    badge: 'Nutty',
  },
  {
    id: 'gentle-decaf',
    name: 'Midnight Chill Decaf',
    subtitle: 'Smooth late-night sip for Billie & Thai GL marathons',
    swatch: '#4a3a4d',
    badge: 'Chill',
  },
];

const STRENGTH_OPTIONS: readonly (OptionMeta<ShotStrengthId> & {
  shotFillPct: number;
  espressoColor: string;
})[] = [
  {
    id: 'pure-black',
    name: 'Pure Black / Long Black',
    subtitle: 'Clean, strong, zero sugarcoating — crisp espresso over hot water',
    swatch: '#1c100d',
    shotFillPct: 86,
    espressoColor: '#23130f',
    badge: 'Black',
  },
  {
    id: 'classic-single',
    name: 'Classic Single',
    subtitle: 'Balanced 1-shot golden espresso extraction',
    swatch: '#6b4029',
    shotFillPct: 40,
    espressoColor: '#4c2b19',
    badge: '1x',
  },
  {
    id: 'double-shot',
    name: 'Double Shot',
    subtitle: 'Bold twin espresso shots to power chaotic days',
    swatch: '#422316',
    shotFillPct: 62,
    espressoColor: '#361b10',
    badge: '2x',
  },
  {
    id: 'chaotic-genius',
    name: 'Chaotic Genius (Triple Shot)',
    subtitle: 'Maximum caffeine + unstoppable UP main-character energy ⚡',
    swatch: '#9b445e',
    shotFillPct: 78,
    espressoColor: '#251018',
    badge: '3x ⚡',
  },
];

const MILK_OPTIONS: readonly (OptionMeta<MilkBaseId> & { milkColor: string })[] = [
  {
    id: 'no-milk-black',
    name: 'No Milk (Pure Black)',
    subtitle: '100% pure black roast — zero milk, deep rich aroma',
    swatch: '#261611',
    milkColor: '#2a1812',
    badge: 'Pure',
  },
  {
    id: 'whole-milk',
    name: 'Whole Milk',
    subtitle: 'Classic café microfoam & smooth warm body',
    swatch: '#f7efe5',
    milkColor: '#f5ece1',
    badge: 'Creamy',
  },
  {
    id: 'oat-milk',
    name: 'Oat Milk',
    subtitle: 'Silky toasted oat pour if switching things up',
    swatch: '#e8d8c0',
    milkColor: '#e6d5bc',
    badge: 'Smooth',
  },
  {
    id: 'almond-milk',
    name: 'Almond Milk',
    subtitle: 'Nutty light pour that pairs nicely with dark cocoa',
    swatch: '#ecdecb',
    milkColor: '#ebdcc9',
    badge: 'Light',
  },
];

const TOPPING_OPTIONS: readonly OptionMeta<ToppingId>[] = [
  {
    id: 'dark-cocoa',
    name: 'Dark Chocolate Shavings',
    subtitle: 'Deep bittersweet dark chocolate grated fresh on top',
    swatch: '#2b1612',
    badge: '70% Dark',
  },
  {
    id: 'cadbury-fuse',
    name: 'Roasted Praline & Choco',
    subtitle: 'Roasted almond-peanut praline & dark chocolate crumble 🍫',
    swatch: '#5c3120',
    badge: 'Crunch 🍫',
  },
  {
    id: 'warm-cinnamon',
    name: 'Warm Cinnamon',
    subtitle: 'Spiced amber dust over warm crema',
    swatch: '#d97706',
    badge: 'Spiced',
  },
  {
    id: 'whipped-cloud',
    name: 'Whipped Cloud Foam',
    subtitle: 'Optional soft cloud foam swirl',
    swatch: '#f8eefa',
    badge: 'Fluffy',
  },
  {
    id: 'caramel-swirl',
    name: 'Caramel Swirl',
    subtitle: 'Slow golden toffee drizzle around the rim',
    swatch: '#e69b3a',
    badge: 'Golden',
  },
];

const STEP_LABELS = ['1. Beans', '2. Shots', '3. Milk', '4. Toppings'] as const;

interface CoffeeBuilderPanelProps {
  brewPhase: CoffeeBrewPhase;
  onBrewPhaseChange: (phase: CoffeeBrewPhase) => void;
  onClose: () => void;
  hudBottomOffset: string;
}

export function CoffeeBuilderPanel({
  brewPhase,
  onBrewPhaseChange,
  onClose,
  hudBottomOffset,
}: CoffeeBuilderPanelProps) {
  const { isDark } = useTheme();
  const [step, setStep] = useState(0);
  const [brewProgress, setBrewProgress] = useState(0);
  const [order, setOrder] = useState<CoffeeOrderState>({
    bean: 'dark-night',
    strength: 'pure-black',
    milk: 'no-milk-black',
    toppings: ['dark-cocoa', 'cadbury-fuse'],
  });
  const brewRafRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (brewRafRef.current) window.cancelAnimationFrame(brewRafRef.current);
    };
  }, []);

  const selectedBean = BEAN_OPTIONS.find((b) => b.id === order.bean) ?? BEAN_OPTIONS[0];
  const selectedStrength =
    STRENGTH_OPTIONS.find((s) => s.id === order.strength) ?? STRENGTH_OPTIONS[1];
  const selectedMilk = MILK_OPTIONS.find((m) => m.id === order.milk) ?? MILK_OPTIONS[0];
  const selectedToppings = TOPPING_OPTIONS.filter((t) => order.toppings.includes(t.id));

  const toggleTopping = (id: ToppingId) => {
    setOrder((prev) => {
      const exists = prev.toppings.includes(id);
      if (exists && prev.toppings.length <= 1) return prev;
      return {
        ...prev,
        toppings: exists ? prev.toppings.filter((t) => t !== id) : [...prev.toppings, id],
      };
    });
  };

  const handleStartBrew = () => {
    if (brewRafRef.current) window.cancelAnimationFrame(brewRafRef.current);
    onBrewPhaseChange('brewing');
    setBrewProgress(0);
    const start = performance.now();
    const durationMs = 2250;

    const tick = (now: number) => {
      const p = Math.min(1, (now - start) / durationMs);
      setBrewProgress(p);
      if (p < 1) {
        brewRafRef.current = window.requestAnimationFrame(tick);
      } else {
        brewRafRef.current = null;
        onBrewPhaseChange('served');
        if (!window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
          confetti({
            particleCount: 55,
            spread: 68,
            origin: { y: 0.62 },
            colors: ['#f472b6', '#fbbf24', '#1e3a8a', '#2e1065', '#faf7f2'],
          });
        }
      }
    };
    brewRafRef.current = window.requestAnimationFrame(tick);
  };

  const handleResetOrder = () => {
    setBrewProgress(0);
    setStep(0);
    onBrewPhaseChange('building');
  };

  // Visual fill percentages for live SVG cup
  const fillMultiplier =
    brewPhase === 'brewing' ? Math.max(0.18, brewProgress) : 1;
  const cupInnerTop = 58;
  const cupInnerHeight = 84;
  const activeHeight = cupInnerHeight * fillMultiplier;
  const espressoRatio = selectedStrength.shotFillPct / 100;
  const espressoH = activeHeight * espressoRatio;
  const milkH = activeHeight - espressoH;
  const liquidTopY = cupInnerTop + cupInnerHeight - activeHeight;

  const hasWhipped = order.toppings.includes('whipped-cloud');
  const hasFuse = order.toppings.includes('cadbury-fuse');
  const hasCinnamon = order.toppings.includes('warm-cinnamon');
  const hasCocoa = order.toppings.includes('dark-cocoa');
  const hasCaramel = order.toppings.includes('caramel-swirl');
  const isPureBlack = order.milk === 'no-milk-black';

  return (
    <div
      className={`island-pastel-glass panel-animate-enter absolute inset-x-3 z-20 mx-auto max-w-2xl rounded-3xl p-4 shadow-2xl sm:p-5 ${hudBottomOffset}`}
    >
      {/* Header */}
      <div
        className={`flex items-start justify-between gap-3 border-b pb-3 ${
          isDark ? 'border-[#d18fa0]/25' : 'border-[#946c5c]/30'
        }`}
      >
        <div>
          <p
            className="text-[10px] font-bold tracking-widest uppercase"
            style={{ color: 'var(--accent-pink-text)' }}
          >
            {isDark ? 'Midnight' : 'Heirloom'} Espresso Counter · Subway Style
          </p>
          <h3 className="font-display text-lg font-bold sm:text-xl" style={{ color: 'var(--text-primary)' }}>
            {brewPhase === 'served'
              ? "Sudiksha's Custom Brew Ready ✨"
              : brewPhase === 'brewing'
                ? 'Pulling Your Custom Espresso...'
                : 'Craft Your Signature Cup Step by Step'}
          </h3>
        </div>
        <button
          type="button"
          data-cursor="interactive"
          onClick={onClose}
          className="island-pastel-pill interactive-pill inline-flex items-center gap-1 rounded-full px-3 py-1 text-xs font-semibold hover:border-[#d4a96a]"
        >
          <X className="h-3.5 w-3.5" />
          <span>Back to Island</span>
        </button>
      </div>

      <div className="mt-3 grid gap-4 sm:grid-cols-[180px_1fr] sm:items-center">
        {/* Live Cup Preview Column */}
        <div
          className={`flex flex-col items-center rounded-2xl border p-3 ${
            isDark
              ? 'border-[#d18fa0]/30 bg-[#140f24]/90'
              : 'border-[#946c5c]/30 bg-[#f6eee2]/95'
          }`}
        >
          <svg
            viewBox="0 0 180 185"
            className="h-36 w-36 drop-shadow-[0_10px_24px_rgba(141,53,82,0.22)] sm:h-40 sm:w-40"
            aria-label="Live custom coffee cup preview"
          >
            <defs>
              <clipPath id="cupBodyClip">
                <path d="M40 56 L140 56 L130 132 Q128 144 90 144 Q52 144 50 132 Z" />
              </clipPath>
              <linearGradient id="cupShellGrad" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stopColor={isDark ? '#32254c' : '#ede4d8'} />
                <stop offset="55%" stopColor={isDark ? '#252c56' : '#e4dbd2'} />
                <stop offset="100%" stopColor={isDark ? '#4a263e' : '#f2dfe3'} />
              </linearGradient>
            </defs>

            {/* Warm ambient glow halo */}
            <circle
              cx="90"
              cy="102"
              r="58"
              fill={brewPhase === 'brewing' ? 'rgba(232, 196, 136, 0.24)' : 'rgba(209, 143, 160, 0.18)'}
            />

            {/* Animated Rising Steam Curls */}
            {(brewPhase === 'brewing' || brewPhase === 'served' || step >= 2) && (
              <g opacity={brewPhase === 'building' ? 0.45 : 0.9} strokeLinecap="round" fill="none">
                <path
                  d="M68 42 Q61 30 69 20 Q76 11 68 3"
                  stroke="#df92aa"
                  strokeWidth="2.4"
                  className="animate-pulse"
                />
                <path
                  d="M90 40 Q97 26 89 16 Q82 7 91 0"
                  stroke="#e8c488"
                  strokeWidth="2.6"
                  className="animate-pulse"
                />
                <path
                  d="M112 43 Q118 31 110 21 Q104 12 111 4"
                  stroke="#b4c2d9"
                  strokeWidth="2.2"
                  className="animate-pulse"
                />
              </g>
            )}

            {/* Cup Handle */}
            <path
              d="M137 72 C158 72 158 118 132 118"
              fill="none"
              stroke="#c99b5b"
              strokeWidth="7"
              strokeLinecap="round"
            />

            {/* Saucer */}
            <ellipse
              cx="90"
              cy="152"
              rx="56"
              ry="10"
              fill={isDark ? '#29203d' : '#ede4d8'}
              stroke="#c99b5b"
              strokeWidth="1.5"
            />

            {/* Outer Cup Background Shell */}
            <path
              d="M36 52 L144 52 L133 134 Q130 148 90 148 Q50 148 47 134 Z"
              fill="url(#cupShellGrad)"
              stroke="#c98296"
              strokeWidth="2.2"
            />

            {/* Clipped Live Liquid Layers Inside Cup */}
            <g clipPath="url(#cupBodyClip)">
              <rect x="38" y="54" width="104" height="92" fill={isDark ? '#18132a' : '#f7f1e7'} />
              {/* Steamed Milk Base Layer */}
              <rect
                x="38"
                y={liquidTopY}
                width="104"
                height={Math.max(0, milkH + 2)}
                fill={selectedMilk.milkColor}
              />
              {/* Bottom Espresso / Shot Layer */}
              <rect
                x="38"
                y={liquidTopY + milkH}
                width="104"
                height={Math.max(0, espressoH + 4)}
                fill={selectedStrength.espressoColor}
              />
              {/* Crema Foam Collar */}
              <ellipse
                cx="90"
                cy={liquidTopY + 2}
                rx="48"
                ry="6"
                fill={isPureBlack ? '#6e442c' : '#e6c5a8'}
                opacity="0.92"
              />
            </g>

            {/* Whipped Cloud Foam Mound */}
            {hasWhipped && (fillMultiplier > 0.65 || brewPhase !== 'brewing') && (
              <g>
                <ellipse cx="74" cy="52" rx="19" ry="12" fill="#fdf6f9" />
                <ellipse cx="106" cy="52" rx="19" ry="12" fill="#fdf6f9" />
                <ellipse cx="90" cy="46" rx="22" ry="14" fill="#ffffff" />
              </g>
            )}

            {/* Toppings Garnish Overlay */}
            {hasFuse && (
              <g>
                <rect x="74" y="45" width="7" height="5" rx="1.5" fill="#5c3120" />
                <rect x="92" y="43" width="8" height="5" rx="1.5" fill="#e69b3a" />
                <rect x="103" y="47" width="6" height="4" rx="1.5" fill="#3a1c15" />
              </g>
            )}
            {hasCaramel && (
              <path
                d="M65 51 Q78 44 90 51 Q102 58 115 49"
                fill="none"
                stroke="#f59e0b"
                strokeWidth="2.8"
                strokeLinecap="round"
              />
            )}
            {hasCocoa && (
              <path
                d="M64 49 L76 55 L88 47 L101 55 L114 48"
                fill="none"
                stroke="#3b211a"
                strokeWidth="2.4"
                strokeLinecap="round"
              />
            )}
            {hasCinnamon && (
              <g fill="#d97706">
                <circle cx="84" cy="49" r="1.4" />
                <circle cx="92" cy="52" r="1.4" />
                <circle cx="99" cy="47" r="1.4" />
                <circle cx="88" cy="45" r="1.3" />
              </g>
            )}

            {/* Cup Rim Highlight & Bolt Emblem for Chaotic Genius */}
            <ellipse
              cx="90"
              cy="53"
              rx="53"
              ry="7"
              fill="none"
              stroke="#e8c488"
              strokeWidth="1.6"
              opacity="0.7"
            />
            {order.strength === 'chaotic-genius' && (
              <text
                x="90"
                y="112"
                textAnchor="middle"
                fontSize="18"
                fill="#e8c488"
              >
                ⚡
              </text>
            )}
          </svg>

          <p
            className="mt-1 text-center text-[11px] font-bold"
            style={{ color: isDark ? '#fde68a' : '#5b21b6' }}
          >
            {selectedStrength.badge} · {selectedBean.name}
          </p>
          <p className="text-center text-[10px]" style={{ color: 'var(--text-muted)' }}>
            {selectedMilk.name} · {selectedToppings.length} topping
            {selectedToppings.length > 1 ? 's' : ''}
          </p>
        </div>

        {/* Right Interactive Area: Subway Steps OR Brewing Bar OR Final Summary Card */}
        <div>
          {brewPhase === 'building' && (
            <>
              {/* Subway Stepper Pills */}
              <div className="mb-3 flex flex-wrap gap-1.5">
                {STEP_LABELS.map((label, idx) => (
                  <button
                    key={label}
                    type="button"
                    data-cursor="interactive"
                    onClick={() => setStep(idx)}
                    className={`rounded-full border px-2.5 py-1 text-[11px] font-semibold transition-colors ${
                      step === idx
                        ? isDark
                          ? 'border-[#e8c488] bg-[#2a244c]/90 text-[#f3d9a8]'
                          : 'border-[#5c3d63] bg-[#ebe1ee] text-[#3f2645]'
                        : idx < step
                          ? isDark
                            ? 'border-[#d887a0]/55 bg-[#4a263e]/80 text-[#f7efe6]'
                            : 'border-[#9b445e]/60 bg-[#f4dfe5] text-[#6d263d]'
                          : isDark
                            ? 'border-[#d18fa0]/25 bg-[#18132a]/85 text-[#c2b1a8]'
                            : 'border-[#946c5c]/32 bg-[#fdf9f1]/95 text-[#44362f]'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>

              {/* Step Cards */}
              <div className="grid gap-2 sm:grid-cols-2">
                {step === 0 &&
                  BEAN_OPTIONS.map((opt) => {
                    const active = order.bean === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        data-cursor="interactive"
                        onClick={() => setOrder((p) => ({ ...p, bean: opt.id }))}
                        className={`flex items-start gap-2.5 rounded-2xl border p-2.5 text-left transition-all ${
                          active
                            ? isDark
                              ? 'border-[#e8c488] bg-[#2a244c]/85 shadow-md'
                              : 'border-[#5c3d63] bg-[#ebe1ee]/95 shadow-sm'
                            : isDark
                              ? 'border-[#d18fa0]/25 bg-[#201937]/85 hover:border-[#e8c488]/60'
                              : 'border-[#946c5c]/30 bg-[#fdf9f1]/95 hover:border-[#9b445e]'
                        }`}
                      >
                        <span
                          className="mt-0.5 h-5 w-5 shrink-0 rounded-full border border-white/80 shadow-xs"
                          style={{ backgroundColor: opt.swatch }}
                        />
                        <div className="min-w-0">
                          <p className="text-xs font-bold" style={{ color: 'var(--text-primary)' }}>
                            {opt.name}
                          </p>
                          <p className="mt-0.5 text-[10px] leading-snug" style={{ color: 'var(--text-secondary)' }}>
                            {opt.subtitle}
                          </p>
                        </div>
                      </button>
                    );
                  })}

                {step === 1 &&
                  STRENGTH_OPTIONS.map((opt) => {
                    const active = order.strength === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        data-cursor="interactive"
                        onClick={() => setOrder((p) => ({ ...p, strength: opt.id }))}
                        className={`flex items-start gap-2.5 rounded-2xl border p-2.5 text-left transition-all ${
                          active
                            ? isDark
                              ? 'border-[#e8c488] bg-[#4a263e]/85 shadow-md'
                              : 'border-[#9b445e] bg-[#f4dfe5]/95 shadow-sm'
                            : isDark
                              ? 'border-[#d18fa0]/25 bg-[#201937]/85 hover:border-[#e8c488]/60'
                              : 'border-[#946c5c]/30 bg-[#fdf9f1]/95 hover:border-[#9b445e]'
                        }`}
                      >
                        <span
                          className="mt-0.5 flex h-5 w-8 shrink-0 items-center justify-center rounded-full border border-white/70 text-[9px] font-bold text-white"
                          style={{ backgroundColor: opt.swatch }}
                        >
                          {opt.badge}
                        </span>
                        <div className="min-w-0">
                          <p className="text-xs font-bold" style={{ color: 'var(--text-primary)' }}>
                            {opt.name}
                          </p>
                          <p className="mt-0.5 text-[10px] leading-snug" style={{ color: 'var(--text-secondary)' }}>
                            {opt.subtitle}
                          </p>
                        </div>
                      </button>
                    );
                  })}

                {step === 2 &&
                  MILK_OPTIONS.map((opt) => {
                    const active = order.milk === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        data-cursor="interactive"
                        onClick={() => setOrder((p) => ({ ...p, milk: opt.id }))}
                        className={`flex items-start gap-2.5 rounded-2xl border p-2.5 text-left transition-all ${
                          active
                            ? isDark
                              ? 'border-[#e8c488] bg-[#2a244c]/85 shadow-md'
                              : 'border-[#5c3d63] bg-[#ebe1ee]/95 shadow-sm'
                            : isDark
                              ? 'border-[#d18fa0]/25 bg-[#201937]/85 hover:border-[#e8c488]/60'
                              : 'border-[#946c5c]/30 bg-[#fdf9f1]/95 hover:border-[#9b445e]'
                        }`}
                      >
                        <span
                          className="mt-0.5 h-5 w-5 shrink-0 rounded-full border border-[#c99b5b]"
                          style={{ backgroundColor: opt.swatch }}
                        />
                        <div className="min-w-0">
                          <p className="text-xs font-bold" style={{ color: 'var(--text-primary)' }}>
                            {opt.name}
                          </p>
                          <p className="mt-0.5 text-[10px] leading-snug" style={{ color: 'var(--text-secondary)' }}>
                            {opt.subtitle}
                          </p>
                        </div>
                      </button>
                    );
                  })}

                {step === 3 &&
                  TOPPING_OPTIONS.map((opt) => {
                    const active = order.toppings.includes(opt.id);
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        data-cursor="interactive"
                        onClick={() => toggleTopping(opt.id)}
                        className={`flex items-start gap-2 rounded-2xl border p-2.5 text-left transition-all ${
                          active
                            ? isDark
                              ? 'border-[#d887a0] bg-[#8d3552]/55 shadow-md'
                              : 'border-[#9b445e] bg-[#f4dfe5]/95 shadow-sm'
                            : isDark
                              ? 'border-[#d18fa0]/25 bg-[#201937]/85 hover:border-[#e8c488]/60'
                              : 'border-[#946c5c]/30 bg-[#fdf9f1]/95 hover:border-[#9b445e]'
                        }`}
                      >
                        <span
                          className="mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded-full border border-white/80"
                          style={{ backgroundColor: opt.swatch }}
                        >
                          {active && <Check className="h-2.5 w-2.5 text-[#1a153a]" />}
                        </span>
                        <div className="min-w-0">
                          <p className="text-xs font-bold" style={{ color: 'var(--text-primary)' }}>
                            {opt.name}
                          </p>
                          <p className="mt-0.5 text-[10px] leading-snug" style={{ color: 'var(--text-secondary)' }}>
                            {opt.subtitle}
                          </p>
                        </div>
                      </button>
                    );
                  })}
              </div>

              {/* Navigation Footer */}
              <div className="mt-3 flex items-center justify-between gap-2">
                <button
                  type="button"
                  data-cursor="interactive"
                  disabled={step === 0}
                  onClick={() => setStep((s) => Math.max(0, s - 1))}
                  className="island-pastel-pill interactive-pill inline-flex items-center gap-1 rounded-full px-3 py-1.5 text-xs font-semibold disabled:opacity-40"
                >
                  <ArrowLeft className="h-3.5 w-3.5" />
                  <span>Prev Step</span>
                </button>

                {step < 3 ? (
                  <button
                    type="button"
                    data-cursor="interactive"
                    onClick={() => setStep((s) => Math.min(3, s + 1))}
                    className="island-pastel-cta interactive-pill inline-flex items-center gap-1.5 rounded-full px-4 py-1.5 text-xs font-semibold"
                  >
                    <span>Next Step</span>
                    <ArrowRight className="h-3.5 w-3.5" />
                  </button>
                ) : (
                  <button
                    type="button"
                    data-cursor="interactive"
                    onClick={handleStartBrew}
                    className="island-pastel-cta interactive-pill inline-flex items-center gap-1.5 rounded-full px-4 py-1.5 text-xs font-bold"
                  >
                    <Coffee className="h-3.5 w-3.5" />
                    <span>Brew Custom Coffee ✨</span>
                  </button>
                )}
              </div>
            </>
          )}

          {brewPhase === 'brewing' && (
            <div
              className={`flex flex-col gap-3 rounded-2xl border p-4 ${
                isDark
                  ? 'border-[#e8c488]/35 bg-[#201937]/90'
                  : 'border-[#946c5c]/35 bg-[#f6eee2]/95'
              }`}
            >
              <div className="flex items-center justify-between text-xs font-semibold">
                <span style={{ color: isDark ? '#f3d9a8' : '#3f2645' }}>
                  {brewProgress < 0.45
                    ? `Pulling ${selectedStrength.name} of ${selectedBean.name}...`
                    : brewProgress < 0.8
                      ? `Steaming velvety ${selectedMilk.name}...`
                      : `Swirling ${selectedToppings.map((t) => t.name).join(' + ')}...`}
                </span>
                <span style={{ color: 'var(--accent-pink-text)' }}>
                  {Math.round(brewProgress * 100)}%
                </span>
              </div>
              <div className={`h-2.5 w-full overflow-hidden rounded-full ${isDark ? 'bg-[#120e1e]' : 'bg-[#e6dace]'}`}>
                <div
                  className="h-full rounded-full bg-gradient-to-r from-[#6f8f7b] via-[#8d688a] to-[#c46d85] transition-all duration-100"
                  style={{ width: `${Math.round(brewProgress * 100)}%` }}
                />
              </div>
              <p className="text-[11px]" style={{ color: 'var(--text-secondary)' }}>
                Warm steam curls rise over the Island Espresso Bar as your cup fills...
              </p>
            </div>
          )}

          {brewPhase === 'served' && (
            <div
              className={`flex flex-col gap-3 rounded-2xl border p-3.5 ${
                isDark
                  ? 'border-[#d887a0]/45 bg-[#201937]/92'
                  : 'border-[#9b445e]/45 bg-[#f9efe7]/95'
              }`}
            >
              <div className="flex items-center gap-2 text-xs font-bold" style={{ color: 'var(--accent-pink-text)' }}>
                <Sparkles className="h-4 w-4" />
                <span>Served Warm for Sudiksha · Dec 8 Island Café</span>
              </div>

              <div className="grid grid-cols-2 gap-2 text-[11px]">
                {[
                  { label: 'Beans / Roast', val: selectedBean.name },
                  { label: 'Concentration', val: selectedStrength.name },
                  { label: 'Milk / Base', val: selectedMilk.name },
                  { label: 'Toppings', val: selectedToppings.map((t) => t.name).join(', ') },
                ].map((item) => (
                  <div
                    key={item.label}
                    className={`rounded-xl px-2.5 py-1.5 ${isDark ? 'bg-[#140f24]/85' : 'bg-[#fffcf7]/95'}`}
                  >
                    <span
                      className="block text-[9px] font-bold tracking-wider uppercase"
                      style={{ color: 'var(--accent-pink-text)' }}
                    >
                      {item.label}
                    </span>
                    <span className="font-semibold" style={{ color: 'var(--text-primary)' }}>
                      {item.val}
                    </span>
                  </div>
                ))}
              </div>

              <p className="text-[11px] italic" style={{ color: 'var(--text-secondary)' }}>
                {order.strength === 'chaotic-genius' || isPureBlack || hasFuse
                  ? 'Barista Note: Strong black coffee, rich dark chocolate & toasted praline crunch — Happy 20th, Sudiksha ⚡'
                  : 'Barista Note: Crafted fresh with zero nonsense and cozy late-night energy.'}
              </p>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  data-cursor="interactive"
                  onClick={handleResetOrder}
                  className="island-pastel-pill interactive-pill rounded-full px-3.5 py-1.5 text-xs font-semibold hover:border-[#d4a96a]"
                >
                  Craft Another Cup
                </button>
                <button
                  type="button"
                  data-cursor="interactive"
                  onClick={onClose}
                  className="island-pastel-cta interactive-pill rounded-full px-4 py-1.5 text-xs font-semibold"
                >
                  Keep Exploring Island
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
