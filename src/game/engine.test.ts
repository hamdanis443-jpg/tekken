import test from 'node:test';
import assert from 'node:assert/strict';
import {
  createEmptyInput,
  createSimulation,
  startRoundImmediately,
  stepSimulation,
} from './engine';

function tick(
  sim: ReturnType<typeof createSimulation>,
  seconds: number,
  p1 = createEmptyInput(),
  p2 = createEmptyInput()
) {
  const step = 1 / 60;
  const frames = Math.max(1, Math.round(seconds / step));
  for (let i = 0; i < frames; i++) {
    stepSimulation(sim, p1, step, false, p2);
    p1.lpJustPressed = false;
    p1.rpJustPressed = false;
    p1.lkJustPressed = false;
    p1.rkJustPressed = false;
    p1.throwJustPressed = false;
    p1.armLockJustPressed = false;
    p1.legLockJustPressed = false;
    p1.jumpJustPressed = false;
    p1.sidestepJustPressed = false;
    p1.dashFwdJustPressed = false;
    p1.dashBackJustPressed = false;
    p1.tauntJustPressed = false;
    p1.heatJustPressed = false;
    p1.rageJustPressed = false;
    p2.lpJustPressed = false;
    p2.rpJustPressed = false;
    p2.lkJustPressed = false;
    p2.rkJustPressed = false;
    p2.throwJustPressed = false;
    p2.armLockJustPressed = false;
    p2.legLockJustPressed = false;
    p2.jumpJustPressed = false;
    p2.sidestepJustPressed = false;
    p2.dashFwdJustPressed = false;
    p2.dashBackJustPressed = false;
    p2.tauntJustPressed = false;
    p2.heatJustPressed = false;
    p2.rageJustPressed = false;
  }
}

test('Tekken 8 U -> I -> U chains Iron Flurry combo launcher', () => {
  const sim = createSimulation('versus', 'zayan', 'rook', 'rooftop');
  startRoundImmediately(sim);
  sim.p1.x = -0.7;
  sim.p2.x = 0.7;

  const p1 = createEmptyInput();
  p1.lpJustPressed = true;
  tick(sim, 0.2, p1);
  assert.equal(sim.p1.moveId, 'jab_l');

  p1.rpJustPressed = true;
  tick(sim, 0.24, p1);
  assert.equal(sim.p1.moveId, 'jab_r');

  p1.lpJustPressed = true;
  tick(sim, 0.28, p1);
  assert.equal(sim.p1.moveId, 'uppercut');
  assert.equal(sim.p1.lastComboName, 'Iron Flurry');
});

test('Tekken 8 U -> I -> K chains Crimson Edge spinning roundhouse', () => {
  const sim = createSimulation('versus', 'meher', 'vex', 'ridge');
  startRoundImmediately(sim);
  sim.p1.x = -0.7;
  sim.p2.x = 0.7;

  const p1 = createEmptyInput();
  p1.lpJustPressed = true;
  tick(sim, 0.2, p1);
  p1.rpJustPressed = true;
  tick(sim, 0.24, p1);
  p1.rkJustPressed = true;
  tick(sim, 0.28, p1);
  assert.equal(sim.p1.moveId, 'roundhouse');
  assert.equal(sim.p1.lastComboName, 'Crimson Edge');
});

test('Heat Burst activates Heat mode and second Heat press triggers Heat Smash', () => {
  const sim = createSimulation('versus', 'zayan', 'rook', 'rooftop');
  startRoundImmediately(sim);
  sim.p1.x = -0.8;
  sim.p2.x = 0.8;

  const p1 = createEmptyInput();
  p1.heatJustPressed = true;
  tick(sim, 0.55, p1);
  assert.equal(sim.p1.heatActive, true, 'Heat Burst should activate Heat state');
  assert.equal(sim.p1.heatUsedThisRound, true);

  tick(sim, 0.25);
  p1.heatJustPressed = true;
  tick(sim, 0.35, p1);
  assert.equal(sim.p1.moveId, 'heat_smash');
  assert.equal(sim.p1.heatActive, false, 'Heat Smash consumes Heat state');
  assert.equal(sim.p2.hp < 70, true, 'Heat Burst + Heat Smash should deal heavy damage');
});

