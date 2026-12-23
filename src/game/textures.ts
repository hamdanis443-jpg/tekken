import * as THREE from 'three';
import type { ArenaId, FighterId } from './types';

function createCanvas(w: number, h = w): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d')!;
  return [c, ctx];
}

function hash2(x: number, y: number): number {
  const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453123;
  return s - Math.floor(s);
}

function heightCanvasToNormalTexture(
  heightCanvas: HTMLCanvasElement,
  strength: number,
  maxAnisotropy: number,
  repeatX = 1,
  repeatY = 1
): THREE.CanvasTexture {
  const w = heightCanvas.width;
  const h = heightCanvas.height;
  const src = heightCanvas.getContext('2d')!.getImageData(0, 0, w, h).data;
  const [outC, outCtx] = createCanvas(w, h);
  const dst = outCtx.createImageData(w, h);
  const d = dst.data;

  const sample = (x: number, y: number) => {
    const wx = ((x % w) + w) % w;
    const wy = ((y % h) + h) % h;
    return src[(wy * w + wx) * 4] / 255;
  };

  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const dx = (sample(x - 1, y) - sample(x + 1, y)) * strength;
      const dy = (sample(x, y - 1) - sample(x, y + 1)) * strength;
      const invLen = 1 / Math.sqrt(dx * dx + dy * dy + 1);
      const idx = (y * w + x) * 4;
      d[idx] = Math.round((dx * invLen * 0.5 + 0.5) * 255);
      d[idx + 1] = Math.round((dy * invLen * 0.5 + 0.5) * 255);
      d[idx + 2] = Math.round((invLen * 0.5 + 0.5) * 255);
      d[idx + 3] = 255;
    }
  }
  outCtx.putImageData(dst, 0, 0);

  const tex = new THREE.CanvasTexture(outC);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.anisotropy = maxAnisotropy;
  return tex;
}

export interface FloorPBRSet {
  map: THREE.CanvasTexture;
  roughnessMap: THREE.CanvasTexture;
  normalMap: THREE.CanvasTexture;
}

// 1. Complete PBR Floor Set per Arena (albedo + roughness + normal map!)
export function createArenaFloorTextures(maxAnisotropy: number): FloorPBRSet {
  const size = 1024;
  const [albedoC, aCtx] = createCanvas(size);
  const [roughC, rCtx] = createCanvas(size);
  const [heightC, hCtx] = createCanvas(size);

  aCtx.fillStyle = '#111622';
  aCtx.fillRect(0, 0, size, size);
  rCtx.fillStyle = '#888888';
  rCtx.fillRect(0, 0, size, size);
  hCtx.fillStyle = '#808080';
  hCtx.fillRect(0, 0, size, size);

  for (let i = 0; i < 16000; i++) {
    const x = hash2(i, 1.3) * size;
    const y = hash2(i, 7.9) * size;
    const s = 1 + Math.floor(hash2(i, 3.1) * 3);
    const v = 14 + Math.floor(hash2(i, 5.7) * 32);
    aCtx.fillStyle = `rgb(${v},${v + 4},${v + 12})`;
    aCtx.fillRect(x, y, s, s);
    const hv = 96 + Math.floor(hash2(i, 9.2) * 68);
    hCtx.fillStyle = `rgb(${hv},${hv},${hv})`;
    hCtx.fillRect(x, y, s, s);
  }

  const step = 256;
  for (let gy = 0; gy < size; gy += step) {
    for (let gx = 0; gx < size; gx += step) {
      const shade = Math.floor(hash2(gx * 0.01, gy * 0.01) * 16) - 8;
      aCtx.fillStyle = shade >= 0 ? `rgba(40,56,82,${shade * 0.01})` : `rgba(4,6,12,${-shade * 0.015})`;
      aCtx.fillRect(gx + 3, gy + 3, step - 6, step - 6);
    }
  }

  // Glossy rain puddles + ripple rings
  for (let p = 0; p < 16; p++) {
    const px = hash2(p, 11.4) * size;
    const py = hash2(p, 29.8) * size;
    const rad = 52 + hash2(p, 37.2) * 115;

    const rGrad = rCtx.createRadialGradient(px, py, 6, px, py, rad);
    rGrad.addColorStop(0, 'rgba(14,14,14,0.96)');
    rGrad.addColorStop(0.65, 'rgba(34,34,34,0.68)');
    rGrad.addColorStop(1, 'rgba(136,136,136,0)');
    rCtx.fillStyle = rGrad;
    rCtx.beginPath();
    rCtx.arc(px, py, rad, 0, Math.PI * 2);
    rCtx.fill();

    hCtx.strokeStyle = 'rgba(215,215,215,0.45)';
    hCtx.lineWidth = 2;
    hCtx.beginPath();
    hCtx.arc(px, py, rad * 0.28, 0, Math.PI * 2);
    hCtx.stroke();

    const aGrad = aCtx.createRadialGradient(px, py, 6, px, py, rad);
    aGrad.addColorStop(0, 'rgba(6,10,20,0.5)');
    aGrad.addColorStop(1, 'rgba(6,10,20,0)');
    aCtx.fillStyle = aGrad;
    aCtx.beginPath();
    aCtx.arc(px, py, rad, 0, Math.PI * 2);
    aCtx.fill();
  }

  aCtx.strokeStyle = '#070a10';
  aCtx.lineWidth = 6;
  hCtx.strokeStyle = '#1a1a1a';
  hCtx.lineWidth = 8;
  rCtx.strokeStyle = '#d4d4d4';
  rCtx.lineWidth = 6;

  for (let i = 0; i <= size; i += step) {
    aCtx.beginPath(); aCtx.moveTo(i, 0); aCtx.lineTo(i, size); aCtx.stroke();
    aCtx.beginPath(); aCtx.moveTo(0, i); aCtx.lineTo(size, i); aCtx.stroke();
    hCtx.beginPath(); hCtx.moveTo(i, 0); hCtx.lineTo(i, size); hCtx.stroke();
    hCtx.beginPath(); hCtx.moveTo(0, i); hCtx.lineTo(size, i); hCtx.stroke();
    rCtx.beginPath(); rCtx.moveTo(i, 0); rCtx.lineTo(i, size); rCtx.stroke();
    rCtx.beginPath(); rCtx.moveTo(0, i); rCtx.lineTo(size, i); rCtx.stroke();
  }

  for (let gy = 0; gy < size; gy += step) {
    for (let gx = 0; gx < size; gx += step) {
      aCtx.fillStyle = '#334155';
      aCtx.beginPath();
      aCtx.arc(gx + 14, gy + 14, 4, 0, Math.PI * 2);
      aCtx.fill();
      hCtx.fillStyle = '#dcdcdc';
      hCtx.beginPath();
      hCtx.arc(gx + 14, gy + 14, 4, 0, Math.PI * 2);
      hCtx.fill();
    }
  }

  const map = new THREE.CanvasTexture(albedoC);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(3.5, 2.0);
  map.anisotropy = maxAnisotropy;

  const roughnessMap = new THREE.CanvasTexture(roughC);
  roughnessMap.wrapS = roughnessMap.wrapT = THREE.RepeatWrapping;
  roughnessMap.repeat.set(3.5, 2.0);
  roughnessMap.anisotropy = maxAnisotropy;

  const normalMap = heightCanvasToNormalTexture(heightC, 2.8, maxAnisotropy, 3.5, 2.0);
  return { map, roughnessMap, normalMap };
}

