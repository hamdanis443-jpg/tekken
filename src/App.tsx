import { useCallback, useEffect, useRef, useState } from 'react';
import { BookOpen, Volume2, VolumeX } from 'lucide-react';
import { FightHUD } from './components/FightHUD';
import { MoveListDrawer } from './components/MoveListDrawer';
import { OfflineIndicator, PWAInstallButton } from './components/PWAInstallButton';
import { RosterModal } from './components/RosterModal';
import { PauseModal, ResultModal } from './components/StatusModals';
import { StoryOverlay } from './components/StoryOverlay';
import { TouchControls } from './components/TouchControls';
import { soundEngine } from './game/audio';
import { STORY_CHAPTERS } from './game/data';
import { FightingStage, type FightingStageHandle, type StartMatchConfig } from './game/FightingStage';
import type {
  AppScreen,
  ArenaId,
  FighterId,
  HudState,
  MatchSnapshot,
  QualityLevel,
} from './game/types';

const INITIAL_HUD: HudState = {
  p1Id: 'zayan',
  p2Id: 'rook',
  p1Name: 'Zayan',
  p2Name: 'Rook',
  p1Hp: 100,
  p1MaxHp: 100,
  p1RecoverableHp: 0,
  p1TrailHp: 100,
  p1Heat: 100,
  p1HeatActive: false,
  p1HeatUsed: false,
  p1InRage: false,
  p1RageUsed: false,
  p2Hp: 100,
  p2MaxHp: 100,
  p2RecoverableHp: 0,
  p2TrailHp: 100,
  p2Heat: 100,
  p2HeatActive: false,
  p2HeatUsed: false,
  p2InRage: false,
  p2RageUsed: false,
  p1Rounds: 0,
  p2Rounds: 0,
  roundNumber: 1,
  roundTimer: 99,
  roundPhase: 'intro',
  phaseBanner: 'ROUND 1',
  phaseAccent: '#f59e0b',
  playerCombo: 0,
  playerComboDamage: 0,
  playerComboName: null,
  p2Telegraphing: false,
  winner: null,
  calloutText: null,
  calloutTimer: 0,
  targetLocked: false,
  wallLockFlash: null,
  lockBreakPrompt: null,
};

function readInitialQuality(): QualityLevel {
  try {
    const saved = localStorage.getItem('iron-crown-quality');
    if (saved === 'low' || saved === 'high') return saved;
  } catch {
    // ignore storage errors
  }
  return 'high';
}

function detectTouchDevice(): boolean {
  if (typeof window === 'undefined') return false;
  return (
    window.matchMedia?.('(pointer: coarse)').matches ||
    'ontouchstart' in window ||
    navigator.maxTouchPoints > 0
  );
}

