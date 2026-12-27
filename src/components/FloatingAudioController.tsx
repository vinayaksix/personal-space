import { Pause, Play, Volume2, VolumeX } from 'lucide-react';
import { useAudio } from '../context/AudioContext';

interface FloatingAudioControllerProps {
  visible?: boolean;
}

const BAR_DELAYS = ['0ms', '180ms', '90ms', '260ms'] as const;

export function FloatingAudioController({ visible = true }: FloatingAudioControllerProps) {
  const {
    activeRole,
    activeTrack,
    isPlaying,
    isAutoPaused,
    volume,
    togglePlayPause,
    setVolume,
  } = useAudio();

  if (!visible) return null;

  const percentage = Math.round(volume * 100);
  const roleLabel = activeRole === 'birthdayParty' ? 'Birthday Party' : 'Midnight Chill';

  return (
    <aside
      aria-label="Background music controller"
      className="glass-card fixed right-4 bottom-4 z-40 flex w-auto max-w-[calc(100vw-2rem)] items-center gap-2.5 rounded-full px-3 py-2 sm:right-6 sm:bottom-6 sm:gap-3 sm:px-4 sm:py-2.5"
      style={{
        background: 'var(--bg-surface-strong)',
      }}
    >
      {/* Play / Pause Button */}
      <button
        type="button"
        onClick={() => void togglePlayPause()}
        data-cursor="interactive"
        aria-label={isPlaying ? `Pause ${activeTrack.title}` : `Play ${activeTrack.title}`}
        className="pastel-cta interactive-pill flex h-9 w-9 shrink-0 items-center justify-center rounded-full"
      >
        {isPlaying ? (
          <Pause className="h-4 w-4" />
        ) : (
          <Play className="ml-0.5 h-4 w-4" />
        )}
      </button>

      {/* Track Title + Subtle Level Bars */}
      <div className="flex min-w-0 flex-col">
        <div className="flex items-center gap-2">
          <span
            className="truncate text-xs font-semibold"
            style={{ color: 'var(--text-primary)' }}
          >
            {roleLabel}
          </span>
          <span
            aria-hidden="true"
            className="flex h-3.5 items-end gap-[2.5px]"
          >
            {BAR_DELAYS.map((delay, idx) => (
              <span
                key={idx}
                className={`audio-level-bar w-[3px] rounded-full ${
                  isPlaying && !isAutoPaused ? 'is-playing' : ''
                }`}
                style={{
                  height: idx % 2 === 0 ? '100%' : '75%',
                  animationDelay: delay,
                  background:
                    idx % 2 === 0
                      ? 'linear-gradient(to top, #7f638e, #cf8ca1)'
                      : 'linear-gradient(to top, #6f8f7b, #e8c488)',
                }}
              />
            ))}
          </span>
        </div>

        <span
          className="truncate text-[10px] font-medium"
          style={{ color: isAutoPaused ? 'var(--accent-pink-text)' : 'var(--text-muted)' }}
        >
          {isAutoPaused
            ? 'Auto-paused for media'
            : isPlaying
              ? `${activeTrack.title} · ${percentage}%`
              : `Paused · ${percentage}%`}
        </span>
      </div>

      {/* Volume Slider */}
      <div className="flex items-center gap-1.5 pl-1 sm:gap-2">
        <button
          type="button"
          onClick={() => setVolume(volume > 0 ? 0 : activeRole === 'ambientVibe' ? 0.2 : 0.55)}
          data-cursor="interactive"
          aria-label={volume === 0 ? 'Unmute audio' : 'Mute audio'}
          className="rounded-full p-1 transition-colors hover:bg-[#ede9fe]/60"
          style={{ color: 'var(--text-secondary)' }}
        >
          {volume === 0 ? (
            <VolumeX className="h-3.5 w-3.5" />
          ) : (
            <Volume2 className="h-3.5 w-3.5" />
          )}
        </button>

        <input
          type="range"
          min={0}
          max={1}
          step={0.01}
          value={volume}
          onChange={(e) => setVolume(Number(e.target.value))}
          aria-label="Background music volume"
          data-cursor="interactive"
          className="h-1.5 w-14 cursor-pointer accent-[#9b445e] sm:w-20"
        />
      </div>
    </aside>
  );
}
