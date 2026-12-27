import { useState } from 'react';
import { ShieldCheck, Sparkles } from 'lucide-react';
import { useTheme } from '../context/ThemeContext';

interface TermsGateModalProps {
  onAccept: () => void;
}

export function TermsGateModal({ onAccept }: TermsGateModalProps) {
  const { isDark } = useTheme();
  const [step, setStep] = useState<'question' | 'terms'>('question');
  const [overthinkerChoice, setOverthinkerChoice] = useState<string | null>(null);

  const handleSelectAnswer = (choice: string) => {
    setOverthinkerChoice(choice);
    setStep('terms');
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Quick Overthinker Check and Terms"
      className="fixed inset-0 z-50 flex items-center justify-center px-4 py-6 backdrop-blur-md"
      style={{
        backgroundColor: isDark ? 'rgba(10, 8, 22, 0.72)' : 'rgba(35, 26, 22, 0.42)',
      }}
    >
      <div className="island-pastel-glass panel-animate-enter relative w-full max-w-md rounded-3xl p-6 shadow-2xl sm:p-8">
        {step === 'question' ? (
          <div className="space-y-5 text-center">
            <div className="island-pastel-pill mx-auto inline-flex items-center gap-2 rounded-full px-3.5 py-1 text-[11px] font-bold tracking-widest uppercase">
              <Sparkles className="h-3.5 w-3.5" style={{ color: 'var(--accent-gold-text)' }} />
              <span>Mandatory Entry Check</span>
            </div>

            <div className="space-y-2">
              <h2 className="font-display text-2xl font-bold sm:text-3xl" style={{ color: 'var(--text-primary)' }}>
                Quick Question Before Entering:
              </h2>
              <p className="text-base font-semibold sm:text-lg" style={{ color: 'var(--accent-pink-text)' }}>
                Are you an overthinker? 🤔
              </p>
            </div>

            <div className="grid grid-cols-2 gap-3 pt-1">
              <button
                type="button"
                data-cursor="interactive"
                onClick={() => handleSelectAnswer('Yes, guilty')}
                className="island-pastel-cta interactive-pill rounded-2xl px-4 py-3 text-xs font-bold shadow-md sm:text-sm"
              >
                Yes, 100% 😭
              </button>
              <button
                type="button"
                data-cursor="interactive"
                onClick={() => handleSelectAnswer('Obviously')}
                className="island-pastel-pill interactive-pill rounded-2xl px-4 py-3 text-xs font-bold hover:border-[#d4a96a] sm:text-sm"
                style={{ color: 'var(--text-primary)' }}
              >
                Obviously 🙄
              </button>
            </div>

            <p className="text-[11px]" style={{ color: 'var(--text-muted)' }}>
              (Be honest, 555 — wrong answers don&apos;t work here anyway)
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            <div className="flex items-center justify-between gap-2">
              <span className="island-pastel-pill inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[10px] font-bold tracking-widest uppercase">
                <ShieldCheck className="h-3.5 w-3.5" style={{ color: 'var(--accent-gold-text)' }} />
                <span>Dec 8 · Terms &amp; Conditions</span>
              </span>
              {overthinkerChoice && (
                <span className="text-[11px] font-semibold" style={{ color: 'var(--accent-pink-text)' }}>
                  Status: {overthinkerChoice}
                </span>
              )}
            </div>

            <div>
              <h2 className="font-display text-2xl font-bold sm:text-[1.7rem]" style={{ color: 'var(--text-primary)' }}>
                Rules Before You Explore ✨
              </h2>
              <p className="mt-0.5 text-xs" style={{ color: 'var(--text-muted)' }}>
                Tap agree to unlock the birthday island &amp; vibes:
              </p>
            </div>

            <ul className="space-y-2.5 text-xs leading-relaxed sm:text-[13px]">
              <li className="themed-subcard rounded-2xl border px-3.5 py-2.5">
                <span className="font-bold" style={{ color: 'var(--accent-gold-text)' }}>1. </span>
                Enjoy turning 20 — take it easy and have a genuinely good day today.
              </li>
              <li className="themed-subcard rounded-2xl border px-3.5 py-2.5">
                <span className="font-bold" style={{ color: 'var(--accent-pink-text)' }}>2. </span>
                Please don&apos;t judge my website — I genuinely did my best in the time I had.
              </li>
              <li className="themed-subcard rounded-2xl border px-3.5 py-2.5">
                <span className="font-bold" style={{ color: 'var(--accent-gold-text)' }}>3. </span>
                Explore around, play your shows or music &amp; have fun with it.
              </li>
            </ul>

            <button
              type="button"
              data-cursor="interactive"
              onClick={onAccept}
              className="island-pastel-cta interactive-pill mt-2 inline-flex w-full items-center justify-center gap-2 rounded-2xl px-5 py-3 text-sm font-bold shadow-lg"
            >
              <Sparkles className="h-4 w-4" />
              <span>I Agree · Let&apos;s Explore →</span>
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
