import { useState } from 'react';
import { Delete, Check, X } from 'lucide-react';

interface TvOnScreenKeyboardProps {
  label: string;
  value: string;
  isPassword?: boolean;
  onChange: (next: string) => void;
  onClose: () => void;
}

const ROWS_LOWER = [
  ['1', '2', '3', '4', '5', '6', '7', '8', '9', '0'],
  ['q', 'w', 'e', 'r', 't', 'y', 'u', 'i', 'o', 'p'],
  ['a', 's', 'd', 'f', 'g', 'h', 'j', 'k', 'l', '@'],
  ['z', 'x', 'c', 'v', 'b', 'n', 'm', '.', '-', '_'],
];

const ROWS_UPPER = [
  ['!', '@', '#', '$', '%', '^', '&', '*', '(', ')'],
  ['Q', 'W', 'E', 'R', 'T', 'Y', 'U', 'I', 'O', 'P'],
  ['A', 'S', 'D', 'F', 'G', 'H', 'J', 'K', 'L', '/'],
  ['Z', 'X', 'C', 'V', 'B', 'N', 'M', '+', '=', ':'],
];

export function TvOnScreenKeyboard({
  label,
  value,
  isPassword = false,
  onChange,
  onClose,
}: TvOnScreenKeyboardProps) {
  const [shifted, setShifted] = useState(false);
  const rows = shifted ? ROWS_UPPER : ROWS_LOWER;

  const append = (char: string) => {
    onChange(value + char);
  };

  const backspace = () => {
    onChange(value.slice(0, -1));
  };

  const masked = isPassword ? '•'.repeat(value.length) : value;

  return (
    <div
      data-tv-modal="true"
      className="fixed inset-0 z-[80] bg-black/80 backdrop-blur-sm flex items-center justify-center p-6"
    >
      <div className="w-full max-w-3xl rounded-2xl bg-[#0F172A] border border-slate-700 p-6 shadow-2xl">
        <div className="flex items-center justify-between gap-4 mb-4">
          <div>
            <p className="text-xs text-slate-400">TV Remote Keyboard</p>
            <h3 className="text-lg font-semibold text-white">{label}</h3>
          </div>
          <button
            type="button"
            data-tv-focusable="true"
            onClick={onClose}
            className="px-3 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 text-sm flex items-center gap-1.5"
          >
            <X className="w-4 h-4" />
            <span>Close</span>
          </button>
        </div>

        <div className="mb-5 px-4 py-3 rounded-xl bg-slate-950 border border-slate-700 font-mono-tabular text-lg text-amber-300 min-h-[52px] flex items-center justify-between">
          <span className="truncate">{masked || <span className="text-slate-600">Empty</span>}</span>
          <span className="text-xs text-slate-500 shrink-0 ml-3">{value.length} chars</span>
        </div>

        <div className="space-y-2.5">
          {rows.map((row, rIdx) => (
            <div key={rIdx} className="grid grid-cols-10 gap-2">
              {row.map((ch) => (
                <button
                  key={ch}
                  type="button"
                  data-tv-focusable="true"
                  onClick={() => append(ch)}
                  className="h-12 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700/80 text-white font-mono-tabular text-base font-medium flex items-center justify-center"
                >
                  {ch}
                </button>
              ))}
            </div>
          ))}

          <div className="grid grid-cols-12 gap-2 pt-2">
            <button
              type="button"
              data-tv-focusable="true"
              onClick={() => setShifted((s) => !s)}
              className={`col-span-2 h-12 rounded-lg border text-sm font-semibold ${
                shifted
                  ? 'bg-amber-500 text-slate-950 border-amber-400'
                  : 'bg-slate-800 text-slate-200 border-slate-700 hover:bg-slate-700'
              }`}
            >
              {shifted ? 'SHIFT ON' : 'Shift'}
            </button>
            <button
              type="button"
              data-tv-focusable="true"
              onClick={() => append('@gmail.com')}
              className="col-span-3 h-12 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 text-xs font-medium text-slate-200"
            >
              @gmail.com
            </button>
            <button
              type="button"
              data-tv-focusable="true"
              onClick={() => append('.com')}
              className="col-span-2 h-12 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 text-xs font-medium text-slate-200"
            >
              .com
            </button>
            <button
              type="button"
              data-tv-focusable="true"
              onClick={backspace}
              className="col-span-2 h-12 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 text-sm text-rose-300 flex items-center justify-center gap-1.5"
            >
              <Delete className="w-4 h-4" />
              <span>Del</span>
            </button>
            <button
              type="button"
              data-tv-focusable="true"
              onClick={onClose}
              className="col-span-3 h-12 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-sm font-semibold flex items-center justify-center gap-1.5"
            >
              <Check className="w-4 h-4" />
              <span>Done</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
