// Deterministic open-world terrain heightmap, road network, biomes, and mesh builder.

import { clamp, lerp, smoothstep } from '../engine/math.js';
import { MeshBuilder } from '../engine/renderer.js';

export const WORLD_HALF = 210;
export const SEA_LEVEL = 0.0;

// Major road polylines connecting Amber Relay Outpost to every landmark
export const ROADS = [
  // Outpost -> Solaris Lighthouse (SW coast)
  [[0, 15], [-24, 34], [-52, 55], [-74, 82], [-94, 108]],
  // Outpost -> Sunken Aqueduct (East canyon)
  [[0, 15], [32, 18], [62, 26], [96, 36], [122, 46]],
  // Outpost -> Windspire Mill (West ridge)
  [[0, 15], [-30, 0], [-62, -22], [-86, -42], [-104, -58]],
  // Outpost -> Starwatch Observatory (North alpine summit)
  [[0, 15], [10, -18], [20, -52], [30, -88], [36, -124]],
  // Coastal scenic loop (Aqueduct -> Observatory)
  [[96, 36], [92, -16], [76, -68], [56, -104], [36, -124]],
];

function hash2(x, z) {
  const s = Math.sin(x * 127.1 + z * 311.7) * 43758.5453123;
  return s - Math.floor(s);
}

function valueNoise(x, z) {
  const ix = Math.floor(x), iz = Math.floor(z);
  const fx = x - ix, fz = z - iz;
  const ux = fx * fx * (3 - 2 * fx);
  const uz = fz * fz * (3 - 2 * fz);
  const a = hash2(ix, iz), b = hash2(ix + 1, iz);
  const c = hash2(ix, iz + 1), d = hash2(ix + 1, iz + 1);
  return lerp(lerp(a, b, ux), lerp(c, d, ux), uz);
}

function fbm(x, z) {
  let v = 0, amp = 0.5, freq = 1;
  for (let i = 0; i < 4; i++) {
    v += valueNoise(x * freq, z * freq) * amp;
    freq *= 2.02;
    amp *= 0.48;
  }
  return v;
}

function pointToSegmentDist(px, pz, ax, az, bx, bz) {
  const dx = bx - ax, dz = bz - az;
  const len2 = dx * dx + dz * dz || 1;
  const t = clamp(((px - ax) * dx + (pz - az) * dz) / len2, 0, 1);
  return Math.hypot(px - (ax + t * dx), pz - (az + t * dz));
}

export function getRoadDistance(x, z) {
  let best = 999;
  for (const poly of ROADS) {
    for (let i = 0; i < poly.length - 1; i++) {
      const d = pointToSegmentDist(x, z, poly[i][0], poly[i][1], poly[i + 1][0], poly[i + 1][1]);
      if (d < best) best = d;
    }
  }
  return best;
}

export function getTerrainHeight(x, z) {
  const r = Math.hypot(x * 0.96, (z + 6) * 1.02) / 178;
  const islandMask = 1.0 - smoothstep(0.58, 1.08, r);

  // Broad rolling hills
  const n = fbm(x * 0.011 + 11.3, z * 0.011 - 7.1);
  let h = (n * 19.0 - 2.5) * islandMask - (1.0 - islandMask) * 7.5;

  // Starwatch Alpine Peak (North)
  const dPeak = Math.hypot(x - 36, z + 124);
  h += Math.exp(-(dPeak * dPeak) / 2600) * 34.0;

  // Windspire Highland Ridge (West)
  const dWind = Math.hypot(x + 104, z + 58);
  h += Math.exp(-(dWind * dWind) / 2100) * 18.5;

  // Solaris Lighthouse Promontory (SW)
  const dLight = Math.hypot(x + 94, z - 108);
  h += Math.exp(-(dLight * dLight) / 1450) * 14.0;

  // Southern scenic cove carving
  const dCove = Math.hypot(x + 25, z - 118);
  h -= Math.exp(-(dCove * dCove) / 1600) * 12.0;

  // Eastern Canyon River channel (under Sunken Aqueduct)
  const canyonDist = Math.abs(x - (94 + Math.sin(z * 0.045) * 10));
  const canyonLen = smoothstep(-55, -10, z) * (1.0 - smoothstep(65, 115, z));
  h -= Math.exp(-(canyonDist * canyonDist) / 220) * 11.5 * canyonLen;

  // Gentle flattening around Amber Relay Outpost
  const dHub = Math.hypot(x, z - 15);
  const hubFlat = Math.exp(-(dHub * dHub) / 520);
  h = lerp(h, 8.2, hubFlat * 0.85);

  // Flatten observatory summit pad slightly so structures sit cleanly
  const obsFlat = Math.exp(-(dPeak * dPeak) / 260);
  h = lerp(h, 40.5, obsFlat * 0.65);

  // Keep lighthouse promontory above sea level
  const lightFlat = Math.exp(-(dLight * dLight) / 240);
  h = lerp(h, 12.8, lightFlat * 0.72);

  return h;
}

export function getTerrainNormal(x, z) {
  const e = 0.8;
  const hL = getTerrainHeight(x - e, z);
  const hR = getTerrainHeight(x + e, z);
  const hD = getTerrainHeight(x, z - e);
  const hU = getTerrainHeight(x, z + e);
  const nx = hL - hR;
  const ny = 2 * e;
  const nz = hD - hU;
  const len = Math.hypot(nx, ny, nz) || 1;
  return [nx / len, ny / len, nz / len];
}