// 2. Arena-Specific Full PBR Floor Sets (Stone Flagstones & Polished Obsidian Gold Marble!)
export function createThemeFloorTextures(arenaId: Exclude<ArenaId, 'rooftop'>, maxAnisotropy: number): FloorPBRSet {
  const size = 512;
  const [albedoC, aCtx] = createCanvas(size);
  const [roughC, rCtx] = createCanvas(size);
  const [heightC, hCtx] = createCanvas(size);

  if (arenaId === 'ridge') {
    // Weathered wet dark slate Japanese shrine flagstones with moss & carved chiseled stone normal map
    aCtx.fillStyle = '#18141d';
    aCtx.fillRect(0, 0, size, size);
    rCtx.fillStyle = '#9c9c9c';
    rCtx.fillRect(0, 0, size, size);
    hCtx.fillStyle = '#383838';
    hCtx.fillRect(0, 0, size, size);

    const tile = 128;
    for (let y = 0; y < size; y += tile) {
      const offset = ((y / tile) % 2) * 64;
      for (let x = -64; x < size; x += tile) {
        const tone = 30 + Math.floor(hash2(x * 0.05, y * 0.05) * 24);
        aCtx.fillStyle = `rgb(${tone + 7}, ${tone + 3}, ${tone + 13})`;
        aCtx.fillRect(x + offset + 4, y + 4, tile - 8, tile - 8);

        // Raised flat stone height inside mortar joints
        const hTone = 148 + Math.floor(hash2(x * 0.08, y * 0.08) * 32);
        hCtx.fillStyle = `rgb(${hTone},${hTone},${hTone})`;
        hCtx.fillRect(x + offset + 6, y + 6, tile - 12, tile - 12);

        // Stone grain & mossy flecks
        for (let k = 0; k < 64; k++) {
          const sx = x + offset + 6 + hash2(x + k * 3.1, y * 2.7) * (tile - 12);
          const sy = y + 6 + hash2(x * 1.9, y + k * 4.3) * (tile - 12);
          const ss = 2 + Math.floor(hash2(k, x + y) * 5);
          aCtx.fillStyle = k % 6 === 0 ? 'rgba(62,48,46,0.48)' : k % 9 === 0 ? 'rgba(130,68,84,0.2)' : 'rgba(10,8,14,0.38)';
          aCtx.fillRect(sx, sy, ss, ss);
          const hv = 120 + Math.floor(hash2(sx, sy) * 68);
          hCtx.fillStyle = `rgb(${hv},${hv},${hv})`;
          hCtx.fillRect(sx, sy, ss, ss);
        }

        // Subtle damp reflective center on weathered stone
        const rg = rCtx.createRadialGradient(
          x + offset + tile * 0.5,
          y + tile * 0.5,
          10,
          x + offset + tile * 0.5,
          y + tile * 0.5,
          tile * 0.55
        );
        rg.addColorStop(0, 'rgba(92,92,92,0.9)');
        rg.addColorStop(1, 'rgba(190,190,190,0.4)');
        rCtx.fillStyle = rg;
        rCtx.fillRect(x + offset + 4, y + 4, tile - 8, tile - 8);

        // Chiseled subtle bevel border
        aCtx.strokeStyle = 'rgba(200, 165, 190, 0.08)';
        aCtx.lineWidth = 2;
        aCtx.strokeRect(x + offset + 6, y + 6, tile - 12, tile - 12);
      }
    }
    // Thin dark mortar with occasional moss/blossom dust
    aCtx.strokeStyle = 'rgba(84, 34, 46, 0.42)';
    aCtx.lineWidth = 3;
    for (let y = 0; y < size; y += tile) {
      aCtx.beginPath(); aCtx.moveTo(0, y); aCtx.lineTo(size, y); aCtx.stroke();
    }
  } else if (arenaId === 'harbor') {
    // Weathered industrial steel pier deck plates + wet oil/sea-mist patches + rivets + dock striping
    aCtx.fillStyle = '#18222e';
    aCtx.fillRect(0, 0, size, size);
    rCtx.fillStyle = '#8e8e8e';
    rCtx.fillRect(0, 0, size, size);
    hCtx.fillStyle = '#808080';
    hCtx.fillRect(0, 0, size, size);

    // Steel plate panels
    const step = 128;
    for (let gy = 0; gy < size; gy += step) {
      for (let gx = 0; gx < size; gx += step) {
        const tone = 24 + Math.floor(hash2(gx * 0.04, gy * 0.04) * 20);
        aCtx.fillStyle = `rgb(${tone}, ${tone + 10}, ${tone + 20})`;
        aCtx.fillRect(gx + 3, gy + 3, step - 6, step - 6);

        // Subtle rust patina specks around seams
        for (let r = 0; r < 22; r++) {
          const rx = gx + hash2(gx + r * 3.7, gy * 2.1) * step;
          const ry = gy + hash2(gx * 1.9, gy + r * 4.3) * step;
          aCtx.fillStyle = r % 3 === 0 ? 'rgba(130, 68, 36, 0.24)' : 'rgba(14, 22, 32, 0.34)';
          aCtx.fillRect(rx, ry, 4 + (r % 5), 3 + (r % 4));
        }

        // Corner steel rivets
        for (const [ox, oy] of [[10, 10], [step - 10, 10], [10, step - 10], [step - 10, step - 10]]) {
          aCtx.fillStyle = '#475569';
          aCtx.beginPath();
          aCtx.arc(gx + ox, gy + oy, 2.5, 0, Math.PI * 2);
          aCtx.fill();
          hCtx.fillStyle = '#ececec';
          hCtx.beginPath();
          hCtx.arc(gx + ox, gy + oy, 2.6, 0, Math.PI * 2);
          hCtx.fill();
        }
      }
    }

    // Subtle diamond-tread bump grid
    hCtx.strokeStyle = 'rgba(205,205,205,0.45)';
    hCtx.lineWidth = 2;
    for (let y = 8; y < size; y += 24) {
      for (let x = 8; x < size; x += 24) {
        hCtx.beginPath();
        hCtx.moveTo(x - 4, y);
        hCtx.lineTo(x + 4, y);
        hCtx.stroke();
        hCtx.beginPath();
        hCtx.moveTo(x + 12, y + 8);
        hCtx.lineTo(x + 12, y + 16);
        hCtx.stroke();
      }
    }

    // Dark recessed steel seams
    aCtx.strokeStyle = '#090e15';
    aCtx.lineWidth = 5;
    hCtx.strokeStyle = '#1e1e1e';
    hCtx.lineWidth = 6;
    for (let g = 0; g <= size; g += step) {
      aCtx.beginPath(); aCtx.moveTo(g, 0); aCtx.lineTo(g, size); aCtx.stroke();
      aCtx.beginPath(); aCtx.moveTo(0, g); aCtx.lineTo(size, g); aCtx.stroke();
      hCtx.beginPath(); hCtx.moveTo(g, 0); hCtx.lineTo(g, size); hCtx.stroke();
      hCtx.beginPath(); hCtx.moveTo(0, g); hCtx.lineTo(size, g); hCtx.stroke();
    }

    // Glossy sea-spray damp patches reflecting harbor floodlights
    for (let p = 0; p < 10; p++) {
      const px = hash2(p, 41.2) * size;
      const py = hash2(p, 19.8) * size;
      const rad = 36 + hash2(p, 9.7) * 76;
      const rg = rCtx.createRadialGradient(px, py, 6, px, py, rad);
      rg.addColorStop(0, 'rgba(18,18,18,0.95)');
      rg.addColorStop(1, 'rgba(142,142,142,0)');
      rCtx.fillStyle = rg;
      rCtx.beginPath();
      rCtx.arc(px, py, rad, 0, Math.PI * 2);
      rCtx.fill();
    }
  } else if (arenaId === 'colosseum') {
    // Warm sunlit Mediterranean travertine limestone flagstones with carved sand joints
    aCtx.fillStyle = '#9a8468';
    aCtx.fillRect(0, 0, size, size);
    rCtx.fillStyle = '#d4d4d4';
    rCtx.fillRect(0, 0, size, size);
    hCtx.fillStyle = '#484848';
    hCtx.fillRect(0, 0, size, size);

    const tile = 128;
    for (let y = 0; y < size; y += tile) {
      const offset = ((y / tile) % 2) * 64;
      for (let x = -64; x < size; x += tile) {
        const v = 166 + Math.floor(hash2(x * 0.05, y * 0.05) * 28);
        aCtx.fillStyle = `rgb(${v}, ${v - 20}, ${v - 48})`;
        aCtx.fillRect(x + offset + 4, y + 4, tile - 8, tile - 8);

        const hTone = 158 + Math.floor(hash2(x * 0.07, y * 0.07) * 28);
        hCtx.fillStyle = `rgb(${hTone},${hTone},${hTone})`;
        hCtx.fillRect(x + offset + 6, y + 6, tile - 12, tile - 12);

        // Travertine pores & sunlit stone veins
        for (let k = 0; k < 56; k++) {
          const sx = x + offset + 6 + hash2(x + k * 2.9, y * 3.1) * (tile - 12);
          const sy = y + 6 + hash2(x * 2.3, y + k * 3.7) * (tile - 12);
          const sw = 3 + Math.floor(hash2(k, x) * 10);
          const sh = 1 + Math.floor(hash2(k, y) * 3);
          aCtx.fillStyle = k % 3 === 0 ? 'rgba(116, 92, 62, 0.25)' : 'rgba(236, 222, 198, 0.22)';
          aCtx.fillRect(sx, sy, sw, sh);
        }

        // Slightly worn smoother walking centers
        const rg = rCtx.createRadialGradient(
          x + offset + tile * 0.5,
          y + tile * 0.5,
          12,
          x + offset + tile * 0.5,
          y + tile * 0.5,
          tile * 0.5
        );
        rg.addColorStop(0, 'rgba(162,162,162,0.75)');
        rg.addColorStop(1, 'rgba(220,220,220,0.15)');
        rCtx.fillStyle = rg;
        rCtx.fillRect(x + offset + 4, y + 4, tile - 8, tile - 8);
      }
    }
    aCtx.strokeStyle = 'rgba(104, 82, 56, 0.52)';
    aCtx.lineWidth = 4;
    for (let y = 0; y < size; y += tile) {
      aCtx.beginPath(); aCtx.moveTo(0, y); aCtx.lineTo(size, y); aCtx.stroke();
    }
  } else {
    // Luxury Penthouse Mirror-Polished Obsidian Marble with glowing antique-gold diagonal veins
    aCtx.fillStyle = '#0d0b14';
    aCtx.fillRect(0, 0, size, size);
    rCtx.fillStyle = '#2e2e2e';
    rCtx.fillRect(0, 0, size, size);
    hCtx.fillStyle = '#c8c8c8';
    hCtx.fillRect(0, 0, size, size);

    // Subtle cloudy obsidian mineral patches
    for (let i = 0; i < 24; i++) {
      const px = hash2(i, 4.7) * size;
      const py = hash2(i, 8.3) * size;
      const rad = 40 + hash2(i, 12.1) * 90;
      const g = aCtx.createRadialGradient(px, py, 6, px, py, rad);
      g.addColorStop(0, i % 2 === 0 ? 'rgba(34,26,56,0.42)' : 'rgba(20,18,28,0.48)');
      g.addColorStop(1, 'rgba(13,11,20,0)');
      aCtx.fillStyle = g;
      aCtx.beginPath();
      aCtx.arc(px, py, rad, 0, Math.PI * 2);
      aCtx.fill();
    }

    // Crisp antique-gold & amethyst marble veining
    for (let i = 0; i < 9; i++) {
      aCtx.strokeStyle = i % 3 === 0 ? 'rgba(245, 195, 55, 0.34)' : i % 3 === 1 ? 'rgba(218, 165, 32, 0.16)' : 'rgba(168, 85, 247, 0.16)';
      aCtx.lineWidth = i % 3 === 0 ? 2.2 : 1.3;
      aCtx.beginPath();
      let x = hash2(i, 9.1) * size;
      let y = 0;
      aCtx.moveTo(x, y);
      for (let s = 1; s <= 14; s++) {
        x += (hash2(i * 11 + s, 3.3) - 0.5) * 86;
        y = (s / 14) * size;
        aCtx.lineTo(x, y);
      }
      aCtx.stroke();

      // Gold veins are slightly glossier metallic inlay
      if (i % 3 === 0) {
        rCtx.strokeStyle = '#141414';
        rCtx.lineWidth = 3;
        rCtx.stroke();
      }
    }

    // Clean large beveled marble slab grid with brass inlay strips
    aCtx.strokeStyle = 'rgba(234, 179, 8, 0.42)';
    aCtx.lineWidth = 4;
    hCtx.strokeStyle = '#404040';
    hCtx.lineWidth = 6;
    rCtx.strokeStyle = '#606060';
    rCtx.lineWidth = 4;
    for (let g = 0; g <= size; g += 256) {
      aCtx.beginPath(); aCtx.moveTo(g, 0); aCtx.lineTo(g, size); aCtx.stroke();
      aCtx.beginPath(); aCtx.moveTo(0, g); aCtx.lineTo(size, g); aCtx.stroke();
      hCtx.beginPath(); hCtx.moveTo(g, 0); hCtx.lineTo(g, size); hCtx.stroke();
      hCtx.beginPath(); hCtx.moveTo(0, g); hCtx.lineTo(size, g); hCtx.stroke();
      rCtx.beginPath(); rCtx.moveTo(g, 0); rCtx.lineTo(g, size); rCtx.stroke();
      rCtx.beginPath(); rCtx.moveTo(0, g); rCtx.lineTo(size, g); rCtx.stroke();
    }
  }

  const rx = arenaId === 'ridge' || arenaId === 'colosseum' ? 4.2 : 3.2;
  const ry = arenaId === 'ridge' || arenaId === 'colosseum' ? 2.4 : 1.8;

  const map = new THREE.CanvasTexture(albedoC);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(rx, ry);
  map.anisotropy = maxAnisotropy;

  const roughnessMap = new THREE.CanvasTexture(roughC);
  roughnessMap.wrapS = roughnessMap.wrapT = THREE.RepeatWrapping;
  roughnessMap.repeat.set(rx, ry);
  roughnessMap.anisotropy = maxAnisotropy;

  const normalMap = heightCanvasToNormalTexture(
    heightC,
    arenaId === 'ridge' ? 2.2 : arenaId === 'harbor' ? 2.5 : arenaId === 'colosseum' ? 1.9 : 0.9,
    maxAnisotropy,
    rx,
    ry
  );
  return { map, roughnessMap, normalMap };
}

