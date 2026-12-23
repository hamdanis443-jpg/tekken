export type FighterId = 'zayan' | 'meher' | 'rook' | 'vex';

export type ArenaId = 'rooftop' | 'ridge' | 'penthouse' | 'harbor' | 'colosseum';

export type QualityLevel = 'high' | 'low';

export type AppScreen =
  | 'title'
  | 'select'
  | 'multiplayer'
  | 'story_intro'
  | 'playing'
  | 'paused'
  | 'story_outro'
  | 'gameover';

export type GameMode = 'story' | 'versus' | 'local_mp';

export type RoundPhase = 'intro' | 'fight' | 'ko' | 'round_over' | 'match_over';

export type MoveId =
  | 'jab_l'
  | 'jab_r'
  | 'uppercut'
  | 'back_fist'
  | 'palm_thrust'
  | 'elbow_strike'
  | 'body_hook'
  | 'hammer_fist'
  | 'double_palm'
  | 'kick_l'
  | 'kick_r'
  | 'side_kick'
  | 'spinning_heel'
  | 'roundhouse'
  | 'tornado_kick'
  | 'axe_kick'
  | 'knee'
  | 'low_sweep'
  | 'rise_kick'
  | 'power_crush'
  | 'throw_grapple'
  | 'arm_lock'
  | 'leg_lock'
  | 'heavy_strike'
  | 'heat_burst'
  | 'heat_smash'
  | 'rage_art';

export type FighterAction =
  | 'entrance'
  | 'idle'
  | 'walk_fwd'
  | 'walk_back'
  | 'dash_fwd'
  | 'dash_back'
  | 'crouch'
  | 'jump'
  | 'block'
  | 'low_parry'
  | 'sidestep'
  | 'attack'
  | 'throw_hold'
  | 'thrown'
  | 'arm_lock_hold'
  | 'arm_locked'
  | 'leg_lock_hold'
  | 'leg_locked'
  | 'hitstun'
  | 'juggle_spin'
  | 'knockdown'
  | 'wakeup'
  | 'taunt'
  | 'victory';

export interface MoveSpec {
  id: MoveId;
  name: string;
  inputType: 'lp' | 'rp' | 'lk' | 'rk' | 'throw' | 'heat' | 'rage';
  windup: number;
  active: number;
  recovery: number;
  damage: number;
  chipDamage: number;
  recoverableRatio: number;
  reach: number;
  zTolerance: number;
  hitLow: boolean;
  hitHigh: boolean;
  knockback: number;
  launchY: number;
  hitstun: number;
  blockstun: number;
  hitstop: number;
  lungeX: number;
  heavy: boolean;
  armor?: boolean;
  tornado?: boolean;
  isThrow?: boolean;
  lockKind?: 'arm' | 'leg';
  trailColor?: number;
  trailArc?: 'high_l' | 'high_r' | 'low' | 'spin' | 'up' | 'slam' | 'burst';
  comboTag?: string;
}

export interface ComboDef {
  id: string;
  name: string;
  labels: string[];
  note: string;
}

export interface FighterProfile {
  id: FighterId;
  name: string;
  title: string;
  style: string;
  portrait: string;
  accentHex: string;
  roleLabel: string;
  bio: string;
  heatSmashName: string;
  rageArtName: string;
  homeArena: ArenaId;
  speedMult: number;
  powerMult: number;
}

export interface DialogueLine {
  speakerId: FighterId;
  speakerName: string;
  text: string;
  clue?: string;
}

export interface StoryChapter {
  chapter: number;
  title: string;
  opponent: FighterId;
  arena: ArenaId;
  introLines: DialogueLine[];
  outroLines: DialogueLine[];
}

export interface FighterState {
  slot: 'p1' | 'p2';
  id: FighterId;
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  facing: 1 | -1;
  hp: number;
  maxHp: number;
  recoverableHp: number;
  trailHp: number;
  heatEnergy: number; // 0..100
  heatActive: boolean;
  heatUsedThisRound: boolean;
  inRage: boolean;
  rageUsedThisRound: boolean;
  action: FighterAction;
  actionTimer: number;
  moveId: MoveId | null;
  moveTimer: number;
  moveHitApplied: boolean;
  hitFlashTimer: number;
  stunTimer: number;
  sidestepDir: 1 | -1;
  sidestepCooldown: number;
  dashCooldown: number;
  invulnTimer: number;
  wallSplatTimer: number;
  throwBreakTimer: number;
  throwPartner: 'p1' | 'p2' | null;
  tornadoUsed: boolean;
  comboStep: number;
  comboWindow: number;
  comboCount: number;
  comboDamage: number;
  comboTimer: number;
  lastComboName: string | null;
  queuedAction: 'lp' | 'rp' | 'lk' | 'rk' | 'throw' | 'arm_lock' | 'leg_lock' | 'jump' | 'sidestep' | 'heat' | 'rage' | 'dash_fwd' | 'dash_back' | 'taunt' | null;
  queueTimer: number;
  walkDistance: number;
  roundsWon: number;
  squashX: number;
  squashY: number;
  telegraphingHeavy: boolean;
  aiDecisionTimer: number;
  aiIntent:
    | 'idle'
    | 'approach'
    | 'retreat'
    | 'dash_in'
    | 'block'
    | 'sidestep'
    | 'attack_string'
    | 'attack_heavy'
    | 'attack_sweep'
    | 'attack_tornado'
    | 'attack_throw'
    | 'attack_arm_lock'
    | 'attack_leg_lock'
    | 'heat_burst'
    | 'rage_art';
  aiComboQueue: number;
  aiAggroBase: number;
  speedMult: number;
  powerMult: number;
}

