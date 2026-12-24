// Main game orchestration: WebGL loop, third-person camera, keyboard/mouse input, and shot presets.

import { clamp, dist2D, lerpAngle } from './engine/math.js';
import { MeshBuilder, Renderer } from './engine/renderer.js';
import { buildTerrainMesh, getTerrainHeight } from './world/terrain.js';
import { appendDynamicWorldMesh, buildStaticWorldProps } from './world/landmarks.js';
import { Player } from './entities/player.js';
import { Rover } from './entities/rover.js';
import { QuestSystem } from './systems/quests.js';
import { AudioSystem } from './systems/audio.js';
import { MapUI } from './ui/map.js';
import { HudUI } from './ui/hud.js';

const canvas = document.getElementById('viewport');
const renderer = new Renderer(canvas);
renderer.addStaticMesh(buildTerrainMesh());
renderer.addStaticMesh(buildStaticWorldProps());

const player = new Player(-2, 16);
const rover = new Rover(6.8, 17.2);
const quests = new QuestSystem();
const audio = new AudioSystem();
const hud = new HudUI();

let started = false;
let worldMapOpen = false;
let inRover = false;
let cameraYaw = Math.PI * 0.76;
let cameraPitch = 0.28;
let cameraDist = 15.5;
let simTime = 1.5;

const input = {
  keys: new Set(),
  dragging: false,
  lastX: 0,
  lastY: 0,
};

const mapUI = new MapUI(
  document.getElementById('minimap-canvas'),
  document.getElementById('worldmap-canvas'),
  (wx, wz) => {
    quests.customWaypoint = { x: wx, z: wz };
    hud.showToast('Custom route waypoint charted on map');
  }
);

function toggleWorldMap(force) {
  worldMapOpen = typeof force === 'boolean' ? force : !worldMapOpen;
  hud.worldmapOverlay.classList.toggle('hidden', !worldMapOpen);
  if (worldMapOpen) {
    hud.populateWorldMapList(quests, (lx, lz, name) => {
      quests.customWaypoint = { x: lx, z: lz };
      hud.showToast(`Route set to ${name}`);
      toggleWorldMap(false);
    });
  }
}

function toggleRoverMode() {
  if (inRover) {
    inRover = false;
    player.x = rover.x + Math.cos(rover.yaw) * 2.8;
    player.z = rover.z - Math.sin(rover.yaw) * 2.8;
    player.y = getTerrainHeight(player.x, player.z);
    player.yaw = rover.yaw;
    audio.playModeSwitch();
    hud.showToast('Exited Dune Rover — exploring on foot');
  } else if (dist2D(player.x, player.z, rover.x, rover.z) < 9.5) {
    inRover = true;
    cameraYaw = rover.yaw;
    audio.playModeSwitch();
    hud.showToast('Boarded Dune Rover — press Space to boost');
  } else {
    // Summon rover to nearby road/ground if far away
    rover.x = player.x + Math.cos(player.yaw) * 4.5;
    rover.z = player.z - Math.sin(player.yaw) * 4.5;
    rover.y = getTerrainHeight(rover.x, rover.z);
    rover.yaw = player.yaw;
    rover.speed = 0;
    audio.playModeSwitch();
    hud.showToast('Dune Rover summoned nearby — press F to board');
  }
}

function triggerInteract() {
  const px = inRover ? rover.x : player.x;
  const pz = inRover ? rover.z : player.z;
  const res = quests.interact(px, pz);
  if (!res) return;
  if (res.type === 'beacon') {
    audio.playBeaconChord();
    hud.showToast(`Solstice Beacon Restored: ${res.name}!`, 4.0);
    if (res.allDone && !quests.victoryShown) {
      quests.victoryShown = true;
      hud.victoryOverlay.classList.remove('hidden');
    }
  } else if (res.type === 'relic') {
    audio.playRelicChime();
    hud.showToast(`Discovered Sunstone Relic: ${res.name}`);
  }
}

// Keyboard & Mouse bindings
window.addEventListener('keydown', (e) => {
  input.keys.add(e.code);
  if (!started && (e.code === 'Enter' || e.code === 'Space')) {
    startExpedition();
    return;
  }
  if (!started) return;
  if (e.code === 'KeyM') toggleWorldMap();
  if (e.code === 'Escape' && worldMapOpen) toggleWorldMap(false);
  if (e.code === 'KeyF' && !worldMapOpen) toggleRoverMode();
  if (e.code === 'KeyE' && !worldMapOpen) triggerInteract();
});

window.addEventListener('keyup', (e) => input.keys.delete(e.code));

canvas.addEventListener('mousedown', (e) => {
  audio.unlock();
  input.dragging = true;
  input.lastX = e.clientX;
  input.lastY = e.clientY;
});

window.addEventListener('mouseup', () => { input.dragging = false; });

window.addEventListener('mousemove', (e) => {
  if (!input.dragging || worldMapOpen) return;
  const dx = e.clientX - input.lastX;
  const dy = e.clientY - input.lastY;
  input.lastX = e.clientX;
  input.lastY = e.clientY;
  cameraYaw -= dx * 0.0065;
  cameraPitch = clamp(cameraPitch + dy * 0.005, 0.08, 0.92);
});

canvas.addEventListener('wheel', (e) => {
  cameraDist = clamp(cameraDist + e.deltaY * 0.012, 9.0, 30.0);
}, { passive: true });

function startExpedition() {
  started = true;
  audio.unlock();
  hud.titleOverlay.classList.add('hidden');
  hud.showToast('Follow the amber road SW to Solaris Lighthouse, or press F to drive your Rover!', 4.5);
}