// 3. Detailed Procedural Realistic Fighter Face Textures
export function createFighterFaceTexture(id: FighterId): THREE.CanvasTexture {
  const [c, ctx] = createCanvas(256);
  const skinBase =
    id === 'zayan' ? '#ad714c' : id === 'rook' ? '#be8e70' : id === 'meher' ? '#b87f5a' : '#ccb09e';
  const shadowTone =
    id === 'zayan' ? '#7b482c' : id === 'rook' ? '#8c6148' : id === 'meher' ? '#855336' : '#967b6a';

  ctx.fillStyle = skinBase;
  ctx.fillRect(0, 0, 256, 256);

  // Warm subsurface cheek & jaw contour shading around front UV center (u=0.5, x=128)
  const cheekGrad = ctx.createRadialGradient(128, 128, 22, 128, 128, 118);
  cheekGrad.addColorStop(0, skinBase);
  cheekGrad.addColorStop(0.75, skinBase);
  cheekGrad.addColorStop(1, shadowTone);
  ctx.fillStyle = cheekGrad;
  ctx.fillRect(0, 0, 256, 256);

  // Clean jawline beard / stubble for Zayan & Rook
  if (id === 'zayan' || id === 'rook') {
    ctx.fillStyle = id === 'rook' ? 'rgba(42,48,54,0.34)' : 'rgba(22,15,12,0.32)';
    ctx.beginPath();
    ctx.ellipse(128, 180, 44, 24, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // Expressive determined eyes centered at x=128 (read sharply at fighting camera distance!)
  const eyeY = 118;
  const eyeDx = 22;

  for (const side of [-1, 1]) {
    const ex = 128 + side * eyeDx;
    const sock = ctx.createRadialGradient(ex, eyeY, 2, ex, eyeY, 17);
    sock.addColorStop(0, 'rgba(32,14,10,0.42)');
    sock.addColorStop(1, 'rgba(32,14,10,0)');
    ctx.fillStyle = sock;
    ctx.beginPath();
    ctx.arc(ex, eyeY, 17, 0, Math.PI * 2);
    ctx.fill();

    // Sclera
    ctx.fillStyle = '#edf2f7';
    ctx.beginPath();
    ctx.ellipse(ex, eyeY, 10, 5.8, 0, 0, Math.PI * 2);
    ctx.fill();

    // Iris
    const iris = id === 'rook' ? '#22d3ee' : id === 'vex' ? '#f59e0b' : id === 'meher' ? '#8b5cf6' : '#4a2b18';
    ctx.fillStyle = iris;
    ctx.beginPath();
    ctx.arc(ex, eyeY, 4.8, 0, Math.PI * 2);
    ctx.fill();

    // Pupil + catchlight
    ctx.fillStyle = '#09090b';
    ctx.beginPath();
    ctx.arc(ex, eyeY, 2.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(ex - 1.4, eyeY - 1.6, 1.3, 0, Math.PI * 2);
    ctx.fill();

    // Upper lash line for sharp definition
    ctx.strokeStyle = '#110e10';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.ellipse(ex, eyeY, 10, 5.6, 0, Math.PI * 1.05, Math.PI * 1.95);
    ctx.stroke();

    // Sharp determined brow angled inward
    ctx.strokeStyle = id === 'vex' ? '#334155' : '#141214';
    ctx.lineWidth = id === 'meher' ? 3.8 : 5.2;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(ex - side * 12, eyeY - 8.5);
    ctx.lineTo(ex + side * 11, eyeY - 13.5);
    ctx.stroke();
  }

  // Nose bridge highlight & subtle nostril shadows
  ctx.fillStyle = 'rgba(255,236,218,0.18)';
  ctx.fillRect(125, 122, 6, 26);
  ctx.fillStyle = 'rgba(42,20,12,0.42)';
  ctx.beginPath();
  ctx.arc(122, 150, 2.4, 0, Math.PI * 2);
  ctx.arc(134, 150, 2.4, 0, Math.PI * 2);
  ctx.fill();

  // Confident mouth line & lips
  ctx.strokeStyle = id === 'meher' ? '#7a2c38' : '#52291c';
  ctx.lineWidth = id === 'meher' ? 4.0 : 3.4;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(114, 169);
  ctx.quadraticCurveTo(128, id === 'vex' ? 166 : 172, 142, 168);
  ctx.stroke();

  // Subtle authentic cheek/brow battle scar
  if (id === 'rook') {
    ctx.strokeStyle = 'rgba(130, 54, 48, 0.56)';
    ctx.lineWidth = 2.0;
    ctx.beginPath();
    ctx.moveTo(100, 102);
    ctx.lineTo(108, 134);
    ctx.stroke();
  } else if (id === 'zayan') {
    ctx.strokeStyle = 'rgba(125, 50, 40, 0.5)';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(148, 132);
    ctx.lineTo(160, 142);
    ctx.stroke();
  }

  if (id === 'vex') {
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 4.5;
    ctx.beginPath();
    ctx.moveTo(0, 104);
    ctx.lineTo(256, 122);
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

// 4. Procedural PBR Fighter Material Textures
export function createFighterTextures() {
  const [fabC, fCtx] = createCanvas(128);
  fCtx.fillStyle = '#787878';
  fCtx.fillRect(0, 0, 128, 128);
  for (let y = 0; y < 128; y += 4) {
    for (let x = 0; x < 128; x += 4) {
      const checker = ((x + y) / 4) % 2 === 0;
      fCtx.fillStyle = checker ? '#9e9e9e' : '#525252';
      fCtx.fillRect(x, y, 3, 2);
      fCtx.fillStyle = checker ? '#626262' : '#aaaaaa';
      fCtx.fillRect(x, y + 2, 2, 2);
    }
  }
  const fabricBump = new THREE.CanvasTexture(fabC);
  fabricBump.wrapS = fabricBump.wrapT = THREE.RepeatWrapping;
  fabricBump.repeat.set(3, 3);

  const [cfC, cCtx] = createCanvas(128);
  cCtx.fillStyle = '#1f2937';
  cCtx.fillRect(0, 0, 128, 128);
  for (let y = 0; y < 128; y += 8) {
    for (let x = 0; x < 128; x += 8) {
      const alt = ((x + y) / 8) % 2 === 0;
      cCtx.fillStyle = alt ? '#334155' : '#0f172a';
      cCtx.fillRect(x, y, 4, 8);
      cCtx.fillStyle = alt ? '#0f172a' : '#475569';
      cCtx.fillRect(x + 4, y, 4, 8);
    }
  }
  const carbonMap = new THREE.CanvasTexture(cfC);
  carbonMap.colorSpace = THREE.SRGBColorSpace;
  carbonMap.wrapS = carbonMap.wrapT = THREE.RepeatWrapping;
  carbonMap.repeat.set(2.5, 2.5);

  const [lthC, lCtx] = createCanvas(128);
  lCtx.fillStyle = '#7f7f7f';
  lCtx.fillRect(0, 0, 128, 128);
  for (let i = 0; i < 1200; i++) {
    const x = hash2(i, 4.1) * 128;
    const y = hash2(i, 8.7) * 128;
    const v = 96 + Math.floor(hash2(i, 1.9) * 64);
    lCtx.fillStyle = `rgb(${v},${v},${v})`;
    lCtx.fillRect(x, y, 3, 2);
  }
  lCtx.strokeStyle = '#3c3c3c';
  lCtx.lineWidth = 2;
  for (let y = 16; y < 128; y += 24) {
    lCtx.beginPath();
    lCtx.moveTo(0, y);
    lCtx.lineTo(128, y + 6);
    lCtx.stroke();
  }
  const wrapBump = new THREE.CanvasTexture(lthC);
  wrapBump.wrapS = wrapBump.wrapT = THREE.RepeatWrapping;
  wrapBump.repeat.set(2, 2);

  const brushedMetalBump = createBrushedMetalBump();
  return { fabricBump, carbonMap, wrapBump, brushedMetalBump };
}

// 5. Realistic Glass Curtain-Wall Skyscraper Textures
export function createBuildingWindowTexture(maxAnisotropy: number, seedOffset = 0): THREE.CanvasTexture {
  const [c, ctx] = createCanvas(512);
  const wallGrad = ctx.createLinearGradient(0, 0, 512, 512);
  wallGrad.addColorStop(0, '#070c17');
  wallGrad.addColorStop(0.5, '#0c1629');
  wallGrad.addColorStop(1, '#050810');
  ctx.fillStyle = wallGrad;
  ctx.fillRect(0, 0, 512, 512);

  ctx.fillStyle = '#0f172a';
  for (let x = 0; x < 512; x += 32) ctx.fillRect(x, 0, 4, 512);
  for (let y = 0; y < 512; y += 24) ctx.fillRect(0, y, 512, 5);

  const cols = 16;
  const rows = 21;
  const cw = 512 / cols;
  const ch = 512 / rows;

  for (let r = 0; r < rows; r++) {
    const floorLit = hash2(r + seedOffset * 5, 19.3);
    for (let col = 0; col < cols; col++) {
      const h = hash2(col + seedOffset * 7, r + seedOffset * 13);
      if (floorLit > 0.28 && h > 0.4) {
        const wx = col * cw + 5;
        const wy = r * ch + 6;
        const ww = cw - 9;
        const wh = ch - 9;
        const grad = ctx.createLinearGradient(wx, wy, wx, wy + wh);
        if (h > 0.9) {
          grad.addColorStop(0, '#fbbf24');
          grad.addColorStop(1, '#92400e');
        } else if (h > 0.78) {
          grad.addColorStop(0, '#38bdf8');
          grad.addColorStop(1, '#0c4a6e');
        } else if (h > 0.62) {
          grad.addColorStop(0, '#fef3c7');
          grad.addColorStop(1, '#78350f');
        } else {
          grad.addColorStop(0, '#334155');
          grad.addColorStop(1, '#0f172a');
        }
        ctx.fillStyle = grad;
        ctx.fillRect(wx, wy, ww, wh);
        ctx.fillStyle = 'rgba(0,0,0,0.3)';
        ctx.fillRect(wx, wy + Math.floor(wh * 0.46), ww, 2);
      }
    }
  }

  ctx.fillStyle = '#03060c';
  ctx.fillRect(0, 120, 512, 18);
  ctx.fillStyle = seedOffset % 2 === 0 ? 'rgba(245,158,11,0.75)' : 'rgba(34,211,238,0.72)';
  ctx.fillRect(0, 126, 512, 4);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

// 6. Japanese Shoji Paper Lattice Texture (warm interior candle glow with crisp cedar kumiko grid!)
export function createShojiLatticeTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const [c, ctx] = createCanvas(256);
  const bg = ctx.createLinearGradient(0, 0, 0, 256);
  bg.addColorStop(0, '#542614');
  bg.addColorStop(0.45, '#b45309');
  bg.addColorStop(0.85, '#f59e0b');
  bg.addColorStop(1, '#7c2d12');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 256, 256);

  // Soft warm inner candle hotspot
  const glow = ctx.createRadialGradient(128, 150, 12, 128, 150, 118);
  glow.addColorStop(0, 'rgba(254, 243, 199, 0.92)');
  glow.addColorStop(0.65, 'rgba(245, 158, 11, 0.45)');
  glow.addColorStop(1, 'rgba(69, 26, 3, 0.35)');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, 256, 256);

  // Dark lacquered cedar lattice frame (kumiko)
  ctx.fillStyle = '#1c1210';
  for (let x = 0; x <= 256; x += 32) {
    ctx.fillRect(x - (x % 128 === 0 ? 5 : 2), 0, x % 128 === 0 ? 10 : 4, 256);
  }
  for (let y = 0; y <= 256; y += 32) {
    ctx.fillRect(0, y - 2, 256, 4);
  }
  // Solid lower wood kick-panel
  ctx.fillStyle = '#211411';
  ctx.fillRect(0, 196, 256, 60);
  ctx.fillStyle = '#3b241c';
  ctx.fillRect(8, 204, 240, 44);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

// 7. Curved Ceramic Roof Tile Texture (kawara) for Pagodas & Torii
export function createRoofTileTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const [c, ctx] = createCanvas(256);
  ctx.fillStyle = '#161421';
  ctx.fillRect(0, 0, 256, 256);
  for (let y = 0; y < 256; y += 16) {
    for (let x = 0; x < 256; x += 16) {
      const g = ctx.createLinearGradient(x, y, x + 16, y);
      g.addColorStop(0, '#0d0c14');
      g.addColorStop(0.5, '#2b273c');
      g.addColorStop(1, '#0b0a12');
      ctx.fillStyle = g;
      ctx.fillRect(x, y, 16, 14);
      ctx.fillStyle = '#08070d';
      ctx.fillRect(x, y + 14, 16, 2);
    }
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3, 1.5);
  tex.anisotropy = maxAnisotropy;
  return tex;
}

// 8. Glowing Full Moon Texture with realistic subtle craters & halo glow
export function createMoonTexture(): THREE.CanvasTexture {
  const [c, ctx] = createCanvas(256);
  ctx.clearRect(0, 0, 256, 256);
  const halo = ctx.createRadialGradient(128, 128, 56, 128, 128, 126);
  halo.addColorStop(0, 'rgba(255, 244, 214, 0.96)');
  halo.addColorStop(0.45, 'rgba(253, 212, 160, 0.36)');
  halo.addColorStop(1, 'rgba(244, 63, 94, 0)');
  ctx.fillStyle = halo;
  ctx.fillRect(0, 0, 256, 256);

  const disc = ctx.createRadialGradient(116, 114, 8, 128, 128, 66);
  disc.addColorStop(0, '#fffdf5');
  disc.addColorStop(0.75, '#f6dfb8');
  disc.addColorStop(1, '#d8b48c');
  ctx.fillStyle = disc;
  ctx.beginPath();
  ctx.arc(128, 128, 64, 0, Math.PI * 2);
  ctx.fill();

  // Subtle lunar maria shading
  ctx.save();
  ctx.beginPath();
  ctx.arc(128, 128, 63, 0, Math.PI * 2);
  ctx.clip();
  for (let i = 0; i < 12; i++) {
    const cx = 85 + hash2(i, 2.3) * 86;
    const cy = 82 + hash2(i, 6.7) * 90;
    const cr = 6 + hash2(i, 9.4) * 18;
    ctx.fillStyle = 'rgba(130, 108, 92, 0.16)';
    ctx.beginPath();
    ctx.arc(cx, cy, cr, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

// 9. Glowing Neon Billboard Sign Texture
export function createBillboardTexture(label: string, accentHex: string): THREE.CanvasTexture {
  const [c, ctx] = createCanvas(256, 96);
  ctx.fillStyle = '#060a14';
  ctx.fillRect(0, 0, 256, 96);
  ctx.strokeStyle = accentHex;
  ctx.lineWidth = 6;
  ctx.strokeRect(5, 5, 246, 86);
  ctx.fillStyle = accentHex;
  ctx.font = 'bold italic 34px "Barlow Condensed", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(label, 128, 50);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

// 10. Crown Ring Floor Emblem
export function createCrownRingEmblemTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const size = 1024;
  const [c, ctx] = createCanvas(size);
  ctx.clearRect(0, 0, size, size);
  const cx = size / 2;
  const cy = size / 2;

  ctx.strokeStyle = 'rgba(245, 158, 11, 0.78)';
  ctx.lineWidth = 14;
  ctx.beginPath();
  ctx.arc(cx, cy, 444, 0, Math.PI * 2);
  ctx.stroke();

  ctx.strokeStyle = 'rgba(34, 211, 238, 0.56)';
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.arc(cx, cy, 404, 0, Math.PI * 2);
  ctx.stroke();

  ctx.strokeStyle = 'rgba(226, 232, 240, 0.42)';
  ctx.lineWidth = 8;
  for (let i = 0; i < 16; i++) {
    const a = (i * Math.PI) / 8;
    const inner = i % 2 === 0 ? 356 : 382;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(a) * inner, cy + Math.sin(a) * inner);
    ctx.lineTo(cx + Math.cos(a) * 428, cy + Math.sin(a) * 428);
    ctx.stroke();
  }

  ctx.save();
  ctx.translate(cx, cy + 16);
  ctx.beginPath();
  ctx.moveTo(-210, 110);
  ctx.lineTo(-164, -104);
  ctx.lineTo(-64, 4);
  ctx.lineTo(0, -164);
  ctx.lineTo(64, 4);
  ctx.lineTo(164, -104);
  ctx.lineTo(210, 110);
  ctx.closePath();
  ctx.fillStyle = 'rgba(245, 158, 11, 0.14)';
  ctx.fill();
  ctx.strokeStyle = 'rgba(245, 158, 11, 0.72)';
  ctx.lineWidth = 14;
  ctx.lineJoin = 'round';
  ctx.stroke();

  ctx.strokeStyle = 'rgba(34, 211, 238, 0.72)';
  ctx.lineWidth = 10;
  ctx.beginPath();
  ctx.moveTo(-180, 146);
  ctx.lineTo(180, 146);
  ctx.stroke();
  ctx.restore();

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

export function createNeonWallBarrierTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const [c, ctx] = createCanvas(256, 512);
  ctx.clearRect(0, 0, 256, 512);
  ctx.strokeStyle = 'rgba(245, 158, 11, 0.28)';
  ctx.lineWidth = 3;
  for (let y = 0; y < 512; y += 36) {
    ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(256, y); ctx.stroke();
  }
  for (let x = 0; x < 256; x += 64) {
    ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, 512); ctx.stroke();
  }
  ctx.fillStyle = 'rgba(245, 158, 11, 0.45)';
  for (let i = -256; i < 512; i += 44) {
    ctx.beginPath();
    ctx.moveTo(i, 512);
    ctx.lineTo(i + 22, 512);
    ctx.lineTo(i + 58, 456);
    ctx.lineTo(i + 36, 456);
    ctx.closePath();
    ctx.fill();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

export function createContactShadowTexture(): THREE.CanvasTexture {
  const [c, ctx] = createCanvas(128);
  const g = ctx.createRadialGradient(64, 64, 8, 64, 64, 60);
  g.addColorStop(0, 'rgba(0,0,0,0.82)');
  g.addColorStop(0.55, 'rgba(0,0,0,0.38)');
  g.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 128, 128);
  return new THREE.CanvasTexture(c);
}

export function createBrushedMetalBump(): THREE.CanvasTexture {
  const [c, ctx] = createCanvas(256);
  ctx.fillStyle = '#808080';
  ctx.fillRect(0, 0, 256, 256);
  for (let y = 0; y < 256; y++) {
    const v = 104 + Math.floor(hash2(y, 3.7) * 48);
    ctx.fillStyle = `rgb(${v},${v},${v})`;
    ctx.fillRect(0, y, 256, 1);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  return tex;
}