test('Rage activates below 28% HP and Rage Art delivers massive comeback hit', () => {
  const sim = createSimulation('versus', 'zayan', 'vex', 'penthouse');
  startRoundImmediately(sim);
  sim.p1.x = -0.8;
  sim.p2.x = 0.8;
  sim.p1.hp = 32;

  const p2 = createEmptyInput();
  p2.lpJustPressed = true;
  tick(sim, 0.35, createEmptyInput(), p2);
  assert.equal(sim.p1.inRage, true, 'Dropping below 28 HP must activate Rage');

  const p1 = createEmptyInput();
  p1.rageJustPressed = true;
  tick(sim, 0.6, p1);
  assert.equal(sim.p1.rageUsedThisRound, true);
  assert.equal(sim.p2.hp <= 62, true, 'Rage Art must deal heavy cinematic damage');
});

test('blocking chip damage leaves recoverable white health that heals on offense', () => {
  const sim = createSimulation('versus', 'zayan', 'rook', 'rooftop');
  startRoundImmediately(sim);
  sim.p1.x = -0.75;
  sim.p2.x = 0.75;

  const p1 = createEmptyInput();
  const p2 = createEmptyInput();
  p1.block = true;
  p2.rpJustPressed = true;
  tick(sim, 0.35, p1, p2);
  assert.equal(sim.p1.recoverableHp > 0, true, 'Blocked hit must create white recoverable health');

  const hpBefore = sim.p1.hp;
  p1.block = false;
  p1.rpJustPressed = true;
  tick(sim, 0.35, p1, createEmptyInput());
  assert.equal(sim.p1.hp >= hpBefore, true, 'Offensive hit should recover white health');
});

test('Story Mode chapter progression advances until Final Chapter', () => {
  const sim = createSimulation('story', 'zayan', 'rook', 'rooftop', 1);
  startRoundImmediately(sim);
  for (let round = 0; round < 2; round++) {
    sim.p1.x = -0.6;
    sim.p2.x = 0.6;
    sim.p2.hp = 5;
    const p1 = createEmptyInput();
    p1.lpJustPressed = true;
    tick(sim, 0.35, p1);
    tick(sim, 3.8);
  }
  assert.equal(sim.roundPhase, 'match_over');
  assert.equal(sim.lastSnapshot?.winner, 'p1');
  assert.equal(sim.lastSnapshot?.hasNextChapter, true);
  assert.equal(sim.lastSnapshot?.storyClueUnlocked, true);
});

test('Tekken 8 Wall-Splat bounces opponent off wall barrier with extended lock stun', () => {
  const sim = createSimulation('versus', 'zayan', 'rook', 'rooftop');
  startRoundImmediately(sim);
  sim.p1.x = 5.0;
  sim.p2.x = 6.2;

  const p1 = createEmptyInput();
  p1.heatJustPressed = true;
  tick(sim, 0.4, p1);
  // Confirm p2 is knocked near right wall and splat triggers cleanly
  sim.p2.x = 6.42;
  sim.p2.vx = 5.5;
  sim.p2.action = 'hitstun';
  sim.p2.stunTimer = 0.25;
  sim.p2.wallSplatTimer = 0;
  stepSimulation(sim, createEmptyInput(), 1 / 60, false);

  assert.equal(sim.wallLockSide, 'right', 'Wall-splat should lock right wall');
  assert.equal(sim.p2.vx < 0, true, 'Opponent should bounce inward off the wall');
  assert.equal(sim.p2.stunTimer >= 0.65, true, 'Wall-splat should grant extended combo stun');
  assert.equal(sim.calloutText, 'WALL SPLAT!');
});

test('Throw Grapple lifts and slams opponent for heavy damage', () => {
  const sim = createSimulation('versus', 'zayan', 'rook', 'rooftop');
  startRoundImmediately(sim);
  sim.p1.x = -0.7;
  sim.p2.x = 0.7;

  const p1 = createEmptyInput();
  p1.throwJustPressed = true;
  tick(sim, 0.25, p1);
  assert.equal(sim.p1.action, 'throw_hold');
  assert.equal(sim.p2.action, 'thrown');

  tick(sim, 0.5);
  assert.equal(sim.p2.hp <= 78, true, 'Throw slam must deal heavy damage');
  assert.equal(sim.p2.action, 'knockdown');
});

