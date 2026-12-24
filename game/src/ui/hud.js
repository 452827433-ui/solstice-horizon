// HUD controller: compass, mission list, traversal gauge, interaction prompt, and map/title overlays.

import { dist2D, wrapAngle } from '../engine/math.js';
import { LANDMARKS, RELICS } from '../world/landmarks.js';
import { getRegionName } from '../world/terrain.js';

export class HudUI {
  constructor() {
    this.compassTrack = document.getElementById('compass-track');
    this.questBarFill = document.getElementById('quest-bar-fill');
    this.questCount = document.getElementById('quest-count');
    this.objName = document.getElementById('obj-name');
    this.objMeta = document.getElementById('obj-meta');
    this.landmarkList = document.getElementById('landmark-list');
    this.relicCount = document.getElementById('relic-count');
    this.regionName = document.getElementById('region-name');
    this.modeBadge = document.getElementById('mode-badge');
    this.speedReadout = document.getElementById('speed-readout');
    this.boostFill = document.getElementById('boost-fill');
    this.actionPrompt = document.getElementById('action-prompt');
    this.promptKey = document.getElementById('prompt-key');
    this.promptText = document.getElementById('prompt-text');
    this.toast = document.getElementById('toast');
    this.worldmapOverlay = document.getElementById('worldmap-overlay');
    this.worldmapLandmarks = document.getElementById('worldmap-landmarks');
    this.titleOverlay = document.getElementById('title-overlay');
    this.victoryOverlay = document.getElementById('victory-overlay');
    this.toastTimer = 0;
  }

  showToast(msg, seconds = 3.2) {
    this.toast.textContent = msg;
    this.toast.classList.remove('hidden');
    this.toastTimer = seconds;
  }

  populateWorldMapList(quests, onSelectLandmark) {
    this.worldmapLandmarks.innerHTML = '';
    for (const lm of LANDMARKS) {
      const li = document.createElement('li');
      const status = !lm.isBeacon ? 'Hub' : quests.litBeacons.has(lm.id) ? 'Lit ✓' : 'Unlit';
      li.innerHTML = `<strong>${lm.name}</strong><br><span style="color:#c8c0b4">${status} · ${lm.hint}</span>`;
      li.addEventListener('click', () => onSelectLandmark(lm.x, lm.z, lm.name));
      this.worldmapLandmarks.appendChild(li);
    }
  }

  update(dt, state) {
    if (this.toastTimer > 0) {
      this.toastTimer -= dt;
      if (this.toastTimer <= 0) this.toast.classList.add('hidden');
    }

    const { px, pz, cameraYaw, inRover, player, rover, quests, activeTarget } = state;

    // 1. Compass bar
    const marks = [
      { label: 'N', angle: Math.PI, cls: 'cardinal' },
      { label: 'NE', angle: Math.PI * 0.75, cls: '' },
      { label: 'E', angle: Math.PI * 0.5, cls: 'cardinal' },
      { label: 'SE', angle: Math.PI * 0.25, cls: '' },
      { label: 'S', angle: 0, cls: 'cardinal' },
      { label: 'SW', angle: -Math.PI * 0.25, cls: '' },
      { label: 'W', angle: -Math.PI * 0.5, cls: 'cardinal' },
      { label: 'NW', angle: -Math.PI * 0.75, cls: '' },
    ];
    if (activeTarget) {
      const targetAngle = Math.atan2(activeTarget.x - px, activeTarget.z - pz);
      marks.push({ label: '◆', angle: targetAngle, cls: 'target' });
    }
    let html = '';
    for (const m of marks) {
      const diff = wrapAngle(m.angle - cameraYaw);
      if (Math.abs(diff) < 1.35) {
        const pct = 50 - (diff / 1.35) * 48;
        html += `<span class="compass-mark ${m.cls}" style="left:${pct.toFixed(1)}%">${m.label}</span>`;
      }
    }
    this.compassTrack.innerHTML = html;

    // 2. Quest progress & landmark list
    const beacons = quests.getBeacons();
    const litCount = quests.litBeacons.size;
    this.questBarFill.style.width = `${(litCount / beacons.length) * 100}%`;
    this.questCount.textContent = `${litCount} / ${beacons.length}`;
    this.relicCount.textContent = `${quests.collectedRelics.size} / ${RELICS.length}`;
    this.regionName.textContent = getRegionName(px, pz);

    if (activeTarget) {
      const d = Math.round(dist2D(px, pz, activeTarget.x, activeTarget.z));
      this.objName.textContent = activeTarget.name;
      this.objMeta.innerHTML = `${activeTarget.hint} · <span id="obj-dist">${d}m</span>`;
    }

    let listHtml = '';
    for (const b of beacons) {
      const done = quests.litBeacons.has(b.id);
      const isActive = activeTarget && activeTarget.name === b.name;
      const d = Math.round(dist2D(px, pz, b.x, b.z));
      listHtml += `<li class="${done ? 'done' : isActive ? 'active' : ''}"><span>${done ? '✓' : '◇'} ${b.shortName}</span><span>${done ? 'Restored' : `${d}m`}</span></li>`;
    }
    this.landmarkList.innerHTML = listHtml;

    // 3. Traversal status
    if (inRover) {
      this.modeBadge.textContent = 'DUNE ROVER';
      this.modeBadge.className = 'mode-rover';
      this.speedReadout.textContent = `${Math.round(Math.abs(rover.speed) * 2.6)} km/h`;
      this.boostFill.style.width = `${Math.round(rover.boost * 100)}%`;
    } else {
      this.modeBadge.textContent = 'ON FOOT';
      this.modeBadge.className = 'mode-foot';
      this.speedReadout.textContent = `${Math.round(player.speed * 1.8)} km/h`;
      this.boostFill.style.width = `${Math.round(player.stamina * 100)}%`;
    }

    // 4. Contextual action prompt
    const nearObj = quests.findNearbyInteractable(px, pz);
    const nearRover = !inRover && dist2D(player.x, player.z, rover.x, rover.z) < 7.5;
    if (nearObj) {
      this.promptKey.textContent = 'E';
      this.promptText.textContent = nearObj.label;
      this.actionPrompt.classList.remove('hidden');
    } else if (nearRover) {
      this.promptKey.textContent = 'F';
      this.promptText.textContent = 'Board Dune Rover';
      this.actionPrompt.classList.remove('hidden');
    } else {
      this.actionPrompt.classList.add('hidden');
    }
  }
}
