import { ARENA_BOUNDS, getFighterProfile, MOVES, STORY_CHAPTERS } from './data';
import type {
  ArenaId,
  FighterId,
  FighterState,
  GameMode,
  HudState,
  InputState,
  MoveId,
  SimulationState,
} from './types';

export const ROUND_DURATION = 99;
export const ROUNDS_TO_WIN = 2;
export const MAX_HP = 100;
const GRAVITY = 29;
const JUMP_VELOCITY = 11.4;
const WALK_FWD_SPEED = 5.6;
const WALK_BACK_SPEED = 4.2;
const DASH_FWD_SPEED = 11.8;
const DASH_BACK_SPEED = 10.6;
const DASH_DURATION = 0.2;
const DASH_COOLDOWN = 0.34;
const SIDESTEP_SPEED = 8.6;
const SIDESTEP_DURATION = 0.27;
const SIDESTEP_COOLDOWN = 0.4;
const THROW_HOLD_DURATION = 0.56;
const THROW_BREAK_WINDOW = 0.26;
const LOCK_HOLD_DURATION = 0.72;
const LOCK_BREAK_WINDOW = 0.44;
const WAKEUP_DURATION = 0.38;
const TAUNT_DURATION = 0.68;
const COMBO_WINDOW = 0.56;
const INPUT_BUFFER_DURATION = 0.14;
const RAGE_THRESHOLD = 28;
const HEAT_DRAIN_PER_SEC = 10.0;

export function createEmptyInput(): InputState {
  return {
    left: false,
    right: false,
    up: false,
    down: false,
    block: false,
    lpJustPressed: false,
    rpJustPressed: false,
    lkJustPressed: false,
    rkJustPressed: false,
    throwJustPressed: false,
    armLockJustPressed: false,
    legLockJustPressed: false,
    jumpJustPressed: false,
    sidestepJustPressed: false,
    dashFwdJustPressed: false,
    dashBackJustPressed: false,
    tauntJustPressed: false,
    heatJustPressed: false,
    rageJustPressed: false,
  };
}

function createFighter(slot: 'p1' | 'p2', id: FighterId, x: number, facing: 1 | -1, roundsWon = 0): FighterState {
  const profile = getFighterProfile(id);
  return {
    slot,
    id,
    x,
    y: 0,
    z: 0,
    vx: 0,
    vy: 0,
    vz: 0,
    facing,
    hp: MAX_HP,
    maxHp: MAX_HP,
    recoverableHp: 0,
    trailHp: MAX_HP,
    heatEnergy: 100,
    heatActive: false,
    heatUsedThisRound: false,
    inRage: false,
    rageUsedThisRound: false,
    action: 'entrance',
    actionTimer: 0,
    moveId: null,
    moveTimer: 0,
    moveHitApplied: false,
    hitFlashTimer: 0,
    stunTimer: 0,
    sidestepDir: slot === 'p1' ? 1 : -1,
    sidestepCooldown: 0,
    dashCooldown: 0,
    invulnTimer: 0,
    wallSplatTimer: 0,
    throwBreakTimer: 0,
    throwPartner: null,
    tornadoUsed: false,
    comboStep: 0,
    comboWindow: 0,
    comboCount: 0,
    comboDamage: 0,
    comboTimer: 0,
    lastComboName: null,
    queuedAction: null,
    queueTimer: 0,
    walkDistance: 0,
    roundsWon,
    squashX: 1,
    squashY: 1,
    telegraphingHeavy: false,
    aiDecisionTimer: 0.42,
    aiIntent: 'approach',
    aiComboQueue: 0,
    aiAggroBase: id === 'vex' ? 0.8 : id === 'meher' ? 0.72 : 0.62,
    speedMult: profile.speedMult,
    powerMult: profile.powerMult,
  };
}

export function createSimulation(
  mode: GameMode = 'versus',
  p1Id: FighterId = 'zayan',
  p2Id: FighterId = 'rook',
  arena: ArenaId = 'rooftop',
  chapter = 1
): SimulationState {
  return {
    mode,
    chapter,
    arena,
    p1: createFighter('p1', p1Id, -2.6, 1, 0),
    p2: createFighter('p2', p2Id, 2.6, -1, 0),
    roundNumber: 1,
    roundTimer: ROUND_DURATION,
    roundPhase: 'intro',
    phaseTimer: 1.5,
    hitstopTimer: 0,
    timeScale: 1,
    slowMoTimer: 0,
    cinematicTimer: 0,
    cinematicTarget: null,
    cinematicKind: null,
    elapsedMatchTime: 0,
    maxPlayerCombo: 0,
    totalDamageDealt: 0,
    totalDamageTaken: 0,
    cameraShake: 0,
    calloutText: null,
    calloutTimer: 0,
    wallLockSide: null,
    wallLockTimer: 0,
    events: [{ type: 'round_intro' }],
    lastSnapshot: null,
    aiDifficulty: mode === 'story' ? 0.92 + chapter * 0.14 : 1.0,
  };
}

export function startRoundImmediately(sim: SimulationState): void {
  sim.roundPhase = 'fight';
  sim.phaseTimer = 0.6;
  if (sim.p1.action === 'entrance') {
    sim.p1.action = 'idle';
    sim.p1.actionTimer = 0;
  }
  if (sim.p2.action === 'entrance') {
    sim.p2.action = 'idle';
    sim.p2.actionTimer = 0;
  }
  sim.events.push({ type: 'fight' });
}

export function resetForNextRound(sim: SimulationState): void {
  const p1Rounds = sim.p1.roundsWon;
  const p2Rounds = sim.p2.roundsWon;
  sim.p1 = createFighter('p1', sim.p1.id, -2.6, 1, p1Rounds);
  sim.p2 = createFighter('p2', sim.p2.id, 2.6, -1, p2Rounds);
  sim.roundNumber += 1;
  sim.roundTimer = ROUND_DURATION;
  sim.roundPhase = 'intro';
  sim.phaseTimer = 1.4;
  sim.hitstopTimer = 0;
  sim.timeScale = 1;
  sim.slowMoTimer = 0;
  sim.cinematicTimer = 0;
  sim.cinematicTarget = null;
  sim.cinematicKind = null;
  sim.calloutText = null;
  sim.calloutTimer = 0;
  sim.wallLockSide = null;
  sim.wallLockTimer = 0;
  sim.aiDifficulty = Math.min(1.42, sim.aiDifficulty + 0.1);
  sim.events.push({ type: 'round_intro' });
}

export function resolveTekkenMove(
  fighter: FighterState,
  type: 'lp' | 'rp' | 'lk' | 'rk' | 'throw',
  isCrouching = false
): MoveId {
  if (type === 'throw') {
    fighter.comboStep = 1;
    return 'throw_grapple';
  }
  if (fighter.action === 'knockdown') {
    fighter.comboStep = 1;
    return 'rise_kick';
  }
  const inCombo = fighter.comboWindow > 0;
  if (isCrouching && type === 'lp') {
    fighter.comboStep = 1;
    return 'body_hook';
  }
  if (isCrouching && (type === 'lk' || type === 'rk')) {
    fighter.comboStep = 1;
    return 'low_sweep';
  }
  if (type === 'lp') {
    if (inCombo && fighter.comboStep === 2 && fighter.moveId === 'back_fist') {
      fighter.comboStep = 3;
      return 'elbow_strike';
    }
    if (inCombo && fighter.comboStep === 2 && fighter.moveId === 'jab_r') {
      fighter.comboStep = 3;
      return 'uppercut';
    }
    if (inCombo && fighter.comboStep === 1 && fighter.moveId === 'jab_r') {
      fighter.comboStep = 2;
      return 'back_fist';
    }
    fighter.comboStep = 1;
    return 'jab_l';
  }
  if (type === 'rp') {
    if (inCombo && fighter.comboStep === 2 && fighter.moveId === 'palm_thrust') {
      fighter.comboStep = 3;
      return 'hammer_fist';
    }
    if (inCombo && fighter.comboStep === 1 && fighter.moveId === 'jab_l') {
      fighter.comboStep = 2;
      return 'jab_r';
    }
    if (inCombo && fighter.comboStep === 1 && fighter.moveId === 'jab_r') {
      fighter.comboStep = 2;
      return 'power_crush';
    }
    fighter.comboStep = 1;
    return 'jab_r';
  }
  if (type === 'lk') {
    if (inCombo && fighter.comboStep === 2 && fighter.moveId === 'jab_r') {
      fighter.comboStep = 3;
      return 'tornado_kick';
    }
    if (inCombo && fighter.comboStep === 1 && fighter.moveId === 'jab_r') {
      fighter.comboStep = 2;
      return 'double_palm';
    }
    if (inCombo && fighter.comboStep === 1 && fighter.moveId === 'kick_r') {
      fighter.comboStep = 2;
      return 'side_kick';
    }
    if (inCombo && fighter.comboStep === 1 && fighter.moveId === 'jab_l') {
      fighter.comboStep = 2;
      return 'palm_thrust';
    }
    if (inCombo && fighter.comboStep === 1 && fighter.moveId === 'kick_l') {
      fighter.comboStep = 2;
      return 'axe_kick';
    }
    fighter.comboStep = 1;
    return 'kick_l';
  }
  // rk
  if (inCombo && fighter.comboStep === 2 && fighter.moveId === 'knee') {
    fighter.comboStep = 3;
    return 'spinning_heel';
  }
  if (inCombo && fighter.comboStep === 2 && fighter.moveId === 'jab_r') {
    fighter.comboStep = 3;
    return 'roundhouse';
  }
  if (inCombo && fighter.comboStep === 1 && fighter.moveId === 'kick_l') {
    fighter.comboStep = 2;
    return 'knee';
  }
  if (inCombo && fighter.comboStep === 1 && fighter.moveId === 'kick_r') {
    fighter.comboStep = 2;
    return 'tornado_kick';
  }
  fighter.comboStep = 1;
  return 'kick_r';
}

