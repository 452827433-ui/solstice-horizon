// Five iconic 3D landmarks, route signposts, stylized trees/boulders, relics, and animated beacon beams.

import { MeshBuilder } from '../engine/renderer.js';
import { getRoadDistance, getTerrainHeight, ROADS, SEA_LEVEL } from './terrain.js';

export const LANDMARKS = [
  {
    id: 'outpost',
    name: 'Amber Relay Outpost',
    shortName: 'Outpost',
    x: 0,
    z: 15,
    isBeacon: false,
    hint: 'Base camp & rover bay',
  },
  {
    id: 'lighthouse',
    name: 'Solaris Lighthouse',
    shortName: 'Lighthouse',
    x: -94,
    z: 108,
    isBeacon: true,
    hint: 'Follow the amber road south-west to the cape',
  },
  {
    id: 'aqueduct',
    name: 'Sunken Aqueduct',
    shortName: 'Aqueduct',
    x: 96,
    z: 36,
    isBeacon: true,
    hint: 'Head east along the canyon road to the stone arches',
  },
  {
    id: 'windmill',
    name: 'Windspire Mill',
    shortName: 'Windspire',
    x: -104,
    z: -58,
    isBeacon: true,
    hint: 'Climb the western highland road to the windmill ridge',
  },
  {
    id: 'observatory',
    name: 'Starwatch Observatory',
    shortName: 'Observatory',
    x: 36,
    z: -124,
    isBeacon: true,
    hint: 'Ascend the northern alpine summit road',
  },
];

export const RELICS = [
  { id: 'r1', name: 'Cape Tide Relic', x: -58, z: 96 },
  { id: 'r2', name: 'Gorge Arch Relic', x: 82, z: -2 },
  { id: 'r3', name: 'Highland Breeze Relic', x: -72, z: -34 },
  { id: 'r4', name: 'Summit Cairn Relic', x: 58, z: -96 },
  { id: 'r5', name: 'Cove Overlook Relic', x: -24, z: 76 },
  { id: 'r6', name: 'Pine Valley Relic', x: 38, z: -32 },
];

