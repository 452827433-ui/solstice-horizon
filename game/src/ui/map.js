// Pre-rendered terrain-accurate Minimap and interactive Full-Screen World Map with route lines.

import { LANDMARKS, RELICS } from '../world/landmarks.js';
import { getSurfaceColor, getTerrainHeight, getTerrainNormal, ROADS, SEA_LEVEL, WORLD_HALF } from '../world/terrain.js';

export class MapUI {
  constructor(minimapCanvas, worldmapCanvas, onSetWaypoint) {
    this.miniCanvas = minimapCanvas;
    this.miniCtx = minimapCanvas.getContext('2d');
    this.worldCanvas = worldmapCanvas;
    this.worldCtx = worldmapCanvas.getContext('2d');
    this.onSetWaypoint = onSetWaypoint;

    this.baseMap = this.bakeTerrainBitmap(320);

    this.worldCanvas.addEventListener('click', (e) => {
      const rect = this.worldCanvas.getBoundingClientRect();
      const u = (e.clientX - rect.left) / rect.width;
      const v = (e.clientY - rect.top) / rect.height;
      const wx = (u * 2 - 1) * WORLD_HALF;
      const wz = (v * 2 - 1) * WORLD_HALF;
      this.onSetWaypoint(wx, wz);
    });
  }

  bakeTerrainBitmap(size) {
    const off = document.createElement('canvas');
    off.width = size;
    off.height = size;
    const ctx = off.getContext('2d');
    const img = ctx.createImageData(size, size);
    const data = img.data;

    for (let py = 0; py < size; py++) {
      const wz = ((py / (size - 1)) * 2 - 1) * WORLD_HALF;
      for (let px = 0; px < size; px++) {
        const wx = ((px / (size - 1)) * 2 - 1) * WORLD_HALF;
        const h = getTerrainHeight(wx, wz);
        let r, g, b;
        if (h <= SEA_LEVEL) {
          const depth = Math.min(1, Math.abs(h) / 10);
          r = 24 + (1 - depth) * 26;
          g = 112 + (1 - depth) * 44;
          b = 148 + (1 - depth) * 32;
        } else {
          const n = getTerrainNormal(wx, wz);
          const slope = 1 - n[1];
          const c = getSurfaceColor(wx, wz, h, slope);
          const shade = 0.72 + Math.max(0, n[0] * 0.45 + n[1] * 0.55 - n[2] * 0.35) * 0.38;
          // Subtle topographic contour rings
          const contour = Math.abs((h % 5) - 2.5) < 0.14 ? 0.90 : 1.0;
          r = Math.min(255, c[0] * 255 * shade * contour);
          g = Math.min(255, c[1] * 255 * shade * contour);
          b = Math.min(255, c[2] * 255 * shade * contour);
        }
        const i = (py * size + px) * 4;
        data[i] = r;
        data[i + 1] = g;
        data[i + 2] = b;
        data[i + 3] = 255;
      }
    }
    ctx.putImageData(img, 0, 0);
    return off;
  }

  worldToCanvas(wx, wz, size) {
    return [
      ((wx / WORLD_HALF) * 0.5 + 0.5) * size,
      ((wz / WORLD_HALF) * 0.5 + 0.5) * size,
    ];
  }

  drawMap(ctx, size, state, detailed) {
    ctx.clearRect(0, 0, size, size);
    ctx.drawImage(this.baseMap, 0, 0, size, size);

    // Subtle road overlay for crisp cartographic legibility
    ctx.save();
    ctx.strokeStyle = 'rgba(245, 206, 138, 0.75)';
    ctx.lineWidth = detailed ? 3.2 : 1.8;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    for (const poly of ROADS) {
      ctx.beginPath();
      poly.forEach(([rx, rz], idx) => {
        const [cx, cy] = this.worldToCanvas(rx, rz, size);
        if (idx === 0) ctx.moveTo(cx, cy);
        else ctx.lineTo(cx, cy);
      });
      ctx.stroke();
    }
    ctx.restore();

    // Active dashed golden route line from player to objective
    const target = state.activeTarget;
    if (target) {
      const [px, py] = this.worldToCanvas(state.px, state.pz, size);
      const [tx, ty] = this.worldToCanvas(target.x, target.z, size);
      ctx.save();
      ctx.strokeStyle = '#ffd166';
      ctx.lineWidth = detailed ? 3.0 : 2.0;
      ctx.setLineDash(detailed ? [9, 6] : [5, 4]);
      ctx.beginPath();
      ctx.moveTo(px, py);
      ctx.lineTo(tx, ty);
      ctx.stroke();
      ctx.restore();
    }

    // Relics (shown on full world map)
    if (detailed) {
      for (const rel of RELICS) {
        if (state.quests.collectedRelics.has(rel.id)) continue;
        const [rx, ry] = this.worldToCanvas(rel.x, rel.z, size);
        ctx.fillStyle = '#4fd1c5';
        ctx.beginPath();
        ctx.arc(rx, ry, 4.2, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // Landmarks & Beacons
    for (const lm of LANDMARKS) {
      const [lx, ly] = this.worldToCanvas(lm.x, lm.z, size);
      const lit = state.quests.litBeacons.has(lm.id);
      ctx.save();
      ctx.fillStyle = !lm.isBeacon ? '#f8f4ec' : lit ? '#6ee7b7' : '#ff6b6b';
      ctx.strokeStyle = '#111827';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(lx, ly, detailed ? 7.5 : 4.6, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      if (detailed) {
        ctx.font = '700 12px "Segoe UI", sans-serif';
        ctx.fillStyle = '#10161f';
        ctx.fillText(lm.name, lx + 11, ly + 5);
        ctx.fillStyle = '#f8f4ec';
        ctx.fillText(lm.name, lx + 10, ly + 4);
      }
      ctx.restore();
    }

    // Custom waypoint ring
    if (state.quests.customWaypoint) {
      const [wx, wy] = this.worldToCanvas(state.quests.customWaypoint.x, state.quests.customWaypoint.z, size);
      ctx.strokeStyle = '#ffd166';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(wx, wy, detailed ? 10 : 6, 0, Math.PI * 2);
      ctx.stroke();
    }

    // Rover icon
    const [rvx, rvy] = this.worldToCanvas(state.rover.x, state.rover.z, size);
    ctx.fillStyle = '#4fd1c5';
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 1.6;
    ctx.fillRect(rvx - (detailed ? 5 : 3.5), rvy - (detailed ? 5 : 3.5), detailed ? 10 : 7, detailed ? 10 : 7);
    ctx.strokeRect(rvx - (detailed ? 5 : 3.5), rvy - (detailed ? 5 : 3.5), detailed ? 10 : 7, detailed ? 10 : 7);

    // Player heading arrow
    const [px, py] = this.worldToCanvas(state.px, state.pz, size);
    ctx.save();
    ctx.translate(px, py);
    ctx.rotate(-state.heading + Math.PI);
    ctx.fillStyle = '#ffd166';
    ctx.strokeStyle = '#111827';
    ctx.lineWidth = 1.8;
    const s = detailed ? 9 : 6.2;
    ctx.beginPath();
    ctx.moveTo(0, -s);
    ctx.lineTo(s * 0.72, s * 0.75);
    ctx.lineTo(0, s * 0.35);
    ctx.lineTo(-s * 0.72, s * 0.75);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  render(state, worldMapOpen) {
    this.drawMap(this.miniCtx, this.miniCanvas.width, state, false);
    if (worldMapOpen) {
      this.drawMap(this.worldCtx, this.worldCanvas.width, state, true);
    }
  }
}
