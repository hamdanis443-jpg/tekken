import React, { useState } from 'react';
import { ChevronRight } from 'lucide-react';
import { getFighterProfile } from '../game/data';
import type { DialogueLine } from '../game/types';

interface StoryOverlayProps {
  title: string;
  lines: DialogueLine[];
  finishLabel: string;
  onFinish: () => void;
}

export const StoryOverlay: React.FC<StoryOverlayProps> = ({
  title,
  lines,
  finishLabel,
  onFinish,
}) => {
  const [index, setIndex] = useState(0);
  const safeIndex = Math.min(index, Math.max(0, lines.length - 1));
  const current = lines[safeIndex];
  const isLast = safeIndex >= lines.length - 1;
  const profile = getFighterProfile(current.speakerId);
  const accent = profile.accentHex;

  const handleNext = () => {
    if (isLast) onFinish();
    else setIndex((i) => i + 1);
  };

  return (
    <div className="fixed inset-0 z-30 flex flex-col justify-end bg-gradient-to-t from-[#050810]/94 via-[#050810]/42 to-transparent p-4 sm:p-8 [@media(max-height:460px)]:p-3">
      <div className="mx-auto w-full max-w-3xl">
        <div className="mb-2 flex items-center justify-between text-[11px] font-semibold uppercase tracking-[0.18em] text-amber-400">
          <span className="hud-text-shadow">{title}</span>
          <span className="font-mono tabular-nums text-slate-300 hud-text-shadow">
            {safeIndex + 1} / {lines.length}
          </span>
        </div>

        <div className="ic-panel ic-chamfer animate-fade-up flex flex-col gap-3.5 p-4 sm:flex-row sm:items-center sm:gap-5 sm:p-5">
          <div
            className="h-18 w-18 shrink-0 overflow-hidden border bg-[#060910] sm:h-24 sm:w-24"
            style={{ borderColor: `${accent}cc` }}
          >
            <img
              src={profile.portrait}
              alt={profile.name}
              referrerPolicy="no-referrer"
              className="h-full w-full object-cover object-[50%_24%]"
            />
          </div>

          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-baseline gap-2.5">
              <h3
                className="font-display text-2xl font-extrabold italic uppercase leading-none tracking-[0.06em]"
                style={{ color: accent }}
              >
                {current.speakerName}
              </h3>
              <span aria-hidden="true" className="text-white/25">·</span>
              <span className="text-[11px] font-semibold uppercase tracking-[0.14em] text-slate-400">
                {profile.title}
              </span>
            </div>
            <p className="mt-1.5 text-sm leading-relaxed text-slate-100 sm:text-base">
              “{current.text}”
            </p>
            {current.clue && (
              <p className="mt-2.5 border-t border-white/10 pt-2 text-xs font-medium text-amber-200">
                {current.clue}
              </p>
            )}
          </div>
        </div>

        <div className="mt-3 flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={onFinish}
            className="border border-white/15 bg-[#080c15]/80 px-4 py-2 text-xs font-semibold uppercase tracking-[0.14em] text-slate-300 transition hover:border-white/40 hover:text-white whitespace-nowrap shrink-0"
          >
            Skip
          </button>
          <button
            type="button"
            data-start={isLast ? 'true' : undefined}
            onClick={handleNext}
            className="ic-chamfer-sm flex items-center gap-1.5 bg-amber-500 px-6 py-2.5 font-display text-lg font-extrabold italic uppercase tracking-[0.1em] text-slate-950 transition hover:bg-amber-400 whitespace-nowrap shrink-0"
          >
            {isLast ? finishLabel : 'Next'}
            <ChevronRight className="h-4 w-4" />
          </button>
        </div>
      </div>
    </div>
  );
};
