import { forwardRef, useEffect, useImperativeHandle, useRef, useState } from 'react';
import * as THREE from 'three';
import { buildIronCrownArena } from './arena';
import { soundEngine } from './audio';
import { createEmptyInput, createSimulation, getHudState, stepSimulation } from './engine';
import { buildArenaEnvironmentMaps } from './environment';
import { applyFighterPose, buildFighterRig, type FighterRig } from './fighters';
import {
  hasAnyExternalModels,
  loadGltfFighter,
  updateGltfFighter,
  type LoadedGltfFighter,
} from './modelLoader';
import { createPostPipeline, type PostPipeline } from './postprocessing';
import type {
  AppScreen,
  ArenaId,
  FighterId,
  GameMode,
  HudState,
  InputState,
  MatchSnapshot,
  QualityLevel,
  SimulationState,
} from './types';
import { VfxSystem } from './vfx';

export type TouchHoldKey = 'left' | 'right' | 'down' | 'block';
export type TouchTapKey =
  | 'lp'
  | 'rp'
  | 'lk'
  | 'rk'
  | 'throw'
  | 'armLock'
  | 'legLock'
  | 'jump'
  | 'sidestep'
  | 'heat'
  | 'rage';

export interface StartMatchConfig {
  mode: GameMode;
  p1Id: FighterId;
  p2Id: FighterId;
  arena: ArenaId;
  chapter?: number;
}

export interface FightingStageHandle {
  startMatch: (cfg: StartMatchConfig) => void;
  setTouchHold: (key: TouchHoldKey, active: boolean) => void;
  triggerTouchTap: (key: TouchTapKey) => void;
}

interface FightingStageProps {
  screen: AppScreen;
  quality: QualityLevel;
  previewArena: ArenaId;
  previewP1: FighterId;
  previewP2: FighterId;
  onHudUpdate: (hud: HudState) => void;
  onMatchOver: (snapshot: MatchSnapshot) => void;
}

const _camTarget = new THREE.Vector3();
const _camDesired = new THREE.Vector3();

function detectSoftwareGl(): boolean {
  if (typeof document === 'undefined') return false;
  try {
    const gl = document.createElement('canvas').getContext('webgl2');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param) ?? '');
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return false;
  }
}