export function buildStaticWorldProps() {
  const mb = new MeshBuilder();

  // 1. Amber Relay Outpost (central hub + expedition camp + sailboat cove)
  const oh = getTerrainHeight(0, 15);
  mb.addBox(-8, oh + 2.1, 10, 6.2, 4.2, 5.0, [0.88, 0.82, 0.70]);
  mb.addBox(-8, oh + 4.4, 10, 7.2, 0.7, 6.0, [0.78, 0.34, 0.24]);
  mb.addBox(-8, oh + 2.2, 12.6, 1.4, 1.5, 0.15, [1.0, 0.86, 0.48], 0, 0.85); // warm lit window
  // Expedition tent & cargo crates
  mb.addCone(-15, oh - 0.1, 16, 2.8, 3.2, 4, [0.86, 0.44, 0.24]);
  mb.addBox(-11, oh + 0.6, 17, 1.4, 1.2, 1.4, [0.62, 0.44, 0.26], 0.3);
  mb.addBox(-9.5, oh + 0.45, 18.2, 1.0, 0.9, 1.0, [0.54, 0.38, 0.22], -0.2);
  // Signal mast
  mb.addCylinder(-4, oh, 6, 0.45, 0.25, 16, 8, [0.42, 0.45, 0.50]);
  mb.addCone(-4, oh + 16, 6, 1.3, 1.8, 8, [0.96, 0.72, 0.28], 0.45);
  // Rover launch pad
  mb.addBox(7, oh + 0.18, 17, 7.5, 0.36, 7.5, [0.34, 0.38, 0.44]);
  mb.addBox(7, oh + 0.38, 17, 5.8, 0.08, 5.8, [0.92, 0.66, 0.24], 0, 0.2);
  // Sailboat moored in the southern turquoise cove
  mb.addBox(-24, SEA_LEVEL + 0.55, 112, 2.4, 1.1, 6.4, [0.76, 0.48, 0.26], 0.45);
  mb.addCylinder(-24, SEA_LEVEL + 0.9, 112, 0.14, 0.10, 7.5, 6, [0.54, 0.36, 0.20]);
  mb.addTri([-24, SEA_LEVEL + 8.1, 112], [-24, SEA_LEVEL + 2.0, 112], [-21.4, SEA_LEVEL + 2.2, 115.2], [0.98, 0.95, 0.88], 0.08);
  mb.addTri([-24, SEA_LEVEL + 8.1, 112], [-21.4, SEA_LEVEL + 2.2, 115.2], [-24, SEA_LEVEL + 2.0, 112], [0.94, 0.90, 0.82], 0.05);

  // 2. Solaris Lighthouse (SW promontory — tall red & white banded tower + keeper's cottage)
  const lh = getTerrainHeight(-94, 108);
  mb.addCylinder(-94, lh - 1.5, 108, 4.4, 3.8, 5.0, 12, [0.56, 0.54, 0.52]);
  mb.addCylinder(-94, lh + 3.5, 108, 3.4, 2.9, 6.0, 12, [0.95, 0.93, 0.89]);
  mb.addCylinder(-94, lh + 9.5, 108, 2.9, 2.4, 6.0, 12, [0.86, 0.24, 0.22]);
  mb.addCylinder(-94, lh + 15.5, 108, 2.4, 2.0, 6.0, 12, [0.95, 0.93, 0.89]);
  mb.addCylinder(-94, lh + 21.5, 108, 2.0, 1.7, 4.2, 12, [0.86, 0.24, 0.22]);
  mb.addCylinder(-94, lh + 25.7, 108, 2.7, 2.7, 0.65, 12, [0.22, 0.26, 0.32]);
  mb.addCylinder(-94, lh + 26.3, 108, 1.65, 1.65, 3.0, 10, [1.0, 0.92, 0.48], 0.95);
  mb.addCone(-94, lh + 29.3, 108, 2.2, 2.9, 10, [0.22, 0.26, 0.32]);
  // Keeper's cottage beside lighthouse
  const kh = getTerrainHeight(-102, 103);
  mb.addBox(-102, kh + 1.8, 103, 5.4, 3.6, 4.2, [0.93, 0.90, 0.84], 0.35);
  mb.addBox(-102, kh + 3.8, 103, 6.2, 0.7, 4.9, [0.80, 0.28, 0.22], 0.35);

  // 3. Sunken Aqueduct (Eastern canyon — 6 towering sandstone arches + arch spandrels + cascading waterfall)
  const aqY = getTerrainHeight(96, 36) + 12.5;
  for (let i = -2; i <= 3; i++) {
    const px = 96 + i * 9.5;
    const pz = 36 + i * 2.2;
    const groundY = Math.min(getTerrainHeight(px, pz) - 4, SEA_LEVEL - 2);
    const pillarH = aqY - groundY;
    mb.addBox(px, groundY + pillarH * 0.5, pz, 2.8, pillarH, 3.6, [0.80, 0.64, 0.46]);
    mb.addBox(px, aqY + 0.6, pz, 3.5, 1.2, 4.3, [0.88, 0.74, 0.55]);
    if (i < 3) {
      // Angled arch ribs connecting adjacent pillars
      const mx = px + 4.75, mz = pz + 1.1;
      mb.addBox(mx - 2.2, aqY - 1.1, mz - 0.5, 3.2, 1.1, 3.2, [0.76, 0.60, 0.43], -0.23, 0, 0.45);
      mb.addBox(mx + 2.2, aqY - 1.1, mz + 0.5, 3.2, 1.1, 3.2, [0.76, 0.60, 0.43], -0.23, 0, -0.45);
    }
  }
  // Top aqueduct deck spanning all pillars + water channel + waterfall cascade
  mb.addBox(100.8, aqY + 2.1, 37.1, 56, 2.0, 4.4, [0.85, 0.70, 0.52], -0.23);
  mb.addBox(100.8, aqY + 3.2, 37.1, 56, 0.5, 2.2, [0.22, 0.72, 0.84], -0.23, 0.25);
  mb.addBox(96, (aqY + SEA_LEVEL) * 0.5 + 1.0, 39.4, 2.2, aqY - SEA_LEVEL + 2.0, 0.7, [0.68, 0.92, 0.98], -0.23, 0.55);

  // 4. Windspire Mill (Western highland ridge + stone terrace + timber balcony)
  const wh = getTerrainHeight(-104, -58);
  mb.addCylinder(-104, wh - 1.8, -58, 5.4, 5.0, 2.6, 12, [0.58, 0.56, 0.52]);
  mb.addCylinder(-104, wh + 0.8, -58, 4.5, 3.3, 8.2, 10, [0.78, 0.74, 0.66]);
  mb.addCylinder(-104, wh + 9.0, -58, 3.3, 2.3, 9.5, 10, [0.94, 0.90, 0.82]);
  mb.addCylinder(-104, wh + 9.0, -58, 4.2, 4.2, 0.45, 10, [0.52, 0.34, 0.22]); // timber gallery ring
  mb.addCone(-104, wh + 18.5, -58, 3.0, 4.4, 10, [0.76, 0.32, 0.22]);

  // 5. Starwatch Observatory (Northern alpine summit + marble plinth + brass meridian)
  const sh = getTerrainHeight(36, -124);
  mb.addCylinder(36, sh - 2.0, -124, 9.2, 8.6, 2.5, 14, [0.76, 0.76, 0.78]);
  mb.addCylinder(36, sh + 0.5, -124, 8.0, 7.5, 3.5, 14, [0.85, 0.84, 0.82]);
  mb.addCylinder(36, sh + 4.0, -124, 6.4, 6.2, 6.0, 14, [0.94, 0.93, 0.90]);
  mb.addDome(36, sh + 10.0, -124, 6.2, 14, 7, [0.22, 0.58, 0.56]);
  // Telescope spire
  mb.addBox(36, sh + 15.0, -120, 1.8, 2.0, 6.8, [0.90, 0.72, 0.34], 0, 0.15, -0.45);
  mb.addCylinder(36, sh + 16.0, -124, 0.35, 0.12, 6.8, 8, [0.98, 0.80, 0.36], 0.45);

  // 6. Beacon Pedestals at each of the 4 beacon landmarks
  for (const lm of LANDMARKS) {
    if (!lm.isBeacon) continue;
    const bx = lm.x + 8.5;
    const bz = lm.z + 4.5;
    const by = getTerrainHeight(bx, bz);
    mb.addCylinder(bx, by - 0.5, bz, 2.2, 1.8, 1.2, 8, [0.32, 0.36, 0.42]);
    mb.addCylinder(bx, by + 0.7, bz, 1.2, 0.9, 2.0, 8, [0.86, 0.72, 0.44]);
  }

  // 7. Glowing amber route signposts along the roads
  for (const poly of ROADS) {
    for (let i = 0; i < poly.length - 1; i++) {
      const [ax, az] = poly[i];
      const [bx, bz] = poly[i + 1];
      const segLen = Math.hypot(bx - ax, bz - az);
      const count = Math.max(1, Math.floor(segLen / 24));
      for (let k = 1; k <= count; k++) {
        const t = k / (count + 1);
        const rx = ax + (bx - ax) * t;
        const rz = az + (bz - az) * t;
        const nx = -(bz - az) / (segLen || 1);
        const nz = (bx - ax) / (segLen || 1);
        const px = rx + nx * 4.4;
        const pz = rz + nz * 4.4;
        const py = getTerrainHeight(px, pz);
        if (py < 1.2) continue;
        mb.addCylinder(px, py - 0.2, pz, 0.22, 0.18, 3.2, 6, [0.46, 0.32, 0.20]);
        mb.addBox(px, py + 3.1, pz, 0.72, 0.72, 0.72, [0.98, 0.76, 0.26], 0.4, 0.85);
      }
    }
  }

  // 8. Stylized pine/cypress groves and boulders across the island
  let seed = 1337;
  const rand = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  };

  for (let i = 0; i < 420; i++) {
    const x = (rand() * 2 - 1) * 168;
    const z = (rand() * 2 - 1) * 168;
    const h = getTerrainHeight(x, z);
    if (h < 2.6 || h > 29.5) continue;
    if (getRoadDistance(x, z) < 7.2) continue;
    if (LANDMARKS.some((lm) => Math.hypot(x - lm.x, z - lm.z) < 18)) continue;

    const scale = 0.85 + rand() * 0.9;
    const roll = rand();
    if (roll < 0.58) {
      // Layered stylized pine tree (emerald or warm sunlit autumn gold)
      mb.addCylinder(x, h - 0.3, z, 0.35 * scale, 0.24 * scale, 2.4 * scale, 6, [0.42, 0.28, 0.18]);
      const autumn = rand() < 0.22;
      const gTint = rand() * 0.12;
      const foliage = autumn
        ? [0.84 + gTint * 0.4, 0.48 + gTint, 0.16]
        : [0.16 + gTint * 0.5, 0.46 + gTint, 0.24 + gTint * 0.4];
      mb.addCone(x, h + 1.8 * scale, z, 2.1 * scale, 3.8 * scale, 7, foliage);
      mb.addCone(x, h + 4.1 * scale, z, 1.55 * scale, 3.1 * scale, 7, [foliage[0] + 0.05, foliage[1] + 0.07, foliage[2] + 0.03]);
    } else if (roll < 0.82) {
      // Painterly wildflower patch (golden marigold, coral poppy, or highland lavender)
      const palette = [[0.98, 0.82, 0.24], [0.95, 0.44, 0.38], [0.76, 0.62, 0.96]];
      const fc = palette[i % 3];
      for (let f = 0; f < 3; f++) {
        const fx = x + (f - 1) * 0.7;
        const fz = z + ((f % 2) - 0.5) * 0.7;
        const fh = getTerrainHeight(fx, fz);
        mb.addBox(fx, fh + 0.35, fz, 0.42, 0.48, 0.42, fc, f * 0.8, 0.18);
      }
    } else {
      // Sunlit coastal boulder
      const r = 1.1 + rand() * 1.5;
      mb.addBox(x, h + r * 0.35, z, r * 1.4, r * 0.95, r * 1.2, [0.58, 0.55, 0.51], rand() * Math.PI);
    }
  }

  return mb.toFloat32Array();
}