document.getElementById('start-btn').addEventListener('click', startExpedition);
document.getElementById('close-map-btn').addEventListener('click', () => toggleWorldMap(false));
document.getElementById('clear-waypoint-btn').addEventListener('click', () => {
  quests.customWaypoint = null;
  hud.showToast('Custom waypoint cleared');
});
document.getElementById('continue-btn').addEventListener('click', () => {
  hud.victoryOverlay.classList.add('hidden');
});

// Deterministic showcase viewpoints for unedited browser screenshots (?shot=...)
function applyShotPreset(shot) {
  if (!shot) return;
  started = true;
  hud.titleOverlay.classList.add('hidden');
  if (shot === 'cover') {
    // Wide-open amber road climbing toward Windspire Mill: Courier + Dune Rover + sunlit horizon
    inRover = false;
    player.x = -32; player.z = -1;
    player.y = getTerrainHeight(player.x, player.z);
    player.yaw = -2.32;
    rover.x = -26.2; rover.z = -3.8;
    rover.y = getTerrainHeight(rover.x, rover.z);
    rover.yaw = -2.26;
    cameraYaw = -2.30;
    cameraPitch = 0.22;
    cameraDist = 13.5;
    simTime = 3.2;
  } else if (shot === 'rover') {
    // Dune Rover boosting along the clear amber road approaching Sunken Aqueduct & turquoise gorge
    inRover = true;
    quests.litBeacons.add('lighthouse');
    quests.collectedRelics.add('r1');
    rover.x = 54; rover.z = 24;
    rover.y = getTerrainHeight(rover.x, rover.z);
    rover.yaw = 1.24;
    rover.speed = 31;
    rover.boosting = true;
    cameraYaw = 1.24;
    cameraPitch = 0.23;
    cameraDist = 14.5;
    simTime = 6.4;
  } else if (shot === 'landmark') {
    // Full silhouette of Solaris Lighthouse + ignited Solstice Beacon sky-beam + turquoise sea
    inRover = false;
    quests.litBeacons.add('lighthouse');
    quests.litBeacons.add('aqueduct');
    quests.collectedRelics.add('r1');
    quests.collectedRelics.add('r5');
    player.x = -62; player.z = 74;
    player.y = getTerrainHeight(player.x, player.z);
    player.yaw = -0.68;
    rover.x = -55; rover.z = 70;
    rover.y = getTerrainHeight(rover.x, rover.z);
    rover.yaw = -0.82;
    cameraYaw = -0.72;
    cameraPitch = 0.14;
    cameraDist = 14.5;
    simTime = 9.1;
  } else if (shot === 'map') {
    inRover = true;
    quests.litBeacons.add('lighthouse');
    quests.collectedRelics.add('r1');
    rover.x = 24; rover.z = -38;
    rover.y = getTerrainHeight(rover.x, rover.z);
    rover.yaw = 0.22;
    quests.customWaypoint = { x: 36, z: -124 };
    cameraYaw = 0.22;
    toggleWorldMap(true);
  }
}

const shotParam = new URLSearchParams(window.location.search).get('shot');
applyShotPreset(shotParam);

let lastTs = performance.now();

function frame(now) {
  const dt = Math.min(0.05, (now - lastTs) / 1000);
  lastTs = now;

  if (!shotParam) {
    simTime += dt;
  }

  if (started && !worldMapOpen && !shotParam) {
    if (input.keys.has('KeyQ')) cameraYaw += 1.6 * dt;
    if (inRover) {
      rover.update(dt, input, true);
      player.x = rover.x;
      player.z = rover.z;
      player.y = rover.y;
      if (!input.dragging && Math.abs(rover.speed) > 1.2) {
        cameraYaw = lerpAngle(cameraYaw, rover.yaw, Math.min(1, dt * 2.6));
      }
    } else {
      player.update(dt, input, cameraYaw);
      rover.update(dt, input, false);
    }
    audio.update(dt, inRover, inRover ? rover.speed : player.speed);
  }

  const focusX = inRover ? rover.x : player.x;
  const focusY = (inRover ? rover.y : player.y) + (inRover ? 2.4 : 2.3);
  const focusZ = inRover ? rover.z : player.z;

  const camHoriz = Math.cos(cameraPitch) * cameraDist;
  const camX = focusX - Math.sin(cameraYaw) * camHoriz;
  const camZ = focusZ - Math.cos(cameraYaw) * camHoriz;
  const camGround = getTerrainHeight(camX, camZ) + 1.6;
  const camY = Math.max(camGround, focusY + Math.sin(cameraPitch) * cameraDist);

  // Build dynamic 3D mesh (player, rover, landmarks animations, beacon beams, relics)
  const dyn = new MeshBuilder();
  appendDynamicWorldMesh(dyn, simTime, quests);
  rover.appendMesh(dyn, inRover, simTime);
  if (!inRover) {
    player.appendMesh(dyn, simTime);
  }

  renderer.render(
    [camX, camY, camZ],
    [focusX + Math.sin(cameraYaw) * 6, focusY + 1.4, focusZ + Math.cos(cameraYaw) * 6],
    dyn.toFloat32Array(),
    simTime
  );

  const activeTarget = quests.getActiveTarget(focusX, focusZ);
  const uiState = {
    px: focusX,
    pz: focusZ,
    heading: inRover ? rover.yaw : player.yaw,
    cameraYaw,
    inRover,
    player,
    rover,
    quests,
    activeTarget,
  };

  hud.update(dt, uiState);
  mapUI.render(uiState, worldMapOpen);

  if (!shotParam) {
    requestAnimationFrame(frame);
  }
}

requestAnimationFrame(frame);
