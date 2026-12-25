// All-terrain dune rover driving physics, turbo boost, suspension tilt, and 3D vehicle mesh.

import { clamp } from '../engine/math.js';
import { getRoadDistance, getTerrainHeight, getTerrainNormal, SEA_LEVEL, WORLD_HALF } from '../world/terrain.js';

export class Rover {
  constructor(x, z) {
    this.x = x;
    this.z = z;
    this.y = getTerrainHeight(x, z);
    this.yaw = Math.PI * 0.82;
    this.speed = 0;
    this.wheelSpin = 0;
    this.steer = 0;
    this.pitch = 0;
    this.boost = 1.0;
    this.boosting = false;
  }

  update(dt, input, occupied) {
    let throttle = 0;
    let turn = 0;
    if (occupied) {
      if (input.keys.has('KeyW') || input.keys.has('ArrowUp')) throttle += 1;
      if (input.keys.has('KeyS') || input.keys.has('ArrowDown')) throttle -= 1;
      if (input.keys.has('KeyA') || input.keys.has('ArrowLeft')) turn += 1;
      if (input.keys.has('KeyD') || input.keys.has('ArrowRight')) turn -= 1;
    }

    const onRoad = getRoadDistance(this.x, this.z) < 5.0;
    this.boosting = occupied && input.keys.has('Space') && throttle > 0 && this.boost > 0.05;
    if (this.boosting) {
      this.boost = Math.max(0, this.boost - dt * 0.42);
    } else {
      this.boost = Math.min(1, this.boost + dt * 0.22);
    }

    const topSpeed = (onRoad ? 34 : 26) * (this.boosting ? 1.38 : 1.0);
    const accel = this.boosting ? 32 : 20;

    if (throttle !== 0) {
      this.speed += throttle * accel * dt;
    } else {
      this.speed *= Math.max(0, 1 - dt * 3.4);
    }
    this.speed = clamp(this.speed, -12, topSpeed);

    // Responsive steering scaled by forward speed
    this.steer += (turn - this.steer) * Math.min(1, dt * 10);
    const steerFactor = clamp(Math.abs(this.speed) / 7, 0.25, 1.0) * (this.speed >= -0.2 ? 1 : -1);
    if (Math.abs(this.speed) > 0.35) {
      this.yaw += this.steer * 1.95 * steerFactor * dt;
    }

    const vx = Math.sin(this.yaw) * this.speed;
    const vz = Math.cos(this.yaw) * this.speed;
    const nx = clamp(this.x + vx * dt, -WORLD_HALF + 14, WORLD_HALF - 14);
    const nz = clamp(this.z + vz * dt, -WORLD_HALF + 14, WORLD_HALF - 14);
    const nextH = getTerrainHeight(nx, nz);

    if (nextH >= SEA_LEVEL + 0.15) {
      this.x = nx;
      this.z = nz;
      this.y = nextH;
    } else {
      this.speed *= -0.25;
    }

    // Align chassis pitch gently to terrain slope
    const norm = getTerrainNormal(this.x, this.z);
    const slopeFwd = norm[0] * Math.sin(this.yaw) + norm[2] * Math.cos(this.yaw);
    this.pitch += (clamp(-slopeFwd * 0.8, -0.35, 0.35) - this.pitch) * Math.min(1, dt * 8);
    this.wheelSpin += this.speed * dt * 1.2;
  }