function beginMove(sim: SimulationState, fighter: FighterState, moveId: MoveId): void {
  const spec = MOVES[moveId];
  fighter.action = 'attack';
  fighter.actionTimer = 0;
  fighter.moveId = moveId;
  fighter.moveTimer = 0;
  fighter.moveHitApplied = false;
  fighter.comboWindow = spec.windup + spec.active + spec.recovery + COMBO_WINDOW * 0.72;
  fighter.telegraphingHeavy =
    moveId === 'heavy_strike' || moveId === 'rage_art' || moveId === 'heat_smash' || moveId === 'power_crush';
  fighter.vx = fighter.facing * spec.lungeX;
  if (moveId === 'knee' || moveId === 'axe_kick' || moveId === 'hammer_fist') fighter.vy = 4.2;
  if (moveId === 'tornado_kick' || moveId === 'spinning_heel') fighter.vy = 3.6;
  if (moveId === 'rise_kick') {
    fighter.vy = 2.8;
    fighter.invulnTimer = 0.24;
    sim.events.push({
      type: 'wakeup_kick',
      attacker: fighter.slot,
      x: fighter.x,
      y: 0.7,
      z: fighter.z,
      facing: fighter.facing,
      trailColor: spec.trailColor,
      trailArc: spec.trailArc,
    });
  }

  if (moveId === 'heavy_strike') {
    sim.events.push({ type: 'telegraph', attacker: fighter.slot, x: fighter.x, y: 1.5, z: fighter.z });
  } else if (moveId === 'heat_burst') {
    fighter.heatActive = true;
    fighter.heatUsedThisRound = true;
    fighter.heatEnergy = 100;
    sim.cinematicTimer = 0.48;
    sim.cinematicTarget = fighter.slot;
    sim.cinematicKind = 'heat';
    sim.calloutText = 'HEAT BURST';
    sim.calloutTimer = 1.05;
    sim.events.push({
      type: 'heat_burst',
      attacker: fighter.slot,
      x: fighter.x,
      y: 1.2,
      z: fighter.z,
      facing: fighter.facing,
      trailColor: spec.trailColor,
      trailArc: spec.trailArc,
    });
  } else if (moveId === 'heat_smash') {
    fighter.heatActive = false;
    fighter.heatEnergy = 0;
    sim.cinematicTimer = 0.6;
    sim.cinematicTarget = fighter.slot;
    sim.cinematicKind = 'heat';
    sim.calloutText = 'HEAT SMASH';
    sim.calloutTimer = 1.25;
    sim.events.push({
      type: 'heat_smash',
      attacker: fighter.slot,
      x: fighter.x,
      y: 1.3,
      z: fighter.z,
      facing: fighter.facing,
      trailColor: spec.trailColor,
      trailArc: spec.trailArc,
    });
  } else if (moveId === 'rage_art') {
    fighter.rageUsedThisRound = true;
    fighter.inRage = false;
    sim.cinematicTimer = 0.78;
    sim.cinematicTarget = fighter.slot;
    sim.cinematicKind = 'rage';
    sim.calloutText = 'RAGE ART';
    sim.calloutTimer = 1.45;
    sim.events.push({
      type: 'rage_art',
      attacker: fighter.slot,
      x: fighter.x,
      y: 1.3,
      z: fighter.z,
      facing: fighter.facing,
      trailColor: spec.trailColor,
      trailArc: spec.trailArc,
    });
  } else if (moveId !== 'rise_kick') {
    sim.events.push({
      type: 'whiff',
      attacker: fighter.slot,
      x: fighter.x + fighter.facing * 0.65,
      y: spec.hitLow ? 0.65 : 1.35,
      z: fighter.z,
      facing: fighter.facing,
      trailColor: spec.trailColor,
      trailArc: spec.trailArc,
    });
  }
}

function canCancelIntoCombo(fighter: FighterState): boolean {
  if (fighter.action !== 'attack' || !fighter.moveId) return false;
  const spec = MOVES[fighter.moveId];
  const chainableHeavy = fighter.moveId === 'knee';
  if ((spec.heavy && !chainableHeavy) || spec.isThrow || spec.inputType === 'heat' || spec.inputType === 'rage') return false;
  return fighter.moveTimer >= spec.windup + spec.active * 0.55;
}

function isFreeToAct(fighter: FighterState): boolean {
  return (
    fighter.action === 'idle' ||
    fighter.action === 'walk_fwd' ||
    fighter.action === 'walk_back' ||
    fighter.action === 'crouch' ||
    fighter.action === 'block'
  );
}

function updateFacing(sim: SimulationState): void {
  const { p1, p2 } = sim;
  const lockStates = (f: FighterState) =>
    f.action === 'attack' ||
    f.action === 'hitstun' ||
    f.action === 'juggle_spin' ||
    f.action === 'knockdown' ||
    f.action === 'throw_hold' ||
    f.action === 'thrown' ||
    f.action === 'arm_lock_hold' ||
    f.action === 'arm_locked' ||
    f.action === 'leg_lock_hold' ||
    f.action === 'leg_locked';
  if (p1.x < p2.x - 0.1) {
    if (!lockStates(p1)) p1.facing = 1;
    if (!lockStates(p2)) p2.facing = -1;
  } else if (p1.x > p2.x + 0.1) {
    if (!lockStates(p1)) p1.facing = -1;
    if (!lockStates(p2)) p2.facing = 1;
  }
}

