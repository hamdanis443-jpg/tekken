import React from 'react';
import { ChevronRight, RotateCcw } from 'lucide-react';
import { ARENA_META, getFighterProfile, TEKKEN_COMBOS } from '../game/data';
import type { MatchSnapshot, QualityLevel } from '../game/types';

interface PauseModalProps {
  quality: QualityLevel;
  onResume: () => void;
  onRestart: () => void;
  onToggleQuality: () => void;
  onTitle: () => void;
}

export const PauseModal: React.FC<PauseModalProps> = ({
  quality,
  onResume,
  onRestart,
  onToggleQuality,
  onTitle,
}) => (
  <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/72 p-4">
    <div className="ic-panel ic-chamfer flex max-h-[90vh] w-full max-w-lg flex-col overflow-hidden p-5 sm:p-6">
      <div className="flex items-baseline justify-between gap-3">
        <h2 className="font-display text-4xl font-extrabold italic uppercase leading-none tracking-[0.06em] text-white">
          Paused
        </h2>
        <span className="text-xs font-medium text-slate-400 whitespace-nowrap">
          Esc or P to resume
        </span>
      </div>

      {/* Scrollable Controls & Move Reference */}
      <div className="mt-4 flex-1 overflow-y-auto pr-1">
        <div className="border-t border-white/10 pt-3 text-xs leading-relaxed text-slate-300">
          <div className="mb-1.5 text-[11px] font-semibold uppercase tracking-[0.14em] text-cyan-300">
            Controls
          </div>
          <div className="flex flex-wrap gap-x-2.5 gap-y-1">
            <span>WASD Move / Jump</span>
            <span aria-hidden="true" className="text-white/25">·</span>
            <span>Q/E/Shift Sidestep</span>
            <span aria-hidden="true" className="text-white/25">·</span>
            <span className="text-amber-300">U/I Punches</span>
            <span aria-hidden="true" className="text-white/25">·</span>
            <span className="text-cyan-300">J/K Kicks</span>
            <span aria-hidden="true" className="text-white/25">·</span>
            <span className="text-rose-300">Y Throw</span>
            <span aria-hidden="true" className="text-white/25">·</span>
            <span className="text-orange-200">F/G Locks</span>
            <span aria-hidden="true" className="text-white/25">·</span>
            <span className="text-sky-300">O Heat</span>
            <span aria-hidden="true" className="text-white/25">·</span>
            <span className="text-red-400">Space Rage</span>
          </div>
        </div>

        <div className="mt-3.5 border-y border-white/10 py-3">
          <div className="mb-2 text-[11px] font-semibold uppercase tracking-[0.14em] text-amber-400">
            Strings &amp; Techniques
          </div>
          <div className="divide-y divide-white/8 text-xs">
            {TEKKEN_COMBOS.map((combo) => (
              <div key={combo.id} className="flex items-baseline justify-between gap-3 py-1.5">
                <div className="min-w-0">
                  <span className="font-semibold text-white">{combo.name}</span>
                  <span className="ml-2 text-slate-400">{combo.note}</span>
                </div>
                <span className="shrink-0 font-mono text-[11px] font-semibold text-amber-300 whitespace-nowrap">
                  {combo.labels.join(' → ')}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Graphics Quality */}
      <div className="mt-4 flex items-center justify-between gap-3 text-sm">
        <span className="text-xs font-medium uppercase tracking-[0.12em] text-slate-300">
          Graphics Quality
        </span>
        <button
          type="button"
          onClick={onToggleQuality}
          className="border border-white/15 bg-white/5 px-3 py-1.5 text-xs font-semibold text-amber-300 transition hover:border-amber-400 whitespace-nowrap shrink-0"
        >
          {quality === 'high' ? 'High · Shadows + Rain' : 'Low · 60 FPS Mobile'}
        </button>
      </div>

      <div className="mt-4 flex flex-col gap-2">
        <button
          type="button"
          onClick={onResume}
          className="ic-chamfer-sm w-full bg-amber-500 py-2.5 font-display text-xl font-extrabold italic uppercase tracking-[0.1em] text-slate-950 transition hover:bg-amber-400 whitespace-nowrap"
        >
          Resume Fight
        </button>
        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={onRestart}
            className="flex items-center justify-center gap-1.5 border border-white/15 bg-white/5 py-2 text-xs font-semibold uppercase tracking-wider text-slate-200 transition hover:border-white/40 hover:text-white whitespace-nowrap"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Restart
          </button>
          <button
            type="button"
            onClick={onTitle}
            className="border border-white/15 bg-white/5 py-2 text-xs font-semibold uppercase tracking-wider text-slate-200 transition hover:border-white/40 hover:text-white whitespace-nowrap"
          >
            Main Menu
          </button>
        </div>
      </div>
    </div>
  </div>
);

interface ResultModalProps {
  snapshot: MatchSnapshot;
  onRematch: () => void;
  onNextChapter?: () => void;
  onStoryClue?: () => void;
  onTitle: () => void;
}

export const ResultModal: React.FC<ResultModalProps> = ({
  snapshot,
  onRematch,
  onNextChapter,
  onStoryClue,
  onTitle,
}) => {
  const won = snapshot.winner === 'p1';
  const p1Prof = getFighterProfile(snapshot.p1Id);
  const p2Prof = getFighterProfile(snapshot.p2Id);
  const arenaMeta = ARENA_META[snapshot.arena];

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/76 p-4">
      <div className="ic-panel ic-chamfer w-full max-w-md p-6">
        <div className="text-[11px] font-semibold uppercase tracking-[0.18em] text-slate-400">
          {snapshot.mode === 'story'
            ? `Story Mode · Chapter ${snapshot.chapter}`
            : `Versus · ${arenaMeta.name}`}
        </div>
        <h2
          className={`mt-1 font-display text-6xl font-extrabold italic uppercase leading-none tracking-[0.04em] ${
            won ? 'text-amber-400' : 'text-red-400'
          }`}
        >
          {won ? 'Victory' : 'Defeat'}
        </h2>
        <p className="mt-2 text-sm text-slate-300">
          {won
            ? `${p1Prof.name} defeats ${p2Prof.name} on ${arenaMeta.name}.`
            : `${p2Prof.name} takes the match. Sidestep heavy windups and punish with Heat or Rage Art.`}
        </p>

        {/* Match Stats */}
        <div className="mt-4 grid grid-cols-3 gap-2 border-y border-white/10 py-3.5 text-center">
          <div>
            <div className="font-display text-3xl font-extrabold leading-none text-white tabular-nums">
              {snapshot.p1Rounds}–{snapshot.p2Rounds}
            </div>
            <div className="mt-1 text-[10px] font-semibold uppercase tracking-[0.14em] text-slate-400">
              Rounds
            </div>
          </div>
          <div>
            <div className="font-display text-3xl font-extrabold leading-none text-amber-300 tabular-nums">
              {snapshot.maxCombo}
            </div>
            <div className="mt-1 text-[10px] font-semibold uppercase tracking-[0.14em] text-slate-400">
              Max Combo
            </div>
          </div>
          <div>
            <div className="font-display text-3xl font-extrabold leading-none text-cyan-300 tabular-nums">
              {won ? `${snapshot.matchTime}s` : `${snapshot.p2HpRemaining}`}
            </div>
            <div className="mt-1 text-[10px] font-semibold uppercase tracking-[0.14em] text-slate-400">
              {won ? 'Time' : `${p2Prof.name} HP`}
            </div>
          </div>
        </div>

        {won && snapshot.mode === 'story' && snapshot.hasNextChapter && onNextChapter && (
          <button
            type="button"
            data-start="true"
            onClick={onNextChapter}
            className="ic-chamfer-sm mt-4 flex w-full items-center justify-center gap-1.5 bg-cyan-400 py-2.5 font-display text-xl font-extrabold italic uppercase tracking-[0.1em] text-slate-950 transition hover:bg-cyan-300 whitespace-nowrap"
          >
            Next Chapter
            <ChevronRight className="h-5 w-5" />
          </button>
        )}

        {won && snapshot.storyClueUnlocked && onStoryClue && (
          <button
            type="button"
            onClick={onStoryClue}
            className="mt-2.5 w-full border border-amber-400/50 bg-amber-500/10 py-2 text-xs font-semibold uppercase tracking-wider text-amber-200 transition hover:bg-amber-500/20 whitespace-nowrap"
          >
            Replay Story Scene
          </button>
        )}

        <div className="mt-3 flex flex-col gap-2">
          <button
            type="button"
            data-start={!snapshot.hasNextChapter || !won ? 'true' : undefined}
            onClick={onRematch}
            className="ic-chamfer-sm w-full bg-amber-500 py-2.5 font-display text-xl font-extrabold italic uppercase tracking-[0.1em] text-slate-950 transition hover:bg-amber-400 whitespace-nowrap"
          >
            {won ? 'Fight Again' : 'Try Again'}
          </button>
          <button
            type="button"
            onClick={onTitle}
            className="w-full border border-white/15 bg-white/5 py-2 text-xs font-semibold uppercase tracking-wider text-slate-200 transition hover:border-white/40 hover:text-white whitespace-nowrap"
          >
            Main Menu
          </button>
        </div>
      </div>
    </div>
  );
};
