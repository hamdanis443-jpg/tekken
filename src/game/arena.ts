import * as THREE from 'three';
import {
  createArenaFloorTextures,
  createBillboardTexture,
  createBuildingWindowTexture,
  createCrownRingEmblemTexture,
  createMoonTexture,
  createNeonWallBarrierTexture,
  createRoofTileTexture,
  createShojiLatticeTexture,
  createThemeFloorTextures,
} from './textures';
import type { ArenaId, QualityLevel } from './types';

export interface ArenaHandle {
  group: THREE.Group;
  setTheme: (arenaId: ArenaId) => void;
  setQuality: (q: QualityLevel, isSoftwareGl: boolean) => void;
  flashWall: (side: 'left' | 'right') => void;
  update: (dt: number, elapsed: number) => void;
  dispose: () => void;
}

const ARENA_THEMES: Record<
  ArenaId,
  {
    bg: string;
    top: string;
    horizon: string;
    glow: string;
    fogDensity: number;
    accentA: number;
    accentB: number;
    hemiSky: number;
    hemiGround: number;
    key: number;
    fill: number;
    spotA: number;
    spotB: number;
    deckTint: number;
    deckRough: number;
    deckMetal: number;
    deckNormalScale: number;
    emblemOpacity: number;
    emberColor: number;
  }
> = {
  rooftop: {
    bg: '#081020',
    top: '#081226',
    horizon: '#1e3c6e',
    glow: '#5c2c1b',
    fogDensity: 0.015,
    accentA: 0xf59e0b,
    accentB: 0x06b6d4,
    hemiSky: 0x527dc4,
    hemiGround: 0x100c14,
    key: 0xffd29b,
    fill: 0x67b4f5,
    spotA: 0xf59e0b,
    spotB: 0x22d3ee,
    deckTint: 0x3b485e,
    deckRough: 0.38,
    deckMetal: 0.36,
    deckNormalScale: 1.25,
    emblemOpacity: 0.86,
    emberColor: 0xfbbf24,
  },
  ridge: {
    bg: '#140c1f',
    top: '#0e0a20',
    horizon: '#4a213d',
    glow: '#7c2b30',
    fogDensity: 0.014,
    accentA: 0xf43f5e,
    accentB: 0xfbbf24,
    hemiSky: 0x946492,
    hemiGround: 0x1d0f16,
    key: 0xffd6bc,
    fill: 0xc084fc,
    spotA: 0xf43f5e,
    spotB: 0xfbbf24,
    deckTint: 0x5c5068,
    deckRough: 0.62,
    deckMetal: 0.12,
    deckNormalScale: 1.4,
    emblemOpacity: 0.32,
    emberColor: 0xfda4af,
  },
  penthouse: {
    bg: '#090714',
    top: '#090617',
    horizon: '#241848',
    glow: '#6e4914',
    fogDensity: 0.011,
    accentA: 0xeab308,
    accentB: 0xa855f7,
    hemiSky: 0x7c6bc4,
    hemiGround: 0x181008,
    key: 0xffe6b0,
    fill: 0xb695fc,
    spotA: 0xeab308,
    spotB: 0xc084fc,
    deckTint: 0x2e283c,
    deckRough: 0.24,
    deckMetal: 0.44,
    deckNormalScale: 0.55,
    emblemOpacity: 0.68,
    emberColor: 0xfde047,
  },
  harbor: {
    bg: '#0c1724',
    top: '#0a1420',
    horizon: '#203b4e',
    glow: '#6e4218',
    fogDensity: 0.017,
    accentA: 0xf59e0b,
    accentB: 0x38bdf8,
    hemiSky: 0x6794b8,
    hemiGround: 0x101820,
    key: 0xffd196,
    fill: 0x76b2d6,
    spotA: 0xf59e0b,
    spotB: 0x38bdf8,
    deckTint: 0x526478,
    deckRough: 0.52,
    deckMetal: 0.48,
    deckNormalScale: 1.35,
    emblemOpacity: 0.34,
    emberColor: 0x93c5fd,
  },
  colosseum: {
    bg: '#8a6b4e',
    top: '#3b6ea5',
    horizon: '#d89b5c',
    glow: '#f5b96b',
    fogDensity: 0.0085,
    accentA: 0xe69f4c,
    accentB: 0xfde68a,
    hemiSky: 0xb9d9f5,
    hemiGround: 0x6b5036,
    key: 0xfff0d0,
    fill: 0x9ac6ed,
    spotA: 0xf59e0b,
    spotB: 0xfde68a,
    deckTint: 0xd9c6a8,
    deckRough: 0.78,
    deckMetal: 0.05,
    deckNormalScale: 1.15,
    emblemOpacity: 0.45,
    emberColor: 0xfde68a,
  },
};

const _dummy = new THREE.Object3D();