test('Throw Break escapes incoming grapple when defender presses LP', () => {
  const sim = createSimulation('versus', 'zayan', 'rook', 'rooftop');
  startRoundImmediately(sim);
  sim.p1.x = -0.7;
  sim.p2.x = 0.7;

  const p1 = createEmptyInput();
  p1.throwJustPressed = true;
  tick(sim, 0.22, p1);
  assert.equal(sim.p2.action, 'thrown');

  const p2 = createEmptyInput();
  p2.lpJustPressed = true;
  tick(sim, 0.1, createEmptyInput(), p2);
  assert.equal(sim.calloutText, 'THROW BREAK!');
  assert.equal(sim.p2.hp, 100);
});

test('Tornado Kick chains from U -> I -> J and launches into juggle_spin', () => {
  const sim = createSimulation('versus', 'meher', 'vex', 'ridge');
  startRoundImmediately(sim);
  sim.p1.x = -0.7;
  sim.p2.x = 0.7;

  const p1 = createEmptyInput();
  p1.lpJustPressed = true;
  tick(sim, 0.2, p1);
  p1.rpJustPressed = true;
  tick(sim, 0.24, p1);
  p1.lkJustPressed = true;
  tick(sim, 0.3, p1);
  assert.equal(sim.p1.moveId, 'tornado_kick');
  assert.equal(sim.p2.action, 'juggle_spin');
  assert.equal(sim.calloutText, 'TORNADO!');
});

test('Double-tap Forward Dash and Backdash trigger crisp burst movement', () => {
  const sim = createSimulation('versus', 'zayan', 'rook', 'penthouse');
  startRoundImmediately(sim);
  const startX = sim.p1.x;

  const p1 = createEmptyInput();
  p1.dashFwdJustPressed = true;
  tick(sim, 0.12, p1);
  assert.equal(sim.p1.x > startX + 0.6, true, 'Forward dash must burst forward');

  tick(sim, 0.45);
  const backStartX = sim.p1.x;
  p1.dashBackJustPressed = true;
  tick(sim, 0.12, p1);
  assert.equal(sim.p1.x < backStartX - 0.5, true, 'Backdash must burst backward');
});

test('Arm Lock snaps for heavy damage if defender fails to break in time', () => {
  const sim = createSimulation('versus', 'zayan', 'rook', 'rooftop');
  startRoundImmediately(sim);
  sim.p1.x = -0.65;
  sim.p2.x = 0.65;

  const p1 = createEmptyInput();
  p1.armLockJustPressed = true;
  tick(sim, 0.25, p1);
  assert.equal(sim.p1.action, 'arm_lock_hold');
  assert.equal(sim.p2.action, 'arm_locked');

  tick(sim, 0.65);
  assert.equal(sim.p2.hp <= 76, true, 'Unbroken Arm Lock must snap for heavy damage');
  assert.equal(sim.p2.action, 'knockdown');
  assert.equal(sim.calloutText, 'ARM SNAP!');
});

test('Arm Lock breaks with LP/RP timing but NOT with wrong button LK', () => {
  const sim = createSimulation('versus', 'zayan', 'rook', 'rooftop');
  startRoundImmediately(sim);
  sim.p1.x = -0.65;
  sim.p2.x = 0.65;

  const p1 = createEmptyInput();
  p1.armLockJustPressed = true;
  tick(sim, 0.25, p1);
  assert.equal(sim.p2.action, 'arm_locked');

  // Wrong button LK must NOT break an arm lock
  const wrong = createEmptyInput();
  wrong.lkJustPressed = true;
  tick(sim, 0.08, createEmptyInput(), wrong);
  assert.equal(sim.p2.action, 'arm_locked', 'LK must not break an Arm Lock');

  // Matching punch button LP breaks cleanly with zero damage
  const p2 = createEmptyInput();
  p2.lpJustPressed = true;
  tick(sim, 0.08, createEmptyInput(), p2);
  assert.equal(sim.calloutText, 'ARM LOCK BREAK!');
  assert.equal(sim.p2.hp, 100);
});

test('Leg Lock breaks with LK/RK timing but NOT with wrong button LP', () => {
  const sim = createSimulation('versus', 'meher', 'rook', 'ridge');
  startRoundImmediately(sim);
  sim.p1.x = -0.65;
  sim.p2.x = 0.65;

  const p1 = createEmptyInput();
  p1.legLockJustPressed = true;
  tick(sim, 0.25, p1);
  assert.equal(sim.p2.action, 'leg_locked');

  // Wrong button LP must NOT break a leg lock
  const wrong = createEmptyInput();
  wrong.lpJustPressed = true;
  tick(sim, 0.08, createEmptyInput(), wrong);
  assert.equal(sim.p2.action, 'leg_locked', 'LP must not break a Leg Lock');

  // Matching kick button RK breaks cleanly with zero damage
  const p2 = createEmptyInput();
  p2.rkJustPressed = true;
  tick(sim, 0.08, createEmptyInput(), p2);
  assert.equal(sim.calloutText, 'LEG LOCK BREAK!');
  assert.equal(sim.p2.hp, 100);
});

