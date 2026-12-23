import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import type { FighterAction, FighterId, FighterState } from './types';

/**
 * Discovers optional GLB/GLTF character models & animation clips placed in `public/models/`
 * at build time via `import.meta.glob`. Using Vite's static glob guarantees zero 404 console
 * errors when `public/models/` is empty, while automatically upgrading from the procedural
 * rig to rigged skeletal GLTF models + every embedded animation clip with smooth crossfade
 * blending the instant files are placed in:
 *   - public/models/zayan.glb  (or .gltf)
 *   - public/models/rook.glb   (or .gltf)
 *   - public/models/meher.glb  (or .gltf)
 *   - public/models/vex.glb    (or .gltf)
 */
const DISCOVERED_MODELS: Record<string, string> = import.meta.glob(
  '/public/models/*.{glb,gltf}',
  { eager: true, import: 'default', query: '?url' }
) as Record<string, string>;

export interface LoadedGltfFighter {
  id: FighterId;
  root: THREE.Group;
  mixer: THREE.AnimationMixer;
  /** Every animation clip embedded in the model, keyed by original clip name */
  allClips: Map<string, THREE.AnimationAction>;
  actions: Partial<Record<FighterAction, THREE.AnimationAction>>;
  moveActions: Map<string, THREE.AnimationAction>;
  currentAction: THREE.AnimationAction | null;
  currentKey: string | null;
  dispose: () => void;
}

const ACTION_CLIP_MATCHERS: Record<FighterAction, RegExp[]> = {
  idle: [/idle|stance|breath|ready|fight/i],
  walk_fwd: [/walk.*f|walk|move|forward|strafe/i],
  walk_back: [/walk.*b|retreat|back.*walk|walk|move/i],
  dash_fwd: [/dash.*f|run|sprint|rush/i],
  dash_back: [/dash.*b|back.*dash|evade|dodge/i],
  crouch: [/crouch|duck|squat/i],
  jump: [/jump|leap|air/i],
  sidestep: [/side|step|dodge|evade/i],
  block: [/block|guard|parry|defend/i],
  low_parry: [/parry|low.*guard|deflect/i],
  attack: [/attack|punch|kick|strike|hit.*combo/i],
  hitstun: [/hit|hurt|react|damage|stun/i],
  knockdown: [/fall|knock|down|ko|defeat|death/i],
  wakeup: [/wake|rise|get.*up|stand/i],
  throw_hold: [/throw|grapple|grab|hold/i],
  thrown: [/thrown|slam|hurt/i],
  arm_lock_hold: [/arm.*lock|armbar|kimura|grapple|throw/i],
  arm_locked: [/arm.*lock|trapped|hurt|stun/i],
  leg_lock_hold: [/leg.*lock|ankle|kneebar|crouch.*grab|grapple/i],
  leg_locked: [/leg.*lock|trip|hurt|fall/i],
  juggle_spin: [/spin|tumble|juggle|fall/i],
  entrance: [/intro|entrance|taunt|ready|idle/i],
  taunt: [/taunt|flex|wave|idle/i],
  victory: [/victory|win|celebrat|pose/i],
};

const MOVE_CLIP_MATCHERS: Record<string, RegExp[]> = {
  jab_l: [/jab|lp|left.*punch|punch.*1/i],
  jab_r: [/cross|rp|right.*punch|punch.*2/i],
  uppercut: [/upper|hook|heavy.*punch|punch.*3/i],
  back_fist: [/back.*fist|spin.*punch|hook/i],
  palm_thrust: [/palm|thrust|push|cross/i],
  elbow_strike: [/elbow|muay|slash/i],
  body_hook: [/hook|body.*punch|liver/i],
  hammer_fist: [/hammer|overhead|smash.*punch/i],
  double_palm: [/double.*palm|shove|push|blast/i],
  kick_l: [/left.*kick|lk|kick.*1/i],
  kick_r: [/right.*kick|rk|kick.*2/i],
  side_kick: [/side.*kick|thrust.*kick|push.*kick/i],
  spinning_heel: [/heel|crescent|hook.*kick|spin.*kick/i],
  roundhouse: [/round|high.*kick|kick/i],
  knee: [/knee|clinch|strike/i],
  low_sweep: [/low.*kick|sweep|leg/i],
  tornado_kick: [/tornado|spin.*kick|jump.*kick|kick/i],
  axe_kick: [/axe|slam.*kick|heavy.*kick|kick/i],
  rise_kick: [/rise|wake.*kick|kick/i],
  power_crush: [/crush|charge|shoulder|heavy|power/i],
  heavy_strike: [/heavy|smash|haymaker|punch/i],
  throw_grapple: [/throw|grapple|grab/i],
  arm_lock: [/arm.*lock|armbar|kimura|grapple/i],
  leg_lock: [/leg.*lock|ankle|kneebar|grapple/i],
  heat_burst: [/heat|burst|scream|power|roar/i],
  heat_smash: [/heat.*smash|smash|heavy|roar/i],
  rage_art: [/rage|super|special|ultimate|finisher/i],
};