  appendMesh(mb, occupied, timeSec) {
    const x = this.x, y = this.y, z = this.z;
    const yaw = this.yaw;
    const cy = Math.cos(yaw), sy = Math.sin(yaw);
    const toWorld = (lx, ly, lz) => [x + lx * cy + lz * sy, y + ly, z - lx * sy + lz * cy];

    // Main amber body, angled hood & roof lightbar
    const base = toWorld(0, 0.95, 0);
    mb.addBox(base[0], base[1], base[2], 2.25, 0.72, 4.15, [0.94, 0.56, 0.18], yaw, 0, this.pitch);
    const stripe = toWorld(0, 1.34, 0.25);
    mb.addBox(stripe[0], stripe[1], stripe[2], 0.55, 0.08, 3.6, [0.98, 0.92, 0.82], yaw, 0, this.pitch);
    const hood = toWorld(0, 1.25, 1.15);
    mb.addBox(hood[0], hood[1], hood[2], 1.85, 0.42, 1.55, [0.98, 0.70, 0.24], yaw, 0, this.pitch);
    // Windshield & spare rear tire
    const glass = toWorld(0, 1.78, 0.65);
    mb.addBox(glass[0], glass[1], glass[2], 1.72, 0.72, 0.12, [0.52, 0.82, 0.94], yaw, 0.25, this.pitch - 0.35);
    const spare = toWorld(0, 1.48, -1.92);
    mb.addBox(spare[0], spare[1], spare[2], 0.95, 0.95, 0.42, [0.16, 0.18, 0.22], yaw, 0, this.pitch);

    // Cabin / roll-cage frame + roof lightbar
    const roof = toWorld(0, 2.28, -0.25);
    mb.addBox(roof[0], roof[1], roof[2], 1.85, 0.16, 1.9, [0.22, 0.26, 0.33], yaw, 0, this.pitch);
    const lightbar = toWorld(0, 2.42, 0.58);
    mb.addBox(lightbar[0], lightbar[1], lightbar[2], 1.35, 0.16, 0.18, [1.0, 0.94, 0.68], yaw, 0.92, this.pitch);
    for (const px of [-0.82, 0.82]) {
      for (const pz of [-1.05, 0.55]) {
        const post = toWorld(px, 1.75, pz);
        mb.addBox(post[0], post[1], post[2], 0.14, 0.98, 0.14, [0.24, 0.28, 0.36], yaw, 0, this.pitch);
      }
    }

    // Driver silhouette when occupied
    if (occupied) {
      const driver = toWorld(0, 1.72, -0.2);
      mb.addBox(driver[0], driver[1], driver[2], 0.68, 0.68, 0.55, [0.18, 0.36, 0.58], yaw);
      const hat = toWorld(0, 2.15, -0.2);
      mb.addCylinder(hat[0], hat[1], hat[2], 0.45, 0.45, 0.12, 8, [0.76, 0.54, 0.30]);
    }

    // Glowing headlights & tail boost thrusters
    for (const hx of [-0.72, 0.72]) {
      const light = toWorld(hx, 1.05, 2.08);
      mb.addBox(light[0], light[1], light[2], 0.36, 0.24, 0.12, [1.0, 0.95, 0.72], yaw, 0.95);
      const tail = toWorld(hx * 0.8, 0.98, -2.08);
      const tailCol = this.boosting ? [0.38, 0.95, 1.0] : [0.96, 0.28, 0.22];
      mb.addBox(tail[0], tail[1], tail[2], 0.34, 0.24, this.boosting ? 0.65 : 0.14, tailCol, yaw, 0.95);
    }

    // 4 chunky all-terrain wheels
    for (const wx of [-1.26, 1.26]) {
      for (const wz of [-1.35, 1.35]) {
        const wPos = toWorld(wx, 0.58, wz);
        const wYaw = wz > 0 ? yaw + this.steer * 0.35 : yaw;
        mb.addBox(wPos[0], wPos[1], wPos[2], 0.48, 1.08, 1.08, [0.15, 0.17, 0.20], wYaw, 0, this.wheelSpin);
        mb.addBox(wPos[0], wPos[1], wPos[2], 0.54, 0.46, 0.46, [0.78, 0.80, 0.84], wYaw, 0, this.wheelSpin);
      }
    }

    // Subtle dust puffs when driving fast
    if (Math.abs(this.speed) > 9) {
      for (let i = 0; i < 3; i++) {
        const phase = (timeSec * 5 + i * 0.33) % 1;
        const dPos = toWorld((i - 1) * 0.8, 0.3 + phase * 1.1, -2.4 - phase * 2.8);
        const s = (1 - phase) * 0.7;
        mb.addBox(dPos[0], dPos[1], dPos[2], s, s, s, [0.85, 0.75, 0.58], yaw);
      }
    }
  }
}
