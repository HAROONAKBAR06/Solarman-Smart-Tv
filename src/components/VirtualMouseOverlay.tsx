import { ChevronDown, ChevronLeft, ChevronRight, ChevronUp, CornerDownLeft, MousePointer2, RotateCcw, Tv } from 'lucide-react';
import type { TvInputMode } from '../hooks/useTvRemoteAndMouse';

interface VirtualMouseOverlayProps {
  inputMode: TvInputMode;
  cursor: { x: number; y: number };
  clickPulseId: number;
  hoveredLabel: string;
  showRemotePad: boolean;
  onCloseRemotePad: () => void;
  onRemoteAction: (
    action: 'up' | 'down' | 'left' | 'right' | 'ok' | 'back' | 'mouse' | 'scrollUp' | 'scrollDown'
  ) => void;
}

export function VirtualMouseOverlay({
  inputMode,
  cursor,
  clickPulseId,
  hoveredLabel,
  showRemotePad,
  onCloseRemotePad,
  onRemoteAction,
}: VirtualMouseOverlayProps) {
  return (
    <>
      {/* High-visibility In-App Virtual Mouse Pointer */}
      {inputMode === 'mouse' && (
        <div
          className="fixed z-[90] pointer-events-none select-none"
          style={{
            transform: `translate3d(${cursor.x}px, ${cursor.y}px, 0)`,
            left: 0,
            top: 0,
          }}
        >
          {/* Click Ripple */}
          {clickPulseId > 0 && (
            <span
              key={clickPulseId}
              className="absolute -left-4 -top-4 w-8 h-8 rounded-full border-2 border-amber-400 animate-ping opacity-80"
            />
          )}

          {/* Crisp SVG TV Pointer */}
          <svg
            width="30"
            height="30"
            viewBox="0 0 28 28"
            fill="none"
            className="drop-shadow-[0_4px_12px_rgba(0,0,0,0.85)]"
          >
            <path
              d="M4 3L11.5 24L14.8 15.5L23.5 12.2L4 3Z"
              fill="#F59E0B"
              stroke="#090D16"
              strokeWidth="2.2"
              strokeLinejoin="round"
            />
          </svg>

          {hoveredLabel && (
            <div className="ml-6 mt-1 px-2.5 py-1 rounded bg-slate-900/95 border border-amber-400/50 text-xs font-medium text-amber-100 whitespace-nowrap shadow-lg">
              {hoveredLabel}
            </div>
          )}
        </div>
      )}

      {/* Optional On-Screen TV Remote Simulator / Touch Helper Drawer */}
      {showRemotePad && (
        <aside
          aria-label="On-screen TV remote control"
          className="fixed bottom-16 right-6 z-50 w-64 rounded-2xl bg-[#111827]/95 backdrop-blur-md border border-slate-700/80 p-4 shadow-2xl"
        >
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center gap-2 text-sm font-semibold text-slate-100">
              <Tv className="w-4 h-4 text-amber-400" />
              <span>TV Remote</span>
            </div>
            <button
              type="button"
              onClick={onCloseRemotePad}
              className="text-xs text-slate-400 hover:text-white px-2 py-1 rounded hover:bg-slate-800 whitespace-nowrap"
            >
              Hide
            </button>
          </div>

          {/* Mode Toggle */}
          <button
            type="button"
            onClick={() => onRemoteAction('mouse')}
            className={`w-full mb-4 flex items-center justify-center gap-2 py-2 px-3 rounded-lg text-xs font-semibold border transition-colors ${
              inputMode === 'mouse'
                ? 'bg-amber-500 text-slate-950 border-amber-400'
                : 'bg-slate-800 text-slate-200 border-slate-700 hover:bg-slate-700'
            }`}
          >
            <MousePointer2 className="w-3.5 h-3.5" />
            <span>{inputMode === 'mouse' ? 'Mouse Mode Active (M)' : 'Switch to Mouse Mode (M)'}</span>
          </button>

          {/* 5-Way D-Pad */}
          <div className="grid grid-cols-3 gap-2 w-44 mx-auto mb-4">
            <div />
            <button
              type="button"
              aria-label="D-Pad Up"
              onClick={() => onRemoteAction('up')}
              className="h-11 rounded-lg bg-slate-800 hover:bg-slate-700 active:bg-amber-500 active:text-slate-950 border border-slate-700 flex items-center justify-center"
            >
              <ChevronUp className="w-5 h-5" />
            </button>
            <div />

            <button
              type="button"
              aria-label="D-Pad Left"
              onClick={() => onRemoteAction('left')}
              className="h-11 rounded-lg bg-slate-800 hover:bg-slate-700 active:bg-amber-500 active:text-slate-950 border border-slate-700 flex items-center justify-center"
            >
              <ChevronLeft className="w-5 h-5" />
            </button>
            <button
              type="button"
              aria-label="D-Pad OK"
              onClick={() => onRemoteAction('ok')}
              className="h-11 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs flex items-center justify-center shadow"
            >
              OK
            </button>
            <button
              type="button"
              aria-label="D-Pad Right"
              onClick={() => onRemoteAction('right')}
              className="h-11 rounded-lg bg-slate-800 hover:bg-slate-700 active:bg-amber-500 active:text-slate-950 border border-slate-700 flex items-center justify-center"
            >
              <ChevronRight className="w-5 h-5" />
            </button>

            <div />
            <button
              type="button"
              aria-label="D-Pad Down"
              onClick={() => onRemoteAction('down')}
              className="h-11 rounded-lg bg-slate-800 hover:bg-slate-700 active:bg-amber-500 active:text-slate-950 border border-slate-700 flex items-center justify-center"
            >
              <ChevronDown className="w-5 h-5" />
            </button>
            <div />
          </div>

          {/* Back & Page Scroll */}
          <div className="grid grid-cols-3 gap-2">
            <button
              type="button"
              onClick={() => onRemoteAction('back')}
              className="py-2 px-2 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 text-xs text-slate-200 flex items-center justify-center gap-1"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Back</span>
            </button>
            <button
              type="button"
              onClick={() => onRemoteAction('scrollUp')}
              className="py-2 px-2 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 text-xs text-slate-200"
            >
              Pg Up
            </button>
            <button
              type="button"
              onClick={() => onRemoteAction('scrollDown')}
              className="py-2 px-2 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 text-xs text-slate-200"
            >
              Pg Dn
            </button>
          </div>

          <p className="mt-3 text-[11px] text-slate-400 text-center flex items-center justify-center gap-1">
            <CornerDownLeft className="w-3 h-3" />
            <span>Physical remote Arrow + OK keys work anytime</span>
          </p>
        </aside>
      )}
    </>
  );
}
