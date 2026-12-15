import { useCallback, useEffect, useRef, useState } from 'react';

export type TvInputMode = 'dpad' | 'mouse';

interface CursorPos {
  x: number;
  y: number;
}

interface UseTvRemoteOptions {
  onBack?: () => void;
  onToggleRefresh?: () => void;
  onOpenInputKeyboard?: (input: HTMLInputElement | HTMLTextAreaElement) => void;
}

function isEditableElement(el: Element | null): boolean {
  if (!el) return false;
  const tag = el.tagName;
  return tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || (el as HTMLElement).isContentEditable;
}

function getFocusableElements(): HTMLElement[] {
  const modal = document.querySelector('[data-tv-modal="true"]');
  const root: ParentNode = modal ?? document;
  const all = Array.from(root.querySelectorAll<HTMLElement>('[data-tv-focusable="true"]'));
  return all.filter((el) => {
    if ((el as HTMLButtonElement).disabled) return false;
    const rect = el.getBoundingClientRect();
    if (rect.width === 0 || rect.height === 0) return false;
    const style = window.getComputedStyle(el);
    return style.visibility !== 'hidden' && style.display !== 'none';
  });
}

function findNextSpatialElement(
  current: HTMLElement | null,
  direction: 'up' | 'down' | 'left' | 'right',
  candidates: HTMLElement[]
): HTMLElement | null {
  if (candidates.length === 0) return null;
  if (!current || !candidates.includes(current)) {
    return candidates[0];
  }

  const curRect = current.getBoundingClientRect();
  const cx = curRect.left + curRect.width / 2;
  const cy = curRect.top + curRect.height / 2;

  let best: HTMLElement | null = null;
  let bestScore = Number.POSITIVE_INFINITY;

  for (const el of candidates) {
    if (el === current) continue;
    const r = el.getBoundingClientRect();
    const tx = r.left + r.width / 2;
    const ty = r.top + r.height / 2;
    const dx = tx - cx;
    const dy = ty - cy;

    let inDirection = false;
    let primary = 0;
    let secondary = 0;

    if (direction === 'right') {
      inDirection = dx > 6;
      primary = dx;
      secondary = Math.abs(dy);
    } else if (direction === 'left') {
      inDirection = dx < -6;
      primary = -dx;
      secondary = Math.abs(dy);
    } else if (direction === 'down') {
      inDirection = dy > 6;
      primary = dy;
      secondary = Math.abs(dx);
    } else {
      inDirection = dy < -6;
      primary = -dy;
      secondary = Math.abs(dx);
    }

    if (!inDirection) continue;

    // Weight cross-axis distance heavier so rows/columns feel natural on TV
    const score = primary + secondary * 2.4;
    if (score < bestScore) {
      bestScore = score;
      best = el;
    }
  }

  return best;
}

