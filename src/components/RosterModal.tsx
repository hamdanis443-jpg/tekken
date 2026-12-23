import React, { useState } from 'react';
import { ArrowLeft, Swords } from 'lucide-react';
import { ARENA_META, getFighterProfile, ROSTER_PROFILES } from '../game/data';
import type { ArenaId, FighterId } from '../game/types';

interface RosterModalProps {
  initialP1: FighterId;
  initialP2: FighterId;
  initialArena: ArenaId;
  onPreviewChange: (p1: FighterId, p2: FighterId, arena: ArenaId) => void;
  onClose: () => void;
  onStartFight: (p1: FighterId, p2: FighterId, arena: ArenaId) => void;
}

const ARENA_IDS: ArenaId[] = ['rooftop', 'ridge', 'penthouse'];

export const RosterModal: React.FC<RosterModalProps> = ({
  initialP1,
  initialP2,
  initialArena,
  onPreviewChange,
  onClose,
  onStartFight,
}) => {
  const [p1, setP1] = useState<FighterId>(initialP1);
  const [p2, setP2] = useState<FighterId>(initialP2);
  const [arena, setArena] = useState<ArenaId>(initialArena);
  const [activeSlot, setActiveSlot] = useState<'p1' | 'p2'>('p1');

  const p1Prof = getFighterProfile(p1);
  const p2Prof = getFighterProfile(p2);

  const pickFighter = (id: FighterId) => {
    if (activeSlot === 'p1') {
      const nextP2 = id === p2 ? (ROSTER_PROFILES.find((f) => f.id !== id)?.id ?? 'rook') : p2;
      setP1(id);
      setP2(nextP2);
      onPreviewChange(id, nextP2, arena);
    } else {
      setP2(id);
      onPreviewChange(p1, id, arena);
    }
  };

  const pickArena = (id: ArenaId) => {
    setArena(id);
    onPreviewChange(p1, p2, id);
  };

  const statPct = (val: number) => Math.max(25, Math.min(100, Math.round(((val - 0.85) / 0.35) * 100)));

  return (
    <div className="pointer-events-none fixed inset-0 z-30 flex flex-col justify-between bg-gradient-to-b from-[#050810]/74 via-transparent to-[#050810]/90 px-3 py-3 sm:px-6 sm:py-4 [@media(max-height:460px)]:px-3 [@media(max-height:460px)]:py-2">
      {/* Header Row */}
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-baseline gap-3">
          <h2 className="font-display text-2xl font-extrabold italic uppercase tracking-[0.1em] text-white hud-text-shadow sm:text-4xl [@media(max-height:460px)]:text-xl">
            Character Select
          </h2>
          <span className="hidden text-xs font-medium text-slate-300/85 sm:inline [@media(max-height:460px)]:hidden">
            Iron Crown Roster · 3 Arenas
          </span>
        </div>

        <button
          type="button"
          aria-label="Close character select"
          onClick={onClose}
          className="pointer-events-auto flex items-center gap-1.5 border border-white/15 bg-[#080c15]/90 px-3 py-1.5 text-xs font-semibold text-slate-200 transition hover:border-amber-400 hover:text-amber-300 whitespace-nowrap"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back
        </button>
      </div>

      {/* Flank Fighter Panels leaving the live 3D arena completely unobstructed */}
      <div className="my-auto flex items-center justify-between gap-2">
        {/* P1 Panel */}
        <button
          type="button"
          onClick={() => setActiveSlot('p1')}
          aria-label={`Select Player 1 slot (${p1Prof.name})`}
          className={`pointer-events-auto ic-panel ic-chamfer-sm relative w-44 p-3 text-left transition sm:w-64 sm:p-4 [@media(max-height:460px)]:w-40 [@media(max-height:460px)]:p-2 ${
            activeSlot === 'p1'
              ? 'border-amber-400/80 opacity-100'
              : 'border-white/12 opacity-80 hover:opacity-100'
          }`}
        >
          <div className="flex items-center justify-between gap-2 text-[11px] font-semibold">
            <span className="text-amber-300">Player 1</span>
            {activeSlot === 'p1' && <span className="text-slate-300">Selecting</span>}
          </div>
          <div className="mt-1 font-display text-2xl font-extrabold italic uppercase leading-none text-white sm:text-4xl [@media(max-height:460px)]:text-xl">
            {p1Prof.name}
          </div>
          <div className="mt-0.5 truncate text-[11px] text-slate-300">
            {p1Prof.style}
          </div>

          <div className="mt-2.5 space-y-1.5 text-[10px] [@media(max-height:460px)]:mt-1.5 [@media(max-height:460px)]:space-y-1">
            <div className="flex items-center gap-2">
              <span className="w-10 font-medium text-slate-400">Speed</span>
              <div className="h-1.5 flex-1 bg-white/10">
                <div
                  className="h-full bg-amber-400 transition-[width] duration-200"
                  style={{ width: `${statPct(p1Prof.speedMult)}%` }}
                />
              </div>
            </div>
            <div className="flex items-center gap-2">
              <span className="w-10 font-medium text-slate-400">Power</span>
              <div className="h-1.5 flex-1 bg-white/10">
                <div
                  className="h-full bg-orange-400 transition-[width] duration-200"
                  style={{ width: `${statPct(p1Prof.powerMult)}%` }}
                />
              </div>
            </div>
          </div>

          <div className="mt-2.5 hidden border-t border-white/10 pt-2 text-[11px] sm:block [@media(max-height:460px)]:hidden">
            <div className="flex justify-between gap-2">
              <span className="text-slate-400">Heat</span>
              <span className="truncate font-semibold text-cyan-300">{p1Prof.heatSmashName}</span>
            </div>
            <div className="mt-0.5 flex justify-between gap-2">
              <span className="text-slate-400">Rage</span>
              <span className="truncate font-semibold text-red-300">{p1Prof.rageArtName}</span>
            </div>
          </div>
        </button>

        {/* Minimal Center VS Anchor */}
        <div className="pointer-events-none hidden flex-col items-center justify-center md:flex [@media(max-height:460px)]:hidden">
          <Swords className="mb-1 h-4 w-4 text-amber-400/90" />
          <span className="font-display text-3xl font-extrabold italic tracking-[0.16em] text-white/90 hud-text-shadow">
            VS
          </span>
        </div>

        {/* CPU Opponent Panel */}
        <button
          type="button"
          onClick={() => setActiveSlot('p2')}
          aria-label={`Select CPU Opponent slot (${p2Prof.name})`}
          className={`pointer-events-auto ic-panel ic-chamfer-sm relative w-44 p-3 text-right transition sm:w-64 sm:p-4 [@media(max-height:460px)]:w-40 [@media(max-height:460px)]:p-2 ${
            activeSlot === 'p2'
              ? 'border-cyan-400/80 opacity-100'
              : 'border-white/12 opacity-80 hover:opacity-100'
          }`}
        >
          <div className="flex flex-row-reverse items-center justify-between gap-2 text-[11px] font-semibold">
            <span className="text-cyan-300">Opponent</span>
            {activeSlot === 'p2' && <span className="text-slate-300">Selecting</span>}
          </div>
          <div className="mt-1 font-display text-2xl font-extrabold italic uppercase leading-none text-white sm:text-4xl [@media(max-height:460px)]:text-xl">
            {p2Prof.name}
          </div>
          <div className="mt-0.5 truncate text-[11px] text-slate-300">
            {p2Prof.style}
          </div>

          <div className="mt-2.5 space-y-1.5 text-[10px] [@media(max-height:460px)]:mt-1.5 [@media(max-height:460px)]:space-y-1">
            <div className="flex flex-row-reverse items-center gap-2">
              <span className="w-10 font-medium text-slate-400">Speed</span>
              <div className="h-1.5 flex-1 bg-white/10">
                <div
                  className="ml-auto h-full bg-cyan-400 transition-[width] duration-200"
                  style={{ width: `${statPct(p2Prof.speedMult)}%` }}
                />
              </div>
            </div>
            <div className="flex flex-row-reverse items-center gap-2">
              <span className="w-10 font-medium text-slate-400">Power</span>
              <div className="h-1.5 flex-1 bg-white/10">
                <div
                  className="ml-auto h-full bg-sky-400 transition-[width] duration-200"
                  style={{ width: `${statPct(p2Prof.powerMult)}%` }}
                />
              </div>
            </div>
          </div>

          <div className="mt-2.5 hidden border-t border-white/10 pt-2 text-[11px] sm:block [@media(max-height:460px)]:hidden">
            <div className="flex flex-row-reverse justify-between gap-2">
              <span className="text-slate-400">Heat</span>
              <span className="truncate font-semibold text-cyan-300">{p2Prof.heatSmashName}</span>
            </div>
            <div className="mt-0.5 flex flex-row-reverse justify-between gap-2">
              <span className="text-slate-400">Rage</span>
              <span className="truncate font-semibold text-red-300">{p2Prof.rageArtName}</span>
            </div>
          </div>
        </button>
      </div>

      {/* Bottom Dock: Portraits + Stages + Fight Action */}
      <div className="pointer-events-auto flex flex-col gap-2">
        <div className="mx-auto grid w-full max-w-4xl grid-cols-4 gap-2 sm:gap-3">
          {ROSTER_PROFILES.map((fighter) => {
            const isP1 = fighter.id === p1;
            const isP2 = fighter.id === p2;
            const borderClass = isP1
              ? 'border-amber-400'
              : isP2
                ? 'border-cyan-400'
                : 'border-white/15 hover:border-white/45';

            return (
              <button
                key={fighter.id}
                type="button"
                onClick={() => pickFighter(fighter.id)}
                className={`group relative overflow-hidden border bg-[#080c15] text-left transition ${borderClass}`}
              >
                <div className="relative h-16 w-full overflow-hidden bg-slate-900 sm:h-24 [@media(max-height:460px)]:h-14">
                  <img
                    src={fighter.portrait}
                    alt={fighter.name}
                    referrerPolicy="no-referrer"
                    className="h-full w-full object-cover object-[50%_28%] transition-transform duration-300 group-hover:scale-105"
                  />
                  <div className="absolute inset-x-0 bottom-0 h-9 bg-gradient-to-t from-[#050810] via-[#050810]/65 to-transparent" />
                  {isP1 && (
                    <span className="absolute left-1.5 top-1 text-[10px] font-bold tracking-wider text-amber-300 hud-text-shadow">
                      P1
                    </span>
                  )}
                  {isP2 && (
                    <span className="absolute right-1.5 top-1 text-[10px] font-bold tracking-wider text-cyan-300 hud-text-shadow">
                      CPU
                    </span>
                  )}
                  <span className="absolute bottom-1 left-2 font-display text-base font-extrabold italic uppercase leading-none text-white hud-text-shadow sm:text-xl [@media(max-height:460px)]:text-sm">
                    {fighter.name}
                  </span>
                </div>
              </button>
            );
          })}
        </div>

        <div className="mx-auto flex w-full max-w-4xl flex-wrap items-center justify-between gap-2 border-t border-white/12 pt-2">
          <div className="grid flex-1 grid-cols-3 gap-1.5 sm:gap-2">
            {ARENA_IDS.map((id) => {
              const meta = ARENA_META[id];
              const selected = arena === id;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => pickArena(id)}
                  className={`border px-2.5 py-1.5 text-left transition sm:px-3 sm:py-2 ${
                    selected
                      ? 'bg-[#121a2b]/95'
                      : 'border-white/12 bg-[#080c15]/88 hover:border-white/35'
                  }`}
                  style={selected ? { borderColor: meta.accent } : undefined}
                >
                  <div
                    className="truncate font-display text-xs font-extrabold italic uppercase leading-tight sm:text-sm"
                    style={{ color: selected ? meta.accent : '#e2e8f0' }}
                  >
                    {meta.name}
                  </div>
                  <div className="hidden truncate text-[10px] text-slate-400 sm:block [@media(max-height:460px)]:hidden">
                    {meta.subtitle}
                  </div>
                </button>
              );
            })}
          </div>

          <button
            type="button"
            data-start="true"
            onClick={() => onStartFight(p1, p2, arena)}
            className="ic-chamfer-sm shrink-0 bg-amber-500 px-6 py-2 font-display text-lg font-extrabold italic uppercase tracking-[0.12em] text-slate-950 shadow-xl transition hover:bg-amber-400 sm:px-10 sm:py-2.5 sm:text-2xl whitespace-nowrap"
          >
            Fight Now
          </button>
        </div>
      </div>
    </div>
  );
};