export function buildIronCrownArena(scene: THREE.Scene, maxAnisotropy: number, isSoftwareGl: boolean): ArenaHandle {
  const group = new THREE.Group();
  const disposables: { dispose: () => void }[] = [];
  const regGeo = <T extends THREE.BufferGeometry>(g: T): T => {
    disposables.push(g);
    return g;
  };
  const regMat = <T extends THREE.Material>(m: T): T => {
    disposables.push(m);
    return m;
  };

  const bgColor = new THREE.Color('#081020');
  scene.background = bgColor;
  const fog = new THREE.FogExp2('#081020', 0.015);
  scene.fog = fog;

  // Dynamic Atmospheric Sky Gradient Dome
  const skyGeo = regGeo(new THREE.SphereGeometry(96, 24, 16));
  const skyMat = regMat(
    new THREE.ShaderMaterial({
      side: THREE.BackSide,
      depthWrite: false,
      fog: false,
      uniforms: {
        topColor: { value: new THREE.Color('#081226') },
        horizonColor: { value: new THREE.Color('#1e3c6e') },
        glowColor: { value: new THREE.Color('#5c2c1b') },
      },
      vertexShader: `
        varying vec3 vWorldPos;
        void main() {
          vec4 wp = modelMatrix * vec4(position, 1.0);
          vWorldPos = wp.xyz;
          gl_Position = projectionMatrix * viewMatrix * wp;
        }
      `,
      fragmentShader: `
        varying vec3 vWorldPos;
        uniform vec3 topColor;
        uniform vec3 horizonColor;
        uniform vec3 glowColor;
        void main() {
          vec3 dir = normalize(vWorldPos);
          float h = clamp(dir.y * 1.6 + 0.08, 0.0, 1.0);
          vec3 col = mix(horizonColor, topColor, pow(h, 0.72));
          float warmBand = exp(-pow(abs(dir.y - 0.06) * 4.2, 2.0)) * 0.58;
          col = mix(col, glowColor, warmBand * (0.45 + 0.55 * abs(dir.x)));
          gl_FragColor = vec4(col, 1.0);
        }
      `,
    })
  );
  group.add(new THREE.Mesh(skyGeo, skyMat));

  // Complete PBR Floor Sets for all 5 Arenas (map + roughnessMap + normalMap!)
  const rooftopFloor = createArenaFloorTextures(maxAnisotropy);
  const ridgeFloor = createThemeFloorTextures('ridge', maxAnisotropy);
  const penthouseFloor = createThemeFloorTextures('penthouse', maxAnisotropy);
  const harborFloor = createThemeFloorTextures('harbor', maxAnisotropy);
  const colosseumFloor = createThemeFloorTextures('colosseum', maxAnisotropy);
  disposables.push(
    rooftopFloor.map, rooftopFloor.roughnessMap, rooftopFloor.normalMap,
    ridgeFloor.map, ridgeFloor.roughnessMap, ridgeFloor.normalMap,
    penthouseFloor.map, penthouseFloor.roughnessMap, penthouseFloor.normalMap,
    harborFloor.map, harborFloor.roughnessMap, harborFloor.normalMap,
    colosseumFloor.map, colosseumFloor.roughnessMap, colosseumFloor.normalMap
  );

  const deckGeo = regGeo(new THREE.BoxGeometry(17.4, 1.2, 9.4));
  const deckMat = regMat(
    new THREE.MeshPhysicalMaterial({
      color: 0x3b485e,
      map: rooftopFloor.map,
      roughnessMap: rooftopFloor.roughnessMap,
      normalMap: rooftopFloor.normalMap,
      normalScale: new THREE.Vector2(1.25, 1.25),
      roughness: 0.38,
      metalness: 0.36,
      clearcoat: 0.42,
      clearcoatRoughness: 0.28,
      envMapIntensity: 0.72,
    })
  );
  const deck = new THREE.Mesh(deckGeo, deckMat);
  deck.position.set(0, -0.6, 0);
  deck.receiveShadow = true;
  group.add(deck);

  const outerDeck = new THREE.Mesh(
    regGeo(new THREE.BoxGeometry(62, 2.0, 44)),
    regMat(new THREE.MeshStandardMaterial({ color: 0x070a12, roughness: 0.9, metalness: 0.12 }))
  );
  outerDeck.position.set(0, -1.9, 0);
  group.add(outerDeck);

  // Iron Crown floor insignia decal
  const emblemTex = createCrownRingEmblemTexture(maxAnisotropy);
  disposables.push(emblemTex);
  const emblemMat = regMat(
    new THREE.MeshStandardMaterial({
      map: emblemTex,
      transparent: true,
      opacity: 0.88,
      roughness: 0.35,
      metalness: 0.38,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
      depthWrite: false,
    })
  );
  const emblem = new THREE.Mesh(regGeo(new THREE.PlaneGeometry(7.2, 7.2)), emblemMat);
  emblem.rotation.x = -Math.PI / 2;
  emblem.position.set(0, 0.022, 0);
  emblem.receiveShadow = true;
  group.add(emblem);

  // Shared Neon Trim Materials
  const curbMat = regMat(new THREE.MeshStandardMaterial({ color: 0x161d29, roughness: 0.32, metalness: 0.84 }));
  const accentAMat = regMat(
    new THREE.MeshStandardMaterial({ color: 0xfde68a, emissive: 0xf59e0b, emissiveIntensity: 2.1, roughness: 0.2 })
  );
  const accentBMat = regMat(
    new THREE.MeshStandardMaterial({ color: 0x67e8f9, emissive: 0x06b6d4, emissiveIntensity: 2.0, roughness: 0.2 })
  );

  // Steel border curbs + glowing edge strips
  const curbFBGeo = regGeo(new THREE.BoxGeometry(17.7, 0.18, 0.34));
  const neonFBGeo = regGeo(new THREE.BoxGeometry(16.4, 0.06, 0.085));
  for (const side of [-1, 1]) {
    const curb = new THREE.Mesh(curbFBGeo, curbMat);
    curb.position.set(0, 0.04, side * 4.55);
    curb.receiveShadow = true;
    group.add(curb);
    const neon = new THREE.Mesh(neonFBGeo, side < 0 ? accentBMat : accentAMat);
    neon.position.set(0, 0.145, side * 4.42);
    group.add(neon);
  }
  const curbLRGeo = regGeo(new THREE.BoxGeometry(0.34, 0.18, 9.4));
  const neonLRGeo = regGeo(new THREE.BoxGeometry(0.085, 0.06, 8.2));
  for (const side of [-1, 1]) {
    const curb = new THREE.Mesh(curbLRGeo, curbMat);
    curb.position.set(side * 8.6, 0.04, 0);
    group.add(curb);
    const neon = new THREE.Mesh(neonLRGeo, side < 0 ? accentAMat : accentBMat);
    neon.position.set(side * 8.45, 0.145, 0);
    group.add(neon);
  }

  // Tekken 8 Glowing Side Wall-Lock Barriers (flash on Wall-Splat!)
  const wallTex = createNeonWallBarrierTexture(maxAnisotropy);
  disposables.push(wallTex);
  const wallGeo = regGeo(new THREE.PlaneGeometry(5.6, 3.8));
  const leftWallMat = regMat(
    new THREE.MeshBasicMaterial({
      map: wallTex,
      color: 0xf59e0b,
      transparent: true,
      opacity: 0.1,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
      depthWrite: false,
    })
  );
  const rightWallMat = regMat(
    new THREE.MeshBasicMaterial({
      map: wallTex,
      color: 0x22d3ee,
      transparent: true,
      opacity: 0.1,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
      depthWrite: false,
    })
  );
  const leftWall = new THREE.Mesh(wallGeo, leftWallMat);
  leftWall.rotation.y = Math.PI / 2;
  leftWall.position.set(-6.9, 1.9, 0);
  group.add(leftWall);
  const rightWall = new THREE.Mesh(wallGeo, rightWallMat);
  rightWall.rotation.y = -Math.PI / 2;
  rightWall.position.set(6.9, 1.9, 0);
  group.add(rightWall);
  let leftWallFlash = 0;
  let rightWallFlash = 0;

  // Soft Volumetric Spotlight Cones
  const coneGeo = regGeo(new THREE.ConeGeometry(2.8, 12.0, 24, 1, true));
  const spotConeAMat = regMat(
    new THREE.MeshBasicMaterial({
      color: 0xf59e0b,
      transparent: true,
      opacity: 0.032,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
      depthWrite: false,
    })
  );
  const spotConeBMat = regMat(
    new THREE.MeshBasicMaterial({
      color: 0x22d3ee,
      transparent: true,
      opacity: 0.036,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
      depthWrite: false,
    })
  );
  const coneLeft = new THREE.Mesh(coneGeo, spotConeAMat);
  coneLeft.position.set(-4.4, 5.2, -5.0);
  coneLeft.rotation.z = -0.32;
  group.add(coneLeft);
  const coneRight = new THREE.Mesh(coneGeo, spotConeBMat);
  coneRight.position.set(4.6, 5.2, -5.0);
  coneRight.rotation.z = 0.32;
  group.add(coneRight);

  // Shared Architectural Building Factory (reused cleanly across Rooftop & Penthouse skyline!)
  const winTexA = createBuildingWindowTexture(maxAnisotropy, 1);
  const winTexB = createBuildingWindowTexture(maxAnisotropy, 4);
  const winTexC = createBuildingWindowTexture(maxAnisotropy, 7);
  const signCrownTex = createBillboardTexture('IRON CROWN', '#f59e0b');
  const signApexTex = createBillboardTexture('QUALIFIER', '#22d3ee');
  disposables.push(winTexA, winTexB, winTexC, signCrownTex, signApexTex);

  const towerFrameMat = regMat(new THREE.MeshStandardMaterial({ color: 0x0b1220, roughness: 0.38, metalness: 0.85 }));
  const towerMatA = regMat(
    new THREE.MeshStandardMaterial({
      color: 0x0f172a,
      emissive: 0xffffff,
      emissiveMap: winTexA,
      emissiveIntensity: 0.78,
      roughness: 0.28,
      metalness: 0.65,
    })
  );
  const towerMatB = regMat(
    new THREE.MeshStandardMaterial({
      color: 0x0f172a,
      emissive: 0xffffff,
      emissiveMap: winTexB,
      emissiveIntensity: 0.7,
      roughness: 0.28,
      metalness: 0.65,
    })
  );
  const towerMatC = regMat(
    new THREE.MeshStandardMaterial({
      color: 0x0d1424,
      emissive: 0xffffff,
      emissiveMap: winTexC,
      emissiveIntensity: 0.76,
      roughness: 0.24,
      metalness: 0.7,
    })
  );
  const beaconMat = regMat(new THREE.MeshBasicMaterial({ color: 0xef4444 }));
  const unitGeo = regGeo(new THREE.BoxGeometry(1, 1, 1));
  const spireGeo = regGeo(new THREE.CylinderGeometry(0.06, 0.2, 1, 8));
  const beaconGeo = regGeo(new THREE.SphereGeometry(0.3, 8, 8));

  const createSkyscraperMesh = (
    x: number,
    yBase: number,
    z: number,
    w: number,
    h: number,
    d: number,
    idx: number,
    billboardTex?: THREE.CanvasTexture
  ): THREE.Group => {
    const tGroup = new THREE.Group();
    tGroup.position.set(x, yBase, z);
    const glassMat = idx % 3 === 0 ? towerMatA : idx % 3 === 1 ? towerMatB : towerMatC;

    // 1. Recessed base podium
    const podium = new THREE.Mesh(unitGeo, towerFrameMat);
    podium.scale.set(w * 1.18, h * 0.22, d * 1.18);
    podium.position.y = h * 0.11;
    tGroup.add(podium);

    // 2. Main curtain-wall glass shaft
    const shaft = new THREE.Mesh(unitGeo, glassMat);
    shaft.scale.set(w, h * 0.68, d);
    shaft.position.y = h * 0.22 + h * 0.34;
    tGroup.add(shaft);

    // 3. Exterior 3D vertical structural steel fins
    for (const fx of [-0.51, 0, 0.51]) {
      const fin = new THREE.Mesh(unitGeo, towerFrameMat);
      fin.scale.set(w * 0.08, h * 0.72, d * 1.07);
      fin.position.set(fx * w, h * 0.56, 0);
      tGroup.add(fin);
    }

    // 4. Stepped architectural upper setback crown
    const crown = new THREE.Mesh(unitGeo, glassMat);
    crown.scale.set(w * 0.72, h * 0.18, d * 0.72);
    crown.position.y = h * 0.9 + h * 0.09;
    tGroup.add(crown);

    // Horizontal illuminated cornice ledge
    const ledge = new THREE.Mesh(unitGeo, idx % 2 === 0 ? accentAMat : accentBMat);
    ledge.scale.set(w * 0.76, 0.34, d * 0.76);
    ledge.position.y = h * 0.905;
    tGroup.add(ledge);

    // 5. Spire antenna & blinking red aviation beacon
    if (idx % 2 === 0) {
      const spire = new THREE.Mesh(spireGeo, towerFrameMat);
      spire.scale.set(1, 6.2, 1);
      spire.position.y = h * 1.08 + 3.1;
      tGroup.add(spire);
      const beacon = new THREE.Mesh(beaconGeo, beaconMat);
      beacon.position.y = h * 1.08 + 6.4;
      tGroup.add(beacon);
    }

    // 6. Optional neon billboard mounted cleanly on skyscraper facade
    if (billboardTex) {
      const signMat = regMat(new THREE.MeshBasicMaterial({ map: billboardTex }));
      const sign = new THREE.Mesh(regGeo(new THREE.PlaneGeometry(w * 0.88, w * 0.33)), signMat);
      sign.position.set(0, h * 0.64, d * 0.56);
      tGroup.add(sign);
    }

    return tGroup;
  };

  // =========================================================================
  // MAP 1: ROOFTOP QUALIFIER — Realistic Cyberpunk City Skyline & Rooftop Deck
  // =========================================================================
  const rooftopGroup = new THREE.Group();
  rooftopGroup.add(createSkyscraperMesh(-34, -16, -38, 9.0, 40, 7.5, 0));
  rooftopGroup.add(createSkyscraperMesh(-23, -16, -36, 7.6, 36, 6.6, 1));
  // Framed cleanly inside viewport on left-center tower!
  rooftopGroup.add(createSkyscraperMesh(-11.5, -16, -34, 8.2, 34, 6.8, 2, signCrownTex));
  rooftopGroup.add(createSkyscraperMesh(-1, -16, -42, 10.6, 46, 8.2, 3));
  rooftopGroup.add(createSkyscraperMesh(11, -16, -34, 7.6, 32, 6.4, 4, signApexTex));
  rooftopGroup.add(createSkyscraperMesh(21, -16, -38, 8.6, 44, 7.4, 5));
  rooftopGroup.add(createSkyscraperMesh(31, -16, -34, 7.8, 36, 6.6, 6));
  rooftopGroup.add(createSkyscraperMesh(40, -16, -40, 9.0, 42, 7.6, 7));

  // Sleek distant mounted Neon Crown logo (only on Rooftop Qualifier, high on skyline!)
  const crownGroup = new THREE.Group();
  crownGroup.position.set(-1, 5.4, -27);
  crownGroup.scale.set(0.75, 0.75, 0.75);
  const cCurve = new THREE.CatmullRomCurve3(
    [
      new THREE.Vector3(-2.6, 0, 0),
      new THREE.Vector3(-2.1, 2.0, 0),
      new THREE.Vector3(-0.9, 0.7, 0),
      new THREE.Vector3(0, 2.8, 0),
      new THREE.Vector3(0.9, 0.7, 0),
      new THREE.Vector3(2.1, 2.0, 0),
      new THREE.Vector3(2.6, 0, 0),
      new THREE.Vector3(-2.6, 0, 0),
    ],
    false,
    'catmullrom',
    0.05
  );
  const crownTubeMat = regMat(
    new THREE.MeshStandardMaterial({ color: 0xfef3c7, emissive: 0xf59e0b, emissiveIntensity: 2.0, roughness: 0.25 })
  );
  crownGroup.add(new THREE.Mesh(regGeo(new THREE.TubeGeometry(cCurve, 56, 0.085, 8, false)), crownTubeMat));
  const crownBase = new THREE.Mesh(regGeo(new THREE.BoxGeometry(5.2, 0.085, 0.085)), accentBMat);
  crownBase.position.set(0, -0.24, 0);
  crownGroup.add(crownBase);
  rooftopGroup.add(crownGroup);

  // Back guard rails + rooftop HVAC units + corner light pylons
  const railBarGeo = regGeo(new THREE.CylinderGeometry(0.036, 0.036, 16.4, 8));
  const railMat = regMat(new THREE.MeshStandardMaterial({ color: 0x3b4659, roughness: 0.28, metalness: 0.9 }));
  for (const ry of [0.85, 1.48]) {
    const rail = new THREE.Mesh(railBarGeo, railMat);
    rail.rotation.z = Math.PI / 2;
    rail.position.set(0, ry, -4.35);
    rooftopGroup.add(rail);
  }
  const postGeo = regGeo(new THREE.CylinderGeometry(0.05, 0.058, 1.65, 8));
  for (let x = -6; x <= 6; x += 2) {
    const post = new THREE.Mesh(postGeo, railMat);
    post.position.set(x, 0.82, -4.35);
    rooftopGroup.add(post);
  }
  for (const hx of [-6.8, 6.8]) {
    const hvac = new THREE.Mesh(unitGeo, towerFrameMat);
    hvac.scale.set(1.6, 1.15, 1.2);
    hvac.position.set(hx, 0.57, -5.6);
    rooftopGroup.add(hvac);
    const fanRim = new THREE.Mesh(regGeo(new THREE.TorusGeometry(0.42, 0.055, 8, 20)), railMat);
    fanRim.position.set(hx, 0.62, -4.96);
    rooftopGroup.add(fanRim);
  }
  const acFans: THREE.Mesh[] = [];
  const fanBladeGeo = regGeo(new THREE.BoxGeometry(0.72, 0.11, 0.04));
  for (const hx of [-6.8, 6.8]) {
    const fanHub = new THREE.Mesh(regGeo(new THREE.CylinderGeometry(0.11, 0.11, 0.08, 10)), accentAMat);
    fanHub.rotation.x = Math.PI / 2;
    fanHub.position.set(hx, 0.62, -4.96);
    const b1 = new THREE.Mesh(fanBladeGeo, railMat);
    const b2 = new THREE.Mesh(fanBladeGeo, railMat);
    b2.rotation.z = Math.PI / 2;
    fanHub.add(b1, b2);
    rooftopGroup.add(fanHub);
    acFans.push(fanHub);
  }

  // Rooftop conduit pipes & safety truss beams running along deck back edge
  const conduitGeo = regGeo(new THREE.CylinderGeometry(0.06, 0.06, 16.4, 8));
  for (const [cy, cz, cMat] of [
    [0.24, -4.68, railMat],
    [0.14, -4.86, curbMat],
  ] as [number, number, THREE.Material][]) {
    const pipe = new THREE.Mesh(conduitGeo, cMat);
    pipe.rotation.z = Math.PI / 2;
    pipe.position.set(0, cy, cz);
    rooftopGroup.add(pipe);
  }

  // Sweeping distant rooftop searchlight beams
  const sweepGeo = regGeo(new THREE.ConeGeometry(2.4, 24.0, 20, 1, true));
  const sweepMatA = regMat(
    new THREE.MeshBasicMaterial({
      color: 0xfbbf24,
      transparent: true,
      opacity: 0.036,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
      depthWrite: false,
    })
  );
  const sweepMatB = regMat(
    new THREE.MeshBasicMaterial({
      color: 0x38bdf8,
      transparent: true,
      opacity: 0.038,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
      depthWrite: false,
    })
  );
  const sweepLeft = new THREE.Mesh(sweepGeo, sweepMatA);
  sweepLeft.position.set(-14, 10, -24);
  rooftopGroup.add(sweepLeft);
  const sweepRight = new THREE.Mesh(sweepGeo, sweepMatB);
  sweepRight.position.set(14, 10, -24);
  rooftopGroup.add(sweepRight);

  // Subtle wet rainwater puddle ripple rings across the rooftop asphalt
  const rippleGeo = regGeo(new THREE.RingGeometry(0.18, 0.24, 18));
  const rippleMat = regMat(
    new THREE.MeshBasicMaterial({
      color: 0x93c5fd,
      transparent: true,
      opacity: 0.24,
      side: THREE.DoubleSide,
      depthWrite: false,
    })
  );
  const ripples = Array.from({ length: 8 }, (_, idx) => {
    const r = new THREE.Mesh(rippleGeo, rippleMat);
    r.rotation.x = -Math.PI / 2;
    const rx = -6 + (idx % 4) * 3.8 + Math.sin(idx * 2.1) * 0.6;
    const rz = -2.2 + Math.floor(idx / 4) * 3.6 + Math.cos(idx * 1.9) * 0.5;
    r.position.set(rx, 0.025, rz);
    rooftopGroup.add(r);
    return { mesh: r, phase: idx * 0.85 };
  });

  const pylonBaseGeo = regGeo(new THREE.BoxGeometry(0.85, 0.55, 0.85));
  const pylonShaftGeo = regGeo(new THREE.BoxGeometry(0.32, 7.4, 0.32));
  const pylonStripGeo = regGeo(new THREE.BoxGeometry(0.11, 5.9, 0.11));
  [
    [-8.2, -4.3, true],
    [8.2, -4.3, false],
    [-8.2, 4.3, true],
    [8.2, 4.3, false],
  ].forEach(([px, pz, isA]) => {
    const pg = new THREE.Group();
    pg.position.set(px as number, 0, pz as number);
    const b = new THREE.Mesh(pylonBaseGeo, curbMat);
    b.position.y = 0.275;
    pg.add(b);
    const sh = new THREE.Mesh(pylonShaftGeo, curbMat);
    sh.position.y = 3.9;
    pg.add(sh);
    const st = new THREE.Mesh(pylonStripGeo, isA ? accentAMat : accentBMat);
    st.position.set((px as number) < 0 ? 0.16 : -0.16, 3.9, (pz as number) < 0 ? 0.16 : -0.16);
    pg.add(st);
    const lampCap = new THREE.Mesh(regGeo(new THREE.BoxGeometry(0.56, 0.18, 0.56)), isA ? accentAMat : accentBMat);
    lampCap.position.y = 7.62;
    pg.add(lampCap);
    rooftopGroup.add(pg);
  });
  group.add(rooftopGroup);

  // =========================================================================
  // MAP 2: MOONLIT RIDGE TERRACE — Authentic Japanese Shrine, Pagodas & Mountains
  // =========================================================================
  const ridgeGroup = new THREE.Group();
  ridgeGroup.visible = false;

  const shojiTex = createShojiLatticeTexture(maxAnisotropy);
  const roofTileTex = createRoofTileTexture(maxAnisotropy);
  const moonTex = createMoonTexture();
  disposables.push(shojiTex, roofTileTex, moonTex);

  const woodLacquerMat = regMat(new THREE.MeshStandardMaterial({ color: 0x8c1c1c, roughness: 0.34, metalness: 0.16 }));
  const cedarDarkMat = regMat(new THREE.MeshStandardMaterial({ color: 0x201514, roughness: 0.68, metalness: 0.1 }));
  const tileRoofMat = regMat(
    new THREE.MeshStandardMaterial({ map: roofTileTex, color: 0x3b354d, roughness: 0.44, metalness: 0.36 })
  );
  const stoneMat = regMat(new THREE.MeshStandardMaterial({ color: 0x2c2736, roughness: 0.84, metalness: 0.08 }));
  const shojiWallMat = regMat(
    new THREE.MeshStandardMaterial({
      map: shojiTex,
      emissive: 0xffa73b,
      emissiveMap: shojiTex,
      emissiveIntensity: 0.88,
      roughness: 0.72,
    })
  );
  const lanternGlowMat = regMat(
    new THREE.MeshStandardMaterial({ color: 0xffedd5, emissive: 0xf97316, emissiveIntensity: 1.9, roughness: 0.4 })
  );
  const goldFinialMat = regMat(new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.24, metalness: 0.92 }));

  // Cratered full moon with soft halo clearly framed in sky between peaks & below HUD
  const moonPlane = new THREE.Mesh(
    regGeo(new THREE.PlaneGeometry(10.5, 10.5)),
    regMat(new THREE.MeshBasicMaterial({ map: moonTex, transparent: true, depthWrite: false, fog: false }))
  );
  moonPlane.position.set(8.2, 6.9, -46);
  ridgeGroup.add(moonPlane);

  // Layered misty sculpted mountain ridge silhouettes (3 depth strata — no ugly flat cones!)
  const createRidgeRange = (z: number, yBase: number, color: number, points: [number, number][]) => {
    const shape = new THREE.Shape();
    shape.moveTo(-60, -20);
    for (const [px, py] of points) shape.lineTo(px, py);
    shape.lineTo(60, -20);
    shape.closePath();
    const mat = regMat(new THREE.MeshBasicMaterial({ color, fog: true }));
    const mesh = new THREE.Mesh(regGeo(new THREE.ShapeGeometry(shape)), mat);
    mesh.position.set(0, yBase, z);
    return mesh;
  };
  // Far alpine misty range
  ridgeGroup.add(
    createRidgeRange(-49, -6, 0x261736, [
      [-60, 8], [-44, 15], [-31, 11], [-18, 19], [-6, 13], [4, 17], [15, 10], [26, 20], [39, 13], [52, 17], [60, 9],
    ])
  );
  // Mid volcanic/mountain peaks
  ridgeGroup.add(
    createRidgeRange(-36, -6, 0x1a1126, [
      [-52, 6], [-34, 13], [-21, 9], [-11, 12], [-1, 7], [12, 11], [24, 14], [38, 8], [52, 12],
    ])
  );
  // Low cliffside treeline terrace wall
  ridgeGroup.add(
    createRidgeRange(-22, -4, 0x120c1a, [
      [-40, 2], [-28, 4.5], [-16, 3.2], [-4, 4.0], [8, 3.0], [20, 4.6], [32, 3.5], [40, 2],
    ])
  );

  // Authentic Flared Curved Pagoda Roof Builder (using 4-sided curved LatheGeometry!)
  const createFlaredRoofGeo = (width: number, height: number) => {
    const pts = [
      new THREE.Vector2(width * 0.04, height),
      new THREE.Vector2(width * 0.25, height * 0.72),
      new THREE.Vector2(width * 0.56, height * 0.34),
      new THREE.Vector2(width * 0.88, height * 0.08),
      new THREE.Vector2(width * 1.0, height * 0.14), // subtle traditional upturned corner eave!
      new THREE.Vector2(width * 0.96, 0),
    ];
    const g = new THREE.LatheGeometry(pts, 4);
    g.rotateY(Math.PI / 4);
    return regGeo(g);
  };

  // Grand Crimson Lacquered Torii Gate (carefully sized so its curved kasagi beam sits cleanly below the top HUD!)
  const torii = new THREE.Group();
  torii.position.set(0, 0, -9.2);
  for (const sx of [-4.2, 4.2]) {
    const plinth = new THREE.Mesh(regGeo(new THREE.CylinderGeometry(0.46, 0.56, 0.55, 12)), stoneMat);
    plinth.position.set(sx, 0.275, 0);
    torii.add(plinth);
    const col = new THREE.Mesh(regGeo(new THREE.CylinderGeometry(0.24, 0.3, 5.4, 14)), woodLacquerMat);
    col.position.set(sx, 2.95, 0);
    torii.add(col);
    const collar = new THREE.Mesh(regGeo(new THREE.CylinderGeometry(0.32, 0.32, 0.28, 12)), cedarDarkMat);
    collar.position.set(sx, 4.85, 0);
    torii.add(collar);
  }
  // Curved upturned main kasagi top beam
  const kasagiCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-5.9, 5.88, 0),
    new THREE.Vector3(-2.8, 5.54, 0),
    new THREE.Vector3(0, 5.48, 0),
    new THREE.Vector3(2.8, 5.54, 0),
    new THREE.Vector3(5.9, 5.88, 0),
  ]);
  torii.add(new THREE.Mesh(regGeo(new THREE.TubeGeometry(kasagiCurve, 28, 0.24, 8, false)), woodLacquerMat));
  const capCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-6.05, 6.08, 0),
    new THREE.Vector3(-2.8, 5.74, 0),
    new THREE.Vector3(0, 5.68, 0),
    new THREE.Vector3(2.8, 5.74, 0),
    new THREE.Vector3(6.05, 6.08, 0),
  ]);
  torii.add(new THREE.Mesh(regGeo(new THREE.TubeGeometry(capCurve, 28, 0.16, 6, false)), tileRoofMat));
  // Lower horizontal nuki tie-beam + central shrine plaque (gakuzuka)
  const nuki = new THREE.Mesh(regGeo(new THREE.BoxGeometry(10.0, 0.28, 0.36)), woodLacquerMat);
  nuki.position.set(0, 4.55, 0);
  torii.add(nuki);
  const plaque = new THREE.Mesh(regGeo(new THREE.BoxGeometry(0.82, 0.92, 0.18)), cedarDarkMat);
  plaque.position.set(0, 5.05, 0.12);
  torii.add(plaque);
  const plaqueRim = new THREE.Mesh(regGeo(new THREE.BoxGeometry(0.68, 0.78, 0.2)), goldFinialMat);
  plaqueRim.position.set(0, 5.05, 0.14);
  torii.add(plaqueRim);
  ridgeGroup.add(torii);

  // Twin Authentic Multi-Tier Japanese Shrine Pagodas flanking the courtyard!
  const buildRealisticPagoda = (x: number, z: number) => {
    const p = new THREE.Group();
    p.position.set(x, -0.8, z);

    // Stone foundation terrace plinth
    const baseStone = new THREE.Mesh(unitGeo, stoneMat);
    baseStone.scale.set(5.4, 0.95, 5.4);
    baseStone.position.y = 0.475;
    p.add(baseStone);

    for (let tier = 0; tier < 3; tier++) {
      const s = 1 - tier * 0.2;
      const w = 3.6 * s;
      const h = 1.95 - tier * 0.12;
      const y = 0.95 + tier * 2.55;

      // Recessed warm glowing Shoji lattice walls
      const shoji = new THREE.Mesh(unitGeo, shojiWallMat);
      shoji.scale.set(w, h, w);
      shoji.position.y = y + h * 0.5;
      p.add(shoji);

      // Dark cedar structural corner posts + balcony rail
      const postW = 0.22 * s;
      for (const px of [-w * 0.5, w * 0.5]) {
        for (const pz of [-w * 0.5, w * 0.5]) {
          const post = new THREE.Mesh(unitGeo, woodLacquerMat);
          post.scale.set(postW, h + 0.1, postW);
          post.position.set(px, y + h * 0.5, pz);
          p.add(post);
        }
      }
      // Subtle balcony rim deck
      const deckTrim = new THREE.Mesh(unitGeo, cedarDarkMat);
      deckTrim.scale.set(w * 1.18, 0.16, w * 1.18);
      deckTrim.position.y = y + 0.08;
      p.add(deckTrim);

      // Curved flared upturned Japanese ceramic roof!
      const roofGeo = createFlaredRoofGeo(w * 0.96, 1.05 * s + 0.25);
      const roof = new THREE.Mesh(roofGeo, tileRoofMat);
      roof.position.y = y + h - 0.1;
      p.add(roof);

      // Hanging glowing paper lanterns at front roof eaves
      if (tier === 0) {
        for (const lx of [-w * 0.52, w * 0.52]) {
          const chochin = new THREE.Mesh(regGeo(new THREE.SphereGeometry(0.18, 10, 10)), lanternGlowMat);
          chochin.scale.set(0.85, 1.35, 0.85);
          chochin.position.set(lx, y + h - 0.36, w * 0.58);
          p.add(chochin);
        }
      }
    }
    // Tall golden finial spire (sorin) crowning pagoda
    const spire = new THREE.Mesh(regGeo(new THREE.CylinderGeometry(0.04, 0.12, 2.2, 8)), goldFinialMat);
    spire.position.y = 0.95 + 2 * 2.55 + 2.8;
    p.add(spire);
    ridgeGroup.add(p);
  };
  buildRealisticPagoda(-11.8, -16.5);
  buildRealisticPagoda(11.8, -16.5);

  // Carved stone lanterns (toro) framing the courtyard terrace edge
  for (const lx of [-7.4, -3.6, 3.6, 7.4]) {
    const lan = new THREE.Group();
    lan.position.set(lx, 0, -4.55);
    const foot = new THREE.Mesh(regGeo(new THREE.CylinderGeometry(0.28, 0.34, 0.22, 6)), stoneMat);
    foot.position.y = 0.11;
    lan.add(foot);
    const stem = new THREE.Mesh(regGeo(new THREE.CylinderGeometry(0.14, 0.18, 0.95, 6)), stoneMat);
    stem.position.y = 0.65;
    lan.add(stem);
    const fireBox = new THREE.Mesh(regGeo(new THREE.BoxGeometry(0.32, 0.32, 0.32)), lanternGlowMat);
    fireBox.position.y = 1.28;
    lan.add(fireBox);
    const cap = new THREE.Mesh(createFlaredRoofGeo(0.46, 0.3), tileRoofMat);
    cap.position.y = 1.44;
    lan.add(cap);
    ridgeGroup.add(lan);
  }

  // Stepped temple stone stairs ascending behind courtyard toward Torii gate
  for (let st = 0; st < 4; st++) {
    const step = new THREE.Mesh(unitGeo, stoneMat);
    step.scale.set(7.4 - st * 0.4, 0.2, 0.65);
    step.position.set(0, -0.05 + st * 0.14, -5.2 - st * 0.72);
    ridgeGroup.add(step);
  }

  // Floating luminous spirit orbs hovering quietly around the shrine terrace
  const spiritOrbMat = regMat(
    new THREE.MeshBasicMaterial({
      color: 0xfda4af,
      transparent: true,
      opacity: 0.9,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })
  );
  const spiritOrbs = [-6.2, -2.1, 2.2, 6.1].map((ox, idx) => {
    const orb = new THREE.Mesh(regGeo(new THREE.SphereGeometry(0.12, 10, 10)), spiritOrbMat);
    orb.position.set(ox, 2.1 + (idx % 2) * 0.65, -5.6);
    ridgeGroup.add(orb);
    return { mesh: orb, baseY: orb.position.y, phase: idx * 1.4 };
  });

  group.add(ridgeGroup);

  // =========================================================================
  // MAP 3: SOVEREIGN PENTHOUSE — Luxury Panoramic Atrium & Golden City Skyline
  // =========================================================================
  const penthouseGroup = new THREE.Group();
  penthouseGroup.visible = false;

  const goldMat = regMat(new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.22, metalness: 0.94 }));
  const marbleColMat = regMat(new THREE.MeshStandardMaterial({ color: 0x151120, roughness: 0.18, metalness: 0.4 }));
  const mullionMat = regMat(new THREE.MeshStandardMaterial({ color: 0x0b0912, roughness: 0.36, metalness: 0.85 }));

  // Dense glittering panoramic city skyline visible cleanly through window mullions!
  penthouseGroup.add(createSkyscraperMesh(-32, -26, -38, 9.5, 44, 7.5, 0));
  penthouseGroup.add(createSkyscraperMesh(-20, -28, -42, 8.8, 46, 7.0, 2));
  penthouseGroup.add(createSkyscraperMesh(-9, -30, -40, 8.2, 42, 6.8, 4));
  penthouseGroup.add(createSkyscraperMesh(2, -28, -44, 10.5, 50, 8.0, 6));
  penthouseGroup.add(createSkyscraperMesh(14, -29, -40, 8.4, 44, 7.0, 1));
  penthouseGroup.add(createSkyscraperMesh(25, -26, -42, 9.2, 48, 7.5, 3));
  penthouseGroup.add(createSkyscraperMesh(36, -25, -36, 9.0, 42, 7.5, 5));

  // Clean slender panoramic window mullions (NO cloudy gray box blocking the city view!)
  for (let mx = -12; mx <= 12; mx += 4) {
    const mullion = new THREE.Mesh(regGeo(new THREE.BoxGeometry(0.11, 12.0, 0.18)), mullionMat);
    mullion.position.set(mx, 6.0, -7.8);
    penthouseGroup.add(mullion);
  }
  const railGlassTrim = new THREE.Mesh(regGeo(new THREE.BoxGeometry(24, 0.16, 0.24)), goldMat);
  railGlassTrim.position.set(0, 1.05, -7.75);
  penthouseGroup.add(railGlassTrim);

  // Brass balcony balustrade spindles & marble floor inlay border strips
  const spindleGeo = regGeo(new THREE.CylinderGeometry(0.032, 0.032, 1.05, 8));
  for (let bx = -10.5; bx <= 10.5; bx += 1.5) {
    const sp = new THREE.Mesh(spindleGeo, goldMat);
    sp.position.set(bx, 0.52, -7.75);
    penthouseGroup.add(sp);
  }
  for (const iz of [-3.65, 3.65]) {
    const inlay = new THREE.Mesh(regGeo(new THREE.PlaneGeometry(14.8, 0.09)), goldMat);
    inlay.rotation.x = -Math.PI / 2;
    inlay.position.set(0, 0.025, iz);
    penthouseGroup.add(inlay);
  }

  // Tall curved antique-gold structural atrium arches framing the fighting deck
  for (let i = 0; i < 3; i++) {
    const arch = new THREE.Mesh(
      regGeo(new THREE.TorusGeometry(9.4 + i * 1.45, 0.2, 12, 52, Math.PI)),
      goldMat
    );
    arch.position.set(0, 0.35, -7.0 - i * 2.9);
    penthouseGroup.add(arch);
  }

  // Sculpted obsidian marble columns with gold bases, mid-rings & capitals
  for (const px of [-7.9, -4.6, 4.6, 7.9]) {
    const pil = new THREE.Group();
    pil.position.set(px, 0, -5.0);
    const shaft = new THREE.Mesh(regGeo(new THREE.CylinderGeometry(0.32, 0.38, 8.6, 16)), marbleColMat);
    shaft.position.y = 4.3;
    pil.add(shaft);
    const pBase = new THREE.Mesh(regGeo(new THREE.CylinderGeometry(0.46, 0.52, 0.38, 12)), goldMat);
    pBase.position.y = 0.19;
    pil.add(pBase);
    for (const ry of [0.42, 4.4, 8.2]) {
      const ring = new THREE.Mesh(regGeo(new THREE.TorusGeometry(0.4, 0.055, 8, 22)), goldMat);
      ring.rotation.x = Math.PI / 2;
      ring.position.y = ry;
      pil.add(ring);
    }
    penthouseGroup.add(pil);
  }

  // Overhead rotating golden sovereign chandelier ring halo + glowing crystal prism drops
  const halo = new THREE.Mesh(regGeo(new THREE.TorusGeometry(3.8, 0.11, 10, 48)), goldMat);
  halo.rotation.x = Math.PI / 2;
  halo.position.set(0, 6.4, -3.2);
  penthouseGroup.add(halo);
  const haloInner = new THREE.Mesh(regGeo(new THREE.TorusGeometry(2.6, 0.06, 8, 36)), accentAMat);
  haloInner.rotation.x = Math.PI / 2;
  haloInner.position.set(0, 6.1, -3.2);
  penthouseGroup.add(haloInner);

  const crystalMat = regMat(
    new THREE.MeshStandardMaterial({
      color: 0xfef9c3,
      emissive: 0xfacc15,
      emissiveIntensity: 2.2,
      roughness: 0.1,
      metalness: 0.2,
    })
  );
  const crystalGeo = regGeo(new THREE.OctahedronGeometry(0.14, 0));
  for (let c = 0; c < 12; c++) {
    const a = (c / 12) * Math.PI * 2;
    const drop = new THREE.Mesh(crystalGeo, crystalMat);
    drop.scale.set(0.7, 1.9, 0.7);
    drop.position.set(Math.cos(a) * 3.8, -0.35 - (c % 2) * 0.22, Math.sin(a) * 3.8);
    halo.add(drop);
  }
  group.add(penthouseGroup);

  // =========================================================================
  // MAP 4: IRON DOCK FOUNDRY — Industrial Harbor, Gantry Cranes & Containers
  // =========================================================================
  const harborGroup = new THREE.Group();
  harborGroup.visible = false;

  const dockSteelMat = regMat(new THREE.MeshStandardMaterial({ color: 0x263240, roughness: 0.56, metalness: 0.78 }));
  const craneOrangeMat = regMat(new THREE.MeshStandardMaterial({ color: 0xc2541c, roughness: 0.48, metalness: 0.46 }));
  const hazardYellowMat = regMat(new THREE.MeshStandardMaterial({ color: 0xd99a1e, roughness: 0.44, metalness: 0.25 }));
  const containerRedMat = regMat(new THREE.MeshStandardMaterial({ color: 0x7f2622, roughness: 0.62, metalness: 0.35 }));
  const containerTealMat = regMat(new THREE.MeshStandardMaterial({ color: 0x1b5e6b, roughness: 0.6, metalness: 0.38 }));
  const containerBlueMat = regMat(new THREE.MeshStandardMaterial({ color: 0x243b5e, roughness: 0.6, metalness: 0.38 }));
  const harborLampMat = regMat(
    new THREE.MeshStandardMaterial({ color: 0xffedd5, emissive: 0xf59e0b, emissiveIntensity: 1.5, roughness: 0.3 })
  );
  const waterMat = regMat(
    new THREE.MeshPhysicalMaterial({
      color: 0x091826,
      roughness: 0.14,
      metalness: 0.52,
      clearcoat: 0.65,
      clearcoatRoughness: 0.18,
    })
  );

  // Harbor dark water plane surrounding the pier deck
  const harborWater = new THREE.Mesh(regGeo(new THREE.PlaneGeometry(110, 80)), waterMat);
  harborWater.rotation.x = -Math.PI / 2;
  harborWater.position.set(0, -1.05, -24);
  harborGroup.add(harborWater);

  // Cast-iron mooring bollards & thick steel guard chains along pier edge
  const bollardGeo = regGeo(new THREE.CylinderGeometry(0.18, 0.24, 0.65, 10));
  const bollardCapGeo = regGeo(new THREE.CylinderGeometry(0.27, 0.22, 0.12, 10));
  const chainBarGeo = regGeo(new THREE.CylinderGeometry(0.032, 0.032, 3.2, 6));
  for (let bx = -7.2; bx <= 7.2; bx += 3.6) {
    const bol = new THREE.Mesh(bollardGeo, dockSteelMat);
    bol.position.set(bx, 0.32, -4.45);
    harborGroup.add(bol);
    const cap = new THREE.Mesh(bollardCapGeo, hazardYellowMat);
    cap.position.set(bx, 0.66, -4.45);
    harborGroup.add(cap);
    if (bx < 7.2) {
      const chain = new THREE.Mesh(chainBarGeo, dockSteelMat);
      chain.rotation.z = Math.PI / 2;
      chain.position.set(bx + 1.8, 0.44, -4.45);
      harborGroup.add(chain);
    }
  }

  // Stacked corrugated 3D shipping containers with real vertical steel ribs
  const buildContainer = (x: number, y: number, z: number, mat: THREE.Material, yaw = 0) => {
    const c = new THREE.Group();
    c.position.set(x, y, z);
    c.rotation.y = yaw;
    const body = new THREE.Mesh(unitGeo, mat);
    body.scale.set(5.4, 2.35, 2.3);
    body.position.y = 1.175;
    c.add(body);
    // Vertical corrugated ribs along front face for crisp specular shadows
    for (let rx = -2.2; rx <= 2.2; rx += 0.55) {
      const rib = new THREE.Mesh(unitGeo, mat);
      rib.scale.set(0.14, 2.15, 0.12);
      rib.position.set(rx, 1.175, 1.16);
      c.add(rib);
    }
    const trim = new THREE.Mesh(unitGeo, dockSteelMat);
    trim.scale.set(5.52, 0.12, 2.4);
    trim.position.y = 2.36;
    c.add(trim);
    return c;
  };
  harborGroup.add(buildContainer(-10.5, -0.6, -11.5, containerRedMat, 0.12));
  harborGroup.add(buildContainer(-10.2, 1.78, -11.7, containerTealMat, 0.08));
  harborGroup.add(buildContainer(-14.0, -0.6, -15.5, containerBlueMat, -0.06));
  harborGroup.add(buildContainer(10.8, -0.6, -11.8, containerTealMat, -0.14));
  harborGroup.add(buildContainer(11.1, 1.78, -11.5, containerRedMat, -0.1));
  harborGroup.add(buildContainer(15.2, -0.6, -16.2, hazardYellowMat, 0.06));

  // Two towering industrial steel gantry cranes flanking the harbor backdrop
  const buildGantryCrane = (x: number, z: number, dir: 1 | -1) => {
    const cr = new THREE.Group();
    cr.position.set(x, -1.0, z);
    for (const lx of [-1.8, 1.8]) {
      const leg = new THREE.Mesh(unitGeo, craneOrangeMat);
      leg.scale.set(0.65, 18.0, 0.65);
      leg.position.set(lx, 9.0, 0);
      cr.add(leg);
    }
    // Cross-braces
    for (const by of [4.2, 8.8, 13.4]) {
      const brace = new THREE.Mesh(unitGeo, dockSteelMat);
      brace.scale.set(4.1, 0.35, 0.45);
      brace.position.set(0, by, 0);
      cr.add(brace);
    }
    // Long cantilever jib boom stretching toward center sky
    const boom = new THREE.Mesh(unitGeo, craneOrangeMat);
    boom.scale.set(17.5, 0.72, 0.92);
    boom.position.set(dir * 5.2, 15.6, 0);
    cr.add(boom);
    // Operator cab
    const cab = new THREE.Mesh(unitGeo, hazardYellowMat);
    cab.scale.set(1.6, 1.25, 1.25);
    cab.position.set(dir * 1.4, 14.3, 0.55);
    cr.add(cab);
    // Hanging steel hoist cables
    const cableGeo = regGeo(new THREE.CylinderGeometry(0.03, 0.03, 6.2, 6));
    const cable = new THREE.Mesh(cableGeo, dockSteelMat);
    cable.position.set(dir * 8.4, 12.2, 0);
    cr.add(cable);
    const lamp = new THREE.Mesh(regGeo(new THREE.BoxGeometry(0.45, 0.22, 0.45)), harborLampMat);
    lamp.position.set(dir * 12.8, 16.1, 0);
    cr.add(lamp);
    return cr;
  };
  harborGroup.add(buildGantryCrane(-13.8, -21.5, 1));
  harborGroup.add(buildGantryCrane(13.8, -23.0, -1));

  // Distant container ship hull + bridge silhouette across the harbor water
  const shipGroup = new THREE.Group();
  shipGroup.position.set(0, -0.5, -34);
  const hull = new THREE.Mesh(unitGeo, dockSteelMat);
  hull.scale.set(22, 2.2, 4.4);
  shipGroup.add(hull);
  const bridge = new THREE.Mesh(unitGeo, towerFrameMat);
  bridge.scale.set(3.2, 4.8, 3.6);
  bridge.position.set(-7.2, 3.2, 0);
  shipGroup.add(bridge);
  for (let i = -3; i <= 5; i += 2.2) {
    const sc = new THREE.Mesh(unitGeo, i % 4 === 0 ? containerRedMat : containerTealMat);
    sc.scale.set(1.85, 1.35, 3.2);
    sc.position.set(i, 1.75, 0);
    shipGroup.add(sc);
  }
  harborGroup.add(shipGroup);

  // Warm sodium harbor floodlight towers flanking the arena corners
  for (const fx of [-8.0, 8.0]) {
    const pole = new THREE.Mesh(regGeo(new THREE.CylinderGeometry(0.11, 0.16, 6.2, 8)), dockSteelMat);
    pole.position.set(fx, 3.1, -4.3);
    harborGroup.add(pole);
    const fixture = new THREE.Mesh(regGeo(new THREE.BoxGeometry(1.1, 0.34, 0.42)), harborLampMat);
    fixture.position.set(fx, 6.25, -4.15);
    harborGroup.add(fixture);
  }

  // Sweeping distant coastal lighthouse beam
  const harborBeamMat = regMat(
    new THREE.MeshBasicMaterial({
      color: 0xbae6fd,
      transparent: true,
      opacity: 0.045,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
      depthWrite: false,
    })
  );
  const harborBeam = new THREE.Mesh(regGeo(new THREE.ConeGeometry(2.6, 28, 18, 1, true)), harborBeamMat);
  harborBeam.position.set(1.5, 4.2, -31);
  harborGroup.add(harborBeam);

  group.add(harborGroup);

  // =========================================================================
  // MAP 5: GRAND SUNLIT COURTYARD — Golden-Hour Mediterranean Stone Arena
  // =========================================================================
  const colosseumGroup = new THREE.Group();
  colosseumGroup.visible = false;

  const limestoneMat = regMat(new THREE.MeshStandardMaterial({ color: 0xd6c0a2, roughness: 0.78, metalness: 0.04 }));
  const sandstoneDarkMat = regMat(new THREE.MeshStandardMaterial({ color: 0xa68967, roughness: 0.84, metalness: 0.03 }));
  const terracottaMat = regMat(new THREE.MeshStandardMaterial({ color: 0xb45e3c, roughness: 0.72, metalness: 0.04 }));
  const cypressMat = regMat(new THREE.MeshStandardMaterial({ color: 0x2a4528, roughness: 0.9, metalness: 0.02 }));
  const brassTrimMat = regMat(new THREE.MeshStandardMaterial({ color: 0xc99642, roughness: 0.38, metalness: 0.75 }));
  const groundSandMat = regMat(new THREE.MeshStandardMaterial({ color: 0x9c8264, roughness: 0.96, metalness: 0.02 }));

  // Surrounding rolling sunlit stone plaza floor
  const plazaFloor = new THREE.Mesh(regGeo(new THREE.PlaneGeometry(110, 90)), groundSandMat);
  plazaFloor.rotation.x = -Math.PI / 2;
  plazaFloor.position.set(0, -1.02, -16);
  colosseumGroup.add(plazaFloor);

  // Curved Classical Arched Colonnade encircling the back terrace
  const colCount = 9;
  const colRadius = 11.8;
  const colShaftGeo = regGeo(new THREE.CylinderGeometry(0.36, 0.42, 4.8, 16));
  const colBaseGeo = regGeo(new THREE.BoxGeometry(1.12, 0.46, 1.12));
  const colCapGeo = regGeo(new THREE.BoxGeometry(1.16, 0.36, 1.16));
  for (let i = 0; i < colCount; i++) {
    const t = i / (colCount - 1);
    const angle = Math.PI * 0.14 + t * Math.PI * 0.72;
    const cx = Math.cos(angle) * colRadius;
    const cz = -Math.sin(angle) * (colRadius * 0.76) - 2.4;

    const pillar = new THREE.Group();
    pillar.position.set(cx, 0, cz);
    const pBase = new THREE.Mesh(colBaseGeo, sandstoneDarkMat);
    pBase.position.y = 0.23;
    pillar.add(pBase);
    const pShaft = new THREE.Mesh(colShaftGeo, limestoneMat);
    pShaft.position.y = 2.86;
    pShaft.castShadow = !isSoftwareGl;
    pShaft.receiveShadow = true;
    pillar.add(pShaft);
    const pCap = new THREE.Mesh(colCapGeo, sandstoneDarkMat);
    pCap.position.y = 5.44;
    pillar.add(pCap);
    colosseumGroup.add(pillar);

    // Connecting classical arch spanning to the next pillar
    if (i < colCount - 1) {
      const tNext = (i + 1) / (colCount - 1);
      const aNext = Math.PI * 0.14 + tNext * Math.PI * 0.72;
      const nx = Math.cos(aNext) * colRadius;
      const nz = -Math.sin(aNext) * (colRadius * 0.76) - 2.4;
      const mx = (cx + nx) * 0.5;
      const mz = (cz + nz) * 0.5;
      const dist = Math.hypot(nx - cx, nz - cz);
      const yaw = -Math.atan2(nz - cz, nx - cx);

      const arch = new THREE.Mesh(
        regGeo(new THREE.TorusGeometry(dist * 0.48, 0.24, 10, 20, Math.PI)),
        limestoneMat
      );
      arch.position.set(mx, 5.4, mz);
      arch.rotation.y = yaw;
      colosseumGroup.add(arch);

      const lintel = new THREE.Mesh(unitGeo, sandstoneDarkMat);
      lintel.scale.set(dist + 0.5, 0.56, 0.92);
      lintel.position.set(mx, 5.4 + dist * 0.48 + 0.22, mz);
      lintel.rotation.y = yaw;
      colosseumGroup.add(lintel);
    }
  }

  // Low sculpted stone balustrade wall behind fighting edge
  const balWall = new THREE.Mesh(regGeo(new THREE.BoxGeometry(16.6, 0.85, 0.42)), sandstoneDarkMat);
  balWall.position.set(0, 0.42, -4.52);
  balWall.receiveShadow = true;
  colosseumGroup.add(balWall);
  const balCap = new THREE.Mesh(regGeo(new THREE.BoxGeometry(17.0, 0.14, 0.62)), limestoneMat);
  balCap.position.set(0, 0.9, -4.52);
  colosseumGroup.add(balCap);

  // Mediterranean Terracotta Urns flanking the back terrace corners
  for (const ux of [-6.8, -3.4, 3.4, 6.8]) {
    const urn = new THREE.Group();
    urn.position.set(ux, 0.97, -4.52);
    const body = new THREE.Mesh(regGeo(new THREE.CylinderGeometry(0.28, 0.18, 0.62, 12)), terracottaMat);
    body.position.y = 0.31;
    urn.add(body);
    const rim = new THREE.Mesh(regGeo(new THREE.TorusGeometry(0.26, 0.055, 8, 16)), terracottaMat);
    rim.rotation.x = Math.PI / 2;
    rim.position.y = 0.62;
    urn.add(rim);
    const bush = new THREE.Mesh(regGeo(new THREE.SphereGeometry(0.26, 10, 8)), cypressMat);
    bush.position.y = 0.78;
    urn.add(bush);
    colosseumGroup.add(urn);
  }

  // Tall Mediterranean Cypress Trees silhouetted against golden-hour sky
  const cypressGeo = regGeo(new THREE.ConeGeometry(0.95, 7.2, 10));
  const trunkGeo = regGeo(new THREE.CylinderGeometry(0.16, 0.22, 1.8, 8));
  for (const [tx, tz, sc] of [
    [-12.5, -16.5, 1.05],
    [-9.2, -19.2, 1.25],
    [-4.8, -21.5, 1.0],
    [4.4, -21.8, 1.15],
    [8.8, -19.0, 1.3],
    [12.8, -16.0, 1.0],
  ]) {
    const tree = new THREE.Group();
    tree.position.set(tx, -1.0, tz);
    tree.scale.setScalar(sc);
    const tr = new THREE.Mesh(trunkGeo, sandstoneDarkMat);
    tr.position.y = 0.9;
    tree.add(tr);
    const fol = new THREE.Mesh(cypressGeo, cypressMat);
    fol.position.y = 4.9;
    tree.add(fol);
    colosseumGroup.add(tree);
  }

  // Subtle brass inlaid ring around the courtyard center medallion
  const brassRing = new THREE.Mesh(regGeo(new THREE.RingGeometry(3.45, 3.62, 48)), brassTrimMat);
  brassRing.rotation.x = -Math.PI / 2;
  brassRing.position.set(0, 0.025, 0);
  colosseumGroup.add(brassRing);

  // Distant warm sunset hills
  colosseumGroup.add(
    createRidgeRange(-44, -6, 0x997352, [
      [-60, 5], [-42, 10], [-25, 7], [-10, 12], [6, 8], [24, 13], [42, 8], [60, 6],
    ])
  );

  // Warm golden sun disc hanging low behind the colonnade arches
  const sunDisc = new THREE.Mesh(
    regGeo(new THREE.CircleGeometry(4.4, 28)),
    regMat(new THREE.MeshBasicMaterial({ color: 0xffe4a3, fog: false }))
  );
  sunDisc.position.set(-10.5, 9.2, -48);
  colosseumGroup.add(sunDisc);

  group.add(colosseumGroup);

  // Dramatic 3-Point Lighting Rig
  const hemi = new THREE.HemisphereLight(0x527dc4, 0x100c14, 0.62);
  group.add(hemi);

  const keyLight = new THREE.DirectionalLight(0xffd29b, 3.0);
  keyLight.position.set(-6.5, 11.5, 7.5);
  keyLight.target.position.set(0, 1.0, 0);
  keyLight.castShadow = !isSoftwareGl;
  keyLight.shadow.mapSize.width = 2048;
  keyLight.shadow.mapSize.height = 2048;
  keyLight.shadow.radius = 4;
  keyLight.shadow.camera.near = 1;
  keyLight.shadow.camera.far = 32;
  keyLight.shadow.camera.left = -9;
  keyLight.shadow.camera.right = 9;
  keyLight.shadow.camera.top = 7;
  keyLight.shadow.camera.bottom = -4;
  keyLight.shadow.bias = -0.0004;
  keyLight.shadow.normalBias = 0.022;
  group.add(keyLight);
  group.add(keyLight.target);

  const fillLight = new THREE.DirectionalLight(0x67b4f5, 0.78);
  fillLight.position.set(7.5, 5.5, 4.5);
  group.add(fillLight);

  const rimA = new THREE.PointLight(0xf59e0b, 30, 26, 1.45);
  rimA.position.set(-6.2, 3.8, -3.2);
  group.add(rimA);

  const rimB = new THREE.PointLight(0x22d3ee, 30, 26, 1.45);
  rimB.position.set(6.2, 3.8, -3.2);
  group.add(rimB);

  // Dual angled rear DirectionalLight rim lights for razor-sharp fighter silhouette separation
  const rimDirL = new THREE.DirectionalLight(0xffbe6b, 1.45);
  rimDirL.position.set(-7.5, 5.2, -8.5);
  rimDirL.target.position.set(0, 1.15, 0);
  group.add(rimDirL);
  group.add(rimDirL.target);

  const rimDirR = new THREE.DirectionalLight(0x38bdf8, 1.45);
  rimDirR.position.set(7.5, 5.2, -8.5);
  rimDirR.target.position.set(0, 1.15, 0);
  group.add(rimDirR);

  // Rain streaks (InstancedMesh — Rooftop only)
  const rainCount = 96;
  const rainGeo = regGeo(new THREE.BoxGeometry(0.015, 0.78, 0.015));
  const rainMat = regMat(new THREE.MeshBasicMaterial({ color: 0xa5b4fc, transparent: true, opacity: 0.24, depthWrite: false }));
  const rainMesh = new THREE.InstancedMesh(rainGeo, rainMat, rainCount);
  rainMesh.frustumCulled = false;
  const rainDrops = Array.from({ length: rainCount }, () => ({
    x: (Math.random() - 0.5) * 19,
    y: Math.random() * 11,
    z: (Math.random() - 0.5) * 11,
    s: 9.5 + Math.random() * 6,
  }));
  group.add(rainMesh);

  // Embers / Sakura Blossoms / Golden Dust
  const emberCount = 34;
  const emberGeo = regGeo(new THREE.BoxGeometry(0.075, 0.032, 0.075));
  const emberMat = regMat(
    new THREE.MeshBasicMaterial({ color: 0xfbbf24, transparent: true, opacity: 0.85, blending: THREE.AdditiveBlending, depthWrite: false })
  );
  const emberMesh = new THREE.InstancedMesh(emberGeo, emberMat, emberCount);
  emberMesh.frustumCulled = false;
  const embers = Array.from({ length: emberCount }, () => ({
    x: (Math.random() - 0.5) * 16,
    y: 0.2 + Math.random() * 5.6,
    z: -4.2 + Math.random() * 6.8,
    phase: Math.random() * Math.PI * 2,
    speed: 0.35 + Math.random() * 0.65,
  }));
  group.add(emberMesh);

  scene.add(group);
  let activeRainCount = rainCount;
  let currentArena: ArenaId = 'rooftop';

  const setTheme = (arenaId: ArenaId) => {
    currentArena = arenaId;
    const t = ARENA_THEMES[arenaId] ?? ARENA_THEMES.rooftop;
    bgColor.set(t.bg);
    fog.color.set(t.bg);
    fog.density = t.fogDensity;
    skyMat.uniforms.topColor.value.set(t.top);
    skyMat.uniforms.horizonColor.value.set(t.horizon);
    skyMat.uniforms.glowColor.value.set(t.glow);
    accentAMat.color.setHex(t.accentA);
    accentAMat.emissive.setHex(t.accentA);
    accentBMat.color.setHex(t.accentB);
    accentBMat.emissive.setHex(t.accentB);
    crownTubeMat.color.setHex(t.accentA);
    crownTubeMat.emissive.setHex(t.accentA);
    hemi.color.setHex(t.hemiSky);
    hemi.groundColor.setHex(t.hemiGround);
    keyLight.color.setHex(t.key);
    fillLight.color.setHex(t.fill);
    rimA.color.setHex(t.accentA);
    rimB.color.setHex(t.accentB);
    rimDirL.color.setHex(t.accentA);
    rimDirR.color.setHex(t.accentB);
    spotConeAMat.color.setHex(t.spotA);
    spotConeBMat.color.setHex(t.spotB);
    emberMat.color.setHex(t.emberColor);
    emblemMat.opacity = t.emblemOpacity;

    // Swap FULL 3D Architecture per map!
    rooftopGroup.visible = arenaId === 'rooftop';
    ridgeGroup.visible = arenaId === 'ridge';
    penthouseGroup.visible = arenaId === 'penthouse';
    harborGroup.visible = arenaId === 'harbor';
    colosseumGroup.visible = arenaId === 'colosseum';

    // Daylight exposure balance for sunlit courtyard vs moody night stages
    const isDay = arenaId === 'colosseum';
    hemi.intensity = isDay ? 1.1 : 0.62;
    keyLight.intensity = isDay ? 3.2 : 3.0;
    fillLight.intensity = isDay ? 0.92 : 0.78;
    rimA.intensity = isDay ? 8 : 30;
    rimB.intensity = isDay ? 8 : 30;
    spotConeAMat.visible = !isDay;
    spotConeBMat.visible = !isDay;
    leftWallMat.opacity = isDay ? 0.04 : 0.1;
    rightWallMat.opacity = isDay ? 0.04 : 0.1;

    // Swap ALL 3 PBR floor maps + clearcoat gloss per map!
    const fSet =
      arenaId === 'ridge'
        ? ridgeFloor
        : arenaId === 'penthouse'
          ? penthouseFloor
          : arenaId === 'harbor'
            ? harborFloor
            : arenaId === 'colosseum'
              ? colosseumFloor
              : rooftopFloor;
    deckMat.color.setHex(t.deckTint);
    deckMat.roughness = t.deckRough;
    deckMat.metalness = t.deckMetal;
    deckMat.clearcoat =
      arenaId === 'penthouse' ? 0.52 : arenaId === 'colosseum' ? 0.04 : arenaId === 'ridge' ? 0.14 : arenaId === 'harbor' ? 0.28 : 0.42;
    deckMat.clearcoatRoughness =
      arenaId === 'penthouse' ? 0.22 : arenaId === 'colosseum' ? 0.85 : arenaId === 'ridge' ? 0.58 : arenaId === 'harbor' ? 0.36 : 0.28;
    deckMat.envMapIntensity = arenaId === 'colosseum' ? 0.48 : arenaId === 'penthouse' ? 0.65 : arenaId === 'ridge' ? 0.55 : 0.72;
    deckMat.map = fSet.map;
    deckMat.roughnessMap = fSet.roughnessMap;
    deckMat.normalMap = fSet.normalMap;
    deckMat.normalScale.set(t.deckNormalScale, t.deckNormalScale);
    deckMat.needsUpdate = true;

    rainMesh.visible = arenaId === 'rooftop' || arenaId === 'harbor';
  };

  return {
    group,
    setTheme,
    setQuality(q: QualityLevel, swGl: boolean) {
      const high = q === 'high';
      keyLight.castShadow = high && !swGl;
      if (!swGl) {
        const mapSz = high ? 2048 : 1024;
        if (keyLight.shadow.mapSize.width !== mapSz) {
          keyLight.shadow.mapSize.set(mapSz, mapSz);
          keyLight.shadow.map?.dispose();
          keyLight.shadow.map = null;
        }
      }
      activeRainCount = high ? rainCount : 24;
      rainMesh.visible = currentArena === 'rooftop' || currentArena === 'harbor';
      emberMesh.visible = high;
      const isDay = currentArena === 'colosseum';
      coneLeft.visible = high && !isDay;
      coneRight.visible = high && !isDay;
      sweepLeft.visible = high;
      sweepRight.visible = high;
      rimA.intensity = isDay ? 8 : high ? 32 : 14;
      rimB.intensity = isDay ? 8 : high ? 32 : 14;
      rimDirL.intensity = isDay ? 1.15 : high ? 1.55 : 0.72;
      rimDirR.intensity = isDay ? 0.85 : high ? 1.55 : 0.72;
    },
    flashWall(side: 'left' | 'right') {
      if (side === 'left') leftWallFlash = 1.0;
      else rightWallFlash = 1.0;
    },
    update(dt: number, elapsed: number) {
      crownTubeMat.emissiveIntensity = 1.9 + Math.sin(elapsed * 2.2) * 0.4;
      spotConeAMat.opacity = 0.032 + Math.sin(elapsed * 1.4) * 0.01;
      spotConeBMat.opacity = 0.036 + Math.cos(elapsed * 1.4) * 0.01;
      beaconMat.color.setHex(Math.sin(elapsed * 5.0) > 0.2 ? 0xff2222 : 0x3b0a0a);
      halo.rotation.z = elapsed * 0.2;
      haloInner.rotation.z = -elapsed * 0.32;

      // Animate rooftop AC fans, sweeping skyline searchlights, and rain puddles
      if (rooftopGroup.visible) {
        for (const f of acFans) f.rotation.z = elapsed * 4.6;
        sweepLeft.rotation.z = -0.35 + Math.sin(elapsed * 0.55) * 0.42;
        sweepRight.rotation.z = 0.35 + Math.cos(elapsed * 0.48) * 0.42;
        for (const rp of ripples) {
          const p = (elapsed * 0.9 + rp.phase) % 1;
          rp.mesh.scale.setScalar(0.35 + p * 2.2);
          rippleMat.opacity = 0.22;
        }
      }

      // Gently float spirit orbs in Ridge Shrine
      if (ridgeGroup.visible) {
        for (const o of spiritOrbs) {
          o.mesh.position.y = o.baseY + Math.sin(elapsed * 1.6 + o.phase) * 0.35;
        }
      }

      // Sweep harbor lighthouse beam gently across sea mist
      if (harborGroup.visible) {
        harborBeam.rotation.z = Math.sin(elapsed * 0.38) * 0.55;
      }

      leftWallFlash = Math.max(0, leftWallFlash - dt * 2.2);
      rightWallFlash = Math.max(0, rightWallFlash - dt * 2.2);
      leftWallMat.opacity = 0.1 + leftWallFlash * 0.72;
      rightWallMat.opacity = 0.1 + rightWallFlash * 0.72;

      if (rainMesh.visible) {
        for (let i = 0; i < rainCount; i++) {
          if (i >= activeRainCount) {
            _dummy.position.set(0, -50, 0);
            _dummy.scale.set(0.001, 0.001, 0.001);
            _dummy.updateMatrix();
            rainMesh.setMatrixAt(i, _dummy.matrix);
            continue;
          }
          const d = rainDrops[i];
          d.y -= d.s * dt;
          d.x -= 0.7 * dt;
          if (d.y < 0) {
            d.y = 10.5;
            d.x = (Math.random() - 0.5) * 19;
          }
          _dummy.position.set(d.x, d.y, d.z);
          _dummy.rotation.set(0, 0, -0.07);
          _dummy.scale.set(1, 1, 1);
          _dummy.updateMatrix();
          rainMesh.setMatrixAt(i, _dummy.matrix);
        }
        rainMesh.instanceMatrix.needsUpdate = true;
      }

      const isSakura = currentArena === 'ridge';
      for (let i = 0; i < emberCount; i++) {
        const e = embers[i];
        // Sakura petals drift downward gently on Ridge; embers/dust rise on Rooftop & Penthouse
        e.y += (isSakura ? -e.speed * 0.85 : e.speed) * dt;
        if (isSakura && e.y < 0.1) {
          e.y = 5.8;
          e.x = (Math.random() - 0.5) * 16;
        } else if (!isSakura && e.y > 5.8) {
          e.y = 0.2;
          e.x = (Math.random() - 0.5) * 14;
        }
        _dummy.position.set(e.x + Math.sin(elapsed * 1.6 + e.phase) * (isSakura ? 0.52 : 0.28), e.y, e.z);
        _dummy.rotation.set(elapsed + e.phase, elapsed * 0.85, isSakura ? Math.sin(elapsed * 2 + e.phase) : 0);
        const sc = (isSakura ? 1.05 : 0.72) + Math.sin(elapsed * 3.2 + e.phase) * 0.25;
        _dummy.scale.set(sc, sc, sc);
        _dummy.updateMatrix();
        emberMesh.setMatrixAt(i, _dummy.matrix);
      }
      emberMesh.instanceMatrix.needsUpdate = true;
    },
    dispose() {
      disposables.forEach((d) => d.dispose());
    },
  };
}
