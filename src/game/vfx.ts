import * as THREE from 'three';
import type { MoveSpec } from './types';

interface ParticleSlot {
  active: boolean;
  life: number;
  maxLife: number;
  px: number;
  py: number;
  pz: number;
  vx: number;
  vy: number;
  vz: number;
  scale: number;
  kind: 'spark' | 'dust';
}

interface SlashArcSlot {
  mesh: THREE.Mesh;
  mat: THREE.MeshBasicMaterial;
  life: number;
  maxLife: number;
  spinSpeed: number;
  growStart: number;
  growEnd: number;
}

const MAX_PARTICLES = 140;
const MAX_ARCS = 10;
const _dummy = new THREE.Object3D();
const _color = new THREE.Color();

export class VfxSystem {
  public readonly group = new THREE.Group();
  private mesh: THREE.InstancedMesh;
  private slots: ParticleSlot[] = [];
  private cursor = 0;
  private shockwaveRing: THREE.Mesh;
  private shockwaveLife = 0;
  private shockwaveMax = 0.34;
  private shockwaveMat: THREE.MeshBasicMaterial;
  private burstRing: THREE.Mesh;
  private burstMat: THREE.MeshBasicMaterial;
  private burstLife = 0;
  private arcs: SlashArcSlot[] = [];
  private arcCursor = 0;
  private arcGeo: THREE.BufferGeometry;