function buildAiInput(sim: SimulationState, dt: number): InputState {
  const input = createEmptyInput();
  const ai = sim.p2;
  const player = sim.p1;
  const dist = Math.abs(player.x - ai.x);
  const zDist = Math.abs(player.z - ai.z);
  const dirToPlayer = player.x > ai.x ? 1 : -1;

  if (sim.roundPhase !== 'fight') return input;

  // Attempt AI throw / lock break with matching button occasionally when grabbed
  if (ai.action === 'thrown' && ai.throwBreakTimer > 0 && Math.random() < 0.015 * sim.aiDifficulty) {
    input.lpJustPressed = true;
    return input;
  }
  if (ai.action === 'arm_locked' && ai.throwBreakTimer > 0 && Math.random() < 0.018 * sim.aiDifficulty) {
    input.lpJustPressed = true;
    return input;
  }
  if (ai.action === 'leg_locked' && ai.throwBreakTimer > 0 && Math.random() < 0.018 * sim.aiDifficulty) {
    input.lkJustPressed = true;
    return input;
  }

  // Wake-up kick when knocked down
  if (ai.action === 'knockdown' && ai.actionTimer > 0.72 && dist < 2.6 && Math.random() < 0.04) {
    input.lkJustPressed = true;
    return input;
  }

  if (sim.elapsedMatchTime < 0.65 && sim.roundNumber === 1) {
    if (dist > 2.8) {
      if (dirToPlayer === -1) input.left = true;
      else input.right = true;
    }
    return input;
  }

  ai.aiDecisionTimer -= dt;
  const playerAttacking = player.action === 'attack' && player.moveId !== null;
  if (playerAttacking && dist < 3.0 && zDist < 1.0 && ai.aiIntent === 'block') {
    input.block = true;
    return input;
  }

  if (ai.aiDecisionTimer <= 0) {
    const roll = Math.random();
    const aggro = ai.aiAggroBase * sim.aiDifficulty;

    if (ai.inRage && !ai.rageUsedThisRound && dist < 3.3 && roll < 0.25) {
      ai.aiIntent = 'rage_art';
      ai.aiDecisionTimer = 0.9;
    } else if (!ai.heatUsedThisRound && ai.hp < 72 && dist < 3.0 && roll < 0.18) {
      ai.aiIntent = 'heat_burst';
      ai.aiDecisionTimer = 0.7;
    } else if (playerAttacking && dist < 3.0 && roll < 0.36) {
      ai.aiIntent = roll < 0.16 ? 'sidestep' : 'block';
      ai.aiDecisionTimer = 0.36;
    } else if (dist > 4.2 && roll < 0.45) {
      ai.aiIntent = 'dash_in';
      ai.aiDecisionTimer = 0.35;
    } else if (dist > 2.55) {
      ai.aiIntent = 'approach';
      ai.aiDecisionTimer = 0.28 + Math.random() * 0.22;
    } else if (dist < 1.95 && roll < 0.1) {
      ai.aiIntent = 'attack_arm_lock';
      ai.aiDecisionTimer = 0.75;
    } else if (dist < 1.95 && roll < 0.16) {
      ai.aiIntent = 'attack_leg_lock';
      ai.aiDecisionTimer = 0.75;
    } else if (dist < 1.9 && roll < 0.22) {
      ai.aiIntent = 'attack_throw';
      ai.aiDecisionTimer = 0.7;
    } else if (roll < aggro * 0.42) {
      ai.aiIntent = 'attack_string';
      ai.aiComboQueue = roll < 0.2 ? 3 : 2;
      ai.aiDecisionTimer = 0.55;
    } else if (roll < aggro * 0.58) {
      ai.aiIntent = 'attack_tornado';
      ai.aiComboQueue = 3;
      ai.aiDecisionTimer = 0.65;
    } else if (roll < aggro * 0.78) {
      ai.aiIntent = 'attack_heavy';
      ai.aiDecisionTimer = 0.85;
    } else if (roll < aggro * 0.92) {
      ai.aiIntent = 'attack_sweep';
      ai.aiDecisionTimer = 0.5;
    } else if (roll < 0.92) {
      ai.aiIntent = 'retreat';
      ai.aiDecisionTimer = 0.38;
    } else {
      ai.aiIntent = 'sidestep';
      ai.aiDecisionTimer = 0.34;
    }
  }

  if (zDist > 0.85 && dist < 2.4 && ai.aiIntent === 'approach') {
    ai.aiIntent = 'sidestep';
  }

  switch (ai.aiIntent) {
    case 'approach':
      if (dirToPlayer === -1) input.left = true;
      else input.right = true;
      break;
    case 'dash_in':
      if (ai.dashCooldown <= 0) {
        input.dashFwdJustPressed = true;
        ai.aiIntent = 'approach';
      }
      break;
    case 'retreat':
      if (dirToPlayer === -1) input.right = true;
      else input.left = true;
      break;
    case 'block':
      input.block = true;
      break;
    case 'sidestep':
      if (ai.sidestepCooldown <= 0) {
        input.sidestepJustPressed = true;
        ai.aiIntent = 'approach';
      }
      break;
    case 'attack_throw':
      if (isFreeToAct(ai) && dist < 2.2) {
        input.throwJustPressed = true;
        ai.aiIntent = 'retreat';
      }
      break;
    case 'attack_arm_lock':
      if (isFreeToAct(ai) && dist < 2.15) {
        input.armLockJustPressed = true;
        ai.aiIntent = 'retreat';
      }
      break;
    case 'attack_leg_lock':
      if (isFreeToAct(ai) && dist < 2.15) {
        input.legLockJustPressed = true;
        ai.aiIntent = 'retreat';
      }
      break;
    case 'attack_string':
      if (ai.aiComboQueue > 0 && (isFreeToAct(ai) || canCancelIntoCombo(ai))) {
        if (ai.comboStep === 0) input.lpJustPressed = true;
        else if (ai.comboStep === 1) input.rpJustPressed = true;
        else input.rkJustPressed = true;
        ai.aiComboQueue -= 1;
        if (ai.aiComboQueue === 0) ai.aiIntent = 'retreat';
      }
      break;
    case 'attack_tornado':
      if (ai.aiComboQueue > 0 && (isFreeToAct(ai) || canCancelIntoCombo(ai))) {
        if (ai.comboStep === 0) input.lpJustPressed = true;
        else if (ai.comboStep === 1) input.rpJustPressed = true;
        else input.lkJustPressed = true;
        ai.aiComboQueue -= 1;
        if (ai.aiComboQueue === 0) ai.aiIntent = 'retreat';
      }
      break;
    case 'attack_sweep':
      if (isFreeToAct(ai)) {
        input.down = true;
        input.lkJustPressed = true;
        ai.aiIntent = 'approach';
      }
      break;
    case 'attack_heavy':
      if (isFreeToAct(ai) && dist < 3.0) {
        ai.aiIntent = 'retreat';
        beginMove(sim, ai, 'heavy_strike');
      } else if (dist >= 3.0) {
        if (dirToPlayer === -1) input.left = true;
        else input.right = true;
      }
      break;
    case 'heat_burst':
      if (isFreeToAct(ai) && !ai.heatUsedThisRound) {
        input.heatJustPressed = true;
        ai.aiIntent = 'approach';
      }
      break;
    case 'rage_art':
      if (isFreeToAct(ai) && ai.inRage && !ai.rageUsedThisRound) {
        input.rageJustPressed = true;
        ai.aiIntent = 'approach';
      }
      break;
    default:
      break;
  }

  return input;
}

function triggerThrowBreak(
  sim: SimulationState,
  defender: FighterState,
  attacker: FighterState,
  lockKind?: 'arm' | 'leg'
): void {
  defender.action = 'idle';
  defender.actionTimer = 0;
  defender.throwBreakTimer = 0;
  defender.throwPartner = null;
  defender.vx = -defender.facing * 4.8;
  defender.invulnTimer = 0.28;

  attacker.action = 'idle';
  attacker.actionTimer = 0;
  attacker.moveId = null;
  attacker.throwPartner = null;
  attacker.vx = -attacker.facing * 4.8;
  attacker.stunTimer = 0.16;

  sim.calloutText = lockKind === 'arm' ? 'ARM LOCK BREAK!' : lockKind === 'leg' ? 'LEG LOCK BREAK!' : 'THROW BREAK!';
  sim.calloutTimer = 1.05;
  sim.cameraShake = Math.min(1, sim.cameraShake + 0.35);
  sim.events.push({
    type: lockKind ? 'lock_break' : 'throw_break',
    attacker: defender.slot,
    x: (attacker.x + defender.x) * 0.5,
    y: lockKind === 'leg' ? 0.65 : 1.35,
    z: defender.z,
  });
}

