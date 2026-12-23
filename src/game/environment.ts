import * as THREE from 'three';
import type { ArenaId } from './types';

interface HdriLightSpec {
  zenith: [number, number, number];
  midSky: [number, number, number];
  horizon: [number, number, number];
  ground: [number, number, number];
  keySpot: { u: number; v: number; rad: number; rgb: [number, number, number] };
  fillSpot: { u: number; v: number; rad: number; rgb: [number, number, number] };
  rimSpot: { u: number; v: number; rad: number; rgb: [number, number, number] };
  accentBand: { v: number; width: number; rgb: [number, number, number] };
}

const HDRI_SPECS: Record<ArenaId, HdriLightSpec> = {
  rooftop: {
    zenith: [0.015, 0.025, 0.06],
    midSky: [0.03, 0.055, 0.12],
    horizon: [0.06, 0.09, 0.16],
    ground: [0.012, 0.012, 0.02],
    // Pinpoint warm amber floodlight + cyan neon skyline + cool moon rim
    keySpot: { u: 0.28, v: 0.7, rad: 0.09, rgb: [1.65, 1.0, 0.42] },
    fillSpot: { u: 0.72, v: 0.64, rad: 0.11, rgb: [0.45, 1.1, 1.65] },
    rimSpot: { u: 0.5, v: 0.86, rad: 0.12, rgb: [0.55, 0.75, 1.15] },
    accentBand: { v: 0.5, width: 0.03, rgb: [0.35, 0.24, 0.18] },
  },
  ridge: {
    zenith: [0.022, 0.012, 0.048],
    midSky: [0.055, 0.025, 0.075],
    horizon: [0.12, 0.045, 0.065],
    ground: [0.015, 0.01, 0.018],
    // Crimson torii lantern glow + crisp full moon + soft amber shrine light
    keySpot: { u: 0.56, v: 0.78, rad: 0.085, rgb: [1.45, 1.32, 1.6] },
    fillSpot: { u: 0.22, v: 0.58, rad: 0.1, rgb: [1.55, 0.48, 0.35] },
    rimSpot: { u: 0.8, v: 0.58, rad: 0.1, rgb: [1.45, 0.78, 0.32] },
    accentBand: { v: 0.49, width: 0.038, rgb: [0.42, 0.15, 0.18] },
  },
  penthouse: {
    zenith: [0.02, 0.014, 0.045],
    midSky: [0.048, 0.032, 0.082],
    horizon: [0.1, 0.065, 0.05],
    ground: [0.02, 0.015, 0.01],
    // Sovereign overhead gold chandelier + royal violet skyline glow
    keySpot: { u: 0.5, v: 0.9, rad: 0.12, rgb: [1.85, 1.42, 0.62] },
    fillSpot: { u: 0.2, v: 0.58, rad: 0.1, rgb: [0.88, 0.48, 1.45] },
    rimSpot: { u: 0.82, v: 0.58, rad: 0.1, rgb: [1.65, 1.12, 0.38] },
    accentBand: { v: 0.52, width: 0.028, rgb: [0.48, 0.35, 0.14] },
  },
  harbor: {
    zenith: [0.025, 0.04, 0.075],
    midSky: [0.048, 0.082, 0.135],
    horizon: [0.11, 0.16, 0.21],
    ground: [0.015, 0.02, 0.028],
    // Sodium amber dock floodlights + cool sea mist sky reflection
    keySpot: { u: 0.25, v: 0.68, rad: 0.1, rgb: [1.7, 1.05, 0.45] },
    fillSpot: { u: 0.76, v: 0.65, rad: 0.12, rgb: [0.5, 0.92, 1.35] },
    rimSpot: { u: 0.5, v: 0.84, rad: 0.14, rgb: [0.65, 0.82, 1.05] },
    accentBand: { v: 0.5, width: 0.04, rgb: [0.32, 0.28, 0.24] },
  },
  colosseum: {
    zenith: [0.18, 0.34, 0.62],
    midSky: [0.42, 0.56, 0.78],
    horizon: [0.86, 0.62, 0.38],
    ground: [0.22, 0.16, 0.1],
    // Warm golden-hour Mediterranean sun + bright azure sky bounce
    keySpot: { u: 0.32, v: 0.66, rad: 0.09, rgb: [2.4, 1.78, 1.02] },
    fillSpot: { u: 0.74, v: 0.72, rad: 0.16, rgb: [0.68, 0.94, 1.35] },
    rimSpot: { u: 0.52, v: 0.56, rad: 0.14, rgb: [1.55, 1.12, 0.68] },
    accentBand: { v: 0.49, width: 0.055, rgb: [0.72, 0.46, 0.22] },
  },
};