export function useTvRemoteAndMouse(options: UseTvRemoteOptions = {}) {
  const [inputMode, setInputMode] = useState<TvInputMode>('dpad');
  const [cursor, setCursor] = useState<CursorPos>(() => ({
    x: typeof window !== 'undefined' ? Math.round(window.innerWidth * 0.5) : 640,
    y: typeof window !== 'undefined' ? Math.round(window.innerHeight * 0.45) : 360,
  }));
  const [clickPulseId, setClickPulseId] = useState(0);
  const [hoveredLabel, setHoveredLabel] = useState<string>('');

  const focusedRef = useRef<HTMLElement | null>(null);
  const heldKeysRef = useRef<Set<string>>(new Set());
  const holdStartRef = useRef<number>(0);
  const cursorRef = useRef<CursorPos>(cursor);
  cursorRef.current = cursor;

  const optionsRef = useRef(options);
  optionsRef.current = options;

  const setTvFocus = useCallback((el: HTMLElement | null) => {
    if (focusedRef.current && focusedRef.current !== el) {
      focusedRef.current.classList.remove('tv-focus-active');
    }
    focusedRef.current = el;
    if (el) {
      el.classList.add('tv-focus-active');
      el.focus({ preventScroll: true });
      el.scrollIntoView({ block: 'nearest', inline: 'nearest', behavior: 'smooth' });
    }
  }, []);

  const toggleInputMode = useCallback((next?: TvInputMode) => {
    setInputMode((prev) => {
      const resolved = next ?? (prev === 'dpad' ? 'mouse' : 'dpad');
      if (resolved === 'mouse' && focusedRef.current) {
        focusedRef.current.classList.remove('tv-focus-active');
      }
      return resolved;
    });
  }, []);

  const clickAtCursor = useCallback((x: number, y: number) => {
    setClickPulseId((c) => c + 1);
    const target = document.elementFromPoint(x, y) as HTMLElement | null;
    if (!target) return;

    const interactive =
      target.closest<HTMLElement>('button, a, input, textarea, select, [data-tv-focusable="true"]') ??
      target;

    interactive.dispatchEvent(
      new MouseEvent('mousedown', { bubbles: true, cancelable: true, clientX: x, clientY: y })
    );
    interactive.dispatchEvent(
      new MouseEvent('mouseup', { bubbles: true, cancelable: true, clientX: x, clientY: y })
    );
    interactive.click();

    if (interactive.tagName === 'INPUT' || interactive.tagName === 'TEXTAREA') {
      interactive.focus();
      optionsRef.current.onOpenInputKeyboard?.(interactive as HTMLInputElement | HTMLTextAreaElement);
    }
  }, []);

  const triggerRemoteKey = useCallback(
    (action: 'up' | 'down' | 'left' | 'right' | 'ok' | 'back' | 'mouse' | 'scrollUp' | 'scrollDown') => {
      if (action === 'mouse') {
        toggleInputMode();
        return;
      }
      if (action === 'back') {
        optionsRef.current.onBack?.();
        return;
      }
      if (action === 'scrollUp') {
        window.scrollBy({ top: -260, behavior: 'smooth' });
        return;
      }
      if (action === 'scrollDown') {
        window.scrollBy({ top: 260, behavior: 'smooth' });
        return;
      }

      if (inputMode === 'mouse') {
        const step = 36;
        let { x, y } = cursorRef.current;
        if (action === 'up') y -= step;
        if (action === 'down') y += step;
        if (action === 'left') x -= step;
        if (action === 'right') x += step;
        x = Math.max(8, Math.min(window.innerWidth - 8, x));
        y = Math.max(8, Math.min(window.innerHeight - 8, y));
        if (action === 'ok') {
          clickAtCursor(x, y);
        } else {
          setCursor({ x, y });
        }
        return;
      }

      const candidates = getFocusableElements();
      if (action === 'ok') {
        const active = focusedRef.current ?? candidates[0] ?? null;
        if (active) {
          active.click();
          if (active.tagName === 'INPUT' || active.tagName === 'TEXTAREA') {
            active.focus();
            optionsRef.current.onOpenInputKeyboard?.(active as HTMLInputElement | HTMLTextAreaElement);
          }
        }
        return;
      }

      const next = findNextSpatialElement(focusedRef.current, action, candidates);
      if (next) {
        setTvFocus(next);
      } else if (action === 'down') {
        window.scrollBy({ top: 180, behavior: 'smooth' });
      } else if (action === 'up') {
        window.scrollBy({ top: -180, behavior: 'smooth' });
      }
    },
    [clickAtCursor, inputMode, setTvFocus, toggleInputMode]
  );

  // Smooth 60fps Virtual Mouse cursor animation loop when arrow keys are held
  useEffect(() => {
    if (inputMode !== 'mouse') {
      heldKeysRef.current.clear();
      return;
    }

    let rafId = 0;
    let lastTime = performance.now();

    const stepLoop = (now: number) => {
      const dt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;

      const keys = heldKeysRef.current;
      let vx = 0;
      let vy = 0;
      if (keys.has('ArrowLeft')) vx -= 1;
      if (keys.has('ArrowRight')) vx += 1;
      if (keys.has('ArrowUp')) vy -= 1;
      if (keys.has('ArrowDown')) vy += 1;

      if (vx !== 0 || vy !== 0) {
        const heldMs = now - holdStartRef.current;
        const speed = Math.min(1020, 280 + heldMs * 1.15);
        const norm = vx !== 0 && vy !== 0 ? Math.SQRT1_2 : 1;

        const nextX = Math.max(8, Math.min(window.innerWidth - 8, cursorRef.current.x + vx * norm * speed * dt));
        const nextY = Math.max(8, Math.min(window.innerHeight - 8, cursorRef.current.y + vy * norm * speed * dt));

        // Edge-scroll page when pushing cursor to top or bottom of TV viewport
        if (nextY >= window.innerHeight - 36 && vy > 0) {
          window.scrollBy(0, 420 * dt);
        } else if (nextY <= 36 && vy < 0) {
          window.scrollBy(0, -420 * dt);
        }

        const elUnder = document.elementFromPoint(nextX, nextY) as HTMLElement | null;
        if (elUnder) {
          elUnder.dispatchEvent(
            new MouseEvent('mousemove', { bubbles: true, clientX: nextX, clientY: nextY })
          );
          const interactive = elUnder.closest<HTMLElement>('button, a, input, [data-tv-focusable="true"]');
          const label =
            interactive?.getAttribute('aria-label') ||
            interactive?.dataset.tvLabel ||
            interactive?.textContent?.trim().slice(0, 32) ||
            '';
          setHoveredLabel(label);
        }

        setCursor({ x: nextX, y: nextY });
      }

      rafId = requestAnimationFrame(stepLoop);
    };

    rafId = requestAnimationFrame(stepLoop);
    return () => cancelAnimationFrame(rafId);
  }, [inputMode]);

  // Global keyboard / Android TV D-Pad listener
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const activeEl = document.activeElement;
      const typing = isEditableElement(activeEl);

      // Toggle Virtual Mouse with M (when not typing in a text box) or F1
      if ((e.key === 'F1' || ((e.key === 'm' || e.key === 'M') && !typing)) && !e.ctrlKey && !e.metaKey) {
        e.preventDefault();
        toggleInputMode();
        return;
      }

      // Toggle Auto-Refresh with R or MediaPlayPause
      if (e.key === 'MediaPlayPause' || ((e.key === 'r' || e.key === 'R') && !typing && !e.ctrlKey && !e.metaKey)) {
        e.preventDefault();
        optionsRef.current.onToggleRefresh?.();
        return;
      }

      if (e.key === 'Escape' || e.key === 'GoBack' || (e.key === 'Backspace' && !typing)) {
        e.preventDefault();
        optionsRef.current.onBack?.();
        return;
      }

      if (e.key === 'PageUp' || e.key === 'ChannelUp') {
        e.preventDefault();
        window.scrollBy({ top: -320, behavior: 'smooth' });
        return;
      }
      if (e.key === 'PageDown' || e.key === 'ChannelDown') {
        e.preventDefault();
        window.scrollBy({ top: 320, behavior: 'smooth' });
        return;
      }

      if (inputMode === 'mouse') {
        if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.key)) {
          e.preventDefault();
          if (heldKeysRef.current.size === 0) {
            holdStartRef.current = performance.now();
          }
          heldKeysRef.current.add(e.key);
          return;
        }
        if (e.key === 'Enter' && !typing) {
          e.preventDefault();
          clickAtCursor(cursorRef.current.x, cursorRef.current.y);
          return;
        }
        return;
      }

      // D-Pad mode
      if (typing && (e.key === 'ArrowLeft' || e.key === 'ArrowRight')) {
        // Allow cursor movement inside input text, unless at edge
        return;
      }

      const dirMap: Record<string, 'up' | 'down' | 'left' | 'right'> = {
        ArrowUp: 'up',
        ArrowDown: 'down',
        ArrowLeft: 'left',
        ArrowRight: 'right',
      };

      const dir = dirMap[e.key];
      if (dir) {
        e.preventDefault();
        const candidates = getFocusableElements();
        const next = findNextSpatialElement(focusedRef.current, dir, candidates);
        if (next) {
          setTvFocus(next);
        } else if (dir === 'down') {
          window.scrollBy({ top: 180, behavior: 'smooth' });
        } else if (dir === 'up') {
          window.scrollBy({ top: -180, behavior: 'smooth' });
        }
        return;
      }

      if (e.key === 'Enter') {
        if (typing) {
          // Allow opening on-screen TV keyboard if pressing Enter on an input
          e.preventDefault();
          optionsRef.current.onOpenInputKeyboard?.(activeEl as HTMLInputElement | HTMLTextAreaElement);
          return;
        }
        const candidates = getFocusableElements();
        const active = focusedRef.current;
        if (active && candidates.includes(active)) {
          e.preventDefault();
          active.click();
          if (active.tagName === 'INPUT' || active.tagName === 'TEXTAREA') {
            active.focus();
            optionsRef.current.onOpenInputKeyboard?.(active as HTMLInputElement | HTMLTextAreaElement);
          }
        }
      }
    };

    const handleKeyUp = (e: KeyboardEvent) => {
      heldKeysRef.current.delete(e.key);
    };

    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
    };
  }, [clickAtCursor, inputMode, setTvFocus, toggleInputMode]);

  return {
    inputMode,
    toggleInputMode,
    cursor,
    clickPulseId,
    hoveredLabel,
    triggerRemoteKey,
    setTvFocus,
  };
}