function applyFighterInput(
  sim: SimulationState,
  fighter: FighterState,
  opponent: FighterState,
  input: InputState,
  dt: number
): void {
  if (sim.roundPhase !== 'fight') {
    fighter.vx *= Math.exp(-10 * dt);
    fighter.vz *= Math.exp(-10 * dt);
    return;
  }

  // Throw & Submission Lock Break checks (exact timing + matching limb button!)
  if (fighter.action === 'thrown' && fighter.throwBreakTimer > 0) {
    if (input.lpJustPressed || input.rpJustPressed || input.throwJustPressed) {
      triggerThrowBreak(sim, fighter, opponent);
      return;
    }
  }
  if (fighter.action === 'arm_locked' && fighter.throwBreakTimer > 0) {
    if (input.lpJustPressed || input.rpJustPressed) {
      triggerThrowBreak(sim, fighter, opponent, 'arm');
      return;
    }
  }
  if (fighter.action === 'leg_locked' && fighter.throwBreakTimer > 0) {
    if (input.lkJustPressed || input.rkJustPressed) {
      triggerThrowBreak(sim, fighter, opponent, 'leg');
      return;
    }
  }

  // Wake-up Rise Kick or Roll while grounded on non-KO knockdown
  if (fighter.action === 'knockdown' && fighter.hp > 0 && fighter.actionTimer > 0.32) {
    if (input.lkJustPressed || input.rkJustPressed || input.lpJustPressed) {
      beginMove(sim, fighter, 'rise_kick');
      return;
    }
    if (input.left || input.right) {
      fighter.action = 'wakeup';
      fighter.actionTimer = 0;
      fighter.invulnTimer = 0.32;
      fighter.vx = (input.right ? 1 : -1) * 4.2;
      return;
    }
  }

  if (input.rageJustPressed) {
    fighter.queuedAction = 'rage';
    fighter.queueTimer = INPUT_BUFFER_DURATION;
  } else if (input.heatJustPressed) {
    fighter.queuedAction = 'heat';
    fighter.queueTimer = INPUT_BUFFER_DURATION;
  } else if (input.armLockJustPressed) {
    fighter.queuedAction = 'arm_lock';
    fighter.queueTimer = INPUT_BUFFER_DURATION;
  } else if (input.legLockJustPressed) {
    fighter.queuedAction = 'leg_lock';
    fighter.queueTimer = INPUT_BUFFER_DURATION;
  } else if (input.throwJustPressed) {
    fighter.queuedAction = 'throw';
    fighter.queueTimer = INPUT_BUFFER_DURATION;
  } else if (input.lpJustPressed) {
    fighter.queuedAction = 'lp';
    fighter.queueTimer = INPUT_BUFFER_DURATION;
  } else if (input.rpJustPressed) {
    fighter.queuedAction = 'rp';
    fighter.queueTimer = INPUT_BUFFER_DURATION;
  } else if (input.lkJustPressed) {
    fighter.queuedAction = 'lk';
    fighter.queueTimer = INPUT_BUFFER_DURATION;
  } else if (input.rkJustPressed) {
    fighter.queuedAction = 'rk';
    fighter.queueTimer = INPUT_BUFFER_DURATION;
  } else if (input.dashFwdJustPressed) {
    fighter.queuedAction = 'dash_fwd';
    fighter.queueTimer = INPUT_BUFFER_DURATION;
  } else if (input.dashBackJustPressed) {
    fighter.queuedAction = 'dash_back';
    fighter.queueTimer = INPUT_BUFFER_DURATION;
  } else if (input.tauntJustPressed) {
    fighter.queuedAction = 'taunt';
    fighter.queueTimer = INPUT_BUFFER_DURATION;
  } else if (input.jumpJustPressed) {
    fighter.queuedAction = 'jump';
    fighter.queueTimer = INPUT_BUFFER_DURATION;
  } else if (input.sidestepJustPressed) {
    fighter.queuedAction = 'sidestep';
    fighter.queueTimer = INPUT_BUFFER_DURATION;
  }

  if (fighter.queueTimer > 0) {
    fighter.queueTimer -= dt;
    if (fighter.queueTimer <= 0) fighter.queuedAction = null;
  }

  const holdingBack = (fighter.facing === 1 && input.left) || (fighter.facing === -1 && input.right);
  const canStart = fighter.y <= 0.02 && (isFreeToAct(fighter) || canCancelIntoCombo(fighter));

  // Rage Art (below 28% HP, once per round)
  if (fighter.queuedAction === 'rage' && canStart && fighter.inRage && !fighter.rageUsedThisRound) {
    fighter.queuedAction = null;
    beginMove(sim, fighter, 'rage_art');
    return;
  }

  // Heat Burst / Heat Smash
  if (fighter.queuedAction === 'heat' && canStart) {
    fighter.queuedAction = null;
    if (fighter.heatActive && fighter.heatEnergy > 5) {
      beginMove(sim, fighter, 'heat_smash');
      return;
    }
    if (!fighter.heatUsedThisRound) {
      beginMove(sim, fighter, 'heat_burst');
      return;
    }
  }

  // Throw / Arm Lock / Leg Lock Grapples
  if (fighter.queuedAction === 'arm_lock' && fighter.y <= 0.02 && isFreeToAct(fighter)) {
    fighter.queuedAction = null;
    beginMove(sim, fighter, 'arm_lock');
    return;
  }
  if (fighter.queuedAction === 'leg_lock' && fighter.y <= 0.02 && isFreeToAct(fighter)) {
    fighter.queuedAction = null;
    beginMove(sim, fighter, 'leg_lock');
    return;
  }
  if (fighter.queuedAction === 'throw' && fighter.y <= 0.02 && isFreeToAct(fighter)) {
    fighter.queuedAction = null;
    beginMove(sim, fighter, 'throw_grapple');
    return;
  }

  // Standard & Chained 4-limb Tekken attacks
  if (
    fighter.queuedAction === 'lp' ||
    fighter.queuedAction === 'rp' ||
    fighter.queuedAction === 'lk' ||
    fighter.queuedAction === 'rk'
  ) {
    if (canStart) {
      const actionType = fighter.queuedAction;
      fighter.queuedAction = null;
      const moveId = resolveTekkenMove(fighter, actionType, input.down);
      beginMove(sim, fighter, moveId);
      return;
    }
  }

  // Forward Dash / Korean Backdash
  if (
    (fighter.queuedAction === 'dash_fwd' || fighter.queuedAction === 'dash_back') &&
    fighter.y <= 0.02 &&
    fighter.dashCooldown <= 0 &&
    isFreeToAct(fighter)
  ) {
    const isFwd = fighter.queuedAction === 'dash_fwd';
    fighter.queuedAction = null;
    fighter.action = isFwd ? 'dash_fwd' : 'dash_back';
    fighter.actionTimer = 0;
    fighter.dashCooldown = DASH_COOLDOWN;
    fighter.vx = (isFwd ? fighter.facing : -fighter.facing) * (isFwd ? DASH_FWD_SPEED : DASH_BACK_SPEED) * fighter.speedMult;
    fighter.squashX = 1.12;
    fighter.squashY = 0.9;
    sim.events.push({ type: 'dash', attacker: fighter.slot, x: fighter.x, y: 0.2, z: fighter.z });
    return;
  }

  // Taunt
  if (fighter.queuedAction === 'taunt' && fighter.y <= 0.02 && isFreeToAct(fighter)) {
    fighter.queuedAction = null;
    fighter.action = 'taunt';
    fighter.actionTimer = 0;
    sim.events.push({ type: 'taunt', attacker: fighter.slot, x: fighter.x, y: 1.5, z: fighter.z });
    return;
  }

  if (fighter.queuedAction === 'jump' && fighter.y <= 0.02 && isFreeToAct(fighter)) {
    fighter.queuedAction = null;
    fighter.action = 'jump';
    fighter.actionTimer = 0;
    fighter.vy = JUMP_VELOCITY;
    fighter.squashX = 0.84;
    fighter.squashY = 1.18;
    const moveDir = (input.right ? 1 : 0) - (input.left ? 1 : 0);
    fighter.vx = moveDir * WALK_FWD_SPEED * fighter.speedMult * 0.92;
    sim.events.push({ type: 'jump', attacker: fighter.slot, x: fighter.x, y: 0, z: fighter.z });
    return;
  }

  if (
    fighter.queuedAction === 'sidestep' &&
    fighter.y <= 0.02 &&
    fighter.sidestepCooldown <= 0 &&
    isFreeToAct(fighter)
  ) {
    fighter.queuedAction = null;
    fighter.action = 'sidestep';
    fighter.actionTimer = 0;
    fighter.sidestepCooldown = SIDESTEP_COOLDOWN;
    fighter.invulnTimer = 0.22;
    if (input.up) fighter.sidestepDir = -1;
    else if (input.down) fighter.sidestepDir = 1;
    else fighter.sidestepDir = fighter.z > 0.3 ? -1 : fighter.z < -0.3 ? 1 : fighter.sidestepDir === 1 ? -1 : 1;
    fighter.vz = fighter.sidestepDir * SIDESTEP_SPEED * fighter.speedMult;
    fighter.vx = fighter.facing * 1.15;
    sim.events.push({ type: 'sidestep', attacker: fighter.slot, x: fighter.x, y: 0.4, z: fighter.z });
    return;
  }

  if (!isFreeToAct(fighter)) return;

  if (input.block && fighter.y <= 0.02) {
    fighter.action = 'block';
    fighter.vx *= Math.exp(-14 * dt);
    return;
  }

  if (input.down && fighter.y <= 0.02) {
    fighter.action = 'crouch';
    fighter.vx *= Math.exp(-14 * dt);
    return;
  }

  const moveX = (input.right ? 1 : 0) - (input.left ? 1 : 0);
  if (moveX !== 0) {
    const movingFwd = moveX === fighter.facing;
    const baseSpeed = movingFwd ? WALK_FWD_SPEED : WALK_BACK_SPEED;
    fighter.vx = moveX * baseSpeed * fighter.speedMult;
    fighter.action = movingFwd ? 'walk_fwd' : 'walk_back';
    fighter.walkDistance += Math.abs(fighter.vx) * dt;
  } else {
    fighter.vx *= Math.exp(-16 * dt);
    fighter.action = holdingBack && fighter.y <= 0.02 && input.block ? 'block' : 'idle';
  }
}

