import React, { useState } from 'react';
import { BookOpen, Gamepad2, Pause, Volume2, VolumeX } from 'lucide-react';
import { getFighterProfile } from '../game/data';
import type { HudState, QualityLevel } from '../game/types';
import { MoveListDrawer } from './MoveListDrawer';

interface FightHUDProps {
  hud: HudState;
  muted: boolean;
  quality: QualityLevel;
  showTouch: boolean;
  onToggleMute: () => void;
  onToggleQuality: () => void;
  onToggleTouch: () => void;
  onPause: () => void;
}

export const FightHUD: React.FC<FightHUDProps> = ({
  hud,
  muted,
  quality,
  showTouch,
  onToggleMute,
  onToggleQuality,
  onToggleTouch,
  onPause,
}) => {
  const [movesOpen, setMovesOpen] = useState(false);

  const p1Prof = getFighterProfile(hud.p1Id);
  const p2Prof = getFighterProfile(hud.p2Id);

  const p1Pct = Math.max(0, Math.min(100, (hud.p1Hp / hud.p1MaxHp) * 100));
  const p1RecPct = Math.max(p1Pct, Math.min(100, ((hud.p1Hp + hud.p1RecoverableHp) / hud.p1MaxHp) * 100));
  const p1TrailPct = Math.max(p1RecPct, Math.min(100, (hud.p1TrailHp / hud.p1MaxHp) * 100));

  const p2Pct = Math.max(0, Math.min(100, (hud.p2Hp / hud.p2MaxHp) * 100));
  const p2RecPct = Math.max(p2Pct, Math.min(100, ((hud.p2Hp + hud.p2RecoverableHp) / hud.p2MaxHp) * 100));
  const p2TrailPct = Math.max(p2RecPct, Math.min(100, (hud.p2TrailHp / hud.p2MaxHp) * 100));

  const p1HeatPct = Math.max(0, Math.min(100, hud.p1Heat));
  const p2HeatPct = Math.max(0, Math.min(100, hud.p2Heat));

  return (
    <div className="pointer-events-none fixed inset-0 z-10 flex flex-col justify-between">
      {/* Subtle fiery Rage vignette */}
      {hud.p1InRage && (
        <div
          aria-hidden="true"
          className="fixed inset-0"
          style={{
            boxShadow: 'inset 0 0 110px 16px rgba(220, 38, 38, 0.28)',
          }}
        />
      )}

      {/* Wall-Splat Edge Flash */}
      {hud.wallLockFlash && (
        <div
          aria-hidden="true"
          className={`fixed inset-y-0 w-2.5 sm:w-3.5 ${
            hud.wallLockFlash === 'left'
              ? 'left-0 bg-gradient-to-r from-amber-400/80 to-transparent'
              : 'right-0 bg-gradient-to-l from-cyan-400/80 to-transparent'
          }`}
        />
      )}

      {/* Broadcast Obsidian Top Bar */}
      <div className="flex w-full items-start justify-between gap-2 px-3 pt-2.5 sm:gap-4 sm:px-6 sm:pt-3.5">
        {/* Player 1 Gauge */}
        <div className="flex min-w-0 flex-1 items-start gap-2 sm:gap-3">
          <div
            className={`relative h-12 w-12 shrink-0 overflow-hidden border bg-[#080c15] sm:h-15 sm:w-15 ${
              hud.p1InRage
                ? 'border-red-400/90'
                : hud.p1HeatActive
                  ? 'border-cyan-300/90'
                  : 'border-white/20'
            }`}
          >
            <img
              src={p1Prof.portrait}
              alt={p1Prof.name}
              referrerPolicy="no-referrer"
              className="h-full w-full object-cover object-[50%_24%]"
            />
            {hud.p1InRage && (
              <div className="absolute inset-x-0 bottom-0 bg-red-600/95 text-center font-display text-[10px] font-bold tracking-wider text-white">
                Rage
              </div>
            )}
          </div>

          <div className="flex min-w-0 flex-1 flex-col pt-0.5">
            <div className="flex items-baseline justify-between gap-2">
              <div className="flex min-w-0 items-center gap-2">
                <span className="truncate font-display text-lg font-extrabold italic uppercase leading-none tracking-wide text-white hud-text-shadow sm:text-2xl">
                  {p1Prof.name}
                </span>
                <div className="flex items-center gap-1.5" aria-label={`${p1Prof.name} rounds won: ${hud.p1Rounds}`}>
                  {[0, 1].map((idx) => (
                    <span
                      key={idx}
                      className={`h-2.5 w-2.5 rotate-45 border ${
                        idx < hud.p1Rounds
                          ? 'border-amber-200 bg-amber-400'
                          : 'border-white/30 bg-[#080c15]/80'
                      }`}
                    />
                  ))}
                </div>
              </div>
              <span
                data-testid="p1-hp"
                className="font-mono text-xs font-semibold text-slate-200 tabular-nums hud-text-shadow sm:text-sm"
              >
                {hud.p1Hp}
              </span>
            </div>

            <div
              className={`relative mt-1 h-3.5 w-full overflow-hidden border bg-[#070b14]/92 sm:h-4.5 ${
                hud.p1InRage ? 'border-red-400/80' : 'border-white/20'
              }`}
              style={{ transform: 'skewX(-14deg)' }}
            >
              <div
                className="absolute inset-y-0 left-0 bg-red-900/90 transition-[width] duration-150"
                style={{ width: `${p1TrailPct}%` }}
              />
              <div
                className="absolute inset-y-0 left-0 bg-slate-100/85 transition-[width] duration-100"
                style={{ width: `${p1RecPct}%` }}
              />
              <div
                className={`absolute inset-y-0 left-0 transition-[width] duration-75 ${
                  hud.p1InRage
                    ? 'bg-gradient-to-r from-red-700 via-red-500 to-orange-400'
                    : 'bg-gradient-to-r from-amber-600 via-amber-400 to-yellow-200'
                }`}
                style={{ width: `${p1Pct}%` }}
              />
              <div className="absolute inset-x-0 top-0 h-[28%] bg-white/22" />
            </div>

            <div className="mt-1 flex items-center gap-2">
              <div
                className="relative h-1.5 flex-1 overflow-hidden border border-white/15 bg-[#060910]/90"
                style={{ transform: 'skewX(-14deg)' }}
              >
                <div
                  className={`absolute inset-y-0 left-0 transition-[width] duration-75 ${
                    hud.p1HeatActive
                      ? 'bg-gradient-to-r from-cyan-400 via-sky-200 to-white'
                      : hud.p1HeatUsed
                        ? 'bg-slate-600'
                        : 'bg-cyan-500/80'
                  }`}
                  style={{ width: `${p1HeatPct}%` }}
                />
              </div>
              <span
                className={`text-[10px] font-semibold tracking-[0.1em] hud-text-shadow ${
                  hud.p1HeatActive
                    ? 'text-cyan-200'
                    : hud.p1HeatUsed
                      ? 'text-slate-500'
                      : 'text-cyan-400'
                }`}
              >
                {hud.p1HeatActive ? 'Heat On' : hud.p1HeatUsed ? 'Used' : 'Heat'}
              </span>
            </div>
          </div>
        </div>

        {/* Center Timer Plate */}
        <div className="flex shrink-0 flex-col items-center px-1 sm:px-2.5">
          <div className="ic-panel ic-chamfer-sm flex h-12 w-14 flex-col items-center justify-center sm:h-15 sm:w-19">
            <span
              data-testid="round-timer"
              className={`font-display text-3xl font-extrabold italic leading-none tabular-nums sm:text-5xl ${
                hud.roundTimer <= 15 ? 'text-red-400' : 'text-white'
              }`}
            >
              {String(hud.roundTimer).padStart(2, '0')}
            </span>
          </div>
          <div className="mt-1 flex items-center gap-1.5 text-[10px] font-semibold tracking-[0.18em] text-amber-300 hud-text-shadow">
            <span>R{hud.roundNumber}</span>
            {hud.targetLocked && (
              <>
                <span aria-hidden="true" className="text-white/35">·</span>
                <span className="text-cyan-300">Close</span>
              </>
            )}
          </div>
        </div>

        {/* Player 2 Gauge */}
        <div className="flex min-w-0 flex-1 flex-row-reverse items-start gap-2 sm:gap-3">
          <div
            className={`relative h-12 w-12 shrink-0 overflow-hidden border bg-[#080c15] sm:h-15 sm:w-15 ${
              hud.p2InRage
                ? 'border-red-400/90'
                : hud.p2HeatActive
                  ? 'border-cyan-300/90'
                  : 'border-white/20'
            }`}
          >
            <img
              src={p2Prof.portrait}
              alt={p2Prof.name}
              referrerPolicy="no-referrer"
              className="h-full w-full object-cover object-[50%_24%]"
            />
            {hud.p2InRage && (
              <div className="absolute inset-x-0 bottom-0 bg-red-600/95 text-center font-display text-[10px] font-bold tracking-wider text-white">
                Rage
              </div>
            )}
          </div>

          <div className="flex min-w-0 flex-1 flex-col pt-0.5">
            <div className="flex flex-row-reverse items-baseline justify-between gap-2">
              <div className="flex min-w-0 flex-row-reverse items-center gap-2">
                <span className="truncate font-display text-lg font-extrabold italic uppercase leading-none tracking-wide text-white hud-text-shadow sm:text-2xl">
                  {p2Prof.name}
                </span>
                <div className="flex items-center gap-1.5" aria-label={`${p2Prof.name} rounds won: ${hud.p2Rounds}`}>
                  {[0, 1].map((idx) => (
                    <span
                      key={idx}
                      className={`h-2.5 w-2.5 rotate-45 border ${
                        idx < hud.p2Rounds
                          ? 'border-cyan-100 bg-cyan-400'
                          : 'border-white/30 bg-[#080c15]/80'
                      }`}
                    />
                  ))}
                </div>
              </div>
              <span
                data-testid="p2-hp"
                className="font-mono text-xs font-semibold text-slate-200 tabular-nums hud-text-shadow sm:text-sm"
              >
                {hud.p2Hp}
              </span>
            </div>

            <div
              className={`relative mt-1 h-3.5 w-full overflow-hidden border bg-[#070b14]/92 sm:h-4.5 ${
                hud.p2InRage ? 'border-red-400/80' : 'border-white/20'
              }`}
              style={{ transform: 'skewX(14deg)' }}
            >
              <div
                className="absolute inset-y-0 right-0 bg-red-900/90 transition-[width] duration-150"
                style={{ width: `${p2TrailPct}%` }}
              />
              <div
                className="absolute inset-y-0 right-0 bg-slate-100/85 transition-[width] duration-100"
                style={{ width: `${p2RecPct}%` }}
              />
              <div
                className={`absolute inset-y-0 right-0 transition-[width] duration-75 ${
                  hud.p2InRage
                    ? 'bg-gradient-to-l from-red-700 via-red-500 to-orange-400'
                    : 'bg-gradient-to-l from-sky-600 via-cyan-400 to-teal-200'
                }`}
                style={{ width: `${p2Pct}%` }}
              />
              <div className="absolute inset-x-0 top-0 h-[28%] bg-white/22" />
            </div>

            <div className="mt-1 flex flex-row-reverse items-center gap-2">
              <div
                className="relative h-1.5 flex-1 overflow-hidden border border-white/15 bg-[#060910]/90"
                style={{ transform: 'skewX(14deg)' }}
              >
                <div
                  className={`absolute inset-y-0 right-0 transition-[width] duration-75 ${
                    hud.p2HeatActive
                      ? 'bg-gradient-to-l from-cyan-400 via-sky-200 to-white'
                      : hud.p2HeatUsed
                        ? 'bg-slate-600'
                        : 'bg-cyan-500/80'
                  }`}
                  style={{ width: `${p2HeatPct}%` }}
                />
              </div>
              <span
                className={`text-[10px] font-semibold tracking-[0.1em] hud-text-shadow ${
                  hud.p2HeatActive
                    ? 'text-cyan-200'
                    : hud.p2HeatUsed
                      ? 'text-slate-500'
                      : 'text-cyan-400'
                }`}
              >
                {hud.p2HeatActive ? 'Heat On' : hud.p2HeatUsed ? 'Used' : 'Heat'}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Compact Utility Bar */}
      <div className="pointer-events-auto fixed right-3 top-[86px] flex items-center gap-1 sm:right-6 sm:top-[96px]">
        <button
          type="button"
          tabIndex={-1}
          onClick={(e) => {
            e.currentTarget.blur();
            setMovesOpen(true);
          }}
          aria-label="Open move list"
          className="flex h-8 items-center gap-1.5 border border-white/15 bg-[#080c15]/88 px-2.5 text-[11px] font-semibold text-slate-200 transition hover:border-amber-400 hover:text-amber-300 whitespace-nowrap"
        >
          <BookOpen className="h-3.5 w-3.5" />
          <span className="hidden sm:inline">Moves</span>
        </button>
        <button
          type="button"
          tabIndex={-1}
          onClick={(e) => {
            e.currentTarget.blur();
            onToggleQuality();
          }}
          aria-label={`Switch graphics quality (current: ${quality})`}
          className="flex h-8 items-center border border-white/15 bg-[#080c15]/88 px-2 text-[11px] font-semibold text-slate-200 transition hover:border-amber-400 hover:text-amber-300 whitespace-nowrap"
        >
          {quality === 'high' ? 'HQ' : 'LQ'}
        </button>
        <button
          type="button"
          tabIndex={-1}
          onClick={(e) => {
            e.currentTarget.blur();
            onToggleTouch();
          }}
          aria-label="Toggle touch controls"
          className={`flex h-8 w-8 items-center justify-center border bg-[#080c15]/88 transition ${
            showTouch
              ? 'border-cyan-400/80 text-cyan-300'
              : 'border-white/15 text-slate-300 hover:border-amber-400'
          }`}
        >
          <Gamepad2 className="h-4 w-4" />
        </button>
        <button
          type="button"
          tabIndex={-1}
          onClick={(e) => {
            e.currentTarget.blur();
            onToggleMute();
          }}
          aria-label={muted ? 'Unmute audio' : 'Mute audio'}
          className="flex h-8 w-8 items-center justify-center border border-white/15 bg-[#080c15]/88 text-slate-200 transition hover:border-amber-400 hover:text-amber-300"
        >
          {muted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
        </button>
        <button
          type="button"
          tabIndex={-1}
          onClick={(e) => {
            e.currentTarget.blur();
            onPause();
          }}
          aria-label="Pause match"
          className="flex h-8 w-8 items-center justify-center border border-white/15 bg-[#080c15]/88 text-slate-200 transition hover:border-amber-400 hover:text-amber-300"
        >
          <Pause className="h-4 w-4" />
        </button>
      </div>

      {/* Combo Counter */}
      {hud.playerCombo >= 2 && (
        <div
          key={`${hud.playerCombo}-${hud.playerComboDamage}`}
          className="animate-hit-pop fixed left-4 top-28 flex flex-col items-start sm:left-7 sm:top-32"
        >
          <div className="flex items-baseline gap-1.5">
            <span className="font-display text-5xl font-extrabold italic leading-none text-amber-400 tabular-nums hud-text-shadow sm:text-6xl">
              {hud.playerCombo}
            </span>
            <span className="font-display text-xl font-bold italic uppercase text-white hud-text-shadow sm:text-2xl">
              Hits
            </span>
          </div>
          <span className="font-mono text-xs font-semibold text-cyan-300 tabular-nums hud-text-shadow sm:text-sm">
            {hud.playerComboDamage} dmg
          </span>
          {hud.playerComboName && (
            <span className="font-display text-sm font-bold italic tracking-[0.14em] text-amber-200 hud-text-shadow">
              {hud.playerComboName}
            </span>
          )}
        </div>
      )}

      {/* Callout Banner */}
      {hud.calloutText && !hud.phaseBanner && (
        <div className="pointer-events-none fixed inset-x-0 top-24 flex justify-center sm:top-28">
          <div
            key={hud.calloutText}
            className="animate-ko-stamp font-display text-3xl font-extrabold italic uppercase tracking-[0.12em] hud-text-shadow sm:text-5xl"
            style={{
              color: hud.calloutText.includes('RAGE')
                ? '#f87171'
                : hud.calloutText.includes('HEAT')
                  ? '#38bdf8'
                  : '#fbbf24',
            }}
          >
            {hud.calloutText}
          </div>
        </div>
      )}

      {/* Enemy Heavy Telegraph */}
      {hud.p2Telegraphing && (
        <div className="ic-panel fixed right-6 top-28 px-3 py-1.5 text-xs font-semibold text-amber-300 sm:right-8 sm:top-32">
          Incoming Heavy · Sidestep
        </div>
      )}

      {/* Arm / Leg Lock Timing Break Bar */}
      {hud.lockBreakPrompt && (
        <div className="pointer-events-none fixed inset-x-0 bottom-20 flex justify-center sm:bottom-24">
          <div className="ic-panel ic-chamfer-sm w-64 px-4 py-2.5 text-center sm:w-72">
            <div className="font-display text-2xl font-extrabold italic uppercase tracking-wider text-rose-300">
              {hud.lockBreakPrompt.label}
            </div>
            <div className="mt-0.5 text-xs font-semibold text-amber-200">
              {hud.lockBreakPrompt.keyHint}
            </div>
            <div className="mt-2 h-1.5 w-full overflow-hidden bg-white/10">
              <div
                className="h-full bg-gradient-to-r from-rose-500 via-amber-400 to-cyan-300 transition-[width] duration-75"
                style={{ width: `${Math.round(hud.lockBreakPrompt.progress * 100)}%` }}
              />
            </div>
          </div>
        </div>
      )}

      {/* Center Round / Fight / KO Stamp */}
      {hud.phaseBanner && (
        <div className="pointer-events-none fixed inset-0 flex items-center justify-center">
          <div
            key={hud.phaseBanner}
            className="animate-ko-stamp font-display text-4xl font-extrabold italic uppercase tracking-[0.08em] hud-text-shadow sm:text-6xl md:text-8xl [@media(max-height:460px)]:text-4xl [@media(max-height:460px)]:-translate-y-4"
            style={{ color: hud.phaseAccent ?? '#ffffff' }}
          >
            {hud.phaseBanner}
          </div>
        </div>
      )}

      {/* Clean Minimal Desktop Key Bar */}
      {!showTouch && (
        <div className="flex items-center justify-center pb-2.5">
          <div className="flex flex-wrap items-center justify-center gap-x-3 gap-y-1 border border-white/10 bg-[#060a12]/80 px-4 py-1 text-[11px] font-medium text-slate-300">
            <span>WASD Move</span>
            <span aria-hidden="true" className="text-white/20">·</span>
            <span>Q/E Step</span>
            <span aria-hidden="true" className="text-white/20">·</span>
            <span className="text-amber-300">U LP</span>
            <span aria-hidden="true" className="text-white/20">·</span>
            <span className="text-amber-200">I RP</span>
            <span aria-hidden="true" className="text-white/20">·</span>
            <span className="text-cyan-300">J LK</span>
            <span aria-hidden="true" className="text-white/20">·</span>
            <span className="text-cyan-200">K RK</span>
            <span aria-hidden="true" className="text-white/20">·</span>
            <span className="text-rose-300">Y Throw</span>
            <span aria-hidden="true" className="text-white/20">·</span>
            <span className="text-orange-200">F Arm · G Leg</span>
            <span aria-hidden="true" className="text-white/20">·</span>
            <span className="text-sky-300">O Heat</span>
            <span aria-hidden="true" className="text-white/20">·</span>
            <span className="text-red-400">Space Rage</span>
          </div>
        </div>
      )}

      {movesOpen && <MoveListDrawer onClose={() => setMovesOpen(false)} />}
    </div>
  );
};