const loader = new GLTFLoader();

export function getModelUrlForFighter(id: FighterId): string | null {
  for (const [key, url] of Object.entries(DISCOVERED_MODELS)) {
    const lower = key.toLowerCase();
    if (lower.endsWith(`/${id}.glb`) || lower.endsWith(`/${id}.gltf`)) {
      return url;
    }
  }
  return null;
}

export function hasAnyExternalModels(): boolean {
  return Object.keys(DISCOVERED_MODELS).length > 0;
}

function findMatchingClip(
  clips: THREE.AnimationClip[],
  patterns: RegExp[]
): THREE.AnimationClip | null {
  for (const rx of patterns) {
    const match = clips.find((c) => rx.test(c.name));
    if (match) return match;
  }
  return null;
}

/**
 * Upgrades imported GLTF materials into physically based skin, cloth, and metal presets
 * based on material/mesh naming conventions so imported rigs catch HDRI reflections, rim
 * lighting, and soft shadows automatically.
 */
function upgradeMaterialPbr(mat: THREE.Material, meshName: string): THREE.Material {
  if (!(mat instanceof THREE.MeshStandardMaterial)) return mat;
  const tag = `${mat.name} ${meshName}`.toLowerCase();
  const isMetal = /metal|steel|iron|chrome|gold|brass|armor|cyber|blade|buckle|plate|visor/i.test(tag);
  const isSkin = /skin|face|head|body|hand|neck|ear|lip|arm/i.test(tag) && !isMetal;
  const isCloth = /cloth|fabric|shirt|vest|jacket|coat|pant|robe|sash|belt|wrap|glove|boot|hair/i.test(tag);

  const phys = new THREE.MeshPhysicalMaterial({
    name: mat.name,
    color: mat.color.clone(),
    map: mat.map,
    normalMap: mat.normalMap,
    normalScale: mat.normalScale.clone(),
    roughnessMap: mat.roughnessMap,
    metalnessMap: mat.metalnessMap,
    emissive: mat.emissive.clone(),
    emissiveMap: mat.emissiveMap,
    emissiveIntensity: mat.emissiveIntensity,
    aoMap: mat.aoMap,
    transparent: mat.transparent,
    opacity: mat.opacity,
    side: mat.side,
    ...(isMetal
      ? {
          metalness: Math.max(mat.metalness, 0.88),
          roughness: Math.min(mat.roughness, 0.28),
          clearcoat: 0.62,
          clearcoatRoughness: 0.18,
          envMapIntensity: 1.4,
        }
      : isSkin
        ? {
            metalness: 0.02,
            roughness: 0.56,
            sheen: 0.26,
            sheenRoughness: 0.62,
            sheenColor: new THREE.Color(0xffbfa0),
            clearcoat: 0.1,
            clearcoatRoughness: 0.52,
            envMapIntensity: 0.78,
          }
        : isCloth
          ? {
              metalness: 0.06,
              roughness: 0.72,
              sheen: 0.42,
              sheenRoughness: 0.62,
              sheenColor: mat.color.clone().lerp(new THREE.Color(0xffffff), 0.28),
              envMapIntensity: 0.88,
            }
          : {
              metalness: mat.metalness,
              roughness: mat.roughness,
              envMapIntensity: 1.0,
            }),
  });
  mat.dispose();
  return phys;
}

