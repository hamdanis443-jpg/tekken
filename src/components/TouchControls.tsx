import React, { useState } from 'react';
import type { TouchHoldKey, TouchTapKey } from '../game/FightingStage';

interface TouchControlsProps {
  heatAvailable: boolean;
  heatActive: boolean;
  rageReady: boolean;
  onHold: (key: TouchHoldKey, active: boolean) => void;
  onTap: (key: TouchTapKey) => void;
}

export const TouchControls: React.FC<TouchControlsProps> = ({
  heatAvailable,
  heatActive,
  rageReady,
  onHold,
  onTap,
}) => {
  const [activeKeys, setActiveKeys] = useState<Record<string, boolean>>({});
  const setKey = (name: string, down: boolean) =>
    setActiveKeys((prev) => (prev[name] === down ? prev : { ...prev, [name]: down }));

  const holdBind = (key: TouchHoldKey) => ({
    onPointerDown: (e: React.PointerEvent) => {
      e.preventDefault();
      (e.currentTarget as HTMLElement).setPointerCapture?.(e.pointerId);
      setKey(key, true);
      onHold(key, true);
    },
    onPointerUp: (e: React.PointerEvent) => {
      e.preventDefault();
      setKey(key, false);
      onHold(key, false);
    },
    onPointerCancel: () => {
      setKey(key, false);
      onHold(key, false);
    },
  });

  const tapBind = (key: TouchTapKey) => ({
    onPointerDown: (e: React.PointerEvent) => {
      e.preventDefault();
      setKey(key, true);
      onTap(key);
    },
    onPointerUp: () => setKey(key, false),
    onPointerCancel: () => setKey(key, false),
  });

  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-0 z-20 flex items-end justify-between px-3 pb-3 sm:px-6 sm:pb-4">
      {/* Left Thumb Pad: Movement, Crouch, Jump, Sidestep */}
      <div className="pointer-events-auto flex flex-col items-start gap-1.5">
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            tabIndex={-1}
            aria-label="Jump"
            data-active={activeKeys.jump ? 'true' : 'false'}
            className="touch-btn ic-chamfer-sm flex h-11 min-w-[56px] items-center justify-center border border-white/20 bg-[#080c15]/82 px-2.5 text-[11px] font-semibold uppercase tracking-[0.1em] text-slate-100 whitespace-nowrap"
            {...tapBind('jump')}
          >
            Jump
          </button>
          <button
            type="button"
            tabIndex={-1}
            aria-label="Sidestep"
            data-active={activeKeys.sidestep ? 'true' : 'false'}
            className="touch-btn ic-chamfer-sm flex h-11 min-w-[56px] items-center justify-center border border-cyan-400/45 bg-[#080c15]/82 px-2.5 text-[11px] font-semibold uppercase tracking-[0.1em] text-cyan-200 whitespace-nowrap"
            {...tapBind('sidestep')}
          >
            Step
          </button>
        </div>
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            tabIndex={-1}
            aria-label="Move Left"
            data-active={activeKeys.left ? 'true' : 'false'}
            className="touch-btn flex h-13 w-14 items-center justify-center border border-white/22 bg-[#080c15]/85 text-lg font-bold text-white"
            {...holdBind('left')}
          >
            ◀
          </button>
          <button
            type="button"
            tabIndex={-1}
            aria-label="Crouch"
            data-active={activeKeys.down ? 'true' : 'false'}
            className="touch-btn flex h-13 w-12 items-center justify-center border border-white/18 bg-[#080c15]/80 text-sm font-bold text-slate-200"
            {...holdBind('down')}
          >
            ▼
          </button>
          <button
            type="button"
            tabIndex={-1}
            aria-label="Move Right"
            data-active={activeKeys.right ? 'true' : 'false'}
            className="touch-btn flex h-13 w-14 items-center justify-center border border-white/22 bg-[#080c15]/85 text-lg font-bold text-white"
            {...holdBind('right')}
          >
            ▶
          </button>
        </div>
      </div>

      {/* Right Thumb Cluster: 4-Limb Combat + Grapples + Heat + Rage */}
      <div className="pointer-events-auto flex flex-col items-end gap-1.5">
        <div className="flex flex-wrap items-center justify-end gap-1.5">
          {rageReady && (
            <button
              type="button"
              tabIndex={-1}
              aria-label="Rage Art"
              data-active={activeKeys.rage ? 'true' : 'false'}
              className="touch-btn ic-chamfer-sm flex h-11 items-center justify-center border border-red-300/90 bg-red-600/90 px-3.5 font-display text-lg font-extrabold italic uppercase tracking-wider text-white whitespace-nowrap"
              {...tapBind('rage')}
            >
              Rage
            </button>
          )}
          <button
            type="button"
            tabIndex={-1}
            aria-label="Arm Lock"
            data-active={activeKeys.armLock ? 'true' : 'false'}
            className="touch-btn ic-chamfer-sm flex h-11 items-center justify-center border border-rose-300/55 bg-[#200d15]/88 px-2.5 font-display text-sm font-extrabold italic uppercase tracking-wider text-rose-200 whitespace-nowrap"
            {...tapBind('armLock')}
          >
            Arm
          </button>
          <button
            type="button"
            tabIndex={-1}
            aria-label="Leg Lock"
            data-active={activeKeys.legLock ? 'true' : 'false'}
            className="touch-btn ic-chamfer-sm flex h-11 items-center justify-center border border-orange-300/55 bg-[#201209]/88 px-2.5 font-display text-sm font-extrabold italic uppercase tracking-wider text-orange-200 whitespace-nowrap"
            {...tapBind('legLock')}
          >
            Leg
          </button>
          <button
            type="button"
            tabIndex={-1}
            aria-label="Throw"
            data-active={activeKeys.throw ? 'true' : 'false'}
            className="touch-btn ic-chamfer-sm flex h-11 items-center justify-center border border-rose-400/60 bg-[#200d15]/88 px-3 font-display text-sm font-extrabold italic uppercase tracking-wider text-rose-100 whitespace-nowrap"
            {...tapBind('throw')}
          >
            Throw
          </button>
          <button
            type="button"
            tabIndex={-1}
            aria-label={heatActive ? 'Heat Smash' : 'Heat Burst'}
            disabled={!heatAvailable && !heatActive}
            data-active={activeKeys.heat ? 'true' : 'false'}
            className={`touch-btn ic-chamfer-sm flex h-11 items-center justify-center border px-3 font-display text-sm font-extrabold italic uppercase tracking-wider whitespace-nowrap ${
              heatActive
                ? 'border-white bg-cyan-400 text-slate-950'
                : heatAvailable
                  ? 'border-cyan-400/65 bg-[#091e2b]/90 text-cyan-200'
                  : 'border-white/10 bg-[#080c15]/55 text-slate-500 opacity-55'
            }`}
            {...tapBind('heat')}
          >
            {heatActive ? 'Smash' : 'Heat'}
          </button>
        </div>

        <div className="grid grid-cols-2 gap-1.5">
          <button
            type="button"
            tabIndex={-1}
            aria-label="Left Punch"
            data-active={activeKeys.lp ? 'true' : 'false'}
            className="touch-btn ic-chamfer-sm flex h-12 w-17 items-center justify-center border border-amber-400/65 bg-[#201609]/88 font-display text-lg font-extrabold text-amber-300 whitespace-nowrap"
            {...tapBind('lp')}
          >
            1 · LP
          </button>
          <button
            type="button"
            tabIndex={-1}
            aria-label="Right Punch"
            data-active={activeKeys.rp ? 'true' : 'false'}
            className="touch-btn ic-chamfer-sm flex h-12 w-17 items-center justify-center border border-amber-300/70 bg-[#201609]/88 font-display text-lg font-extrabold text-amber-200 whitespace-nowrap"
            {...tapBind('rp')}
          >
            2 · RP
          </button>
          <button
            type="button"
            tabIndex={-1}
            aria-label="Left Kick"
            data-active={activeKeys.lk ? 'true' : 'false'}
            className="touch-btn ic-chamfer-sm flex h-12 w-17 items-center justify-center border border-cyan-400/60 bg-[#081c26]/88 font-display text-lg font-extrabold text-cyan-300 whitespace-nowrap"
            {...tapBind('lk')}
          >
            3 · LK
          </button>
          <button
            type="button"
            tabIndex={-1}
            aria-label="Right Kick"
            data-active={activeKeys.rk ? 'true' : 'false'}
            className="touch-btn ic-chamfer-sm flex h-12 w-17 items-center justify-center border border-cyan-300/65 bg-[#081c26]/88 font-display text-lg font-extrabold text-cyan-200 whitespace-nowrap"
            {...tapBind('rk')}
          >
            4 · RK
          </button>
        </div>
      </div>
    </div>
  );
};