function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = Math.max(0, Math.min(1, (x - edge0) / (edge1 - edge0)));
  return t * t * (3 - 2 * t);
}

/**
 * Generates a real linear HDR equirectangular DataTexture (FloatType) for each arena and
 * converts it via PMREMGenerator into a high-dynamic-range PBR reflection map. Zero external
 * `.hdr` network fetches, zero 404s, crisp specular highlights on wet asphalt, chrome,
 * gold marble, clearcoat leather, and skin!
 */
export function buildArenaEnvironmentMaps(
  renderer: THREE.WebGLRenderer
): Record<ArenaId, THREE.Texture> {
  const width = 256;
  const height = 128;
  const pmrem = new THREE.PMREMGenerator(renderer);
  pmrem.compileEquirectangularShader();

  const buildOne = (arenaId: ArenaId): THREE.Texture => {
    const spec = HDRI_SPECS[arenaId];
    const data = new Float32Array(width * height * 4);

    for (let y = 0; y < height; y++) {
      const v = y / (height - 1); // 0 = bottom (-Y), 1 = top (+Y)
      for (let x = 0; x < width; x++) {
        const u = x / (width - 1);
        let r = 0;
        let g = 0;
        let b = 0;

        if (v < 0.48) {
          const gt = smoothstep(0.0, 0.48, v);
          r = spec.ground[0] * (1 - gt) + spec.horizon[0] * 0.45 * gt;
          g = spec.ground[1] * (1 - gt) + spec.horizon[1] * 0.45 * gt;
          b = spec.ground[2] * (1 - gt) + spec.horizon[2] * 0.45 * gt;
        } else if (v < 0.72) {
          const st = smoothstep(0.48, 0.72, v);
          r = spec.horizon[0] * (1 - st) + spec.midSky[0] * st;
          g = spec.horizon[1] * (1 - st) + spec.midSky[1] * st;
          b = spec.horizon[2] * (1 - st) + spec.midSky[2] * st;
        } else {
          const zt = smoothstep(0.72, 1.0, v);
          r = spec.midSky[0] * (1 - zt) + spec.zenith[0] * zt;
          g = spec.midSky[1] * (1 - zt) + spec.zenith[1] * zt;
          b = spec.midSky[2] * (1 - zt) + spec.zenith[2] * zt;
        }

        // Horizon neon / city light band for horizontal metallic grazing reflections
        const bandDist = Math.abs(v - spec.accentBand.v) / spec.accentBand.width;
        const band = Math.exp(-bandDist * bandDist) * (0.55 + 0.45 * Math.sin(u * Math.PI * 12) * Math.sin(u * Math.PI * 5));
        r += spec.accentBand.rgb[0] * Math.max(0, band);
        g += spec.accentBand.rgb[1] * Math.max(0, band);
        b += spec.accentBand.rgb[2] * Math.max(0, band);

        // HDR softbox light lobes
        const spots = [spec.keySpot, spec.fillSpot, spec.rimSpot];
        for (const sp of spots) {
          let du = Math.abs(u - sp.u);
          if (du > 0.5) du = 1 - du;
          const dv = v - sp.v;
          const d2 = (du * du * 2.2 + dv * dv) / (sp.rad * sp.rad);
          const falloff = Math.exp(-d2 * 1.4);
          r += sp.rgb[0] * falloff;
          g += sp.rgb[1] * falloff;
          b += sp.rgb[2] * falloff;
        }

        const idx = (y * width + x) * 4;
        data[idx] = r;
        data[idx + 1] = g;
        data[idx + 2] = b;
        data[idx + 3] = 1.0;
      }
    }

    const eqTex = new THREE.DataTexture(data, width, height, THREE.RGBAFormat, THREE.FloatType);
    eqTex.mapping = THREE.EquirectangularReflectionMapping;
    eqTex.colorSpace = THREE.LinearSRGBColorSpace;
    eqTex.magFilter = THREE.LinearFilter;
    eqTex.minFilter = THREE.LinearFilter;
    eqTex.needsUpdate = true;

    const envTarget = pmrem.fromEquirectangular(eqTex);
    eqTex.dispose();
    return envTarget.texture;
  };

  const maps: Record<ArenaId, THREE.Texture> = {
    rooftop: buildOne('rooftop'),
    ridge: buildOne('ridge'),
    penthouse: buildOne('penthouse'),
    harbor: buildOne('harbor'),
    colosseum: buildOne('colosseum'),
  };
  pmrem.dispose();
  return maps;
}