function resolveHitDetection(sim: SimulationState, attacker: FighterState, defender: FighterState): void {
  if (attacker.action !== 'attack' || !attacker.moveId || attacker.moveHitApplied) return;
  const spec = MOVES[attacker.moveId];
  if (attacker.moveTimer < spec.windup || attacker.moveTimer > spec.windup + spec.active) return;

  const dx = defender.x - attacker.x;
  const inFront = dx * attacker.facing >= -0.35;
  const xDist = Math.abs(dx);
  const zDist = Math.abs(defender.z - attacker.z);

  if (!inFront || xDist > spec.reach || zDist > spec.zTolerance) return;
  if (
    defender.invulnTimer > 0 ||
    defender.action === 'knockdown' ||
    defender.action === 'thrown' ||
    defender.action === 'arm_locked' ||
    defender.action === 'leg_locked'
  ) {
    return;
  }

  // Handle Throw & Submission Lock (Armbar / Ankle Lock) Connects!
  if (spec.isThrow) {
    if (defender.y > 0.5) return;
    if (spec.lockKind !== 'leg' && defender.action === 'crouch') return;

    attacker.moveHitApplied = true;
    attacker.actionTimer = 0;
    attacker.throwPartner = defender.slot;
    attacker.vx = 0;

    defender.actionTimer = 0;
    defender.moveId = null;
    defender.throwPartner = attacker.slot;
    defender.x = attacker.x + attacker.facing * 0.9;
    defender.z = attacker.z;
    defender.vx = 0;
    defender.vy = 0;

    if (spec.lockKind === 'arm') {
      attacker.action = 'arm_lock_hold';
      defender.action = 'arm_locked';
      defender.throwBreakTimer = LOCK_BREAK_WINDOW;
      sim.cinematicTimer = 0.62;
      sim.cinematicTarget = attacker.slot;
      sim.cinematicKind = 'throw';
      sim.calloutText = 'ARM LOCK!';
      sim.calloutTimer = 0.7;
      sim.events.push({
        type: 'lock_start',
        attacker: attacker.slot,
        x: (attacker.x + defender.x) * 0.5,
        y: 1.25,
        z: defender.z,
      });
    } else if (spec.lockKind === 'leg') {
      attacker.action = 'leg_lock_hold';
      defender.action = 'leg_locked';
      defender.throwBreakTimer = LOCK_BREAK_WINDOW;
      sim.cinematicTimer = 0.62;
      sim.cinematicTarget = attacker.slot;
      sim.cinematicKind = 'throw';
      sim.calloutText = 'LEG LOCK!';
      sim.calloutTimer = 0.7;
      sim.events.push({
        type: 'lock_start',
        attacker: attacker.slot,
        x: (attacker.x + defender.x) * 0.5,
        y: 0.65,
        z: defender.z,
      });
    } else {
      attacker.action = 'throw_hold';
      defender.action = 'thrown';
      defender.throwBreakTimer = THROW_BREAK_WINDOW;
      sim.cinematicTimer = 0.55;
      sim.cinematicTarget = attacker.slot;
      sim.cinematicKind = 'throw';
      sim.events.push({
        type: 'throw_start',
        attacker: attacker.slot,
        x: (attacker.x + defender.x) * 0.5,
        y: 1.35,
        z: defender.z,
      });
    }
    return;
  }

  if (spec.hitLow && !spec.hitHigh && defender.y > 0.45) return;
  if (!spec.hitLow && spec.hitHigh && defender.y > 2.45) return;

  attacker.moveHitApplied = true;
  attacker.telegraphingHeavy = false;

  const hitX = (attacker.x + defender.x) * 0.5;
  const hitY = Math.max(0.55, (spec.hitLow ? 0.55 : 1.35) + defender.y * 0.5);
  const hitZ = defender.z;

  // Low Parry check: crouching into a low strike right after pressing crouch flips attacker!
  if (spec.hitLow && !spec.hitHigh && defender.y <= 0.05 && defender.action === 'crouch' && defender.actionTimer < 0.28) {
    defender.action = 'low_parry';
    defender.actionTimer = 0;
    defender.stunTimer = 0;
    attacker.action = 'hitstun';
    attacker.moveId = null;
    attacker.stunTimer = 0.58;
    attacker.vx = -attacker.facing * 3.4;
    sim.hitstopTimer = Math.max(sim.hitstopTimer, 0.08);
    sim.calloutText = 'LOW PARRY!';
    sim.calloutTimer = 1.05;
    sim.cameraShake = Math.min(1, sim.cameraShake + 0.35);
    sim.events.push({ type: 'low_parry', attacker: defender.slot, x: hitX, y: 0.72, z: hitZ });
    return;
  }

  const isBlocking =
    defender.y <= 0.05 &&
    ((defender.action === 'block' || defender.action === 'walk_back') && !spec.hitLow
      ? true
      : defender.action === 'crouch' && spec.hitLow);

  const heatMult = attacker.heatActive ? 1.15 : 1.0;
  const rageMult = attacker.inRage ? 1.2 : 1.0;
  const finalDamage = Math.round(spec.damage * attacker.powerMult * heatMult * rageMult);

  if (isBlocking) {
    const chip = attacker.heatActive ? Math.ceil(spec.chipDamage * 1.6) : spec.chipDamage;
    const prevHp = defender.hp;
    defender.hp = Math.max(1, defender.hp - chip);
    const actualChip = prevHp - defender.hp;
    if (actualChip > 0) {
      defender.recoverableHp = Math.min(defender.maxHp - defender.hp, defender.recoverableHp + actualChip);
    }
    defender.vx = attacker.facing * spec.knockback * 0.52;
    defender.stunTimer = spec.blockstun;
    defender.action = 'block';
    defender.actionTimer = 0;
    sim.hitstopTimer = Math.max(sim.hitstopTimer, spec.hitstop * 0.6);
    sim.cameraShake = Math.min(1, sim.cameraShake + (spec.heavy ? 0.28 : 0.12));
    sim.events.push({ type: 'block', x: hitX, y: hitY, z: hitZ, attacker: attacker.slot, damage: actualChip });
    return;
  }

  const isCounter = defender.action === 'attack' && defender.moveId !== null && !MOVES[defender.moveId].armor;
  const totalDmg = isCounter ? Math.round(finalDamage * 1.2) : finalDamage;

  if (attacker.recoverableHp > 0) {
    const heal = Math.min(attacker.recoverableHp, Math.max(2, Math.round(totalDmg * 0.35)));
    attacker.hp = Math.min(attacker.maxHp, attacker.hp + heal);
    attacker.recoverableHp = Math.max(0, attacker.recoverableHp - heal);
  }

  // Armor check on defender Power Crush moves
  const defenderArmored =
    defender.action === 'attack' &&
    defender.moveId !== null &&
    Boolean(MOVES[defender.moveId].armor) &&
    defender.moveTimer < MOVES[defender.moveId].windup + MOVES[defender.moveId].active;

  const prevDefHp = defender.hp;
  defender.hp = Math.max(0, defender.hp - totalDmg);
  const actualLoss = prevDefHp - defender.hp;
  defender.recoverableHp = Math.min(
    defender.maxHp - defender.hp,
    defender.recoverableHp + Math.round(actualLoss * spec.recoverableRatio)
  );
  defender.hitFlashTimer = 0.095;

  if (defenderArmored && defender.hp > 0) {
    sim.calloutText = 'POWER CRUSH';
    sim.calloutTimer = 0.85;
    sim.events.push({ type: 'power_crush', attacker: defender.slot, x: hitX, y: hitY, z: hitZ });
  } else {
    defender.moveId = null;
    defender.telegraphingHeavy = false;
    defender.vx = attacker.facing * spec.knockback;
    if (spec.launchY > 0) defender.vy = Math.max(defender.vy, spec.launchY);
    if (defender.hp <= 0) {
      defender.action = 'knockdown';
    } else if (spec.tornado && !defender.tornadoUsed) {
      defender.action = 'juggle_spin';
      defender.tornadoUsed = true;
      defender.vy = Math.max(defender.vy, 7.6);
      sim.cinematicTimer = 0.36;
      sim.cinematicTarget = defender.slot;
      sim.cinematicKind = 'tornado';
      sim.calloutText = 'TORNADO!';
      sim.calloutTimer = 0.95;
      sim.events.push({ type: 'tornado', attacker: attacker.slot, x: hitX, y: hitY, z: hitZ });
    } else if (defender.y > 0.25 && spec.launchY > 0) {
      defender.action = 'juggle_spin';
    } else {
      defender.action = 'hitstun';
    }
    defender.actionTimer = 0;
    defender.stunTimer = isCounter ? spec.hitstun * 1.2 : spec.hitstun;
    defender.squashX = 1.2;
    defender.squashY = 0.82;
  }

  if (!defender.inRage && !defender.rageUsedThisRound && defender.hp > 0 && defender.hp <= RAGE_THRESHOLD) {
    defender.inRage = true;
    sim.calloutText = `${defender.id.toUpperCase()} · RAGE`;
    sim.calloutTimer = 1.2;
    sim.events.push({ type: 'rage_activate', attacker: defender.slot, x: defender.x, y: 1.3, z: defender.z });
  }

  attacker.comboCount += 1;
  attacker.comboDamage += totalDmg;
  attacker.comboTimer = 1.6;
  if (spec.comboTag) {
    attacker.lastComboName = spec.comboTag;
    sim.events.push({
      type: 'combo_complete',
      attacker: attacker.slot,
      comboName: spec.comboTag,
      comboCount: attacker.comboCount,
      x: hitX,
      y: hitY,
      z: hitZ,
    });
  }

  if (isCounter) {
    sim.calloutText = 'COUNTER HIT';
    sim.calloutTimer = 0.9;
    sim.events.push({ type: 'counter_hit', x: hitX, y: hitY, z: hitZ, attacker: attacker.slot });
  }

  if (attacker.slot === 'p1') {
    sim.totalDamageDealt += totalDmg;
    if (attacker.comboCount > sim.maxPlayerCombo) sim.maxPlayerCombo = attacker.comboCount;
  } else {
    sim.totalDamageTaken += totalDmg;
  }

  sim.hitstopTimer = Math.max(sim.hitstopTimer, spec.hitstop);
  sim.cameraShake = Math.min(1, sim.cameraShake + (spec.heavy ? 0.65 : 0.3));
  sim.events.push({
    type: spec.heavy ? 'heavy_hit' : 'hit',
    x: hitX,
    y: hitY,
    z: hitZ,
    attacker: attacker.slot,
    damage: totalDmg,
    comboCount: attacker.comboCount,
    facing: attacker.facing,
    trailColor: spec.trailColor,
    trailArc: spec.trailArc,
  });

  if (defender.hp <= 0 && sim.roundPhase === 'fight') {
    triggerKO(sim, defender.slot);
  }
}