  constructor() {
    const geo = new THREE.BoxGeometry(0.055, 0.055, 0.34);
    const mat = new THREE.MeshBasicMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0.72,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    this.mesh = new THREE.InstancedMesh(geo, mat, MAX_PARTICLES);
    this.mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    this.mesh.frustumCulled = false;

    for (let i = 0; i < MAX_PARTICLES; i++) {
      this.slots.push({
        active: false,
        life: 0,
        maxLife: 0.3,
        px: 0,
        py: -50,
        pz: 0,
        vx: 0,
        vy: 0,
        vz: 0,
        scale: 1,
        kind: 'spark',
      });
      _dummy.position.set(0, -50, 0);
      _dummy.scale.set(0.001, 0.001, 0.001);
      _dummy.updateMatrix();
      this.mesh.setMatrixAt(i, _dummy.matrix);
      this.mesh.setColorAt(i, _color.setHex(0xf59e0b));
    }
    this.mesh.instanceMatrix.needsUpdate = true;
    if (this.mesh.instanceColor) this.mesh.instanceColor.needsUpdate = true;
    this.group.add(this.mesh);

    // Glowing curved Limb Trail / Slash Arc pool!
    this.arcGeo = new THREE.TorusGeometry(0.95, 0.065, 6, 22, Math.PI * 0.72);
    for (let i = 0; i < MAX_ARCS; i++) {
      const aMat = new THREE.MeshBasicMaterial({
        color: 0xfbbf24,
        transparent: true,
        opacity: 0,
        blending: THREE.AdditiveBlending,
        side: THREE.DoubleSide,
        depthWrite: false,
      });
      const m = new THREE.Mesh(this.arcGeo, aMat);
      m.visible = false;
      this.group.add(m);
      this.arcs.push({
        mesh: m,
        mat: aMat,
        life: 0,
        maxLife: 0.22,
        spinSpeed: 8,
        growStart: 0.65,
        growEnd: 1.45,
      });
    }

    const ringGeo = new THREE.RingGeometry(0.28, 0.48, 28);
    this.shockwaveMat = new THREE.MeshBasicMaterial({
      color: 0xfbbf24,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    this.shockwaveRing = new THREE.Mesh(ringGeo, this.shockwaveMat);
    this.shockwaveRing.visible = false;
    this.group.add(this.shockwaveRing);

    const koGeo = new THREE.RingGeometry(0.32, 0.72, 36);
    this.burstMat = new THREE.MeshBasicMaterial({
      color: 0xfff7ed,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    this.burstRing = new THREE.Mesh(koGeo, this.burstMat);
    this.burstRing.visible = false;
    this.group.add(this.burstRing);
  }

  private spawnOne(
    px: number,
    py: number,
    pz: number,
    vx: number,
    vy: number,
    vz: number,
    colorHex: number,
    maxLife: number,
    scale: number,
    kind: 'spark' | 'dust'
  ): void {
    const idx = this.cursor;
    this.cursor = (this.cursor + 1) % MAX_PARTICLES;
    const s = this.slots[idx];
    s.active = true;
    s.life = maxLife;
    s.maxLife = maxLife;
    s.px = px;
    s.py = py;
    s.pz = pz;
    s.vx = vx;
    s.vy = vy;
    s.vz = vz;
    s.scale = scale;
    s.kind = kind;
    _color.setHex(colorHex).multiplyScalar(kind === 'spark' ? 1.05 : 0.75);
    this.mesh.setColorAt(idx, _color);
    if (this.mesh.instanceColor) this.mesh.instanceColor.needsUpdate = true;
  }

  public spawnSlashArc(
    x: number,
    y: number,
    z: number,
    facing: 1 | -1,
    arc: MoveSpec['trailArc'],
    colorHex = 0xfbbf24
  ): void {
    const slot = this.arcs[this.arcCursor];
    this.arcCursor = (this.arcCursor + 1) % MAX_ARCS;
    slot.maxLife = arc === 'spin' || arc === 'burst' ? 0.26 : 0.18;
    slot.life = slot.maxLife;
    slot.mat.color.setHex(colorHex).multiplyScalar(0.95);
    slot.mat.opacity = 0.42;
    slot.mesh.position.set(x, y, z + 0.12);
    slot.mesh.visible = true;
    slot.growStart = arc === 'burst' ? 0.85 : 0.62;
    slot.growEnd = arc === 'burst' ? 2.1 : arc === 'spin' ? 1.65 : 1.32;
    slot.spinSpeed = (arc === 'spin' ? 11.5 : 5.5) * facing;

    if (arc === 'low') {
      slot.mesh.rotation.set(Math.PI * 0.45, 0, facing === 1 ? -0.35 : Math.PI + 0.35);
    } else if (arc === 'up') {
      slot.mesh.rotation.set(0, 0, facing === 1 ? -1.1 : Math.PI + 1.1);
    } else if (arc === 'slam') {
      slot.mesh.rotation.set(0, 0, facing === 1 ? 0.65 : Math.PI - 0.65);
    } else if (arc === 'spin') {
      slot.mesh.rotation.set(Math.PI * 0.22, facing * 0.35, 0);
    } else if (arc === 'burst') {
      slot.mesh.rotation.set(0.25, 0, Math.random() * Math.PI);
    } else if (arc === 'high_l') {
      slot.mesh.rotation.set(0.18, 0, facing === 1 ? -0.35 : Math.PI + 0.35);
    } else {
      slot.mesh.rotation.set(-0.18, 0, facing === 1 ? -0.1 : Math.PI + 0.1);
    }
    slot.mesh.scale.set(slot.growStart, slot.growStart, 1);
  }

  public spawnShockRing(x: number, y: number, z: number, colorHex: number, duration = 0.24): void {
    this.shockwaveRing.position.set(x, y, z + 0.2);
    this.shockwaveRing.visible = true;
    this.shockwaveMat.color.setHex(colorHex).multiplyScalar(0.9);
    this.shockwaveMax = duration;
    this.shockwaveLife = duration;
  }

  public spawnHitSparks(x: number, y: number, z: number, heavy: boolean, lowQuality: boolean): void {
    const count = heavy ? (lowQuality ? 8 : 16) : lowQuality ? 4 : 8;
    for (let i = 0; i < count; i++) {
      const angle = Math.random() * Math.PI * 2;
      const elev = (Math.random() - 0.3) * 1.5;
      const speed = (heavy ? 5.2 : 3.2) + Math.random() * (heavy ? 5.5 : 3.5);
      const color = i % 3 === 0 ? 0xfef3c7 : heavy ? 0xea580c : 0xd97706;
      this.spawnOne(
        x,
        y,
        z,
        Math.cos(angle) * speed,
        Math.sin(elev) * speed + 1.8,
        Math.sin(angle) * speed * 0.65,
        color,
        (heavy ? 0.3 : 0.18) + Math.random() * 0.1,
        heavy ? 1.05 : 0.72,
        'spark'
      );
    }
    if (heavy) {
      this.spawnShockRing(x, y, z, 0xd97706, 0.24);
    }
  }

  public spawnBlockSparks(x: number, y: number, z: number, lowQuality: boolean): void {
    const count = lowQuality ? 4 : 8;
    for (let i = 0; i < count; i++) {
      const angle = Math.random() * Math.PI * 2;
      const speed = 3.0 + Math.random() * 3.2;
      this.spawnOne(
        x,
        y,
        z,
        Math.cos(angle) * speed,
        Math.sin(angle) * speed * 0.8 + 1.0,
        (Math.random() - 0.5) * 3.2,
        i % 2 === 0 ? 0x0ea5e9 : 0xbae6fd,
        0.18 + Math.random() * 0.08,
        0.65,
        'spark'
      );
    }
    this.spawnShockRing(x, y, z, 0x0ea5e9, 0.2);
  }

  public spawnHeatBurst(x: number, y: number, z: number): void {
    for (let i = 0; i < 18; i++) {
      const angle = (i / 18) * Math.PI * 2;
      const speed = 3.8 + Math.random() * 4.8;
      this.spawnOne(
        x,
        y,
        z,
        Math.cos(angle) * speed,
        1.2 + Math.random() * 3.8,
        Math.sin(angle) * speed,
        i % 3 === 0 ? 0xbae6fd : 0x0891b2,
        0.34 + Math.random() * 0.14,
        1.1,
        'spark'
      );
    }
    this.burstRing.position.set(x, y, z + 0.25);
    this.burstRing.visible = true;
    this.burstMat.color.setHex(0x0891b2);
    this.burstLife = 0.42;
  }

  public spawnRageBurst(x: number, y: number, z: number): void {
    for (let i = 0; i < 20; i++) {
      const angle = (i / 20) * Math.PI * 2;
      const speed = 4.0 + Math.random() * 5.2;
      this.spawnOne(
        x,
        y,
        z,
        Math.cos(angle) * speed,
        1.2 + Math.random() * 4.2,
        Math.sin(angle) * speed,
        i % 3 === 0 ? 0xfde68a : 0xdc2626,
        0.38 + Math.random() * 0.16,
        1.15,
        'spark'
      );
    }
    this.burstRing.position.set(x, y, z + 0.25);
    this.burstRing.visible = true;
    this.burstMat.color.setHex(0xdc2626);
    this.burstLife = 0.46;
  }

  public spawnDust(x: number, z: number, count = 6): void {
    for (let i = 0; i < count; i++) {
      const angle = Math.random() * Math.PI * 2;
      const speed = 1.2 + Math.random() * 1.9;
      this.spawnOne(
        x + Math.cos(angle) * 0.25,
        0.08,
        z + Math.sin(angle) * 0.2,
        Math.cos(angle) * speed,
        0.6 + Math.random() * 1.1,
        Math.sin(angle) * speed,
        0x64748b,
        0.3 + Math.random() * 0.15,
        1.1,
        'dust'
      );
    }
  }

  public spawnKOBurst(x: number, y: number, z: number): void {
    this.spawnHitSparks(x, y, z, true, false);
    this.burstRing.position.set(x, y, z + 0.25);
    this.burstRing.visible = true;
    this.burstMat.color.setHex(0xfff7ed);
    this.burstLife = 0.72;
  }

  public update(dt: number): void {
    let anyChange = false;
    for (let i = 0; i < MAX_PARTICLES; i++) {
      const s = this.slots[i];
      if (!s.active) continue;
      anyChange = true;
      s.life -= dt;
      if (s.life <= 0) {
        s.active = false;
        _dummy.position.set(0, -50, 0);
        _dummy.scale.set(0.001, 0.001, 0.001);
        _dummy.updateMatrix();
        this.mesh.setMatrixAt(i, _dummy.matrix);
        continue;
      }
      const t = s.life / s.maxLife;
      s.vy -= (s.kind === 'spark' ? 14 : 2.5) * dt;
      s.px += s.vx * dt;
      s.py = Math.max(0.03, s.py + s.vy * dt);
      s.pz += s.vz * dt;

      _dummy.position.set(s.px, s.py, s.pz);
      if (s.kind === 'spark') {
        _dummy.lookAt(s.px + s.vx, s.py + s.vy, s.pz + s.vz);
        _dummy.scale.set(s.scale * t, s.scale * t, s.scale * (1.2 + t * 1.5));
      } else {
        _dummy.rotation.set(0, 0, 0);
        _dummy.scale.set(s.scale * (1.6 - t * 0.6), s.scale * 0.6, s.scale * 0.45);
      }
      _dummy.updateMatrix();
      this.mesh.setMatrixAt(i, _dummy.matrix);
    }
    if (anyChange) this.mesh.instanceMatrix.needsUpdate = true;

    for (let i = 0; i < MAX_ARCS; i++) {
      const a = this.arcs[i];
      if (a.life <= 0) continue;
      a.life = Math.max(0, a.life - dt);
      const p = 1 - a.life / a.maxLife;
      const sc = a.growStart + (a.growEnd - a.growStart) * p;
      a.mesh.scale.set(sc, sc, 1);
      a.mesh.rotation.z += a.spinSpeed * dt;
      a.mat.opacity = (1 - p) * 0.36;
      if (a.life <= 0) a.mesh.visible = false;
    }

    if (this.shockwaveLife > 0) {
      this.shockwaveLife = Math.max(0, this.shockwaveLife - dt);
      const p = 1 - this.shockwaveLife / this.shockwaveMax;
      const sc = 0.65 + p * 2.4;
      this.shockwaveRing.scale.set(sc, sc, 1);
      this.shockwaveMat.opacity = (1 - p) * 0.34;
      if (this.shockwaveLife <= 0) this.shockwaveRing.visible = false;
    }

    if (this.burstLife > 0) {
      this.burstLife = Math.max(0, this.burstLife - dt);
      const p = 1 - this.burstLife / 0.56;
      const sc = 0.8 + p * 5.4;
      this.burstRing.scale.set(sc, sc, 1);
      this.burstMat.opacity = (1 - p) * 0.44;
      if (this.burstLife <= 0) this.burstRing.visible = false;
    }
  }

  public dispose(): void {
    this.mesh.geometry.dispose();
    (this.mesh.material as THREE.Material).dispose();
    this.arcGeo.dispose();
    this.arcs.forEach((a) => a.mat.dispose());
    this.shockwaveRing.geometry.dispose();
    this.shockwaveMat.dispose();
    this.burstRing.geometry.dispose();
    this.burstMat.dispose();
  }
}