export const FightingStage = forwardRef<FightingStageHandle, FightingStageProps>(
  ({ screen, quality, previewArena, previewP1, previewP2, onHudUpdate, onMatchOver }, ref) => {
    const mountRef = useRef<HTMLDivElement | null>(null);
    const screenRef = useRef<AppScreen>(screen);
    const qualityRef = useRef<QualityLevel>(quality);
    const onHudRef = useRef(onHudUpdate);
    const onMatchOverRef = useRef(onMatchOver);
    const simRef = useRef<SimulationState>(createSimulation('versus', 'zayan', 'rook', 'rooftop', 1));
    const inputRef = useRef<InputState>(createEmptyInput());
    const touchHoldRef = useRef({ left: false, right: false, down: false, block: false });
    const swapSceneRef = useRef<((arena: ArenaId, p1Id: FighterId, p2Id: FighterId) => void) | null>(null);
    const setQualityRef = useRef<((q: QualityLevel) => void) | null>(null);
    const [contextLost, setContextLost] = useState(false);

    useEffect(() => {
      screenRef.current = screen;
    }, [screen]);

    useEffect(() => {
      qualityRef.current = quality;
      setQualityRef.current?.(quality);
    }, [quality]);

    useEffect(() => {
      onHudRef.current = onHudUpdate;
    }, [onHudUpdate]);

    useEffect(() => {
      onMatchOverRef.current = onMatchOver;
    }, [onMatchOver]);

    useEffect(() => {
      if (screen === 'title' || screen === 'select' || screen === 'story_intro') {
        swapSceneRef.current?.(previewArena, previewP1, previewP2);
      }
    }, [screen, previewArena, previewP1, previewP2]);

    useImperativeHandle(ref, () => ({
      startMatch(cfg: StartMatchConfig) {
        soundEngine.unlock();
        simRef.current = createSimulation(cfg.mode, cfg.p1Id, cfg.p2Id, cfg.arena, cfg.chapter ?? 1);
        inputRef.current = createEmptyInput();
        touchHoldRef.current = { left: false, right: false, down: false, block: false };
        swapSceneRef.current?.(cfg.arena, cfg.p1Id, cfg.p2Id);
        onHudRef.current(getHudState(simRef.current));
        soundEngine.playBell(`Round ${simRef.current.roundNumber}`);
      },
      setTouchHold(key: TouchHoldKey, active: boolean) {
        soundEngine.unlock();
        touchHoldRef.current[key] = active;
      },
      triggerTouchTap(key: TouchTapKey) {
        soundEngine.unlock();
        const inp = inputRef.current;
        if (key === 'lp') inp.lpJustPressed = true;
        else if (key === 'rp') inp.rpJustPressed = true;
        else if (key === 'lk') inp.lkJustPressed = true;
        else if (key === 'rk') inp.rkJustPressed = true;
        else if (key === 'throw') inp.throwJustPressed = true;
        else if (key === 'armLock') inp.armLockJustPressed = true;
        else if (key === 'legLock') inp.legLockJustPressed = true;
        else if (key === 'jump') inp.jumpJustPressed = true;
        else if (key === 'sidestep') inp.sidestepJustPressed = true;
        else if (key === 'heat') inp.heatJustPressed = true;
        else if (key === 'rage') inp.rageJustPressed = true;
      },
    }));

    useEffect(() => {
      const container = mountRef.current;
      if (!container) return;

      const isSoftwareGl = detectSoftwareGl();

      const renderer = new THREE.WebGLRenderer({
        antialias: !isSoftwareGl,
        powerPreference: 'high-performance',
      });
      renderer.outputColorSpace = THREE.SRGBColorSpace;
      renderer.toneMapping = THREE.ACESFilmicToneMapping;
      renderer.toneMappingExposure = 1.15;
      renderer.shadowMap.enabled = !isSoftwareGl && qualityRef.current === 'high';
      renderer.shadowMap.type = THREE.PCFSoftShadowMap;
      renderer.setPixelRatio(
        isSoftwareGl ? 1 : qualityRef.current === 'high' ? Math.min(window.devicePixelRatio || 1, 2) : 1
      );
      renderer.setSize(container.clientWidth || window.innerWidth, container.clientHeight || window.innerHeight);
      container.innerHTML = '';
      container.appendChild(renderer.domElement);

      const handleContextLost = (e: Event) => {
        e.preventDefault();
        setContextLost(true);
      };
      const handleContextRestored = () => setContextLost(false);
      renderer.domElement.addEventListener('webglcontextlost', handleContextLost);
      renderer.domElement.addEventListener('webglcontextrestored', handleContextRestored);

      const scene = new THREE.Scene();

      // Procedural linear HDR equirectangular environment maps tailored per arena!
      const envMaps = buildArenaEnvironmentMaps(renderer);
      scene.environment = envMaps.rooftop;

      const camera = new THREE.PerspectiveCamera(
        43,
        (container.clientWidth || window.innerWidth) / Math.max(1, container.clientHeight || window.innerHeight),
        0.2,
        150
      );
      camera.position.set(-1.6, 2.35, 9.3);
      camera.lookAt(-1.35, 1.55, 0);

      const maxAniso = renderer.capabilities.getMaxAnisotropy();
      const arena = buildIronCrownArena(scene, maxAniso, isSoftwareGl);
      const vfx = new VfxSystem();
      scene.add(vfx.group);

      // Localized Impact Accent Light (calibrated decay prevents blown-out white glare during attacks)
      const impactLight = new THREE.PointLight(0xfbbf24, 0, 7.2, 2.0);
      scene.add(impactLight);
      let impactLightIntensity = 0;

      // GPU Post-Processing (half-res Bloom + Cinematic Color Grading + OutputPass)
      const initW = container.clientWidth || window.innerWidth;
      const initH = Math.max(1, container.clientHeight || window.innerHeight);
      const post: PostPipeline | null = !isSoftwareGl
        ? createPostPipeline(renderer, scene, camera, initW, initH)
        : null;
      post?.setArenaGrade('rooftop');

      let impactAberration = 0;
      let impactFlash = 0;
      let impactBloomBoost = 0;
      const triggerImpactPulse = (
        x: number,
        y: number,
        z: number,
        colorHex: number,
        lightPower: number,
        aberration: number,
        flash: number,
        bloomBoost: number
      ) => {
        impactLight.position.set(x, y, z - 0.15);
        impactLight.color.setHex(colorHex);
        impactLightIntensity = Math.min(24, Math.max(impactLightIntensity, lightPower));
        impactAberration = Math.min(0.014, Math.max(impactAberration, aberration));
        impactFlash = Math.min(0.055, Math.max(impactFlash, flash));
        impactBloomBoost = Math.min(0.16, Math.max(impactBloomBoost, bloomBoost));
      };

      let p1Rig: FighterRig = buildFighterRig('zayan');
      let p2Rig: FighterRig = buildFighterRig('rook');
      let p1Gltf: LoadedGltfFighter | null = null;
      let p2Gltf: LoadedGltfFighter | null = null;
      let gltfGen = 0;

      const tryLoadOptionalGltf = (slot: 'p1' | 'p2', fighterId: FighterId) => {
        if (!hasAnyExternalModels()) return;
        const myGen = gltfGen;
        void loadGltfFighter(fighterId).then((loaded) => {
          if (disposed || myGen !== gltfGen || !loaded) {
            loaded?.dispose();
            return;
          }
          if (slot === 'p1') {
            if (p1Gltf) {
              scene.remove(p1Gltf.root);
              p1Gltf.dispose();
            }
            p1Gltf = loaded;
            p1Rig.root.visible = false;
            scene.add(loaded.root);
          } else {
            if (p2Gltf) {
              scene.remove(p2Gltf.root);
              p2Gltf.dispose();
            }
            p2Gltf = loaded;
            p2Rig.root.visible = false;
            scene.add(loaded.root);
          }
        });
      };

      const attachRig = (rig: FighterRig) => {
        scene.add(rig.root);
        scene.add(rig.contactShadow);
        scene.add(rig.auraRing);
      };
      const detachRig = (rig: FighterRig) => {
        scene.remove(rig.root);
        scene.remove(rig.contactShadow);
        scene.remove(rig.auraRing);
        rig.dispose();
      };

      attachRig(p1Rig);
      attachRig(p2Rig);
      applyFighterPose(p1Rig, simRef.current.p1, 0, 0.016, true);
      applyFighterPose(p2Rig, simRef.current.p2, 0, 0.016, true);
      tryLoadOptionalGltf('p1', 'zayan');
      tryLoadOptionalGltf('p2', 'rook');

      swapSceneRef.current = (arenaId: ArenaId, nextP1: FighterId, nextP2: FighterId) => {
        arena.setTheme(arenaId);
        scene.environment = envMaps[arenaId] ?? envMaps.rooftop;
        post?.setArenaGrade(arenaId);

        if (p1Rig.id !== nextP1) {
          gltfGen++;
          if (p1Gltf) {
            scene.remove(p1Gltf.root);
            p1Gltf.dispose();
            p1Gltf = null;
          }
          detachRig(p1Rig);
          p1Rig = buildFighterRig(nextP1);
          attachRig(p1Rig);
          simRef.current.p1.id = nextP1;
          tryLoadOptionalGltf('p1', nextP1);
        }
        if (p2Rig.id !== nextP2) {
          gltfGen++;
          if (p2Gltf) {
            scene.remove(p2Gltf.root);
            p2Gltf.dispose();
            p2Gltf = null;
          }
          detachRig(p2Rig);
          p2Rig = buildFighterRig(nextP2);
          attachRig(p2Rig);
          simRef.current.p2.id = nextP2;
          tryLoadOptionalGltf('p2', nextP2);
        }
        applyFighterPose(p1Rig, simRef.current.p1, 0, 0.016, true);
        applyFighterPose(p2Rig, simRef.current.p2, 0, 0.016, true);
      };

      setQualityRef.current = (q: QualityLevel) => {
        const high = q === 'high';
        renderer.setPixelRatio(isSoftwareGl ? 1 : high ? Math.min(window.devicePixelRatio || 1, 2) : 1);
        renderer.shadowMap.enabled = high && !isSoftwareGl;
        arena.setQuality(q, isSoftwareGl);
      };
      setQualityRef.current(qualityRef.current);

      if (!isSoftwareGl) renderer.compile(scene, camera);

      // Authentic Tekken 8 PC Keyboard Input Hub
      const keys = new Set<string>();
      const clearInputs = () => {
        keys.clear();
        touchHoldRef.current = { left: false, right: false, down: false, block: false };
      };

      let lastLeftTap = 0;
      let lastRightTap = 0;

      const onKeyDown = (e: KeyboardEvent) => {
        const code = e.code;
        if (
          code === 'ArrowLeft' ||
          code === 'ArrowRight' ||
          code === 'ArrowUp' ||
          code === 'ArrowDown' ||
          code === 'Space'
        ) {
          e.preventDefault();
        }
        soundEngine.unlock();

        const isNew = !keys.has(code);
        keys.add(code);
        if (screenRef.current !== 'playing' || !isNew) return;

        const nowMs = performance.now();
        const inp = inputRef.current;
        const p1Facing = simRef.current.p1.facing;

        // Double-tap Left / Right Dash & Korean Backdash
        if (code === 'KeyA' || code === 'ArrowLeft') {
          if (nowMs - lastLeftTap < 240) {
            if (p1Facing === -1) inp.dashFwdJustPressed = true;
            else inp.dashBackJustPressed = true;
            lastLeftTap = 0;
          } else {
            lastLeftTap = nowMs;
          }
        } else if (code === 'KeyD' || code === 'ArrowRight') {
          if (nowMs - lastRightTap < 240) {
            if (p1Facing === 1) inp.dashFwdJustPressed = true;
            else inp.dashBackJustPressed = true;
            lastRightTap = 0;
          } else {
            lastRightTap = nowMs;
          }
        }

        // Classic Tekken 8 4-limb U/I/J/K + Y Throw (U+I) + F Arm Lock (I+K) + G Leg Lock (U+J) + T Taunt
        if (code === 'KeyU' || code === 'KeyZ') {
          if (keys.has('KeyI')) inp.throwJustPressed = true;
          else if (keys.has('KeyJ')) inp.legLockJustPressed = true;
          else inp.lpJustPressed = true;
        } else if (code === 'KeyI' || code === 'KeyX') {
          if (keys.has('KeyU')) inp.throwJustPressed = true;
          else if (keys.has('KeyJ')) inp.heatJustPressed = true;
          else if (keys.has('KeyK')) inp.armLockJustPressed = true;
          else inp.rpJustPressed = true;
        } else if (code === 'KeyJ') {
          if (keys.has('KeyI')) inp.heatJustPressed = true;
          else if (keys.has('KeyU')) inp.legLockJustPressed = true;
          else inp.lkJustPressed = true;
        } else if (code === 'KeyK') {
          if (keys.has('KeyI')) inp.armLockJustPressed = true;
          else inp.rkJustPressed = true;
        } else if (code === 'KeyY') inp.throwJustPressed = true;
        else if (code === 'KeyF') inp.armLockJustPressed = true;
        else if (code === 'KeyG') inp.legLockJustPressed = true;
        else if (code === 'KeyT') inp.tauntJustPressed = true;
        // Movement, Jump, Sidestep
        else if (code === 'KeyW' || code === 'ArrowUp') inp.jumpJustPressed = true;
        else if (code === 'KeyQ' || code === 'KeyE' || code === 'ShiftLeft' || code === 'ShiftRight') {
          inp.sidestepJustPressed = true;
        }
        // Heat Burst / Smash (O or I+J) & Rage Art (Space / L)
        else if (code === 'KeyO') inp.heatJustPressed = true;
        else if (code === 'Space' || code === 'KeyL') inp.rageJustPressed = true;
      };

      const onKeyUp = (e: KeyboardEvent) => keys.delete(e.code);

      const onResize = () => {
        const w = container.clientWidth || window.innerWidth;
        const h = Math.max(1, container.clientHeight || window.innerHeight);
        camera.aspect = w / h;
        camera.updateProjectionMatrix();
        renderer.setSize(w, h);
        post?.setSize(w, h);
      };

      window.addEventListener('keydown', onKeyDown, { passive: false });
      window.addEventListener('keyup', onKeyUp);
      window.addEventListener('resize', onResize);
      window.addEventListener('blur', clearInputs);
      document.addEventListener('visibilitychange', clearInputs);

      let frameId = 0;
      let disposed = false;
      let lastTime = performance.now();
      let elapsed = 0;
      let hudThrottle = 0;
      let matchOverReported = false;
      let prevRoundPhase = simRef.current.roundPhase;
      let lookX = -1.35;
      let lookY = 1.55;
      let lookZ = 0;

      const afterDraw = (cb: () => void) => {
        const gl = renderer.getContext() as WebGL2RenderingContext;
        if (!gl || !gl.fenceSync) {
          frameId = window.setTimeout(cb, 80);
          return;
        }
        const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
        gl.flush();
        const poll = () => {
          if (disposed) return;
          const st = sync ? gl.getSyncParameter(sync, gl.SYNC_STATUS) : gl.SIGNALED;
          if (st === gl.UNSIGNALED) frameId = window.setTimeout(poll, 6);
          else {
            if (sync) gl.deleteSync(sync);
            frameId = window.setTimeout(cb, 80);
          }
        };
        frameId = window.setTimeout(poll, 6);
      };

      const processSimEvents = (sim: SimulationState) => {
        const lowQ = qualityRef.current === 'low';
        for (let i = 0; i < sim.events.length; i++) {
          const ev = sim.events[i];
          const attackerId = ev.attacker === 'p1' ? sim.p1.id : ev.attacker === 'p2' ? sim.p2.id : undefined;
          switch (ev.type) {
            case 'hit':
              soundEngine.playHit(false, attackerId);
              if (attackerId) soundEngine.playCharacterGrunt(attackerId, false);
              vfx.spawnHitSparks(ev.x ?? 0, ev.y ?? 1.2, ev.z ?? 0, false, lowQ);
              triggerImpactPulse(ev.x ?? 0, ev.y ?? 1.2, ev.z ?? 0, 0xfbbf24, 6.5, 0.002, 0.0, 0.03);
              break;
            case 'heavy_hit':
              soundEngine.playHit(true, attackerId);
              if (attackerId) soundEngine.playCharacterGrunt(attackerId, true);
              vfx.spawnHitSparks(ev.x ?? 0, ev.y ?? 1.2, ev.z ?? 0, true, lowQ);
              triggerImpactPulse(ev.x ?? 0, ev.y ?? 1.2, ev.z ?? 0, 0xf97316, 13.5, 0.006, 0.015, 0.08);
              break;
            case 'counter_hit':
              soundEngine.playCounterHit();
              vfx.spawnHitSparks(ev.x ?? 0, ev.y ?? 1.2, ev.z ?? 0, true, lowQ);
              triggerImpactPulse(ev.x ?? 0, ev.y ?? 1.2, ev.z ?? 0, 0xfde047, 15.5, 0.007, 0.02, 0.09);
              break;
            case 'block':
              soundEngine.playBlock();
              vfx.spawnBlockSparks(ev.x ?? 0, ev.y ?? 1.2, ev.z ?? 0, lowQ);
              triggerImpactPulse(ev.x ?? 0, ev.y ?? 1.2, ev.z ?? 0, 0x38bdf8, 7.5, 0.002, 0.0, 0.03);
              break;
            case 'low_parry':
              soundEngine.playCounterHit();
              vfx.spawnBlockSparks(ev.x ?? 0, ev.y ?? 0.7, ev.z ?? 0, lowQ);
              vfx.spawnShockRing(ev.x ?? 0, ev.y ?? 0.7, ev.z ?? 0, 0x22d3ee, 0.34);
              triggerImpactPulse(ev.x ?? 0, ev.y ?? 0.7, ev.z ?? 0, 0x22d3ee, 12.5, 0.005, 0.012, 0.07);
              break;
            case 'power_crush':
              soundEngine.playBlock();
              vfx.spawnShockRing(ev.x ?? 0, ev.y ?? 1.2, ev.z ?? 0, 0xf97316, 0.36);
              triggerImpactPulse(ev.x ?? 0, ev.y ?? 1.2, ev.z ?? 0, 0xf97316, 11.0, 0.004, 0.01, 0.06);
              break;
            case 'tornado':
              soundEngine.playHit(true, attackerId);
              vfx.spawnSlashArc(ev.x ?? 0, ev.y ?? 1.2, ev.z ?? 0, ev.facing ?? 1, 'spin', 0x38bdf8);
              vfx.spawnShockRing(ev.x ?? 0, ev.y ?? 1.2, ev.z ?? 0, 0x38bdf8, 0.38);
              triggerImpactPulse(ev.x ?? 0, ev.y ?? 1.2, ev.z ?? 0, 0x38bdf8, 14.5, 0.006, 0.015, 0.09);
              break;
            case 'throw_start':
              soundEngine.playBlock();
              vfx.spawnDust(ev.x ?? 0, ev.z ?? 0, 6);
              break;
            case 'throw_slam':
              soundEngine.playWallSplat();
              vfx.spawnHitSparks(ev.x ?? 0, ev.y ?? 0.5, ev.z ?? 0, true, lowQ);
              vfx.spawnShockRing(ev.x ?? 0, 0.45, ev.z ?? 0, 0xef4444, 0.42);
              vfx.spawnDust(ev.x ?? 0, ev.z ?? 0, 12);
              triggerImpactPulse(ev.x ?? 0, 0.6, ev.z ?? 0, 0xef4444, 16.0, 0.008, 0.02, 0.1);
              break;
            case 'throw_break':
            case 'lock_break':
              soundEngine.playCounterHit();
              vfx.spawnBlockSparks(ev.x ?? 0, ev.y ?? 1.35, ev.z ?? 0, lowQ);
              triggerImpactPulse(ev.x ?? 0, ev.y ?? 1.35, ev.z ?? 0, 0x22d3ee, 10.0, 0.003, 0.008, 0.05);
              break;
            case 'lock_start':
              soundEngine.playBlock();
              vfx.spawnDust(ev.x ?? 0, ev.z ?? 0, 8);
              triggerImpactPulse(ev.x ?? 0, ev.y ?? 1.0, ev.z ?? 0, 0xf43f5e, 9.0, 0.003, 0.008, 0.04);
              break;
            case 'lock_snap':
              soundEngine.playWallSplat();
              vfx.spawnHitSparks(ev.x ?? 0, ev.y ?? 0.8, ev.z ?? 0, true, lowQ);
              vfx.spawnShockRing(ev.x ?? 0, ev.y ?? 0.8, ev.z ?? 0, 0xf43f5e, 0.4);
              triggerImpactPulse(ev.x ?? 0, ev.y ?? 0.8, ev.z ?? 0, 0xf43f5e, 16.5, 0.008, 0.02, 0.1);
              break;
            case 'wall_splat':
              soundEngine.playWallSplat();
              arena.flashWall((ev.x ?? 0) < 0 ? 'left' : 'right');
              vfx.spawnHitSparks(ev.x ?? 0, ev.y ?? 1.2, ev.z ?? 0, true, lowQ);
              triggerImpactPulse(ev.x ?? 0, ev.y ?? 1.2, ev.z ?? 0, 0xf97316, 15.0, 0.007, 0.018, 0.09);
              break;
            case 'heat_burst':
            case 'heat_smash':
              soundEngine.playHeatBurst(attackerId);
              vfx.spawnHeatBurst(ev.x ?? 0, ev.y ?? 1.2, ev.z ?? 0);
              if (ev.trailArc) vfx.spawnSlashArc(ev.x ?? 0, ev.y ?? 1.2, ev.z ?? 0, ev.facing ?? 1, ev.trailArc, ev.trailColor);
              triggerImpactPulse(ev.x ?? 0, ev.y ?? 1.2, ev.z ?? 0, 0x22d3ee, 18.0, 0.009, 0.025, 0.12);
              break;
            case 'rage_activate':
            case 'rage_art':
              soundEngine.playRageArt(attackerId);
              vfx.spawnRageBurst(ev.x ?? 0, ev.y ?? 1.2, ev.z ?? 0);
              if (ev.trailArc) vfx.spawnSlashArc(ev.x ?? 0, ev.y ?? 1.2, ev.z ?? 0, ev.facing ?? 1, ev.trailArc, ev.trailColor);
              triggerImpactPulse(ev.x ?? 0, ev.y ?? 1.2, ev.z ?? 0, 0xef4444, 20.0, 0.011, 0.032, 0.14);
              break;
            case 'whiff':
            case 'wakeup_kick':
              soundEngine.playWhiff(attackerId);
              if (ev.trailArc && !lowQ) {
                vfx.spawnSlashArc(ev.x ?? 0, ev.y ?? 1.2, ev.z ?? 0, ev.facing ?? 1, ev.trailArc, ev.trailColor);
              }
              break;
            case 'dash':
              soundEngine.playSidestep();
              vfx.spawnDust(ev.x ?? 0, ev.z ?? 0, 7);
              break;
            case 'taunt':
              if (attackerId) soundEngine.playCharacterGrunt(attackerId, false);
              break;
            case 'jump':
              soundEngine.playJump();
              vfx.spawnDust(ev.x ?? 0, ev.z ?? 0, 5);
              break;
            case 'land':
              soundEngine.playLand();
              vfx.spawnDust(ev.x ?? 0, ev.z ?? 0, 6);
              break;
            case 'sidestep':
              soundEngine.playSidestep();
              vfx.spawnDust(ev.x ?? 0, ev.z ?? 0, 5);
              break;
            case 'telegraph':
              soundEngine.playTelegraph();
              break;
            case 'round_intro':
              soundEngine.playBell(`Round ${sim.roundNumber}`);
              break;
            case 'fight':
              soundEngine.playBell('Fight!');
              break;
            case 'ko':
              soundEngine.playKO();
              vfx.spawnKOBurst(ev.x ?? 0, ev.y ?? 1.2, ev.z ?? 0);
              triggerImpactPulse(ev.x ?? 0, ev.y ?? 1.2, ev.z ?? 0, 0xffedd5, 22.0, 0.013, 0.05, 0.16);
              break;
            default:
              break;
          }
        }
      };

      const tick = () => {
        if (disposed) return;
        const now = performance.now();
        const rawDt = Math.min((now - lastTime) / 1000, 0.05);
        lastTime = now;
        const curScreen = screenRef.current;

        if (curScreen !== 'paused') elapsed += rawDt;

        const sim = simRef.current;

        if (curScreen === 'playing') {
          if (sim.roundPhase !== 'match_over') matchOverReported = false;

          const inp = inputRef.current;
          inp.left = keys.has('KeyA') || keys.has('ArrowLeft') || touchHoldRef.current.left;
          inp.right = keys.has('KeyD') || keys.has('ArrowRight') || touchHoldRef.current.right;
          inp.up = keys.has('KeyW') || keys.has('ArrowUp');
          inp.down = keys.has('KeyS') || keys.has('ArrowDown') || touchHoldRef.current.down;
          inp.block = keys.has('KeyH') || touchHoldRef.current.block;

          stepSimulation(sim, inp, rawDt, true);

          inp.lpJustPressed = false;
          inp.rpJustPressed = false;
          inp.lkJustPressed = false;
          inp.rkJustPressed = false;
          inp.throwJustPressed = false;
          inp.armLockJustPressed = false;
          inp.legLockJustPressed = false;
          inp.jumpJustPressed = false;
          inp.sidestepJustPressed = false;
          inp.dashFwdJustPressed = false;
          inp.dashBackJustPressed = false;
          inp.tauntJustPressed = false;
          inp.heatJustPressed = false;
          inp.rageJustPressed = false;

          processSimEvents(sim);

          if (sim.roundPhase === 'match_over' && sim.lastSnapshot && !matchOverReported) {
            matchOverReported = true;
            onHudRef.current(getHudState(sim));
            onMatchOverRef.current(sim.lastSnapshot);
          } else {
            hudThrottle += rawDt;
            if (hudThrottle >= 0.05 || sim.roundPhase !== prevRoundPhase) {
              hudThrottle = 0;
              prevRoundPhase = sim.roundPhase;
              onHudRef.current(getHudState(sim));
            }
          }
        }

        if (curScreen !== 'paused') {
          arena.update(rawDt * (curScreen === 'playing' ? sim.timeScale : 1), elapsed);
          vfx.update(rawDt * (curScreen === 'playing' ? Math.max(0.35, sim.timeScale) : 1));
        }

        const animDt = curScreen === 'paused' ? 0 : rawDt * (curScreen === 'playing' ? sim.timeScale : 1);
        applyFighterPose(p1Rig, sim.p1, elapsed, animDt || 0.001);
        applyFighterPose(p2Rig, sim.p2, elapsed, animDt || 0.001);
        if (p1Gltf) updateGltfFighter(p1Gltf, sim.p1, animDt || 0.001);
        if (p2Gltf) updateGltfFighter(p2Gltf, sim.p2, animDt || 0.001);

        // Decay dynamic hit-impact light & post-processing impact pulses
        impactLightIntensity = Math.max(0, impactLightIntensity * Math.exp(-14 * rawDt));
        impactLight.intensity = impactLightIntensity;
        impactAberration *= Math.exp(-12 * rawDt);
        impactFlash *= Math.exp(-18 * rawDt);
        impactBloomBoost *= Math.exp(-9 * rawDt);

        // Camera Choreography + Cinematic Intro Sweep + Tekken 8 Zoom on Heat Burst / Rage Art / KO
        const isLandscape = camera.aspect >= 1.1;
        let targetFov = 43;

        if (curScreen === 'title') {
          const orbitX = -1.6 + Math.sin(elapsed * 0.24) * 1.1;
          const orbitZ = 8.9 + Math.cos(elapsed * 0.2) * 0.4;
          _camDesired.set(orbitX, 2.35, orbitZ);
          _camTarget.set(-1.35, 1.55, 0);
        } else if (curScreen === 'select') {
          // Center both rim-lit fighters right between the left/right Tekken flank cards & above the bottom dock
          const swayX = Math.sin(elapsed * 0.26) * 0.5;
          _camDesired.set(swayX, 1.88, isLandscape ? 8.4 : 10.6);
          _camTarget.set(0, 1.0, 0);
        } else if (curScreen === 'story_intro' || curScreen === 'story_outro') {
          _camDesired.set(Math.sin(elapsed * 0.18) * 1.0, 2.15, 8.2);
          _camTarget.set(0, 1.48, 0);
        } else {
          const midX = (sim.p1.x + sim.p2.x) * 0.5;
          const midZ = (sim.p1.z + sim.p2.z) * 0.5;
          const sep = Math.abs(sim.p2.x - sim.p1.x);
          const baseZ = isLandscape ? 8.1 : 10.4;
          let targetZ = Math.min(12.2, Math.max(baseZ - 0.8, baseZ * 0.72 + sep * 0.45));
          let targetY = 2.4;
          let targetLookX = midX;
          let targetLookY = 1.25;

          if (sim.roundPhase === 'intro') {
            // Sweeping hero intro dolly keeping both fighters framed cleanly
            const prog = 1 - Math.max(0, Math.min(1, sim.phaseTimer / 1.5));
            const smooth = prog * prog * (3 - 2 * prog);
            targetLookX = midX + Math.sin(prog * Math.PI) * (sim.p1.x * 0.18);
            targetLookY = 1.32 - smooth * 0.07;
            targetZ = baseZ - 0.95 + smooth * 0.95;
            targetY = 2.08 + smooth * 0.32;
            targetFov = 41 + smooth * 2;
          } else if (sim.cinematicTimer > 0 && sim.cinematicTarget) {
            const focus = sim.cinematicTarget === 'p1' ? sim.p1 : sim.p2;
            targetLookX = focus.x;
            targetLookY = Math.max(0.95, focus.y + 1.05);
            targetZ = sim.cinematicKind === 'rage' ? 5.2 : 6.1;
            targetY = 1.85;
            targetFov = sim.cinematicKind === 'rage' ? 37 : 39;
          } else if (sim.roundPhase === 'ko' && sim.cinematicTarget) {
            const loser = sim.cinematicTarget === 'p1' ? sim.p1 : sim.p2;
            targetLookX = loser.x;
            targetLookY = Math.max(0.85, loser.y + 0.85);
            targetZ = 5.75;
            targetY = 1.82;
            targetFov = 36;
          }

          _camDesired.set(midX * 0.88, targetY, targetZ + midZ * 0.25);
          _camTarget.set(targetLookX, targetLookY, midZ * 0.5);
        }

        const camSmooth = 1 - Math.exp(-7 * rawDt);
        camera.position.lerp(_camDesired, camSmooth);
        lookX += (_camTarget.x - lookX) * camSmooth;
        lookY += (_camTarget.y - lookY) * camSmooth;
        lookZ += (_camTarget.z - lookZ) * camSmooth;

        if (Math.abs(camera.fov - targetFov) > 0.05) {
          camera.fov += (targetFov - camera.fov) * camSmooth;
          camera.updateProjectionMatrix();
        }

        const shake = sim.cameraShake * sim.cameraShake * 0.38;
        const sx = shake > 0.001 ? (Math.random() - 0.5) * shake * 2 : 0;
        const sy = shake > 0.001 ? (Math.random() - 0.5) * shake * 1.6 : 0;
        camera.position.x += sx;
        camera.position.y += sy;
        camera.lookAt(lookX + sx * 0.4, lookY + sy * 0.4, lookZ);

        if (post && qualityRef.current === 'high') {
          post.setImpactPulse(impactAberration, impactFlash, impactBloomBoost);
          post.render();
        } else {
          renderer.render(scene, camera);
        }

        if (isSoftwareGl) afterDraw(tick);
        else frameId = requestAnimationFrame(tick);
      };

      tick();

      return () => {
        disposed = true;
        cancelAnimationFrame(frameId);
        clearTimeout(frameId);
        window.removeEventListener('keydown', onKeyDown);
        window.removeEventListener('keyup', onKeyUp);
        window.removeEventListener('resize', onResize);
        window.removeEventListener('blur', clearInputs);
        document.removeEventListener('visibilitychange', clearInputs);
        renderer.domElement.removeEventListener('webglcontextlost', handleContextLost);
        renderer.domElement.removeEventListener('webglcontextrestored', handleContextRestored);
        arena.dispose();
        p1Rig.dispose();
        p2Rig.dispose();
        p1Gltf?.dispose();
        p2Gltf?.dispose();
        vfx.dispose();
        post?.dispose();
        envMaps.rooftop.dispose();
        envMaps.ridge.dispose();
        envMaps.penthouse.dispose();
        renderer.dispose();
      };
    }, []);

    return (
      <>
        <div
          ref={mountRef}
          data-testid="fight-canvas-container"
          className="fixed inset-0 h-full w-full overflow-hidden bg-[#060a14]"
        />
        {contextLost && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#090b10]/95 p-6 text-center">
            <div className="max-w-sm border border-amber-500/40 bg-[#111622] p-6">
              <h2 className="font-display text-2xl font-bold uppercase tracking-wide text-amber-400">
                Graphics Paused
              </h2>
              <p className="mt-2 text-sm text-slate-300">
                WebGL context was interrupted by your device. Reload to jump back into the ring.
              </p>
            </div>
          </div>
        )}
      </>
    );
  }
);

FightingStage.displayName = 'FightingStage';
