import * as THREE from 'three';
import { MOVES } from './data';
import { createContactShadowTexture, createFighterFaceTexture, createFighterTextures } from './textures';
import type { FighterId, FighterState } from './types';

export interface FighterRig {
  id: FighterId;
  root: THREE.Group;
  bodyPivot: THREE.Group;
  hips: THREE.Group;
  torso: THREE.Group;
  head: THREE.Group;
  leftShoulder: THREE.Group;
  leftElbow: THREE.Group;
  rightShoulder: THREE.Group;
  rightElbow: THREE.Group;
  leftHip: THREE.Group;
  leftKnee: THREE.Group;
  leftAnkle: THREE.Group;
  rightHip: THREE.Group;
  rightKnee: THREE.Group;
  rightAnkle: THREE.Group;
  contactShadow: THREE.Mesh;
  auraRing: THREE.Mesh;
  auraMat: THREE.MeshBasicMaterial;
  flashMaterials: THREE.MeshStandardMaterial[];
  baseEmissives: THREE.Color[];
  cyberCoreMat?: THREE.MeshStandardMaterial;
  dispose: () => void;
}

const shadowTex = createContactShadowTexture();
const fighterTex = createFighterTextures();

function createPart(
  geo: THREE.BufferGeometry,
  mat: THREE.Material,
  x: number,
  y: number,
  z: number,
  castShadow = true
): THREE.Mesh {
  const m = new THREE.Mesh(geo, mat);
  m.position.set(x, y, z);
  m.castShadow = castShadow;
  m.receiveShadow = true;
  return m;
}