function triggerKO(sim: SimulationState, loserSlot: 'p1' | 'p2'): void {
  const winner = loserSlot === 'p1' ? sim.p2 : sim.p1;
  const loser = loserSlot === 'p1' ? sim.p1 : sim.p2;
  winner.roundsWon += 1;
  winner.action = 'victory';
  winner.actionTimer = 0;
  loser.action = 'knockdown';
  loser.actionTimer = 0;
  loser.vy = Math.max(loser.vy, 5.8);
  loser.vx = -loser.facing * 6.4;

  sim.roundPhase = 'ko';
  sim.phaseTimer = 2.4;
  sim.timeScale = 0.22;
  sim.slowMoTimer = 1.75;
  sim.hitstopTimer = 0.11;
  sim.cameraShake = 1.0;
  sim.cinematicTarget = loserSlot;
  sim.cinematicKind = 'ko';
  sim.events.push({ type: 'ko', x: loser.x, y: 1.2, z: loser.z, attacker: winner.slot });
}

function updateFighterState(sim: SimulationState, fighter: FighterState, opponent: FighterState, dt: number): void {
  fighter.actionTimer += dt;
  if (fighter.hitFlashTimer > 0) fighter.hitFlashTimer = Math.max(0, fighter.hitFlashTimer - dt);
  if (fighter.sidestepCooldown > 0) fighter.sidestepCooldown = Math.max(0, fighter.sidestepCooldown - dt);
  if (fighter.dashCooldown > 0) fighter.dashCooldown = Math.max(0, fighter.dashCooldown - dt);
  if (fighter.invulnTimer > 0) fighter.invulnTimer = Math.max(0, fighter.invulnTimer - dt);
  if (fighter.wallSplatTimer > 0) fighter.wallSplatTimer = Math.max(0, fighter.wallSplatTimer - dt);
  if (fighter.throwBreakTimer > 0) fighter.throwBreakTimer = Math.max(0, fighter.throwBreakTimer - dt);

  if (fighter.comboWindow > 0) {
    fighter.comboWindow = Math.max(0, fighter.comboWindow - dt);
    if (fighter.comboWindow === 0) fighter.comboStep = 0;
  }
  if (fighter.comboTimer > 0) {
    fighter.comboTimer = Math.max(0, fighter.comboTimer - dt);
    if (fighter.comboTimer === 0) {
      fighter.comboCount = 0;
      fighter.comboDamage = 0;
      fighter.lastComboName = null;
    }
  }

  const pressuring =
    fighter.action === 'attack' ||
    fighter.action === 'throw_hold' ||
    fighter.action === 'arm_lock_hold' ||
    fighter.action === 'leg_lock_hold' ||
    opponent.action === 'hitstun' ||
    opponent.action === 'juggle_spin' ||
    opponent.action === 'block' ||
    opponent.action === 'knockdown';
  if (fighter.heatActive && !pressuring) {
    fighter.heatEnergy = Math.max(0, fighter.heatEnergy - HEAT_DRAIN_PER_SEC * dt);
    if (fighter.heatEnergy <= 0) fighter.heatActive = false;
  }

  if (fighter.trailHp > fighter.hp + fighter.recoverableHp) {
    const target = fighter.hp + fighter.recoverableHp;
    fighter.trailHp = Math.max(target, fighter.trailHp - Math.max(24, (fighter.trailHp - target) * 3.0) * dt);
  } else {
    fighter.trailHp = fighter.hp + fighter.recoverableHp;
  }

  if (fighter.recoverableHp > 0 && fighter.action === 'idle') {
    fighter.recoverableHp = Math.max(0, fighter.recoverableHp - 1.2 * dt);
  }

  const sqK = 1 - Math.exp(-14 * dt);
  fighter.squashX += (1 - fighter.squashX) * sqK;
  fighter.squashY += (1 - fighter.squashY) * sqK;

  if (fighter.action === 'throw_hold') {
    fighter.vx = 0;
    if (fighter.actionTimer >= THROW_HOLD_DURATION) {
      const target = opponent;
      const dmg = Math.round(MOVES.throw_grapple.damage * fighter.powerMult * (fighter.heatActive ? 1.15 : 1.0));
      target.hp = Math.max(0, target.hp - dmg);
      target.action = 'knockdown';
      target.actionTimer = 0;
      target.throwPartner = null;
      target.vx = fighter.facing * 6.8;
      target.vy = 5.4;
      target.hitFlashTimer = 0.14;
      fighter.action = 'idle';
      fighter.actionTimer = 0;
      fighter.throwPartner = null;
      fighter.comboCount += 1;
      fighter.comboDamage += dmg;
      fighter.comboTimer = 1.6;
      fighter.lastComboName = 'THROW SLAM';
      sim.totalDamageDealt += fighter.slot === 'p1' ? dmg : 0;
      sim.totalDamageTaken += fighter.slot === 'p2' ? dmg : 0;
      sim.hitstopTimer = 0.085;
      sim.cameraShake = 0.85;
      sim.events.push({
        type: 'throw_slam',
        attacker: fighter.slot,
        x: target.x,
        y: 0.45,
        z: target.z,
        damage: dmg,
      });
      if (target.hp <= 0 && sim.roundPhase === 'fight') triggerKO(sim, target.slot);
    }
  } else if (fighter.action === 'arm_lock_hold' || fighter.action === 'leg_lock_hold') {
    fighter.vx = 0;
    const isArm = fighter.action === 'arm_lock_hold';
    if (fighter.actionTimer >= LOCK_HOLD_DURATION) {
      const target = opponent;
      const moveSpec = isArm ? MOVES.arm_lock : MOVES.leg_lock;
      const dmg = Math.round(moveSpec.damage * fighter.powerMult * (fighter.heatActive ? 1.15 : 1.0));
      target.hp = Math.max(0, target.hp - dmg);
      target.action = 'knockdown';
      target.actionTimer = 0;
      target.throwPartner = null;
      target.throwBreakTimer = 0;
      target.vx = fighter.facing * 5.2;
      target.vy = isArm ? 4.2 : 3.2;
      target.hitFlashTimer = 0.16;
      fighter.action = 'idle';
      fighter.actionTimer = 0;
      fighter.throwPartner = null;
      fighter.comboCount += 1;
      fighter.comboDamage += dmg;
      fighter.comboTimer = 1.6;
      fighter.lastComboName = isArm ? 'IRON ARMBAR' : 'ANKLE LOCK';
      sim.totalDamageDealt += fighter.slot === 'p1' ? dmg : 0;
      sim.totalDamageTaken += fighter.slot === 'p2' ? dmg : 0;
      sim.calloutText = isArm ? 'ARM SNAP!' : 'LEG SNAP!';
      sim.calloutTimer = 1.1;
      sim.hitstopTimer = 0.095;
      sim.cameraShake = 0.9;
      sim.events.push({
        type: 'lock_snap',
        attacker: fighter.slot,
        x: target.x,
        y: isArm ? 1.0 : 0.45,
        z: target.z,
        damage: dmg,
      });
      if (target.hp <= 0 && sim.roundPhase === 'fight') triggerKO(sim, target.slot);
    }
  } else if (fighter.action === 'arm_locked' || fighter.action === 'leg_locked') {
    fighter.vx = 0;
    fighter.y = 0;
  } else if (fighter.action === 'thrown') {
    fighter.vx = 0;
    // Slight arc lift during throw slam sequence
    if (fighter.actionTimer > 0.16 && fighter.actionTimer < 0.46) {
      fighter.y = Math.sin(((fighter.actionTimer - 0.16) / 0.3) * Math.PI) * 1.45;
    } else {
      fighter.y = 0;
    }
  } else if (fighter.action === 'attack' && fighter.moveId) {
    const spec = MOVES[fighter.moveId];
    fighter.moveTimer += dt;
    fighter.vx *= Math.exp(-8.5 * dt);
    if (fighter.moveTimer >= spec.windup + spec.active + spec.recovery) {
      fighter.action = 'idle';
      fighter.moveId = null;
      fighter.telegraphingHeavy = false;
      fighter.actionTimer = 0;
    }
  } else if (fighter.action === 'dash_fwd' || fighter.action === 'dash_back') {
    fighter.vx *= Math.exp(-4.2 * dt);
    if (fighter.actionTimer >= DASH_DURATION) {
      fighter.action = 'idle';
      fighter.actionTimer = 0;
    }
  } else if (fighter.action === 'low_parry') {
    fighter.vx *= Math.exp(-10 * dt);
    if (fighter.actionTimer >= 0.3) {
      fighter.action = 'idle';
      fighter.actionTimer = 0;
    }
  } else if (fighter.action === 'taunt') {
    fighter.vx *= Math.exp(-12 * dt);
    if (fighter.actionTimer >= TAUNT_DURATION) {
      fighter.action = 'idle';
      fighter.actionTimer = 0;
    }
  } else if (fighter.action === 'sidestep') {
    fighter.vz *= Math.exp(-5.4 * dt);
    fighter.vx *= Math.exp(-10 * dt);
    if (fighter.actionTimer >= SIDESTEP_DURATION) {
      fighter.action = 'idle';
      fighter.actionTimer = 0;
    }
  } else if (fighter.action === 'hitstun' || fighter.action === 'juggle_spin') {
    fighter.stunTimer -= dt;
    fighter.vx *= Math.exp(-7 * dt);
    if (fighter.stunTimer <= 0 && fighter.y <= 0.02) {
      fighter.action = 'idle';
      fighter.actionTimer = 0;
      fighter.tornadoUsed = false;
    }
  } else if (fighter.action === 'knockdown') {
    fighter.vx *= Math.exp(-4.5 * dt);
    if (fighter.hp > 0 && sim.roundPhase === 'fight' && fighter.actionTimer >= 1.15 && fighter.y <= 0.02) {
      fighter.action = 'wakeup';
      fighter.actionTimer = 0;
      fighter.invulnTimer = 0.25;
      fighter.tornadoUsed = false;
    }
  } else if (fighter.action === 'wakeup') {
    fighter.vx *= Math.exp(-8 * dt);
    if (fighter.actionTimer >= WAKEUP_DURATION) {
      fighter.action = 'idle';
      fighter.actionTimer = 0;
    }
  } else if (fighter.action === 'block' || fighter.action === 'crouch') {
    fighter.vx *= Math.exp(-12 * dt);
    if (fighter.stunTimer > 0) fighter.stunTimer -= dt;
  } else if (fighter.action !== 'entrance') {
    if (fighter.action === 'walk_fwd' || fighter.action === 'walk_back' || fighter.action === 'idle') {
      fighter.vz = -fighter.z * 1.4;
    }
  }

  if (fighter.action !== 'thrown' && fighter.action !== 'arm_locked' && fighter.action !== 'leg_locked') {
    fighter.x += fighter.vx * dt;
    fighter.z += fighter.vz * dt;

    if (fighter.y > 0 || fighter.vy !== 0) {
      fighter.vy -= GRAVITY * dt;
      fighter.y += fighter.vy * dt;
      if (fighter.y <= 0) {
        fighter.y = 0;
        const landedHard = fighter.vy < -6;
        fighter.vy = 0;
        if (fighter.action === 'jump') {
          fighter.action = 'idle';
          fighter.actionTimer = 0;
        }
        if (landedHard) {
          fighter.squashX = 1.22;
          fighter.squashY = 0.78;
        }
      }
    }
  }

  // Tekken 8 Wall-Splat / Corner Lock
  const inSplatState = fighter.action === 'hitstun' || fighter.action === 'juggle_spin';
  if (fighter.x <= ARENA_BOUNDS.minX && fighter.vx < -3.0 && inSplatState && fighter.wallSplatTimer <= 0) {
    fighter.x = ARENA_BOUNDS.minX + 0.08;
    fighter.vx = 3.2;
    fighter.vy = Math.max(fighter.vy, 3.8);
    fighter.stunTimer = Math.max(fighter.stunTimer, 0.72);
    fighter.wallSplatTimer = 1.4;
    fighter.squashX = 0.78;
    fighter.squashY = 1.24;
    sim.wallLockSide = 'left';
    sim.wallLockTimer = 0.65;
    sim.calloutText = 'WALL SPLAT!';
    sim.calloutTimer = 0.95;
    sim.cameraShake = Math.min(1, sim.cameraShake + 0.55);
    sim.events.push({
      type: 'wall_splat',
      x: ARENA_BOUNDS.minX,
      y: Math.max(1.0, fighter.y + 1.0),
      z: fighter.z,
      attacker: opponent.slot,
    });
  } else if (fighter.x >= ARENA_BOUNDS.maxX && fighter.vx > 3.0 && inSplatState && fighter.wallSplatTimer <= 0) {
    fighter.x = ARENA_BOUNDS.maxX - 0.08;
    fighter.vx = -3.2;
    fighter.vy = Math.max(fighter.vy, 3.8);
    fighter.stunTimer = Math.max(fighter.stunTimer, 0.72);
    fighter.wallSplatTimer = 1.4;
    fighter.squashX = 0.78;
    fighter.squashY = 1.24;
    sim.wallLockSide = 'right';
    sim.wallLockTimer = 0.65;
    sim.calloutText = 'WALL SPLAT!';
    sim.calloutTimer = 0.95;
    sim.cameraShake = Math.min(1, sim.cameraShake + 0.55);
    sim.events.push({
      type: 'wall_splat',
      x: ARENA_BOUNDS.maxX,
      y: Math.max(1.0, fighter.y + 1.0),
      z: fighter.z,
      attacker: opponent.slot,
    });
  }

  fighter.x = Math.max(ARENA_BOUNDS.minX, Math.min(ARENA_BOUNDS.maxX, fighter.x));
  fighter.z = Math.max(ARENA_BOUNDS.minZ, Math.min(ARENA_BOUNDS.maxZ, fighter.z));
}