export async function loadGltfFighter(id: FighterId): Promise<LoadedGltfFighter | null> {
  const url = getModelUrlForFighter(id);
  if (!url) return null;

  try {
    const gltf = await loader.loadAsync(url);
    const model = gltf.scene;

    // Normalize scale so every external fighter stands ~1.82–2.02m with feet flush at y = 0
    const box = new THREE.Box3().setFromObject(model);
    const size = box.getSize(new THREE.Vector3());
    const height = Math.max(0.01, size.y);
    const targetHeight = id === 'rook' ? 2.02 : id === 'meher' ? 1.82 : id === 'vex' ? 1.96 : 1.9;
    model.scale.setScalar(targetHeight / height);

    box.setFromObject(model);
    const center = box.getCenter(new THREE.Vector3());
    model.position.x -= center.x;
    model.position.z -= center.z;
    model.position.y -= box.min.y;

    model.traverse((node) => {
      if ((node as THREE.Mesh).isMesh) {
        const mesh = node as THREE.Mesh;
        mesh.castShadow = true;
        mesh.receiveShadow = true;
        if (Array.isArray(mesh.material)) {
          mesh.material = mesh.material.map((m) => upgradeMaterialPbr(m, mesh.name));
        } else if (mesh.material) {
          mesh.material = upgradeMaterialPbr(mesh.material, mesh.name);
        }
      }
    });

    const root = new THREE.Group();
    root.add(model);

    const mixer = new THREE.AnimationMixer(model);
    const clips = gltf.animations ?? [];
    const allClips = new Map<string, THREE.AnimationAction>();
    const actions: Partial<Record<FighterAction, THREE.AnimationAction>> = {};
    const moveActions = new Map<string, THREE.AnimationAction>();

    // Register every single embedded animation clip so zero clips go unused
    for (const clip of clips) {
      const action = mixer.clipAction(clip);
      allClips.set(clip.name, action);
    }

    const fallbackClip = clips[0] ?? null;
    (Object.keys(ACTION_CLIP_MATCHERS) as FighterAction[]).forEach((act) => {
      const matched = findMatchingClip(clips, ACTION_CLIP_MATCHERS[act]) ?? fallbackClip;
      if (matched) {
        actions[act] = allClips.get(matched.name) ?? mixer.clipAction(matched);
      }
    });

    for (const [moveId, patterns] of Object.entries(MOVE_CLIP_MATCHERS)) {
      const matched = findMatchingClip(clips, patterns);
      if (matched) {
        moveActions.set(moveId, allClips.get(matched.name) ?? mixer.clipAction(matched));
      }
    }

    const initial =
      actions.entrance ??
      actions.idle ??
      (fallbackClip ? allClips.get(fallbackClip.name) ?? null : null);
    if (initial) {
      initial.setLoop(THREE.LoopRepeat, Infinity);
      initial.clampWhenFinished = false;
      initial.play();
    }

    return {
      id,
      root,
      mixer,
      allClips,
      actions,
      moveActions,
      currentAction: initial,
      currentKey: actions.entrance ? 'entrance' : 'idle',
      dispose() {
        mixer.stopAllAction();
        mixer.uncacheRoot(model);
        model.traverse((obj) => {
          if ((obj as THREE.Mesh).isMesh) {
            const mesh = obj as THREE.Mesh;
            mesh.geometry.dispose();
            const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
            mats.forEach((m) => m.dispose());
          }
        });
      },
    };
  } catch (err) {
    console.warn(`Optional GLTF model failed for ${id}, keeping procedural rig.`, err);
    return null;
  }
}

const ONE_SHOT_ACTIONS = new Set<FighterAction>([
  'attack',
  'hitstun',
  'knockdown',
  'wakeup',
  'taunt',
  'thrown',
  'throw_hold',
  'arm_lock_hold',
  'arm_locked',
  'leg_lock_hold',
  'leg_locked',
]);

export function updateGltfFighter(
  gltfFighter: LoadedGltfFighter,
  state: FighterState,
  dt: number
): void {
  const targetRotY = state.facing === 1 ? Math.PI / 2 : -Math.PI / 2;
  gltfFighter.root.position.set(state.x, state.y, state.z);
  gltfFighter.root.rotation.y = THREE.MathUtils.damp(gltfFighter.root.rotation.y, targetRotY, 16, dt);

  const desiredKey = state.action === 'attack' && state.moveId ? `move:${state.moveId}` : state.action;
  const desiredAction =
    state.action === 'attack' && state.moveId && gltfFighter.moveActions.has(state.moveId)
      ? gltfFighter.moveActions.get(state.moveId)!
      : gltfFighter.actions[state.action] ?? gltfFighter.actions.idle ?? null;

  if (desiredAction && gltfFighter.currentKey !== desiredKey) {
    const prev = gltfFighter.currentAction;
    const isOneShot = desiredKey.startsWith('move:') || ONE_SHOT_ACTIONS.has(state.action);
    desiredAction.setLoop(isOneShot ? THREE.LoopOnce : THREE.LoopRepeat, isOneShot ? 1 : Infinity);
    desiredAction.clampWhenFinished = state.action === 'knockdown';

    const fadeSec =
      state.action === 'attack' || state.action === 'hitstun' || state.action === 'block'
        ? 0.08
        : state.action === 'arm_lock_hold' || state.action === 'leg_lock_hold'
          ? 0.12
          : 0.2;
    desiredAction.reset().setEffectiveWeight(1).fadeIn(fadeSec).play();
    if (prev && prev !== desiredAction) {
      prev.fadeOut(fadeSec);
    }
    gltfFighter.currentAction = desiredAction;
    gltfFighter.currentKey = desiredKey;
  }

  gltfFighter.mixer.update(dt);
}