export function appendDynamicWorldMesh(mb, timeSec, questState) {
  // 0. Soaring coastal seagulls circling above the island horizon
  const flocks = [[-65, 34, -20, 26], [85, 28, 35, 22], [-88, 38, 102, 18]];
  flocks.forEach(([cx, cy, cz, rad], fi) => {
    for (let g = 0; g < 3; g++) {
      const ang = timeSec * (0.45 + fi * 0.08) + g * 2.1;
      const gx = cx + Math.cos(ang) * (rad + g * 4);
      const gz = cz + Math.sin(ang) * (rad + g * 4);
      const gy = cy + Math.sin(timeSec * 2.4 + g) * 1.4;
      const flap = Math.sin(timeSec * 8 + g * 1.7) * 0.35;
      mb.addBox(gx - 0.7, gy + flap, gz, 1.3, 0.12, 0.38, [0.98, 0.98, 0.99], -ang, 0.15);
      mb.addBox(gx + 0.7, gy + flap, gz, 1.3, 0.12, 0.38, [0.98, 0.98, 0.99], -ang, 0.15);
    }
  });
  // 1. Rotating Windspire Mill sails
  const wh = getTerrainHeight(-104, -58);
  const hubX = -104, hubY = wh + 15.6, hubZ = -55.3;
  for (let i = 0; i < 4; i++) {
    const ang = timeSec * 1.15 + (i * Math.PI) / 2;
    const dx = Math.cos(ang);
    const dy = Math.sin(ang);
    for (let s = 1; s <= 4; s++) {
      const dist = s * 2.2;
      mb.addBox(hubX + dx * dist, hubY + dy * dist, hubZ, 1.1, 2.0, 0.24, [0.96, 0.91, 0.80], 0, 0.05);
    }
  }

  // 2. Solaris Lighthouse rotating golden beam
  const lh = getTerrainHeight(-94, 108);
  const beamAng = timeSec * 0.9;
  const bx1 = -94 + Math.cos(beamAng) * 28;
  const bz1 = 108 + Math.sin(beamAng) * 28;
  mb.addBox((-94 + bx1) * 0.5, lh + 27.8, (108 + bz1) * 0.5, 1.1, 1.1, 28, [1.0, 0.92, 0.55], -beamAng + Math.PI * 0.5, 0.95);

  // 3. Beacon orbs & towering golden sky-beams (lit vs unlit)
  for (const lm of LANDMARKS) {
    if (!lm.isBeacon) continue;
    const bx = lm.x + 8.5;
    const bz = lm.z + 4.5;
    const by = getTerrainHeight(bx, bz);
    const lit = questState.litBeacons.has(lm.id);
    const bob = Math.sin(timeSec * 2.8 + bx) * 0.35;
    if (lit) {
      mb.addBox(bx, by + 3.6 + bob, bz, 1.35, 1.35, 1.35, [0.42, 0.96, 0.84], timeSec * 1.4, 1.0);
      mb.addCylinder(bx, by + 3.5, bz, 0.55, 1.6, 85, 8, [0.46, 0.96, 0.86], 0.95);
    } else {
      mb.addBox(bx, by + 3.6 + bob, bz, 1.25, 1.25, 1.25, [1.0, 0.62, 0.24], timeSec * 1.1, 0.95);
      // Tall amber guide beam so player can spot unlit landmarks on the horizon
      mb.addCylinder(bx, by + 3.8, bz, 0.32, 0.95, 62, 6, [1.0, 0.74, 0.28], 0.88);
    }
  }

  // 4. Floating Sunstone Relics
  for (const rel of RELICS) {
    if (questState.collectedRelics.has(rel.id)) continue;
    const ry = getTerrainHeight(rel.x, rel.z) + 2.0 + Math.sin(timeSec * 3.1 + rel.x) * 0.4;
    mb.addBox(rel.x, ry, rel.z, 1.0, 1.5, 1.0, [0.36, 0.88, 0.96], timeSec * 1.8, 0.95);
  }
}