export function buildFighterRig(id: FighterId): FighterRig {
  const root = new THREE.Group();
  const bodyPivot = new THREE.Group();
  root.add(bodyPivot);

  const flashMaterials: THREE.MeshStandardMaterial[] = [];
  const baseEmissives: THREE.Color[] = [];
  const disposables: { dispose: () => void }[] = [];

  const regMat = (mat: THREE.MeshStandardMaterial) => {
    flashMaterials.push(mat);
    baseEmissives.push(mat.emissive.clone());
    disposables.push(mat);
    return mat;
  };
  const regGeo = <T extends THREE.BufferGeometry>(g: T): T => {
    disposables.push(g);
    return g;
  };

  const palette = {
    zayan: {
      skin: 0xa46c49,
      torso: 0x1a2230,
      accent: 0xb91c1c,
      trim: 0xf59e0b,
      pants: 0x121722,
      boot: 0xe2e8f0,
      bootSole: 0x0f172a,
      wrap: 0xb91c1c,
      tape: 0xf1f5f9,
      hair: 0x0d1015,
      eye: 0x1e293b,
      scale: 1.02,
      shoulderW: 0.32,
      torsoW: 0.45,
    },
    rook: {
      skin: 0xb58668,
      torso: 0x26322b,
      accent: 0x0f172a,
      trim: 0x22d3ee,
      pants: 0x1d241f,
      boot: 0x111827,
      bootSole: 0x334155,
      wrap: 0x1e293b,
      tape: 0x475569,
      hair: 0x30353c,
      eye: 0x22d3ee,
      scale: 1.1,
      shoulderW: 0.36,
      torsoW: 0.53,
    },
    meher: {
      skin: 0xad7854,
      torso: 0x2a2356,
      accent: 0xd97706,
      trim: 0xc084fc,
      pants: 0x1a1538,
      boot: 0x231d47,
      bootSole: 0xeab308,
      wrap: 0x7e22ce,
      tape: 0xfbbf24,
      hair: 0x0f0d14,
      eye: 0x1e293b,
      scale: 0.96,
      shoulderW: 0.27,
      torsoW: 0.38,
    },
    vex: {
      skin: 0xbda593,
      torso: 0x10131c,
      accent: 0xd97706,
      trim: 0xfacc15,
      pants: 0x0b0d14,
      boot: 0x171c29,
      bootSole: 0xd97706,
      wrap: 0x78350f,
      tape: 0xfacc15,
      hair: 0x64748b,
      eye: 0xfacc15,
      scale: 1.06,
      shoulderW: 0.33,
      torsoW: 0.49,
    },
  }[id];

  // Upgraded PBR MeshPhysicalMaterial suite (clearcoat armor/leather, fabric sheen, crisp HDR reflections)
  const faceTex = createFighterFaceTexture(id);
  disposables.push(faceTex);
  const faceMat = regMat(
    new THREE.MeshPhysicalMaterial({
      map: faceTex,
      roughness: 0.56,
      metalness: 0.02,
      sheen: 0.22,
      sheenRoughness: 0.65,
      sheenColor: new THREE.Color(0xffbfa0),
      clearcoat: 0.08,
      clearcoatRoughness: 0.58,
      bumpMap: fighterTex.fabricBump,
      bumpScale: 0.003,
      envMapIntensity: 0.9,
    })
  );
  const skinMat = regMat(
    new THREE.MeshPhysicalMaterial({
      color: palette.skin,
      roughness: 0.58,
      metalness: 0.02,
      sheen: 0.24,
      sheenRoughness: 0.65,
      sheenColor: new THREE.Color(0xffb494),
      clearcoat: 0.1,
      clearcoatRoughness: 0.52,
      bumpMap: fighterTex.fabricBump,
      bumpScale: 0.003,
      envMapIntensity: 0.9,
    })
  );
  const torsoMat = regMat(
    new THREE.MeshPhysicalMaterial({
      color: palette.torso,
      roughness: id === 'rook' ? 0.36 : 0.68,
      metalness: id === 'rook' ? 0.48 : 0.08,
      ...(id === 'rook' || id === 'vex' ? { map: fighterTex.carbonMap } : {}),
      clearcoat: id === 'rook' || id === 'vex' ? 0.42 : 0.05,
      clearcoatRoughness: 0.34,
      sheen: id === 'meher' || id === 'zayan' ? 0.45 : 0.15,
      sheenRoughness: 0.58,
      sheenColor: new THREE.Color(id === 'meher' ? 0xa78bfa : 0x64748b),
      bumpMap: fighterTex.fabricBump,
      bumpScale: 0.032,
      envMapIntensity: 1.2,
    })
  );
  const accentMat = regMat(
    new THREE.MeshPhysicalMaterial({
      color: palette.accent,
      roughness: 0.28,
      metalness: id === 'vex' || id === 'meher' ? 0.78 : 0.22,
      clearcoat: 0.55,
      clearcoatRoughness: 0.24,
      bumpMap: fighterTex.wrapBump,
      bumpScale: 0.016,
      envMapIntensity: 1.35,
    })
  );
  const trimMat = regMat(
    new THREE.MeshPhysicalMaterial({
      color: palette.trim,
      roughness: 0.2,
      metalness: 0.9,
      clearcoat: 0.45,
      clearcoatRoughness: 0.16,
      bumpMap: fighterTex.brushedMetalBump,
      bumpScale: 0.014,
      envMapIntensity: 1.5,
    })
  );
  const pantsMat = regMat(
    new THREE.MeshPhysicalMaterial({
      color: palette.pants,
      roughness: 0.72,
      metalness: 0.08,
      sheen: 0.38,
      sheenRoughness: 0.65,
      sheenColor: new THREE.Color(0x475569),
      bumpMap: fighterTex.fabricBump,
      bumpScale: 0.035,
      envMapIntensity: 0.95,
    })
  );
  const bootMat = regMat(
    new THREE.MeshPhysicalMaterial({
      color: palette.boot,
      roughness: 0.36,
      metalness: 0.24,
      clearcoat: 0.55,
      clearcoatRoughness: 0.26,
      bumpMap: fighterTex.wrapBump,
      bumpScale: 0.02,
      envMapIntensity: 1.25,
    })
  );
  const soleMat = regMat(new THREE.MeshStandardMaterial({ color: palette.bootSole, roughness: 0.68, metalness: 0.2 }));
  const wrapMat = regMat(
    new THREE.MeshPhysicalMaterial({
      color: palette.wrap,
      roughness: 0.44,
      metalness: 0.14,
      clearcoat: 0.48,
      clearcoatRoughness: 0.3,
      bumpMap: fighterTex.wrapBump,
      bumpScale: 0.038,
      envMapIntensity: 1.15,
    })
  );
  const tapeMat = regMat(
    new THREE.MeshStandardMaterial({
      color: palette.tape,
      roughness: 0.64,
      metalness: 0.08,
      bumpMap: fighterTex.fabricBump,
      bumpScale: 0.016,
    })
  );
  const hairMat = regMat(
    new THREE.MeshPhysicalMaterial({
      color: palette.hair,
      roughness: 0.72,
      metalness: 0.08,
      sheen: 0.35,
      sheenRoughness: 0.55,
      sheenColor: new THREE.Color(0x334155),
    })
  );

  const cyberSteelMat = regMat(
    new THREE.MeshPhysicalMaterial({
      color: 0x526176,
      roughness: 0.26,
      metalness: 0.88,
      clearcoat: 0.65,
      clearcoatRoughness: 0.18,
      bumpMap: fighterTex.brushedMetalBump,
      bumpScale: 0.038,
      envMapIntensity: 1.65,
    })
  );
  const cyberDarkMat = regMat(
    new THREE.MeshPhysicalMaterial({
      color: 0x16202e,
      roughness: 0.24,
      metalness: 0.9,
      map: fighterTex.carbonMap,
      clearcoat: 0.72,
      clearcoatRoughness: 0.2,
      bumpMap: fighterTex.fabricBump,
      bumpScale: 0.022,
      envMapIntensity: 1.55,
    })
  );
  const cyberCoreMat = new THREE.MeshStandardMaterial({
    color: 0x67e8f9,
    emissive: 0x22d3ee,
    emissiveIntensity: 3.1,
    roughness: 0.14,
    metalness: 0.12,
  });
  disposables.push(cyberCoreMat);

  const s = palette.scale;
  const hips = new THREE.Group();
  hips.position.set(0, 0.94 * s, 0);
  bodyPivot.add(hips);

  // Pelvis & sculpted waist belt
  const pelvis = createPart(
    regGeo(new THREE.CylinderGeometry(palette.torsoW * 0.4, palette.torsoW * 0.36, 0.22 * s, 14)),
    pantsMat,
    0,
    0,
    0
  );
  pelvis.scale.set(1.06, 1, 0.72);
  hips.add(pelvis);

  const belt = createPart(
    regGeo(new THREE.TorusGeometry(palette.torsoW * 0.39, 0.036, 10, 22)),
    id === 'vex' || id === 'meher' ? accentMat : cyberDarkMat,
    0,
    0.095 * s,
    0
  );
  belt.rotation.x = Math.PI / 2;
  belt.scale.set(1.06, 0.74, 1);
  hips.add(belt);
  hips.add(createPart(regGeo(new THREE.BoxGeometry(0.11, 0.068, 0.048)), trimMat, 0, 0.095 * s, 0.155 * s));

  // Coat tails / martial sash
  if (id === 'vex') {
    for (const side of [-1, 1]) {
      const coatPanel = createPart(regGeo(new THREE.BoxGeometry(0.2, 0.56, 0.045)), torsoMat, side * 0.14, -0.27, -0.14);
      coatPanel.rotation.x = 0.22;
      coatPanel.rotation.z = side * -0.08;
      hips.add(coatPanel);
      const trim = createPart(regGeo(new THREE.BoxGeometry(0.21, 0.035, 0.052)), accentMat, side * 0.15, -0.54, -0.2);
      trim.rotation.x = 0.22;
      hips.add(trim);
    }
  } else if (id === 'meher') {
    const sash = createPart(regGeo(new THREE.BoxGeometry(0.095, 0.5, 0.03)), accentMat, 0.17, -0.22, 0.12);
    sash.rotation.z = -0.18;
    sash.rotation.x = -0.1;
    hips.add(sash);
  }

  // Sculpted Muscular V-Taper Torso via LatheGeometry (true heroic silhouette!)
  const torso = new THREE.Group();
  torso.position.set(0, 0.1 * s, 0);
  hips.add(torso);

  const wScale = palette.torsoW * 0.52;
  const torsoPoints = [
    new THREE.Vector2(0.01, 0),
    new THREE.Vector2(wScale * 0.72, 0.02 * s),
    new THREE.Vector2(wScale * 0.68, 0.14 * s),
    new THREE.Vector2(wScale * 0.86, 0.28 * s),
    new THREE.Vector2(wScale * 1.12, 0.44 * s),
    new THREE.Vector2(wScale * 0.96, 0.53 * s),
    new THREE.Vector2(wScale * 0.44, 0.58 * s),
    new THREE.Vector2(0.01, 0.59 * s),
  ];
  const sculptedTorso = createPart(regGeo(new THREE.LatheGeometry(torsoPoints, 20)), torsoMat, 0, 0, 0);
  sculptedTorso.scale.set(1.08, 1, 0.7);
  torso.add(sculptedTorso);

  const traps = createPart(
    regGeo(new THREE.CylinderGeometry(0.11 * s, palette.torsoW * 0.46, 0.13 * s, 14)),
    id === 'zayan' ? skinMat : torsoMat,
    0,
    0.54 * s,
    -0.01
  );
  traps.scale.set(1.05, 1, 0.68);
  torso.add(traps);

  if (id === 'zayan') {
    const chestSkin = createPart(regGeo(new THREE.CylinderGeometry(0.088, 0.068, 0.32, 12)), skinMat, 0, 0.37, 0.125);
    chestSkin.scale.set(0.95, 1, 0.42);
    torso.add(chestSkin);
    for (const side of [-1, 1]) {
      const lapel = createPart(regGeo(new THREE.CapsuleGeometry(0.036, 0.27, 6, 10)), accentMat, side * 0.108, 0.34, 0.106);
      lapel.rotation.z = side * -0.14;
      lapel.scale.set(0.95, 1, 0.38);
      torso.add(lapel);
    }
    const hem = createPart(regGeo(new THREE.TorusGeometry(wScale * 0.74, 0.015, 6, 20)), accentMat, 0, 0.04, 0);
    hem.rotation.x = Math.PI / 2;
    hem.scale.set(1.08, 0.72, 1);
    torso.add(hem);
  } else if (id === 'rook') {
    const plate = createPart(regGeo(new THREE.BoxGeometry(0.43, 0.29, 0.27)), cyberDarkMat, 0, 0.37 * s, 0.06);
    torso.add(plate);
    const chestRidge = createPart(regGeo(new THREE.CylinderGeometry(0.026, 0.026, 0.24, 8)), cyberCoreMat, 0, 0.4 * s, 0.205, false);
    chestRidge.rotation.z = Math.PI / 2;
    torso.add(chestRidge);
    for (const side of [-1, 1]) {
      torso.add(createPart(regGeo(new THREE.BoxGeometry(0.058, 0.33, 0.3)), cyberSteelMat, side * 0.145, 0.38 * s, 0.04));
    }
  } else if (id === 'meher') {
    const wrapBand = createPart(regGeo(new THREE.TorusGeometry(0.195, 0.032, 8, 20)), accentMat, 0, 0.34 * s, 0.01);
    wrapBand.rotation.x = Math.PI / 2;
    wrapBand.rotation.y = 0.55;
    wrapBand.scale.set(1.08, 0.8, 1);
    torso.add(wrapBand);
    const collar = createPart(regGeo(new THREE.TorusGeometry(0.118, 0.024, 8, 16)), trimMat, 0, 0.5 * s, 0);
    collar.rotation.x = Math.PI / 2;
    torso.add(collar);
  } else if (id === 'vex') {
    const collarBack = createPart(
      regGeo(new THREE.CylinderGeometry(0.175, 0.155, 0.19, 14, 1, true, Math.PI * 0.55, Math.PI * 0.9)),
      torsoMat,
      0,
      0.58 * s,
      -0.02
    );
    torso.add(collarBack);
    const goldEdge = createPart(regGeo(new THREE.TorusGeometry(0.165, 0.018, 8, 18, Math.PI * 0.9)), accentMat, 0, 0.67 * s, -0.02);
    goldEdge.rotation.x = Math.PI / 2;
    goldEdge.rotation.z = Math.PI * 0.55;
    torso.add(goldEdge);
    torso.add(createPart(regGeo(new THREE.BoxGeometry(0.115, 0.4, 0.285)), accentMat, 0, 0.33 * s, 0.045));
  }

  // Sculpted Realistic Head with painted eyes/brows/mouth/scars/stubble, nose, ears & strong jaw!
  const head = new THREE.Group();
  head.position.set(0, 0.56 * s, 0.01);
  torso.add(head);

  head.add(createPart(regGeo(new THREE.CylinderGeometry(0.068, 0.082, 0.14, 12)), skinMat, 0, 0.055, 0));
  // Keep anisotropic scale on wrapper group so rotating skull -Math.PI/2 keeps UV face centered on +Z without squashing depth!
  const skullWrap = new THREE.Group();
  skullWrap.position.set(0, 0.205, 0.005);
  skullWrap.scale.set(0.92, 1.08, 1.02);
  const skull = createPart(regGeo(new THREE.SphereGeometry(0.138 * (id === 'rook' ? 1.05 : 1.0), 24, 18)), faceMat, 0, 0, 0);
  skull.rotation.y = -Math.PI / 2;
  skullWrap.add(skull);
  head.add(skullWrap);

  // Subtle sculpted ears on both sides of head
  const earGeo = regGeo(new THREE.SphereGeometry(0.026, 8, 8));
  for (const side of [-1, 1]) {
    const ear = createPart(earGeo, skinMat, side * 0.125, 0.2, -0.005);
    ear.scale.set(0.45, 1.12, 0.85);
    head.add(ear);
  }
  const nose = createPart(regGeo(new THREE.ConeGeometry(0.022, 0.062, 6)), skinMat, 0, 0.195, 0.146);
  nose.rotation.x = Math.PI * 0.36;
  head.add(nose);

  if (id === 'zayan') {
    const hairCap = createPart(regGeo(new THREE.SphereGeometry(0.148, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.56)), hairMat, 0, 0.228, -0.014);
    hairCap.scale.set(0.95, 1.09, 1.06);
    head.add(hairCap);
    const crest = createPart(regGeo(new THREE.CapsuleGeometry(0.044, 0.14, 6, 10)), hairMat, 0, 0.335, 0.048);
    crest.rotation.z = Math.PI / 2;
    crest.rotation.y = 0.12;
    head.add(crest);
    const band = createPart(regGeo(new THREE.TorusGeometry(0.134, 0.017, 8, 22)), accentMat, 0, 0.268, 0.005);
    band.rotation.x = Math.PI / 2 - 0.12;
    band.scale.set(0.96, 1.07, 1);
    head.add(band);
    const tail = createPart(regGeo(new THREE.BoxGeometry(0.04, 0.25, 0.014)), accentMat, 0, 0.185, -0.155);
    tail.rotation.x = 0.52;
    head.add(tail);
  } else if (id === 'rook') {
    const buzz = createPart(regGeo(new THREE.SphereGeometry(0.15, 16, 10, 0, Math.PI * 2, 0, Math.PI * 0.44)), hairMat, 0, 0.224, -0.014);
    buzz.scale.set(0.95, 1.08, 1.05);
    head.add(buzz);
  } else if (id === 'meher') {
    const hair = createPart(regGeo(new THREE.SphereGeometry(0.148, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.58)), hairMat, 0, 0.228, -0.014);
    hair.scale.set(0.95, 1.09, 1.06);
    head.add(hair);
    for (const side of [-1, 1]) {
      const braid = createPart(regGeo(new THREE.CapsuleGeometry(0.025, 0.38, 5, 8)), hairMat, side * 0.125, 0.04, -0.075);
      braid.rotation.z = side * -0.14;
      head.add(braid);
    }
  } else if (id === 'vex') {
    const slicked = createPart(regGeo(new THREE.SphereGeometry(0.148, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.55)), hairMat, 0, 0.232, -0.014);
    slicked.scale.set(0.95, 1.1, 1.06);
    head.add(slicked);
    head.add(createPart(regGeo(new THREE.BoxGeometry(0.072, 0.042, 0.024)), cyberDarkMat, 0.045, 0.222, 0.132));
    head.add(createPart(regGeo(new THREE.BoxGeometry(0.076, 0.008, 0.026)), accentMat, 0.045, 0.244, 0.132));
  }

  // Arms
  const upperArmGeo = regGeo(new THREE.CapsuleGeometry(0.069 * s, 0.21 * s, 8, 12));
  const forearmGeo = regGeo(new THREE.CapsuleGeometry(0.058 * s, 0.19 * s, 8, 12));
  const deltoidGeo = regGeo(new THREE.SphereGeometry(id === 'rook' ? 0.122 : 0.094, 14, 12));
  const gloveGeo = regGeo(new THREE.SphereGeometry(0.09 * s, 14, 12));
  const wristGeo = regGeo(new THREE.CylinderGeometry(0.058 * s, 0.055 * s, 0.075, 12));

  const leftShoulder = new THREE.Group();
  leftShoulder.position.set(-palette.shoulderW, 0.44 * s, 0.01);
  torso.add(leftShoulder);
  const lDelt = createPart(deltoidGeo, id === 'rook' || id === 'vex' ? torsoMat : skinMat, 0, 0, 0);
  lDelt.scale.set(1.0, 0.92, 0.95);
  leftShoulder.add(lDelt);
  leftShoulder.add(createPart(upperArmGeo, id === 'zayan' ? skinMat : torsoMat, 0, -0.15 * s, 0));

  const leftElbow = new THREE.Group();
  leftElbow.position.set(0, -0.3 * s, 0);
  leftShoulder.add(leftElbow);
  leftElbow.add(createPart(forearmGeo, id === 'vex' ? torsoMat : skinMat, 0, -0.13 * s, 0));
  leftElbow.add(createPart(wristGeo, tapeMat, 0, -0.24 * s, 0.005));
  const lGlove = createPart(gloveGeo, wrapMat, 0, -0.31 * s, 0.016);
  lGlove.scale.set(0.95, 1.0, 1.15);
  leftElbow.add(lGlove);

  const rightShoulder = new THREE.Group();
  rightShoulder.position.set(palette.shoulderW, 0.44 * s, 0.01);
  torso.add(rightShoulder);
  const rightElbow = new THREE.Group();
  rightElbow.position.set(id === 'rook' ? 0.015 : 0, -0.3 * s, 0);
  rightShoulder.add(rightElbow);

  if (id === 'rook') {
    const pauldron = createPart(regGeo(new THREE.BoxGeometry(0.24, 0.16, 0.22)), cyberDarkMat, 0.025, 0.02, 0);
    pauldron.rotation.z = -0.18;
    rightShoulder.add(pauldron);
    rightShoulder.add(createPart(regGeo(new THREE.BoxGeometry(0.16, 0.026, 0.23)), cyberCoreMat, 0.025, 0.095, 0, false));
    rightShoulder.add(createPart(regGeo(new THREE.CapsuleGeometry(0.072, 0.2, 8, 12)), cyberDarkMat, 0.015, -0.15 * s, 0));
    const uRing = createPart(regGeo(new THREE.TorusGeometry(0.075, 0.011, 8, 18)), cyberCoreMat, 0.015, -0.16 * s, 0, false);
    uRing.rotation.x = Math.PI / 2;
    rightShoulder.add(uRing);

    const elbowCap = createPart(regGeo(new THREE.SphereGeometry(0.076, 12, 10)), cyberSteelMat, 0, 0, 0);
    rightElbow.add(elbowCap);
    const elbowPin = createPart(regGeo(new THREE.CylinderGeometry(0.056, 0.056, 0.165, 12)), cyberDarkMat, 0, 0, 0);
    elbowPin.rotation.z = Math.PI / 2;
    rightElbow.add(elbowPin);
    rightElbow.add(createPart(regGeo(new THREE.CylinderGeometry(0.078, 0.064, 0.27 * s, 10)), cyberDarkMat, 0, -0.14 * s, 0));
    rightElbow.add(createPart(regGeo(new THREE.BoxGeometry(0.032, 0.22 * s, 0.135)), cyberSteelMat, 0.062, -0.14 * s, 0));
    for (const ry of [-0.09, -0.19]) {
      const fRing = createPart(regGeo(new THREE.TorusGeometry(0.078, 0.01, 8, 18)), cyberCoreMat, 0, ry * s, 0, false);
      fRing.rotation.x = Math.PI / 2;
      rightElbow.add(fRing);
    }
    const cyberFist = createPart(regGeo(new THREE.BoxGeometry(0.14, 0.15, 0.17)), cyberSteelMat, 0, -0.31 * s, 0.015);
    rightElbow.add(cyberFist);
    rightElbow.add(createPart(regGeo(new THREE.BoxGeometry(0.125, 0.025, 0.03)), cyberCoreMat, 0, -0.31 * s, 0.105, false));
  } else {
    const rDelt = createPart(deltoidGeo, id === 'vex' ? torsoMat : skinMat, 0, 0, 0);
    rDelt.scale.set(1.0, 0.92, 0.95);
    rightShoulder.add(rDelt);
    rightShoulder.add(createPart(upperArmGeo, id === 'zayan' ? skinMat : torsoMat, 0, -0.15 * s, 0));
    rightElbow.add(createPart(forearmGeo, id === 'vex' ? torsoMat : skinMat, 0, -0.13 * s, 0));
    rightElbow.add(createPart(wristGeo, tapeMat, 0, -0.24 * s, 0.005));
    const rGlove = createPart(gloveGeo, wrapMat, 0, -0.31 * s, 0.016);
    rGlove.scale.set(0.95, 1.0, 1.15);
    rightElbow.add(rGlove);
  }

  // Sculpted Legs with real ANKLE joints for crisp kicks, sweeps, pivots & grounded feet!
  const thighGeo = regGeo(new THREE.CapsuleGeometry(0.09 * s, 0.3 * s, 8, 12));
  const kneeCapGeo = regGeo(new THREE.SphereGeometry(0.074 * s, 10, 10));
  const shinGeo = regGeo(new THREE.CapsuleGeometry(0.07 * s, 0.28 * s, 8, 12));
  const bootGeo = regGeo(new THREE.CapsuleGeometry(0.068, 0.14, 8, 10));
  const soleGeo = regGeo(new THREE.BoxGeometry(0.145, 0.044, 0.28));

  const buildLeg = (side: -1 | 1) => {
    const hip = new THREE.Group();
    hip.position.set(side * 0.15 * s, -0.06 * s, 0);
    hips.add(hip);
    hip.add(createPart(thighGeo, pantsMat, 0, -0.21 * s, 0));

    const knee = new THREE.Group();
    knee.position.set(0, -0.42 * s, 0);
    hip.add(knee);
    knee.add(createPart(kneeCapGeo, pantsMat, 0, 0, 0.01));
    knee.add(createPart(shinGeo, pantsMat, 0, -0.2 * s, 0));

    const ankle = new THREE.Group();
    ankle.position.set(0, -0.38 * s, 0);
    knee.add(ankle);
    const boot = createPart(bootGeo, bootMat, 0, -0.01 * s, 0.055);
    boot.rotation.x = Math.PI / 2;
    ankle.add(boot);
    ankle.add(createPart(soleGeo, soleMat, 0, -0.06 * s, 0.055));
    return { hip, knee, ankle };
  };

  const leftLeg = buildLeg(-1);
  const rightLeg = buildLeg(1);

  const csGeo = regGeo(new THREE.CircleGeometry(0.88, 24));
  const csMat = new THREE.MeshBasicMaterial({ map: shadowTex, transparent: true, opacity: 0.78, depthWrite: false });
  disposables.push(csMat);
  const contactShadow = new THREE.Mesh(csGeo, csMat);
  contactShadow.rotation.x = -Math.PI / 2;
  contactShadow.position.y = 0.028;

  const auraGeo = regGeo(new THREE.RingGeometry(0.64, 1.0, 32));
  const auraMat = new THREE.MeshBasicMaterial({
    color: 0x06b6d4,
    transparent: true,
    opacity: 0,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  disposables.push(auraMat);
  const auraRing = new THREE.Mesh(auraGeo, auraMat);
  auraRing.rotation.x = -Math.PI / 2;
  auraRing.position.y = 0.04;
  auraRing.visible = false;

  return {
    id,
    root,
    bodyPivot,
    hips,
    torso,
    head,
    leftShoulder,
    leftElbow,
    rightShoulder,
    rightElbow,
    leftHip: leftLeg.hip,
    leftKnee: leftLeg.knee,
    leftAnkle: leftLeg.ankle,
    rightHip: rightLeg.hip,
    rightKnee: rightLeg.knee,
    rightAnkle: rightLeg.ankle,
    contactShadow,
    auraRing,
    auraMat,
    flashMaterials,
    baseEmissives,
    cyberCoreMat: id === 'rook' ? cyberCoreMat : undefined,
    dispose() {
      disposables.forEach((d) => d.dispose());
    },
  };
}

function damp(curr: number, target: number, lambda: number, dt: number): number {
  return curr + (target - curr) * (1 - Math.exp(-lambda * dt));
}

export function applyFighterPose(
  rig: FighterRig,
  state: FighterState,
  elapsed: number,
  dt: number,
  snap = false
): void {
  rig.root.position.set(state.x, state.y, state.z);
  rig.contactShadow.position.set(state.x, 0.028, state.z);
  rig.auraRing.position.set(state.x, 0.04, state.z);
  const shScale = Math.max(0.42, 1 - state.y * 0.16);
  rig.contactShadow.scale.set(shScale, shScale, 1);

  const targetYaw = state.facing === 1 ? Math.PI * 0.41 : -Math.PI * 0.41;
  rig.root.rotation.y = snap ? targetYaw : damp(rig.root.rotation.y, targetYaw, 18, dt);
  rig.bodyPivot.scale.set(state.squashX, state.squashY, state.squashX);

  // Distinct Tekken 8-style personal fighting stance per character!
  const isRook = state.id === 'rook';
  const isMeher = state.id === 'meher';
  const isVex = state.id === 'vex';

  let hipY = isRook ? 0.98 : isVex ? 0.97 : isMeher ? 0.85 : 0.89;
  let hipZ = 0;
  let torsoX = isMeher ? 0.18 : isVex ? 0.08 : 0.16;
  let torsoY = isVex ? -0.24 : -0.14;
  let torsoZ = 0;
  let headX = -0.1;
  let headY = -torsoY * 0.7;
  let bodyRotX = 0;
  let bodyRotY = 0;

  // Guard positions unique to each fighting style
  let lsX = isVex ? -0.78 : -1.12, lsZ = 0.24, leX = isVex ? -1.1 : -1.45;
  let rsX = isRook ? -1.25 : isMeher ? -0.9 : -1.04, rsZ = -0.24, reX = -1.42;
  let lhX = isMeher ? -0.45 : -0.34, lkX = isMeher ? 0.62 : 0.48, laX = -0.14;
  let rhX = isMeher ? 0.44 : 0.36, rkX = 0.3, raX = -0.2;
  let speed = 22;

  const tempo = isRook ? 3.8 : isMeher ? 6.4 : isVex ? 4.4 : 5.8;
  const rhythm = Math.sin(elapsed * tempo);
  const weightShift = Math.sin(elapsed * tempo * 0.5);

  let bodyRotZ = 0;

  switch (state.action) {
    case 'entrance': {
      // Unique signature pre-fight entrance choreography per character!
      const p = state.actionTimer;
      if (isRook) {
        // Rook charges hydraulic right fist and bangs forearm shield
        hipY = 0.96 - Math.sin(p * 3.5) * 0.03;
        torsoX = 0.14;
        torsoY = -0.3 + Math.sin(p * 2.5) * 0.08;
        rsX = -1.65;
        rsZ = -0.25;
        reX = -1.15 - Math.abs(Math.sin(p * 5.2)) * 0.65;
        lsX = -1.25;
        leX = -1.45;
      } else if (isMeher) {
        // Meher performs graceful martial bow transitioning into crescent guard
        const bow = Math.max(0, Math.sin(Math.min(Math.PI, p * 2.6)));
        hipY = 0.85;
        torsoX = 0.18 + bow * 0.42;
        headX = -0.15 + bow * 0.15;
        lsX = -1.35 + bow * 0.35;
        lsZ = 0.45;
        leX = -1.65;
        rsX = -1.35 + bow * 0.35;
        rsZ = -0.45;
        reX = -1.65;
      } else if (isVex) {
        // Vex calmly adjusts coat collar with sovereign smirk
        hipY = 0.98;
        torsoX = -0.04;
        torsoY = -0.28;
        rsX = -2.05 + Math.sin(p * 4.2) * 0.08;
        rsZ = -0.15;
        reX = -1.92;
        lsX = -0.42;
        leX = -0.58;
        lhX = -0.14;
        rhX = 0.18;
      } else {
        // Zayan bounces on toes slamming taped boxing gloves together
        hipY = 0.88 + Math.abs(Math.sin(p * 7.4)) * 0.07;
        torsoX = 0.22;
        torsoY = Math.sin(p * 3.7) * 0.14;
        const bump = Math.abs(Math.sin(p * 6.5));
        lsX = -1.52;
        lsZ = 0.18 - bump * 0.24;
        leX = -1.62;
        rsX = -1.52;
        rsZ = -0.18 + bump * 0.24;
        reX = -1.62;
      }
      break;
    }
    case 'idle':
      // Energetic boxing/martial arts weight shift, breathing & shoulder weave
      hipY += Math.abs(rhythm) * (isMeher ? 0.055 : 0.042);
      hipZ = weightShift * (isVex ? 0.05 : 0.085);
      torsoX += rhythm * 0.045;
      torsoY += weightShift * 0.11;
      torsoZ = weightShift * 0.045;
      headY = -torsoY * 0.78;
      lsX += rhythm * 0.085;
      rsX -= rhythm * 0.085;
      lhX -= weightShift * 0.08;
      rhX += weightShift * 0.08;
      break;
    case 'walk_fwd':
    case 'walk_back': {
      const p = state.walkDistance * 2.8;
      const stride = Math.sin(p);
      const lift = Math.max(0, Math.cos(p));
      hipY += Math.abs(Math.cos(p)) * 0.068;
      torsoX = state.action === 'walk_fwd' ? 0.24 : -0.06;
      torsoY = stride * 0.24;
      headY = -torsoY * 0.65;
      lsX = -1.05 - stride * 0.34;
      rsX = -1.05 + stride * 0.34;
      lhX = stride * 0.74;
      lkX = Math.max(0.14, -stride * 0.48 + lift * 0.36 + 0.22);
      laX = -stride * 0.22;
      rhX = -stride * 0.74;
      rkX = Math.max(0.14, stride * 0.48 + Math.max(0, -Math.cos(p)) * 0.36 + 0.22);
      raX = stride * 0.22;
      break;
    }
    case 'dash_fwd':
      // Explosive forward sprinter burst!
      hipY -= 0.16;
      torsoX = 0.56;
      torsoY = -0.18;
      lsX = -1.75;
      leX = -1.25;
      rsX = -0.35;
      reX = -0.95;
      lhX = -0.92;
      lkX = 0.72;
      rhX = 0.88;
      rkX = 0.38;
      speed = 36;
      break;
    case 'dash_back':
      // Crisp Tekken Korean Backdash hop!
      hipY -= 0.08;
      torsoX = -0.34;
      lsX = -1.6;
      rsX = -1.6;
      leX = -1.9;
      reX = -1.9;
      lhX = -0.58;
      lkX = 0.85;
      rhX = 0.56;
      rkX = 0.55;
      speed = 36;
      break;
    case 'crouch':
      hipY -= 0.28;
      torsoX = 0.36;
      lhX = -0.88;
      lkX = 1.36;
      laX = -0.45;
      rhX = -0.74;
      rkX = 1.24;
      raX = -0.45;
      lsX = -1.45;
      rsX = -1.45;
      leX = -1.75;
      reX = -1.75;
      speed = 26;
      break;
    case 'block':
      hipY -= 0.1;
      torsoX = -0.14;
      lsX = -1.74;
      lsZ = 0.36;
      leX = -1.96;
      rsX = -1.74;
      rsZ = -0.36;
      reX = -1.96;
      speed = 28;
      break;
    case 'low_parry':
      // Crisp downward sweeping forearm parry!
      hipY -= 0.24;
      torsoX = 0.42;
      torsoY = 0.48;
      lsX = -0.85;
      lsZ = -0.55;
      leX = -0.55;
      rsX = -1.45;
      reX = -1.6;
      lhX = -0.9;
      lkX = 1.25;
      rhX = 0.45;
      speed = 38;
      break;
    case 'jump':
      torsoX = 0.2;
      lhX = -0.96;
      lkX = 1.35;
      laX = 0.25;
      rhX = -0.28;
      rkX = 0.92;
      lsX = -1.4;
      rsX = -0.65;
      speed = 22;
      break;
    case 'sidestep':
      hipY -= 0.14;
      torsoX = 0.34;
      torsoZ = state.sidestepDir * 0.42;
      bodyRotY = state.sidestepDir * 0.45;
      lhX = -0.55;
      rhX = 0.45;
      speed = 30;
      break;
    case 'throw_hold': {
      // Clinch -> Hoist -> Vicious Ground Slam!
      const p = state.actionTimer;
      if (p < 0.22) {
        hipY -= 0.12;
        torsoX = 0.32;
        lsX = -1.78;
        leX = -0.85;
        rsX = -1.78;
        reX = -0.85;
      } else if (p < 0.44) {
        hipY -= 0.05;
        torsoX = -0.35;
        lsX = -2.75;
        leX = -0.35;
        rsX = -2.75;
        reX = -0.35;
      } else {
        hipY -= 0.26;
        torsoX = 0.68;
        lsX = -0.65;
        leX = -0.4;
        rsX = -0.65;
        reX = -0.4;
      }
      speed = 32;
      break;
    }
    case 'thrown':
      // Helpless lifted flip during enemy throw!
      bodyRotX = -state.actionTimer * 9.5;
      bodyRotZ = Math.sin(state.actionTimer * 12) * 0.3;
      lsX = -2.2;
      rsX = -2.2;
      lhX = -0.4;
      rhX = -0.4;
      speed = 28;
      break;
    case 'arm_lock_hold': {
      // Aggressive kneeling/torqueing Iron Armbar clinch
      const twist = Math.sin(state.actionTimer * 18) * 0.08;
      hipY -= 0.28;
      torsoX = 0.42 + twist;
      torsoY = 0.36;
      lsX = -1.62;
      lsZ = -0.35;
      leX = -1.05;
      rsX = -1.85;
      rsZ = 0.25;
      reX = -1.15;
      lhX = -0.78;
      lkX = 1.15;
      rhX = 0.28;
      rkX = 0.65;
      speed = 32;
      break;
    }
    case 'arm_locked': {
      // Defender twisted back clutching trapped shoulder
      const shake = Math.sin(elapsed * 32) * 0.05;
      hipY -= 0.22;
      torsoX = -0.34;
      torsoY = -0.62 + shake;
      torsoZ = 0.28;
      headX = 0.28;
      lsX = -1.45;
      lsZ = 0.72;
      leX = -0.35;
      rsX = -0.95;
      reX = -1.55;
      lhX = -0.58;
      lkX = 0.9;
      rhX = 0.15;
      speed = 32;
      break;
    }
    case 'leg_lock_hold': {
      // Low grappling crouch wrenching opponent's ankle
      const crank = Math.sin(state.actionTimer * 19) * 0.12;
      hipY = 0.56;
      torsoX = 0.72 + crank;
      torsoY = -0.3;
      lsX = -1.28;
      leX = -0.72;
      rsX = -1.35;
      reX = -0.65;
      lhX = -1.15;
      lkX = 1.75;
      rhX = -0.95;
      rkX = 1.48;
      speed = 34;
      break;
    }
    case 'leg_locked': {
      // Defender dropping to one knee grimacing over trapped ankle
      const tremble = Math.sin(elapsed * 34) * 0.04;
      hipY = 0.6;
      torsoX = 0.36;
      torsoY = 0.32 + tremble;
      headX = 0.42;
      lsX = -1.05;
      leX = -0.8;
      rsX = -0.95;
      reX = -0.75;
      lhX = -0.98;
      lkX = 1.55;
      rhX = 0.65;
      rkX = 0.25;
      speed = 34;
      break;
    }
    case 'hitstun':
      torsoX = -0.44 - Math.sin(elapsed * 26) * 0.06;
      torsoY = -0.32;
      headX = 0.32;
      lsX = -0.3;
      leX = -0.58;
      rsX = -0.3;
      reX = -0.58;
      lhX = -0.2;
      rhX = 0.38;
      speed = 32;
      break;
    case 'juggle_spin':
      // Mid-air spinning Tornado tumble!
      bodyRotX = -Math.PI * 0.42 - Math.sin(state.actionTimer * 16) * 0.35;
      bodyRotY = state.actionTimer * 14.5;
      bodyRotZ = Math.cos(state.actionTimer * 12) * 0.4;
      lsX = -2.4;
      rsX = -0.4;
      lhX = -0.8;
      rhX = 0.7;
      speed = 36;
      break;
    case 'knockdown':
      hipY = 0.2;
      bodyRotX = -Math.PI * 0.48;
      torsoX = 0;
      lsX = -0.25;
      rsX = -0.45;
      lhX = 0.15;
      rhX = -0.25;
      speed = 12;
      break;
    case 'wakeup': {
      // Athletic kip-up spring rise!
      const t = Math.min(1, state.actionTimer / 0.38);
      hipY = 0.22 + t * 0.68;
      bodyRotX = -(1 - t) * Math.PI * 0.45;
      torsoX = (1 - t) * 0.55;
      lsX = -1.45;
      rsX = -1.45;
      lhX = -0.95 * (1 - t) - 0.32 * t;
      lkX = 1.4 * (1 - t) + 0.45 * t;
      speed = 30;
      break;
    }
    case 'taunt': {
      // Signature taunt per fighter!
      const w = Math.sin(state.actionTimer * 14);
      hipY = isRook ? 0.96 : 0.9;
      torsoX = -0.14;
      torsoY = -0.28 + w * 0.12;
      if (isRook) {
        rsX = -2.1;
        reX = -0.9 - Math.abs(w) * 0.8;
        lsX = -0.5;
      } else if (isMeher) {
        lsX = -1.85;
        lsZ = 0.6;
        rsX = -0.95;
        rsZ = -0.4;
      } else {
        rsX = -2.15;
        reX = -1.35 + w * 0.55;
        lsX = -0.5;
      }
      speed = 24;
      break;
    }
    case 'victory':
      if (isVex) {
        torsoX = -0.1;
        torsoY = -0.25;
        lsX = -1.3;
        lsZ = -0.35;
        leX = -1.6;
        rsX = -1.3;
        rsZ = 0.35;
        reX = -1.6;
      } else if (isMeher) {
        torsoX = 0.22 + Math.sin(elapsed * 2) * 0.04;
        lsX = -1.5;
        lsZ = 0.5;
        leX = -1.8;
        rsX = -1.5;
        rsZ = -0.5;
        reX = -1.8;
      } else {
        hipY += Math.sin(elapsed * 4.2) * 0.04;
        torsoX = -0.12;
        torsoY = Math.sin(elapsed * 2) * 0.12;
        lsX = isRook ? -1.4 : -2.62;
        leX = isRook ? -1.5 : -0.22;
        rsX = -2.68;
        reX = -0.22;
      }
      break;
    case 'attack':
      if (state.moveId) {
        const spec = MOVES[state.moveId];
        const t = state.moveTimer;
        const windP = Math.min(1, t / Math.max(0.01, spec.windup));
        const activeP = Math.max(0, Math.min(1, (t - spec.windup) / Math.max(0.01, spec.active)));
        const recP = Math.max(0, Math.min(1, (t - spec.windup - spec.active) / Math.max(0.01, spec.recovery)));
        const inWindup = t < spec.windup;
        const inActive = t >= spec.windup && t <= spec.windup + spec.active;
        const easeSnap = inWindup
          ? 0
          : inActive
            ? 1 - Math.pow(1 - activeP, 3) * 0.25
            : Math.max(0, 1 - recP * 1.15);
        const snapK = easeSnap;
        speed = inActive ? 48 : 34;

        if (state.moveId === 'jab_l') {
          torsoY = inWindup ? 0.26 * windP : -0.58 * snapK;
          torsoX = inActive ? 0.24 : 0.14;
          headY = -torsoY * 0.85;
          lsX = inWindup ? -0.92 : -1.74 * snapK - 0.38;
          lsZ = 0.04;
          leX = inWindup ? -1.9 : -0.05;
          rsX = -1.52;
          reX = -1.94;
          lhX = -0.48 - snapK * 0.14;
          rhX = 0.44 + snapK * 0.12;
        } else if (state.moveId === 'jab_r') {
          torsoY = inWindup ? -0.46 * windP : 0.72 * snapK;
          torsoX = inActive ? 0.34 : 0.16;
          headY = -torsoY * 0.84;
          rsX = inWindup ? -0.66 : -1.78 * snapK - 0.4;
          rsZ = -0.04;
          reX = inWindup ? -1.88 : -0.04;
          lsX = -1.35;
          leX = -1.98;
          rhX = inActive ? 0.58 : 0.3;
          raX = 0.28;
        } else if (state.moveId === 'elbow_strike') {
          // Brutal close-range horizontal Muay Thai elbow slash!
          hipY -= 0.08 * snapK;
          torsoY = inWindup ? -0.58 * windP : 0.78 * snapK;
          torsoX = inActive ? 0.36 : 0.18;
          headY = -torsoY * 0.78;
          lsX = -1.62;
          lsZ = inWindup ? 0.72 : -0.68 * snapK;
          leX = -2.18;
          rsX = -1.48;
          reX = -1.92;
          lhX = -0.58;
          lkX = 0.62;
          rhX = 0.44;
          speed = 46;
        } else if (state.moveId === 'body_hook') {
          // Deep dipping boxing liver hook ripping under standing guard!
          hipY -= 0.24 + (inWindup ? 0.06 * windP : 0);
          torsoX = inWindup ? 0.48 : 0.38;
          torsoY = inWindup ? -0.56 * windP : 0.76 * snapK;
          torsoZ = inActive ? -0.22 : 0.12;
          lsX = inWindup ? -0.35 : -1.28 * snapK;
          lsZ = inWindup ? 0.78 : -0.42 * snapK;
          leX = -1.48;
          rsX = -1.65;
          reX = -1.95;
          lhX = -0.84;
          lkX = 1.26;
          rhX = -0.52;
          rkX = 0.96;
          speed = 44;
        } else if (state.moveId === 'hammer_fist') {
          // Rising double-coil -> crushing vertical overhead hammer fist!
          hipY += inWindup ? 0.12 * windP : -0.24 * snapK;
          torsoX = inWindup ? -0.38 : 0.56 * snapK;
          torsoY = inWindup ? -0.35 : 0.52 * snapK;
          rsX = inWindup ? -2.92 : -0.82 * snapK - 0.3;
          rsZ = -0.18;
          reX = inWindup ? -0.55 : -0.12;
          lsX = inWindup ? -1.85 : -0.9;
          leX = -1.6;
          lhX = -0.64;
          lkX = 0.72;
          rhX = 0.42;
          speed = 44;
        } else if (state.moveId === 'double_palm') {
          // Deep Kung-Fu horse-step -> explosive two-handed shockwave palm push!
          hipY -= 0.16;
          torsoX = inWindup ? -0.2 : 0.46 * snapK;
          torsoY = 0;
          lsX = inWindup ? -0.45 : -1.78 * snapK;
          lsZ = inWindup ? 0.36 : 0.08;
          leX = inWindup ? -1.92 : -0.06;
          rsX = inWindup ? -0.45 : -1.78 * snapK;
          rsZ = inWindup ? -0.36 : -0.08;
          reX = inWindup ? -1.92 : -0.06;
          lhX = -0.78;
          lkX = 0.88;
          rhX = 0.68;
          rkX = 0.42;
          speed = 42;
        } else if (state.moveId === 'back_fist') {
          // Whipping 360° spinning reverse backfist!
          const p = Math.min(1, t / (spec.windup + spec.active));
          bodyRotY = inWindup ? -0.5 : -0.5 + p * 6.28;
          torsoX = 0.22;
          lsX = -1.75;
          lsZ = 0.72 * snapK;
          leX = -0.1;
          rsX = -1.45;
          reX = -1.8;
          speed = 46;
        } else if (state.moveId === 'palm_thrust') {
          // Explosive martial arts double-step iron palm!
          hipY -= 0.12;
          torsoY = 0.65 * snapK;
          torsoX = 0.38;
          lsX = inWindup ? -0.45 : -1.75 * snapK;
          leX = -0.08;
          rsX = inWindup ? -0.75 : -1.65 * snapK;
          reX = -0.25;
          lhX = -0.68;
          rhX = 0.62;
        } else if (state.moveId === 'uppercut') {
          hipY += inActive ? 0.3 : -0.18;
          torsoY = inWindup ? -0.48 : 0.64 * snapK;
          torsoX = inWindup ? 0.44 : -0.28;
          rsX = inWindup ? -0.22 : -2.85 * snapK;
          reX = inWindup ? -1.55 : -0.62;
          lsX = -1.35;
          leX = -1.9;
          lhX = inActive ? -0.65 : -0.55;
          lkX = inActive ? 0.22 : 0.92;
        } else if (state.moveId === 'kick_l') {
          torsoX = inActive ? -0.28 : 0.08;
          torsoY = inActive ? -0.34 : 0.15;
          lhX = inWindup ? -0.95 : -1.58 * snapK;
          lkX = inWindup ? 1.5 : 0.04;
          laX = inActive ? 0.45 : -0.2;
          rhX = 0.18;
          rkX = 0.2;
          lsX = -0.65;
          rsX = -1.45;
        } else if (state.moveId === 'low_sweep' || state.moveId === 'rise_kick') {
          hipY -= state.moveId === 'rise_kick' ? 0.12 : 0.32;
          torsoX = state.moveId === 'rise_kick' ? -0.28 : 0.24;
          torsoY = inWindup ? -0.45 : 0.72 * snapK;
          torsoZ = -0.22;
          lhX = inWindup ? -0.5 : -1.32 * snapK;
          lkX = inWindup ? 0.9 : 0.02;
          laX = 0.45;
          rhX = -0.82;
          rkX = 1.48;
          lsX = -0.4;
          rsX = -0.8;
        } else if (state.moveId === 'kick_r') {
          torsoX = inActive ? -0.34 : 0.06;
          torsoY = inActive ? -0.55 * snapK : 0.18;
          rhX = inWindup ? -0.92 : -1.62 * snapK;
          rkX = inWindup ? 1.45 : 0.05;
          raX = inActive ? 0.45 : -0.2;
          lhX = 0.16;
          lkX = 0.16;
          lsX = -1.35;
          rsX = -0.6;
        } else if (state.moveId === 'roundhouse') {
          const p = Math.min(1, t / (spec.windup + spec.active));
          bodyRotY = inWindup ? -0.6 : -0.6 + p * 6.28;
          torsoX = -0.38;
          torsoZ = -0.36 * snapK;
          rhX = inWindup ? -0.45 : -1.82 * snapK;
          rkX = inWindup ? 1.3 : 0.02;
          raX = 0.55;
          lsX = -1.5;
          rsX = -0.45;
          speed = 46;
        } else if (state.moveId === 'side_kick') {
          // Chamber knee tight -> explosive linear Taekwondo side piston thrust!
          torsoX = inActive ? -0.52 : -0.14;
          torsoZ = inActive ? -0.34 : 0;
          torsoY = inActive ? -0.42 : 0.2;
          headY = 0.3;
          rhX = inWindup ? -1.18 : -1.72 * snapK;
          rkX = inWindup ? 1.98 : 0.02;
          raX = -0.35;
          lhX = 0.16;
          lkX = 0.24;
          lsX = -1.58;
          rsX = -0.7;
          speed = 46;
        } else if (state.moveId === 'spinning_heel') {
          // Full 360° whipping high crescent heel launcher!
          const p = Math.min(1, t / (spec.windup + spec.active));
          bodyRotY = p * Math.PI * 2.05;
          torsoX = -0.56;
          torsoZ = -0.44;
          rhX = inWindup ? -0.65 : -1.98 * snapK;
          rkX = 0.04;
          raX = -0.4;
          lhX = -0.25;
          lkX = 0.52;
          lsX = -1.55;
          rsX = -0.55;
          speed = 48;
        } else if (state.moveId === 'tornado_kick') {
          // 540° elevated Tornado screw launch kick!
          const p = Math.min(1, t / (spec.windup + spec.active));
          bodyRotY = p * Math.PI * 3.0;
          torsoX = -0.45;
          torsoZ = -0.42;
          lhX = -1.85 * snapK;
          lkX = 0.04;
          rhX = -0.95;
          rkX = 1.35;
          lsX = -1.65;
          rsX = -1.65;
          speed = 48;
        } else if (state.moveId === 'axe_kick') {
          // Sky-high chamber -> crashing vertical heel axe drop!
          torsoX = inWindup ? -0.35 : 0.48 * snapK;
          rhX = inWindup ? -2.45 : -0.32 * snapK - 0.55;
          rkX = 0.06;
          raX = -0.25;
          lsX = -1.6;
          rsX = -0.7;
        } else if (state.moveId === 'knee') {
          torsoX = 0.34;
          rhX = inWindup ? 0.35 : -1.78 * snapK;
          rkX = 2.25;
          raX = 0.55;
          lhX = 0.42;
          lkX = 0.45;
          lsX = -1.55;
          rsX = -1.55;
        } else if (state.moveId === 'throw_grapple') {
          // Reaching grab lunge!
          torsoX = 0.38;
          lsX = -1.72;
          leX = -0.32;
          rsX = -1.72;
          reX = -0.32;
          lhX = -0.6;
          rhX = 0.5;
        } else if (state.moveId === 'power_crush') {
          // Armored charging haymaker shoulder crash!
          if (inWindup) {
            hipY -= 0.16;
            torsoY = -0.82;
            torsoX = 0.25;
            rsX = 0.65;
            reX = -1.45;
            lsX = -1.75;
            leX = -1.85;
          } else {
            torsoY = 0.92 * snapK;
            torsoX = 0.48;
            rsX = -1.82;
            reX = -0.04;
            lsX = -0.5;
          }
        } else if (state.moveId === 'heat_burst') {
          hipY -= inWindup ? 0.18 : -0.1;
          torsoX = inWindup ? 0.36 : -0.22;
          lsX = inWindup ? -0.4 : -2.25;
          lsZ = inWindup ? 0.55 : 0.85;
          rsX = inWindup ? -0.4 : -2.25;
          rsZ = inWindup ? -0.55 : -0.85;
          leX = -0.25;
          reX = -0.25;
        } else if (state.moveId === 'heavy_strike' || state.moveId === 'heat_smash' || state.moveId === 'rage_art') {
          if (inWindup) {
            hipY -= 0.18;
            torsoY = -0.92;
            torsoX = -0.16;
            rsX = 0.85;
            reX = -1.3;
            lsX = -1.5;
            lhX = -0.55;
            rhX = 0.6;
            speed = 18;
          } else {
            hipY += state.moveId === 'rage_art' ? 0.28 : 0.08;
            torsoY = 0.96 * snapK;
            torsoX = 0.44;
            rsX = -1.85;
            reX = -0.02;
            lsX = -0.55;
            lhX = -0.6;
            rhX = 0.55;
            speed = 46;
          }
        }
      }
      break;
  }

  const s = (curr: number, target: number) => (snap ? target : damp(curr, target, speed, dt));
  rig.hips.position.y = s(rig.hips.position.y, hipY);
  rig.hips.position.z = s(rig.hips.position.z, hipZ);
  rig.bodyPivot.rotation.x = s(rig.bodyPivot.rotation.x, bodyRotX);
  rig.bodyPivot.rotation.y = snap ? bodyRotY : damp(rig.bodyPivot.rotation.y, bodyRotY, 26, dt);
  rig.bodyPivot.rotation.z = s(rig.bodyPivot.rotation.z, bodyRotZ);

  rig.torso.rotation.x = s(rig.torso.rotation.x, torsoX);
  rig.torso.rotation.y = s(rig.torso.rotation.y, torsoY);
  rig.torso.rotation.z = s(rig.torso.rotation.z, torsoZ);

  rig.head.rotation.x = s(rig.head.rotation.x, headX);
  rig.head.rotation.y = s(rig.head.rotation.y, headY);

  rig.leftShoulder.rotation.x = s(rig.leftShoulder.rotation.x, lsX);
  rig.leftShoulder.rotation.z = s(rig.leftShoulder.rotation.z, lsZ);
  rig.leftElbow.rotation.x = s(rig.leftElbow.rotation.x, leX);

  rig.rightShoulder.rotation.x = s(rig.rightShoulder.rotation.x, rsX);
  rig.rightShoulder.rotation.z = s(rig.rightShoulder.rotation.z, rsZ);
  rig.rightElbow.rotation.x = s(rig.rightElbow.rotation.x, reX);

  rig.leftHip.rotation.x = s(rig.leftHip.rotation.x, lhX);
  rig.leftKnee.rotation.x = s(rig.leftKnee.rotation.x, lkX);
  rig.leftAnkle.rotation.x = s(rig.leftAnkle.rotation.x, laX);

  rig.rightHip.rotation.x = s(rig.rightHip.rotation.x, rhX);
  rig.rightKnee.rotation.x = s(rig.rightKnee.rotation.x, rkX);
  rig.rightAnkle.rotation.x = s(rig.rightAnkle.rotation.x, raX);

  // Calibrated Impact Rim Flash + Heat / Rage Aura (zero blinding white blowout!)
  const isFlashing = state.hitFlashTimer > 0;
  for (let i = 0; i < rig.flashMaterials.length; i++) {
    const m = rig.flashMaterials[i];
    if (isFlashing) {
      m.emissive.setHex(0xffd29b);
      m.emissiveIntensity = 0.14;
    } else if (state.inRage) {
      m.emissive.setHex(0xdc2626);
      m.emissiveIntensity = 0.14 + Math.sin(elapsed * 10) * 0.04;
    } else if (state.heatActive) {
      m.emissive.setHex(0x06b6d4);
      m.emissiveIntensity = 0.12 + Math.sin(elapsed * 9) * 0.04;
    } else {
      m.emissive.copy(rig.baseEmissives[i]);
      m.emissiveIntensity = 0;
    }
  }

  if (state.inRage || state.heatActive) {
    rig.auraRing.visible = true;
    rig.auraMat.color.setHex(state.inRage ? 0xef4444 : 0x22d3ee);
    rig.auraMat.opacity = 0.3 + Math.sin(elapsed * 8) * 0.08;
    const pulse = 1 + Math.sin(elapsed * 7) * 0.08;
    rig.auraRing.scale.set(pulse, pulse, 1);
  } else {
    rig.auraRing.visible = false;
  }

  if (rig.cyberCoreMat) {
    if (state.telegraphingHeavy) {
      rig.cyberCoreMat.emissive.setHex(0xf97316);
      rig.cyberCoreMat.emissiveIntensity = 1.8 + Math.sin(elapsed * 20) * 0.35;
    } else {
      rig.cyberCoreMat.emissive.setHex(state.heatActive ? 0x38bdf8 : 0x06b6d4);
      rig.cyberCoreMat.emissiveIntensity = state.heatActive ? 1.55 : 1.15;
    }
  }
}