test('Realistic martial arts chains: Muay Elbow, Body Hook, Side Kick, Spinning Heel, Hammer Crush, Double Palm', () => {
  // I -> U -> U => elbow_strike
  {
    const sim = createSimulation('versus', 'zayan', 'rook', 'rooftop');
    startRoundImmediately(sim);
    sim.p1.x = -0.7;
    sim.p2.x = 0.7;
    const p1 = createEmptyInput();
    p1.rpJustPressed = true;
    tick(sim, 0.22, p1);
    assert.equal(sim.p1.moveId, 'jab_r');
    p1.lpJustPressed = true;
    tick(sim, 0.26, p1);
    assert.equal(sim.p1.moveId, 'back_fist');
    p1.lpJustPressed = true;
    tick(sim, 0.26, p1);
    assert.equal(sim.p1.moveId, 'elbow_strike');
  }

  // ↓ + U => body_hook
  {
    const sim = createSimulation('versus', 'zayan', 'rook', 'rooftop');
    startRoundImmediately(sim);
    sim.p1.x = -0.7;
    sim.p2.x = 0.7;
    const p1 = createEmptyInput();
    p1.down = true;
    p1.lpJustPressed = true;
    tick(sim, 0.2, p1);
    assert.equal(sim.p1.moveId, 'body_hook');
  }

  // K -> J => side_kick
  {
    const sim = createSimulation('versus', 'meher', 'rook', 'ridge');
    startRoundImmediately(sim);
    sim.p1.x = -0.75;
    sim.p2.x = 0.75;
    const p1 = createEmptyInput();
    p1.rkJustPressed = true;
    tick(sim, 0.28, p1);
    assert.equal(sim.p1.moveId, 'kick_r');
    p1.lkJustPressed = true;
    tick(sim, 0.28, p1);
    assert.equal(sim.p1.moveId, 'side_kick');
  }

  // J -> K -> K => spinning_heel
  {
    const sim = createSimulation('versus', 'meher', 'vex', 'ridge');
    startRoundImmediately(sim);
    sim.p1.x = -0.75;
    sim.p2.x = 0.75;
    const p1 = createEmptyInput();
    p1.lkJustPressed = true;
    tick(sim, 0.24, p1);
    assert.equal(sim.p1.moveId, 'kick_l');
    p1.rkJustPressed = true;
    tick(sim, 0.28, p1);
    assert.equal(sim.p1.moveId, 'knee');
    p1.rkJustPressed = true;
    tick(sim, 0.28, p1);
    assert.equal(sim.p1.moveId, 'spinning_heel');
  }

  // U -> J -> I => hammer_fist
  {
    const sim = createSimulation('versus', 'rook', 'zayan', 'penthouse');
    startRoundImmediately(sim);
    sim.p1.x = -0.7;
    sim.p2.x = 0.7;
    const p1 = createEmptyInput();
    p1.lpJustPressed = true;
    tick(sim, 0.2, p1);
    assert.equal(sim.p1.moveId, 'jab_l');
    p1.lkJustPressed = true;
    tick(sim, 0.26, p1);
    assert.equal(sim.p1.moveId, 'palm_thrust');
    p1.rpJustPressed = true;
    tick(sim, 0.26, p1);
    assert.equal(sim.p1.moveId, 'hammer_fist');
  }

  // I -> J => double_palm
  {
    const sim = createSimulation('versus', 'zayan', 'vex', 'penthouse');
    startRoundImmediately(sim);
    sim.p1.x = -0.7;
    sim.p2.x = 0.7;
    const p1 = createEmptyInput();
    p1.rpJustPressed = true;
    tick(sim, 0.22, p1);
    assert.equal(sim.p1.moveId, 'jab_r');
    p1.lkJustPressed = true;
    tick(sim, 0.26, p1);
    assert.equal(sim.p1.moveId, 'double_palm');
  }
});