export function getRegionName(x, z) {
  if (Math.hypot(x - 36, z + 124) < 58) return 'Starwatch Alpine Ridge';
  if (Math.hypot(x + 104, z + 58) < 56) return 'Windspire Highlands';
  if (Math.hypot(x + 94, z - 108) < 54) return 'Solaris Cape';
  if (Math.hypot(x - 96, z - 36) < 52) return 'Sunken Aqueduct Gorge';
  if (Math.hypot(x, z - 15) < 42) return 'Amber Relay Valley';
  if (getTerrainHeight(x, z) < 1.2) return 'Turquoise Coastline';
  return 'Solstice Frontier';
}

export function getSurfaceColor(x, z, h, slope) {
  const roadDist = getRoadDistance(x, z);
  let col;
  if (h < 0.35) {
    // Crisp sunlit shoreline foam transition near sea level
    const foam = smoothstep(-0.2, 0.25, h);
    col = [lerp(0.84, 0.94, foam), lerp(0.92, 0.91, foam), lerp(0.92, 0.78, foam)];
  } else if (h < 2.3) {
    col = [0.92, 0.84, 0.63]; // warm golden beach sand
  } else if (h > 30.5) {
    col = [0.94, 0.96, 0.99]; // sunlit snow peak
  } else if (h > 21.5) {
    const tint = valueNoise(x * 0.06, z * 0.06);
    col = [lerp(0.46, 0.58, tint), lerp(0.56, 0.62, tint), lerp(0.38, 0.44, tint)]; // alpine heather
  } else {
    const tint = valueNoise(x * 0.045, z * 0.045);
    const warmPatch = valueNoise(x * 0.02 + 5.1, z * 0.02 - 3.4);
    col = [
      lerp(0.24, 0.44, tint * 0.6 + warmPatch * 0.4),
      lerp(0.54, 0.69, tint),
      lerp(0.23, 0.30, tint),
    ];
  }

  // Steep cliffs turn warm terraced sandstone ochre
  if (slope > 0.28 && h > 1.2) {
    const rockT = smoothstep(0.28, 0.54, slope);
    const strata = 0.92 + 0.08 * Math.sin(h * 1.4);
    const rock = h > 26 ? [0.58 * strata, 0.60 * strata, 0.65 * strata] : [0.74 * strata, 0.54 * strata, 0.39 * strata];
    col = [lerp(col[0], rock[0], rockT), lerp(col[1], rock[1], rockT), lerp(col[2], rock[2], rockT)];
  }

  // Warm ochre amber roads with crisp cobble edge baked into terrain
  if (roadDist < 4.9 && h > 0.5) {
    const rt = 1.0 - smoothstep(2.5, 4.9, roadDist);
    const grain = 0.94 + 0.12 * valueNoise(x * 0.35, z * 0.35);
    const roadCol = [0.86 * grain, 0.68 * grain, 0.45 * grain];
    col = [lerp(col[0], roadCol[0], rt), lerp(col[1], roadCol[1], rt), lerp(col[2], roadCol[2], rt)];
  }

  return col;
}

export function buildTerrainMesh() {
  const mb = new MeshBuilder();
  const grid = 152;
  const step = (WORLD_HALF * 2) / grid;

  const heights = new Float32Array((grid + 1) * (grid + 1));
  const colors = new Array((grid + 1) * (grid + 1));
  const normals = new Array((grid + 1) * (grid + 1));

  for (let iz = 0; iz <= grid; iz++) {
    const z = -WORLD_HALF + iz * step;
    for (let ix = 0; ix <= grid; ix++) {
      const x = -WORLD_HALF + ix * step;
      const idx = iz * (grid + 1) + ix;
      const h = getTerrainHeight(x, z);
      const n = getTerrainNormal(x, z);
      const slope = 1.0 - n[1];
      heights[idx] = h;
      normals[idx] = n;
      colors[idx] = getSurfaceColor(x, z, h, slope);
    }
  }

  const pushIdx = (ix, iz) => {
    const x = -WORLD_HALF + ix * step;
    const z = -WORLD_HALF + iz * step;
    const idx = iz * (grid + 1) + ix;
    const n = normals[idx];
    const c = colors[idx];
    mb.pushVertex(x, heights[idx], z, n[0], n[1], n[2], c[0], c[1], c[2], 0);
  };

  for (let iz = 0; iz < grid; iz++) {
    for (let ix = 0; ix < grid; ix++) {
      pushIdx(ix, iz);
      pushIdx(ix, iz + 1);
      pushIdx(ix + 1, iz);

      pushIdx(ix + 1, iz);
      pushIdx(ix, iz + 1);
      pushIdx(ix + 1, iz + 1);
    }
  }

  // Subdivided sunlit turquoise ocean plane so per-vertex fog & coastal depth stay rich
  const sea = 520;
  const seaGrid = 28;
  const seaStep = (sea * 2) / seaGrid;
  for (let iz = 0; iz < seaGrid; iz++) {
    const z0 = -sea + iz * seaStep;
    const z1 = z0 + seaStep;
    for (let ix = 0; ix < seaGrid; ix++) {
      const x0 = -sea + ix * seaStep;
      const x1 = x0 + seaStep;
      const midDist = Math.hypot((x0 + x1) * 0.5, (z0 + z1) * 0.5);
      const deepT = smoothstep(140, 340, midDist);
      const seaCol = [
        lerp(0.11, 0.09, deepT),
        lerp(0.58, 0.42, deepT),
        lerp(0.72, 0.66, deepT),
      ];
      mb.addQuad(
        [x0, SEA_LEVEL, z0],
        [x0, SEA_LEVEL, z1],
        [x1, SEA_LEVEL, z1],
        [x1, SEA_LEVEL, z0],
        seaCol,
        0.08
      );
    }
  }

  return mb.toFloat32Array();
}
