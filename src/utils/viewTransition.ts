import { flushSync } from 'react-dom';

/**
 * Runs a state transition inside the View Transitions API when supported,
 * routing keyboard focus to `focusTargetId` afterward for accessibility.
 */
export function runViewTransition(update: () => void, focusTargetId?: string): void {
  const focusTarget = () => {
    if (!focusTargetId) return;
    window.requestAnimationFrame(() => {
      document.getElementById(focusTargetId)?.focus({ preventScroll: true });
    });
  };

  const doc = document as Document & {
    startViewTransition?: (cb: () => void) => { finished: Promise<void> };
  };

  const reducedMotion =
    typeof window !== 'undefined' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  if (!doc.startViewTransition || reducedMotion) {
    update();
    focusTarget();
    return;
  }

  try {
    const transition = doc.startViewTransition(() => {
      flushSync(update);
    });
    void transition.finished.finally(focusTarget);
  } catch {
    update();
    focusTarget();
  }
}