export default function App() {
  const stageRef = useRef<FightingStageHandle | null>(null);
  const [screen, setScreen] = useState<AppScreen>('title');
  const [chapterIndex, setChapterIndex] = useState(0);
  const [versusP1, setVersusP1] = useState<FighterId>('zayan');
  const [versusP2, setVersusP2] = useState<FighterId>('rook');
  const [versusArena, setVersusArena] = useState<ArenaId>('rooftop');
  const [activeMatch, setActiveMatch] = useState<StartMatchConfig>({
    mode: 'versus',
    p1Id: 'zayan',
    p2Id: 'rook',
    arena: 'rooftop',
    chapter: 1,
  });
  const [quality, setQuality] = useState<QualityLevel>(readInitialQuality);
  const [muted, setMuted] = useState(false);
  const [showTouch, setShowTouch] = useState<boolean>(detectTouchDevice);
  const [hud, setHud] = useState<HudState>(INITIAL_HUD);
  const [snapshot, setSnapshot] = useState<MatchSnapshot | null>(null);
  const [titleMovesOpen, setTitleMovesOpen] = useState(false);
  const [isPortraitMobile, setIsPortraitMobile] = useState(false);

  const currentChapter = STORY_CHAPTERS[chapterIndex] ?? STORY_CHAPTERS[0];

  // Live background arena & fighters preview
  const previewArena: ArenaId =
    screen === 'story_intro' || screen === 'story_outro' ? currentChapter.arena : versusArena;
  const previewP1: FighterId =
    screen === 'story_intro' || screen === 'story_outro' ? 'zayan' : versusP1;
  const previewP2: FighterId =
    screen === 'story_intro' || screen === 'story_outro' ? currentChapter.opponent : versusP2;

  // Sync body[data-state] for clean state machine observability
  useEffect(() => {
    let bodyState = 'title';
    if (screen === 'playing') bodyState = 'playing';
    else if (screen === 'paused') bodyState = 'paused';
    else if (screen === 'gameover') bodyState = 'gameover';
    else if (screen === 'story_intro' || screen === 'story_outro') bodyState = 'story';
    else if (screen === 'select') bodyState = 'select';
    document.body.dataset.state = bodyState;
  }, [screen]);

  // Portrait orientation tip for mobile landscape
  useEffect(() => {
    const checkOrientation = () => {
      setIsPortraitMobile(window.innerWidth < 640 && window.innerHeight > window.innerWidth);
    };
    checkOrientation();
    window.addEventListener('resize', checkOrientation);
    return () => window.removeEventListener('resize', checkOrientation);
  }, []);

  const launchFight = useCallback((cfg: StartMatchConfig) => {
    if (document.activeElement instanceof HTMLElement) {
      document.activeElement.blur();
    }
    setActiveMatch(cfg);
    setSnapshot(null);
    document.body.dataset.state = 'playing';
    setScreen('playing');
    stageRef.current?.startMatch(cfg);
  }, []);

  const startStoryChapter = useCallback((idx: number) => {
    soundEngine.unlock();
    const clamped = Math.max(0, Math.min(STORY_CHAPTERS.length - 1, idx));
    setChapterIndex(clamped);
    setScreen('story_intro');
  }, []);

  // Support ?autostart=1 to jump directly into combat
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.get('autostart') === '1') {
      const id = window.setTimeout(
        () =>
          launchFight({
            mode: 'versus',
            p1Id: 'zayan',
            p2Id: 'rook',
            arena: 'rooftop',
          }),
        50
      );
      return () => window.clearTimeout(id);
    }
  }, [launchFight]);

  // Global shortcuts: Enter/Space to start on Title, P/Esc to Pause, M to Mute
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.code === 'KeyM') {
        setMuted((prev) => {
          const next = !prev;
          soundEngine.setMuted(next);
          return next;
        });
        return;
      }
      if (screen === 'title' && (e.code === 'Enter' || e.code === 'Space')) {
        e.preventDefault();
        launchFight({
          mode: 'versus',
          p1Id: versusP1,
          p2Id: versusP2,
          arena: versusArena,
        });
        return;
      }
      if (e.code === 'Escape' || e.code === 'KeyP') {
        if (screen === 'playing') {
          e.preventDefault();
          setScreen('paused');
        } else if (screen === 'paused') {
          e.preventDefault();
          setScreen('playing');
        } else if (screen === 'select') {
          e.preventDefault();
          setScreen('title');
        } else if (screen === 'title' && titleMovesOpen) {
          e.preventDefault();
          setTitleMovesOpen(false);
        }
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [screen, launchFight, versusP1, versusP2, versusArena, titleMovesOpen]);

  const toggleQuality = useCallback(() => {
    setQuality((prev) => {
      const next: QualityLevel = prev === 'high' ? 'low' : 'high';
      try {
        localStorage.setItem('iron-crown-quality', next);
      } catch {
        // ignore storage errors
      }
      return next;
    });
  }, []);

  const toggleMute = useCallback(() => {
    setMuted((prev) => {
      const next = !prev;
      soundEngine.setMuted(next);
      return next;
    });
  }, []);

  const handleMatchOver = useCallback((snap: MatchSnapshot) => {
    setSnapshot(snap);
    if (snap.mode === 'story' && snap.winner === 'p1') {
      setScreen('story_outro');
    } else {
      setScreen('gameover');
    }
  }, []);

  return (
    <div className="relative h-full w-full overflow-hidden bg-[#060a14]">
      {/* Full-Viewport 3D WebGL Fighting Stage */}
      <FightingStage
        ref={stageRef}
        screen={screen}
        quality={quality}
        previewArena={previewArena}
        previewP1={previewP1}
        previewP2={previewP2}
        onHudUpdate={setHud}
        onMatchOver={handleMatchOver}
      />

      {/* Title Screen — Broadcast Obsidian Lockup over Live 3D Arena */}
      {screen === 'title' && (
        <div className="pointer-events-none fixed inset-0 z-20 flex flex-col justify-between p-5 sm:p-8 md:p-10 [@media(max-height:460px)]:p-4">
          {/* Subtle left legibility scrim (no blur) */}
          <div
            aria-hidden="true"
            className="pointer-events-none fixed inset-y-0 left-0 w-3/5 max-w-2xl bg-gradient-to-r from-[#050810]/78 via-[#050810]/32 to-transparent"
          />

          {/* Top-right utility bar */}
          <div className="pointer-events-auto relative z-10 flex items-center justify-end gap-1.5">
            <button
              type="button"
              onClick={() => setTitleMovesOpen(true)}
              className="flex h-8 items-center gap-1.5 border border-white/15 bg-[#080c15]/88 px-3 text-[11px] font-semibold uppercase tracking-[0.1em] text-slate-200 transition hover:border-amber-400 hover:text-amber-300 whitespace-nowrap shrink-0"
            >
              <BookOpen className="h-3.5 w-3.5" />
              Move List
            </button>
            <button
              type="button"
              onClick={toggleQuality}
              className="flex h-8 items-center border border-white/15 bg-[#080c15]/88 px-3 text-[11px] font-semibold uppercase tracking-[0.1em] text-slate-200 transition hover:border-amber-400 hover:text-amber-300 whitespace-nowrap shrink-0"
            >
              Quality · {quality === 'high' ? 'High' : 'Low'}
            </button>
            <button
              type="button"
              aria-label={muted ? 'Unmute audio' : 'Mute audio'}
              onClick={toggleMute}
              className="flex h-8 w-8 items-center justify-center border border-white/15 bg-[#080c15]/88 text-slate-200 transition hover:border-amber-400 hover:text-amber-300 shrink-0"
            >
              {muted ? <VolumeX className="h-3.5 w-3.5" /> : <Volume2 className="h-3.5 w-3.5" />}
            </button>
            <PWAInstallButton />
          </div>

          {/* Left-third Title Emblem & Primary Actions */}
          <div className="pointer-events-auto relative z-10 flex max-w-md flex-col items-start">
            <div className="mb-1.5 flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.26em] text-amber-300 hud-text-shadow">
              <span>Iron Crown Tournament</span>
              <span aria-hidden="true" className="text-white/35">·</span>
              <span className="text-cyan-300">3D Arena</span>
            </div>

            <svg
              viewBox="0 0 360 112"
              className="w-60 drop-shadow-[0_10px_28px_rgba(0,0,0,0.85)] sm:w-80 [@media(max-height:460px)]:w-52"
              role="img"
              aria-label="Iron Crown"
            >
              <path
                d="M14 48L24 14L48 34L60 8L72 34L96 14L106 48H14Z"
                fill="#111827"
                stroke="#f59e0b"
                strokeWidth="3.5"
                strokeLinejoin="round"
              />
              <path d="M60 19L67 34L60 44L53 34L60 19Z" fill="#22d3ee" />
              <path d="M18 55H102" stroke="#cbd5e1" strokeWidth="3" strokeLinecap="round" />
              <text
                x="118"
                y="49"
                fill="#f8fafc"
                fontFamily="'Barlow Condensed', system-ui, sans-serif"
                fontSize="52"
                fontWeight="800"
                fontStyle="italic"
                letterSpacing="3"
              >
                IRON
              </text>
              <text
                x="12"
                y="102"
                fill="#f59e0b"
                fontFamily="'Barlow Condensed', system-ui, sans-serif"
                fontSize="64"
                fontWeight="800"
                fontStyle="italic"
                letterSpacing="5"
              >
                CROWN
              </text>
              <rect x="230" y="88" width="112" height="3.5" fill="#22d3ee" />
            </svg>

            <div className="mt-5 flex w-full max-w-xs flex-col gap-2 [@media(max-height:460px)]:mt-3">
              <button
                type="button"
                data-start="true"
                onClick={() =>
                  launchFight({
                    mode: 'versus',
                    p1Id: versusP1,
                    p2Id: versusP2,
                    arena: versusArena,
                  })
                }
                className="ic-chamfer-sm w-full bg-amber-500 py-3 font-display text-2xl font-extrabold italic uppercase tracking-[0.12em] text-slate-950 shadow-xl transition hover:bg-amber-400 whitespace-nowrap [@media(max-height:460px)]:py-2"
              >
                Quick Fight
              </button>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => startStoryChapter(0)}
                  className="ic-panel py-2.5 font-display text-lg font-bold italic uppercase tracking-[0.08em] text-amber-200 transition hover:border-amber-400 hover:text-amber-100 whitespace-nowrap [@media(max-height:460px)]:py-1.5"
                >
                  Story Mode
                </button>
                <button
                  type="button"
                  onClick={() => {
                    soundEngine.unlock();
                    setScreen('select');
                  }}
                  className="ic-panel py-2.5 font-display text-lg font-bold italic uppercase tracking-[0.08em] text-slate-100 transition hover:border-cyan-400 hover:text-cyan-200 whitespace-nowrap [@media(max-height:460px)]:py-1.5"
                >
                  Character Select
                </button>
              </div>
            </div>
          </div>

          {/* Minimal unboxed control strip */}
          <div className="relative z-10 w-fit border border-white/10 bg-[#060910]/82 px-3.5 py-1.5 text-[11px] font-medium tracking-wide text-slate-300">
            WASD Move · Q/E Step · U/I Punches · J/K Kicks · Y Throw · F/G Arm &amp; Leg Locks · O Heat · Space Rage
          </div>

          {titleMovesOpen && <MoveListDrawer onClose={() => setTitleMovesOpen(false)} />}
        </div>
      )}

      {/* Story Mode Dialogue Scenes (Chapters 1–3) */}
      {screen === 'story_intro' && (
        <StoryOverlay
          key={`intro-${currentChapter.chapter}`}
          title={currentChapter.title}
          lines={currentChapter.introLines}
          finishLabel="Enter Ring"
          onFinish={() =>
            launchFight({
              mode: 'story',
              p1Id: 'zayan',
              p2Id: currentChapter.opponent,
              arena: currentChapter.arena,
              chapter: currentChapter.chapter,
            })
          }
        />
      )}

      {screen === 'story_outro' && (
        <StoryOverlay
          key={`outro-${currentChapter.chapter}`}
          title={`${currentChapter.title} · Aftermath`}
          lines={currentChapter.outroLines}
          finishLabel={chapterIndex < STORY_CHAPTERS.length - 1 ? 'Next Chapter' : 'Finish'}
          onFinish={() => {
            if (chapterIndex < STORY_CHAPTERS.length - 1) {
              startStoryChapter(chapterIndex + 1);
            } else {
              setScreen('gameover');
            }
          }}
        />
      )}

      {/* Versus Character & Arena Select */}
      {screen === 'select' && (
        <RosterModal
          initialP1={versusP1}
          initialP2={versusP2}
          initialArena={versusArena}
          onPreviewChange={(p1, p2, arena) => {
            setVersusP1(p1);
            setVersusP2(p2);
            setVersusArena(arena);
          }}
          onClose={() => setScreen('title')}
          onStartFight={(p1, p2, arena) => {
            setVersusP1(p1);
            setVersusP2(p2);
            setVersusArena(arena);
            launchFight({ mode: 'versus', p1Id: p1, p2Id: p2, arena });
          }}
        />
      )}

      {/* Active Playing HUD + Optional Touch Controls */}
      {(screen === 'playing' || screen === 'paused') && (
        <>
          <FightHUD
            hud={hud}
            muted={muted}
            quality={quality}
            showTouch={showTouch}
            onToggleMute={toggleMute}
            onToggleQuality={toggleQuality}
            onToggleTouch={() => setShowTouch((s) => !s)}
            onPause={() => setScreen((s) => (s === 'paused' ? 'playing' : 'paused'))}
          />
          {showTouch && screen === 'playing' && (
            <TouchControls
              heatAvailable={!hud.p1HeatUsed && !hud.p1HeatActive}
              heatActive={hud.p1HeatActive}
              rageReady={hud.p1InRage && !hud.p1RageUsed}
              onHold={(key, active) => stageRef.current?.setTouchHold(key, active)}
              onTap={(key) => stageRef.current?.triggerTouchTap(key)}
            />
          )}
        </>
      )}

      {/* Pause Modal */}
      {screen === 'paused' && (
        <PauseModal
          quality={quality}
          onResume={() => setScreen('playing')}
          onRestart={() => launchFight(activeMatch)}
          onToggleQuality={toggleQuality}
          onTitle={() => setScreen('title')}
        />
      )}

      {/* Victory / Defeat Modal */}
      {screen === 'gameover' && snapshot && (
        <ResultModal
          snapshot={snapshot}
          onRematch={() =>
            launchFight({
              mode: snapshot.mode,
              p1Id: snapshot.p1Id,
              p2Id: snapshot.p2Id,
              arena: snapshot.arena,
              chapter: snapshot.chapter,
            })
          }
          onNextChapter={
            snapshot.mode === 'story' && snapshot.winner === 'p1' && snapshot.hasNextChapter
              ? () => startStoryChapter(snapshot.chapter)
              : undefined
          }
          onStoryClue={
            snapshot.mode === 'story' && snapshot.winner === 'p1'
              ? () => setScreen('story_outro')
              : undefined
          }
          onTitle={() => setScreen('title')}
        />
      )}

      {/* Subtle Portrait Mobile Rotation Tip */}
      {isPortraitMobile && screen === 'playing' && (
        <div className="pointer-events-none fixed left-1/2 top-24 z-30 -translate-x-1/2 border border-amber-400/50 bg-[#0d1320]/92 px-3 py-1.5 text-[11px] font-semibold text-amber-200 whitespace-nowrap">
          Rotate phone to landscape for best view
        </div>
      )}

      <OfflineIndicator />
    </div>
  );
}
