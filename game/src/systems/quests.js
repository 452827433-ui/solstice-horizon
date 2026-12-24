// Beacon restoration quest tracker, relic collection, and active route guidance.

import { dist2D } from '../engine/math.js';
import { LANDMARKS, RELICS } from '../world/landmarks.js';

export class QuestSystem {
  constructor() {
    this.litBeacons = new Set();
    this.collectedRelics = new Set();
    this.customWaypoint = null;
    this.victoryShown = false;
  }

  getBeacons() {
    return LANDMARKS.filter((lm) => lm.isBeacon);
  }

  getActiveTarget(px, pz) {
    if (this.customWaypoint) {
      return {
        name: 'Custom Waypoint',
        hint: 'Charted on your world map',
        x: this.customWaypoint.x,
        z: this.customWaypoint.z,
        isCustom: true,
      };
    }
    const remaining = this.getBeacons().filter((b) => !this.litBeacons.has(b.id));
    if (remaining.length === 0) {
      const nextRelic = RELICS.find((r) => !this.collectedRelics.has(r.id));
      if (nextRelic) {
        return { name: nextRelic.name, hint: 'Optional Sunstone Relic', x: nextRelic.x, z: nextRelic.z };
      }
      return { name: 'Amber Relay Outpost', hint: 'All objectives complete — explore freely!', x: 0, z: 15 };
    }
    remaining.sort((a, b) => dist2D(px, pz, a.x, a.z) - dist2D(px, pz, b.x, b.z));
    return remaining[0];
  }

  findNearbyInteractable(px, pz) {
    for (const b of this.getBeacons()) {
      if (this.litBeacons.has(b.id)) continue;
      if (dist2D(px, pz, b.x + 8.5, b.z + 4.5) < 10.5) {
        return { type: 'beacon', item: b, label: `Ignite ${b.name} Beacon` };
      }
    }
    for (const r of RELICS) {
      if (this.collectedRelics.has(r.id)) continue;
      if (dist2D(px, pz, r.x, r.z) < 6.5) {
        return { type: 'relic', item: r, label: `Collect ${r.name}` };
      }
    }
    return null;
  }

  interact(px, pz) {
    const near = this.findNearbyInteractable(px, pz);
    if (!near) return null;
    if (near.type === 'beacon') {
      this.litBeacons.add(near.item.id);
      return { type: 'beacon', name: near.item.name, allDone: this.litBeacons.size === this.getBeacons().length };
    }
    if (near.type === 'relic') {
      this.collectedRelics.add(near.item.id);
      return { type: 'relic', name: near.item.name };
    }
    return null;
  }
}
