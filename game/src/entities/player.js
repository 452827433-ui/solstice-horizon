// On-foot courier movement physics, jump handling, and stylized 3D character mesh.

import { clamp, lerpAngle } from '../engine/math.js';
import { getTerrainHeight, SEA_LEVEL, WORLD_HALF } from '../world/terrain.js';

export class Player {
  constructor(x, z) {
    this.x = x;
    this.z = z;
    this.y = getTerrainHeight(x, z);
    this.vx = 0;
    this.vy = 0;
    this.vz = 0;
    this.yaw = Math.PI * 0.78;
    this.onGround = true;
    this.stride = 0;
    this.stamina = 1.0;
    this.speed = 0;
  }

  update(dt, input, cameraYaw) {
    let moveF = 0;
    let moveR = 0;
    if (input.keys.has('KeyW') || input.keys.has('ArrowUp')) moveF += 1;
    if (input.keys.has('KeyS') || input.keys.has('ArrowDown')) moveF -= 1;
    if (input.keys.has('KeyD') || input.keys.has('ArrowRight')) moveR += 1;
    if (input.keys.has('KeyA') || input.keys.has('ArrowLeft')) moveR -= 1;

    const sprinting = (input.keys.has('ShiftLeft') || input.keys.has('ShiftRight')) && this.stamina > 0.08;
    const maxSpeed = sprinting ? 17.5 : 11.5;

    let wishX = 0;
    let wishZ = 0;
    if (moveF !== 0 || moveR !== 0) {
      const len = Math.hypot(moveF, moveR);
      moveF /= len;
      moveR /= len;
      // Forward vector from cameraYaw
      const fx = Math.sin(cameraYaw);
      const fz = Math.cos(cameraYaw);
      const rx = Math.cos(cameraYaw);
      const rz = -Math.sin(cameraYaw);
      wishX = (fx * moveF + rx * moveR) * maxSpeed;
      wishZ = (fz * moveF + rz * moveR) * maxSpeed;

      const targetYaw = Math.atan2(wishX, wishZ);
      this.yaw = lerpAngle(this.yaw, targetYaw, Math.min(1, dt * 11));
      if (sprinting) this.stamina = Math.max(0, this.stamina - dt * 0.34);
    }

    if (!sprinting) {
      this.stamina = Math.min(1, this.stamina + dt * 0.25);
    }

    const accel = this.onGround ? 12 : 4.5;
    this.vx += (wishX - this.vx) * Math.min(1, dt * accel);
    this.vz += (wishZ - this.vz) * Math.min(1, dt * accel);

    if (input.keys.has('Space') && this.onGround) {
      this.vy = 11.8;
      this.onGround = false;
    }

    this.vy -= 28.0 * dt;

    const nextX = clamp(this.x + this.vx * dt, -WORLD_HALF + 12, WORLD_HALF - 12);
    const nextZ = clamp(this.z + this.vz * dt, -WORLD_HALF + 12, WORLD_HALF - 12);
    const groundY = getTerrainHeight(nextX, nextZ);

    // Keep player out of deep water
    if (groundY >= SEA_LEVEL - 0.35) {
      this.x = nextX;
      this.z = nextZ;
    } else {
      this.vx *= -0.2;
      this.vz *= -0.2;
    }

    const curGround = Math.max(SEA_LEVEL - 0.2, getTerrainHeight(this.x, this.z));
    this.y += this.vy * dt;
    if (this.y <= curGround) {
      this.y = curGround;
      this.vy = 0;
      this.onGround = true;
    }

    this.speed = Math.hypot(this.vx, this.vz);
    if (this.speed > 0.6 && this.onGround) {
      this.stride += dt * this.speed * 0.85;
    }
  }

  appendMesh(mb, timeSec) {
    const x = this.x, y = this.y, z = this.z;
    const yaw = this.yaw;
    const swing = Math.sin(this.stride) * Math.min(1, this.speed / 8) * 0.38;
    const bob = Math.abs(Math.sin(this.stride)) * Math.min(1, this.speed / 10) * 0.14;

    const cx = Math.cos(yaw), sx = Math.sin(yaw);
    const offset = (lx, ly, lz) => [x + lx * cx + lz * sx, y + ly + bob, z - lx * sx + lz * cx];

    // Boots & legs
    const lLeg = offset(-0.24, 0.55, swing);
    const rLeg = offset(0.24, 0.55, -swing);
    mb.addBox(lLeg[0], lLeg[1], lLeg[2], 0.30, 1.05, 0.32, [0.22, 0.24, 0.30], yaw);
    mb.addBox(rLeg[0], rLeg[1], rLeg[2], 0.30, 1.05, 0.32, [0.22, 0.24, 0.30], yaw);

    // Indigo courier tunic & swinging arms
    const torso = offset(0, 1.55, 0);
    mb.addBox(torso[0], torso[1], torso[2], 0.86, 1.12, 0.56, [0.18, 0.38, 0.62], yaw);
    const lArm = offset(-0.56, 1.50, -swing * 0.8);
    const rArm = offset(0.56, 1.50, swing * 0.8);
    mb.addBox(lArm[0], lArm[1], lArm[2], 0.24, 0.86, 0.26, [0.22, 0.42, 0.66], yaw);
    mb.addBox(rArm[0], rArm[1], rArm[2], 0.24, 0.86, 0.26, [0.22, 0.42, 0.66], yaw);

    // Explorer backpack with glowing amber lantern
    const pack = offset(0, 1.62, -0.42);
    mb.addBox(pack[0], pack[1], pack[2], 0.66, 0.84, 0.38, [0.56, 0.36, 0.20], yaw);
    const lantern = offset(0, 1.35, -0.68);
    mb.addBox(lantern[0], lantern[1], lantern[2], 0.28, 0.32, 0.28, [1.0, 0.84, 0.34], yaw, 0.95);

    // Flowing crimson scarf trailing behind
    const scarfWave = Math.sin(timeSec * 6.5 + this.stride) * 0.18;
    const scarf1 = offset(0, 2.02, -0.34);
    const scarf2 = offset(scarfWave, 1.88, -0.82);
    mb.addBox(scarf1[0], scarf1[1], scarf1[2], 0.72, 0.22, 0.44, [0.88, 0.26, 0.22], yaw);
    mb.addBox(scarf2[0], scarf2[1], scarf2[2], 0.36, 0.16, 0.74, [0.92, 0.30, 0.24], yaw);

    // Head & wide-brim explorer sun hat
    const head = offset(0, 2.42, 0);
    mb.addBox(head[0], head[1], head[2], 0.56, 0.56, 0.56, [0.95, 0.80, 0.66], yaw);
    const brim = offset(0, 2.72, 0);
    mb.addCylinder(brim[0], brim[1], brim[2], 0.66, 0.66, 0.08, 10, [0.76, 0.54, 0.30]);
    mb.addCone(brim[0], brim[1] + 0.08, brim[2], 0.38, 0.36, 10, [0.72, 0.48, 0.26]);
  }
}
