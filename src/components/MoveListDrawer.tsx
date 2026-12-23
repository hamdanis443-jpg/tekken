import React from 'react';
import { X } from 'lucide-react';
import { TEKKEN_COMBOS } from '../game/data';

interface MoveListDrawerProps {
  onClose: () => void;
}

export const MoveListDrawer: React.FC<MoveListDrawerProps> = ({ onClose }) => (
  <div className="pointer-events-auto fixed inset-0 z-50 flex justify-end bg-black/55">
    <div className="animate-drawer-in flex h-full w-full max-w-md flex-col border-l border-white/15 bg-[#080c15]/97 shadow-2xl">
      <div className="flex items-center justify-between border-b border-white/10 px-5 py-4">
        <div>
          <h2 className="font-display text-2xl font-extrabold italic uppercase tracking-[0.08em] text-white">
            Move List
          </h2>
          <p className="text-xs text-slate-400">
            Strikes · Combo Strings · Locks &amp; Breaks
          </p>
        </div>
        <button
          type="button"
          aria-label="Close move list"
          onClick={onClose}
          className="flex h-9 w-9 items-center justify-center border border-white/15 bg-white/5 text-slate-300 transition hover:border-amber-400 hover:text-amber-300"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      <div className="flex-1 overflow-y-auto px-5 py-4">
        <div className="mb-4 border-b border-white/10 pb-3 text-xs leading-relaxed text-slate-300">
          <div className="mb-1.5 text-[11px] font-semibold uppercase tracking-[0.14em] text-cyan-300">
            Core Controls
          </div>
          <div className="grid grid-cols-2 gap-x-4 gap-y-1">
            <span>Move / Jump · <strong className="text-white">WASD</strong></span>
            <span>Dash · <strong className="text-white">2× A / D</strong></span>
            <span>Sidestep · <strong className="text-white">Q / E / Shift</strong></span>
            <span>Block · <strong className="text-white">H (or Hold Back)</strong></span>
            <span>Left / Right Punch · <strong className="text-amber-300">U / I</strong></span>
            <span>Left / Right Kick · <strong className="text-cyan-300">J / K</strong></span>
            <span>Throw · <strong className="text-rose-300">Y (or U+I)</strong></span>
            <span>Arm / Leg Lock · <strong className="text-amber-200">F / G</strong></span>
            <span>Heat · <strong className="text-sky-300">O (or I+J)</strong></span>
            <span>Rage Art · <strong className="text-red-400">Space</strong></span>
          </div>
        </div>

        <div className="mb-2 text-[11px] font-semibold uppercase tracking-[0.14em] text-amber-400">
          Combo Strings &amp; Special Techniques
        </div>
        <div className="divide-y divide-white/10">
          {TEKKEN_COMBOS.map((combo) => (
            <div key={combo.id} className="flex items-start justify-between gap-3 py-2.5">
              <div className="min-w-0">
                <div className="text-sm font-semibold text-white">{combo.name}</div>
                <div className="text-xs text-slate-400">{combo.note}</div>
              </div>
              <span className="shrink-0 font-mono text-xs font-semibold text-amber-300 whitespace-nowrap">
                {combo.labels.join(' → ')}
              </span>
            </div>
          ))}
        </div>
      </div>

      <div className="border-t border-white/10 px-5 py-3">
        <button
          type="button"
          onClick={onClose}
          className="ic-chamfer-sm w-full bg-amber-500 py-2.5 font-display text-lg font-extrabold italic uppercase tracking-[0.1em] text-slate-950 transition hover:bg-amber-400"
        >
          Back
        </button>
      </div>
    </div>
  </div>
);