function resolveBodyPushApart(p1: FighterState, p2: FighterState): void {
  const locked = (f: FighterState) =>
    f.action === 'throw_hold' ||
    f.action === 'thrown' ||
    f.action === 'arm_lock_hold' ||
    f.action === 'arm_locked' ||
    f.action === 'leg_lock_hold' ||
    f.action === 'leg_locked';
  if (locked(p1) || locked(p2)) {
    return;
  }
  const zDist = Math.abs(p1.z - p2.z);
  if (zDist > 0.72 || Math.abs(p1.y - p2.y) > 1.35) return;
  const dx = p2.x - p1.x;
  const minSep = ARENA_BOUNDS.minSeparationX;
  const absDx = Math.abs(dx);
  if (absDx < minSep) {
    const push = (minSep - absDx) * 0.5;
    const sign = dx >= 0 ? 1 : -1;
    p1.x = Math.max(ARENA_BOUNDS.minX, p1.x - sign * push);
    p2.x = Math.min(ARENA_BOUNDS.maxX, p2.x + sign * push);
  }
}

export function stepSimulation(
  sim: SimulationState,
  playerInput: InputState,
  rawDt: number,
  useAi = true,
  manualP2Input?: InputState
): void {
  const dt = Math.min(Math.max(rawDt, 0), 0.05);
  sim.events.length = 0;

  sim.cameraShake = Math.max(0, sim.cameraShake - dt * 2.8);
  if (sim.cinematicTimer > 0) sim.cinematicTimer = Math.max(0, sim.cinematicTimer - dt);
  if (sim.calloutTimer > 0) {
    sim.calloutTimer = Math.max(0, sim.calloutTimer - dt);
    if (sim.calloutTimer <= 0) sim.calloutText = null;
  }
  if (sim.wallLockTimer > 0) {
    sim.wallLockTimer = Math.max(0, sim.wallLockTimer - dt);
    if (sim.wallLockTimer <= 0) sim.wallLockSide = null;
  }

  if (sim.hitstopTimer > 0) {
    sim.hitstopTimer = Math.max(0, sim.hitstopTimer - dt);
    return;
  }

  if (sim.slowMoTimer > 0) {
    sim.slowMoTimer = Math.max(0, sim.slowMoTimer - dt);
    if (sim.slowMoTimer <= 0.45) {
      sim.timeScale = Math.min(1, 0.22 + (0.45 - sim.slowMoTimer) * 1.73);
    }
  } else {
    sim.timeScale = 1;
  }

  const simDt = dt * sim.timeScale;

  if (sim.roundPhase === 'intro') {
    sim.phaseTimer -= dt;
    if (sim.phaseTimer <= 0) startRoundImmediately(sim);
  } else if (sim.roundPhase === 'fight') {
    sim.elapsedMatchTime += dt;
    sim.roundTimer = Math.max(0, sim.roundTimer - simDt);
    if (sim.roundTimer <= 0) {
      if (sim.p1.hp >= sim.p2.hp) triggerKO(sim, 'p2');
      else triggerKO(sim, 'p1');
    }
  } else if (sim.roundPhase === 'ko') {
    sim.phaseTimer -= dt;
    if (sim.phaseTimer <= 0) {
      if (sim.p1.roundsWon >= ROUNDS_TO_WIN || sim.p2.roundsWon >= ROUNDS_TO_WIN) {
        const winner = sim.p1.roundsWon >= ROUNDS_TO_WIN ? 'p1' : 'p2';
        sim.roundPhase = 'match_over';
        const hasNextChapter = sim.mode === 'story' && winner === 'p1' && sim.chapter < STORY_CHAPTERS.length;
        sim.lastSnapshot = {
          winner,
          mode: sim.mode,
          chapter: sim.chapter,
          p1Id: sim.p1.id,
          p2Id: sim.p2.id,
          arena: sim.arena,
          p1Rounds: sim.p1.roundsWon,
          p2Rounds: sim.p2.roundsWon,
          maxCombo: sim.maxPlayerCombo,
          damageDealt: Math.round(sim.totalDamageDealt),
          damageTaken: Math.round(sim.totalDamageTaken),
          matchTime: Math.round(sim.elapsedMatchTime),
          p2HpRemaining: Math.round(sim.p2.hp),
          storyClueUnlocked: sim.mode === 'story' && winner === 'p1',
          hasNextChapter,
        };
        sim.events.push({ type: winner === 'p1' ? 'victory' : 'defeat' });
      } else {
        resetForNextRound(sim);
      }
    }
  }

  updateFacing(sim);

  const p2Input = manualP2Input ?? (useAi ? buildAiInput(sim, simDt) : createEmptyInput());
  applyFighterInput(sim, sim.p1, sim.p2, playerInput, simDt);
  applyFighterInput(sim, sim.p2, sim.p1, p2Input, simDt);

  const p1PrevY = sim.p1.y;
  const p2PrevY = sim.p2.y;

  updateFighterState(sim, sim.p1, sim.p2, simDt);
  updateFighterState(sim, sim.p2, sim.p1, simDt);

  if (p1PrevY > 0.1 && sim.p1.y === 0) sim.events.push({ type: 'land', x: sim.p1.x, y: 0, z: sim.p1.z });
  if (p2PrevY > 0.1 && sim.p2.y === 0) sim.events.push({ type: 'land', x: sim.p2.x, y: 0, z: sim.p2.z });

  resolveBodyPushApart(sim.p1, sim.p2);

  if (sim.roundPhase === 'fight') {
    resolveHitDetection(sim, sim.p1, sim.p2);
    if (sim.roundPhase === 'fight') {
      resolveHitDetection(sim, sim.p2, sim.p1);
    }
  }
}

