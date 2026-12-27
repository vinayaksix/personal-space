import { Moon, Sun } from 'lucide-react';
import { useTheme } from '../context/ThemeContext';

export function ThemeToggle() {
  const { isDark, toggleTheme } = useTheme();

  return (
    <button
      type="button"
      onClick={toggleTheme}
      data-cursor="interactive"
      aria-label={isDark ? 'Switch to light theme' : 'Switch to dark theme'}
      title={isDark ? 'Switch to Vintage Daylight mode' : 'Switch to Vintage Night mode'}
      className="glass-pill interactive-pill group inline-flex items-center gap-2 rounded-full px-3.5 py-2 text-xs font-semibold tracking-wide hover:border-[#e8c488]"
      style={{ color: 'var(--text-primary)' }}
    >
      <span className="relative flex h-4 w-4 items-center justify-center">
        {isDark ? (
          <Sun className="h-4 w-4 text-[#e8c488] transition-transform duration-300 group-hover:rotate-45" />
        ) : (
          <Moon className="h-4 w-4 text-[#5c3d63] transition-transform duration-300 group-hover:-rotate-12" />
        )}
      </span>
      <span className="hidden sm:inline">{isDark ? 'Dark' : 'Light'}</span>
    </button>
  );
}