export interface InputState {
  left: boolean;
  right: boolean;
  up: boolean;
  down: boolean;
  block: boolean;
  lpJustPressed: boolean;
  rpJustPressed: boolean;
  lkJustPressed: boolean;
  rkJustPressed: boolean;
  throwJustPressed: boolean;
  armLockJustPressed: boolean;
  legLockJustPressed: boolean;
  jumpJustPressed: boolean;
  sidestepJustPressed: boolean;
  dashFwdJustPressed: boolean;
  dashBackJustPressed: boolean;
  tauntJustPressed: boolean;
  heatJustPressed: boolean;
  rageJustPressed: boolean;
}

export type GameEventType =
  | 'hit'
  | 'heavy_hit'
  | 'block'
  | 'counter_hit'
  | 'whiff'
  | 'jump'
  | 'land'
  | 'dash'
  | 'sidestep'
  | 'throw_start'
  | 'throw_slam'
  | 'throw_break'
  | 'lock_start'
  | 'lock_snap'
  | 'lock_break'
  | 'low_parry'
  | 'tornado'
  | 'power_crush'
  | 'wakeup_kick'
  | 'taunt'
  | 'round_intro'
  | 'fight'
  | 'ko'
  | 'combo_complete'
  | 'telegraph'
  | 'heat_burst'
  | 'heat_smash'
  | 'rage_activate'
  | 'rage_art'
  | 'wall_splat'
  | 'victory'
  | 'defeat';

export interface GameEvent {
  type: GameEventType;
  x?: number;
  y?: number;
  z?: number;
  attacker?: 'p1' | 'p2';
  damage?: number;
  comboName?: string;
  comboCount?: number;
  trailColor?: number;
  trailArc?: MoveSpec['trailArc'];
  facing?: 1 | -1;
}

export interface MatchSnapshot {
  winner: 'p1' | 'p2' | 'draw';
  mode: GameMode;
  chapter: number;
  p1Id: FighterId;
  p2Id: FighterId;
  arena: ArenaId;
  p1Rounds: number;
  p2Rounds: number;
  maxCombo: number;
  damageDealt: number;
  damageTaken: number;
  matchTime: number;
  p2HpRemaining: number;
  storyClueUnlocked: boolean;
  hasNextChapter: boolean;
}

export interface HudState {
  p1Id: FighterId;
  p2Id: FighterId;
  p1Name: string;
  p2Name: string;
  p1Hp: number;
  p1MaxHp: number;
  p1RecoverableHp: number;
  p1TrailHp: number;
  p1Heat: number;
  p1HeatActive: boolean;
  p1HeatUsed: boolean;
  p1InRage: boolean;
  p1RageUsed: boolean;
  p2Hp: number;
  p2MaxHp: number;
  p2RecoverableHp: number;
  p2TrailHp: number;
  p2Heat: number;
  p2HeatActive: boolean;
  p2HeatUsed: boolean;
  p2InRage: boolean;
  p2RageUsed: boolean;
  p1Rounds: number;
  p2Rounds: number;
  roundNumber: number;
  roundTimer: number;
  roundPhase: RoundPhase;
  phaseBanner: string | null;
  phaseAccent: string | null;
  playerCombo: number;
  playerComboDamage: number;
  playerComboName: string | null;
  p2Telegraphing: boolean;
  winner: 'p1' | 'p2' | 'draw' | null;
  calloutText: string | null;
  calloutTimer: number;
  targetLocked: boolean;
  wallLockFlash: 'left' | 'right' | null;
  lockBreakPrompt: {
    kind: 'arm' | 'leg';
    label: string;
    keyHint: string;
    progress: number;
  } | null;
}

export interface SimulationState {
  mode: GameMode;
  chapter: number;
  arena: ArenaId;
  p1: FighterState;
  p2: FighterState;
  roundNumber: number;
  roundTimer: number;
  roundPhase: RoundPhase;
  phaseTimer: number;
  hitstopTimer: number;
  timeScale: number;
  slowMoTimer: number;
  cinematicTimer: number;
  cinematicTarget: 'p1' | 'p2' | null;
  cinematicKind: 'heat' | 'rage' | 'throw' | 'tornado' | 'ko' | null;
  elapsedMatchTime: number;
  maxPlayerCombo: number;
  totalDamageDealt: number;
  totalDamageTaken: number;
  cameraShake: number;
  calloutText: string | null;
  calloutTimer: number;
  wallLockSide: 'left' | 'right' | null;
  wallLockTimer: number;
  events: GameEvent[];
  lastSnapshot: MatchSnapshot | null;
  aiDifficulty: number;
}