export function getHudState(sim: SimulationState): HudState {
  const p1Prof = getFighterProfile(sim.p1.id);
  const p2Prof = getFighterProfile(sim.p2.id);

  let phaseBanner: string | null = null;
  let phaseAccent: string | null = null;
  if (sim.roundPhase === 'intro') {
    phaseBanner = `ROUND ${sim.roundNumber}`;
    phaseAccent = '#f8fafc';
  } else if (sim.roundPhase === 'fight' && sim.phaseTimer > 0) {
    sim.phaseTimer = Math.max(0, sim.phaseTimer - 0.016);
    phaseBanner = 'FIGHT!';
    phaseAccent = '#fbbf24';
  } else if (sim.roundPhase === 'ko') {
    phaseBanner = 'K.O.';
    phaseAccent = '#f97316';
  }

  return {
    p1Id: sim.p1.id,
    p2Id: sim.p2.id,
    p1Name: p1Prof.name,
    p2Name: p2Prof.name,
    p1Hp: Math.round(sim.p1.hp),
    p1MaxHp: sim.p1.maxHp,
    p1RecoverableHp: Math.round(sim.p1.recoverableHp),
    p1TrailHp: Math.round(sim.p1.trailHp),
    p1Heat: Math.round(sim.p1.heatEnergy),
    p1HeatActive: sim.p1.heatActive,
    p1HeatUsed: sim.p1.heatUsedThisRound,
    p1InRage: sim.p1.inRage,
    p1RageUsed: sim.p1.rageUsedThisRound,
    p2Hp: Math.round(sim.p2.hp),
    p2MaxHp: sim.p2.maxHp,
    p2RecoverableHp: Math.round(sim.p2.recoverableHp),
    p2TrailHp: Math.round(sim.p2.trailHp),
    p2Heat: Math.round(sim.p2.heatEnergy),
    p2HeatActive: sim.p2.heatActive,
    p2HeatUsed: sim.p2.heatUsedThisRound,
    p2InRage: sim.p2.inRage,
    p2RageUsed: sim.p2.rageUsedThisRound,
    p1Rounds: sim.p1.roundsWon,
    p2Rounds: sim.p2.roundsWon,
    roundNumber: sim.roundNumber,
    roundTimer: Math.ceil(sim.roundTimer),
    roundPhase: sim.roundPhase,
    phaseBanner,
    phaseAccent,
    playerCombo: sim.p1.comboCount,
    playerComboDamage: Math.round(sim.p1.comboDamage),
    playerComboName: sim.p1.lastComboName,
    p2Telegraphing: sim.p2.telegraphingHeavy,
    winner: sim.lastSnapshot ? sim.lastSnapshot.winner : null,
    calloutText: sim.calloutText,
    calloutTimer: sim.calloutTimer,
    targetLocked: Math.abs(sim.p2.x - sim.p1.x) < 4.4 && sim.roundPhase === 'fight',
    wallLockFlash: sim.wallLockTimer > 0 ? sim.wallLockSide : null,
    lockBreakPrompt:
      sim.p1.action === 'arm_locked' && sim.p1.throwBreakTimer > 0
        ? {
            kind: 'arm',
            label: 'ARM LOCK!',
            keyHint: 'BREAK: U / I (LP / RP)',
            progress: Math.max(0, Math.min(1, sim.p1.throwBreakTimer / LOCK_BREAK_WINDOW)),
          }
        : sim.p1.action === 'leg_locked' && sim.p1.throwBreakTimer > 0
          ? {
              kind: 'leg',
              label: 'LEG LOCK!',
              keyHint: 'BREAK: J / K (LK / RK)',
              progress: Math.max(0, Math.min(1, sim.p1.throwBreakTimer / LOCK_BREAK_WINDOW)),
            }
          : null,
  };
}
