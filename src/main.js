// Start: Renderer (WebGPU, sonst WebGL 2), Texturen, Vorlagen, Welt, Karte, Wasser, Himmel, Gras, dann Hauptschleife.
import './style.css';
import { $, store } from './core/util.js';
import { SAVE, BEST, AUTO } from './config.js';
import { initRenderer, setupPost, resize, renderer, isWebGPU, scene, camera, pipeline } from './render/renderer.js';
import { buildTextures, loadPhotos } from './render/textures.js';
import { RAYS } from './render/godrays.js';
import { buildTextures } from './render/textures.js';
import { initMaterials } from './render/materials.js';
import { buildTemplates, TPL } from './render/templates.js';
import { indexEntities, updChunks, buildChunk, chunkOf, chunks, rebuildAll, buildFar } from './render/chunks.js';
import { buildWater } from './render/water.js';
import { buildSky, sky, updEnv } from './render/sky.js';
import { buildGrass } from './render/grass.js';
import { buildRain } from './render/rain.js';
import { H } from './world/terrain.js';
import { generate, E, SPAWN } from './world/generate.js';
import { ET } from './world/types.js';
import { S, G, ENV, explored, give } from './game/state.js';
import { structs, makeStruct } from './game/structures.js';
import { piles, addPile } from './game/drops.js';
import { structActs } from './game/actions.js';
import { initPlayer, makeCrabs, player } from './game/player.js';
import { initFauna, animals } from './game/fauna.js';
import { initShip } from './game/rescue.js';
import { simulate, fmtDur } from './game/simulate.js';
import { newGame, saveGame, loadGame } from './game/save.js';
import { camT } from './input/camera.js';
import { pick } from './input/controls.js';
import { openObj } from './ui/sheets.js';
import { renderMapBase, openMap } from './ui/map.js';
import './ui/pause.js';
import { frame, setOnLightning } from './loop.js';
import { thunder } from './render/audio.js';
import { initStick } from './ui/stick.js';

const tick = () => new Promise(r => requestAnimationFrame(() => setTimeout(r, 0)));

(async () => {
  const L = $('#load');
  try { await initRenderer($('#c')) } catch (e) {
    L.textContent = 'Die 3D-Grafik ließ sich nicht starten. Dieser Browser unterstützt weder WebGPU noch WebGL 2. Bitte einen aktuellen Browser verwenden.';
    throw e;
  }
  $('#gpu').textContent = $('#gpu').dataset.base = 'Grafikschnittstelle: ' + (isWebGPU ? 'WebGPU' : 'WebGL 2 (WebGPU hier nicht verfügbar)');
  L.textContent = 'Texturen werden gemalt …'; await loadPhotos(); buildTextures(); initMaterials(); initPlayer();
  L.textContent = 'Pflanzen wachsen …'; await tick(); buildTemplates();
  L.textContent = 'Der Dschungel wächst …'; await tick(); generate(); indexEntities(); makeCrabs(); initFauna(); initShip();
  L.textContent = 'Die Karte wird gezeichnet …'; await tick(); renderMapBase();
  L.textContent = 'Meer und Himmel …'; await tick(); buildFar(); buildWater(); buildSky(); buildGrass(); buildRain(); setupPost(); resize();
  addEventListener('resize', resize);
  L.textContent = 'Fast da …'; await tick();
  player.position.set(SPAWN.x, H(SPAWN.x, SPAWN.z), SPAWN.z); player.rotation.y = Math.atan2(-SPAWN.x, -SPAWN.z); G.yaw = Math.atan2(SPAWN.x, SPAWN.z); camT.copy(player.position);
  updChunks(SPAWN.x, SPAWN.z, 999);
  { const ang = (9 - 6) / 12 * Math.PI; sky.sunPosition.value.set(Math.cos(ang) * .82, Math.sin(ang), .42).normalize(); updEnv(performance.now(), ang, true) }
  // Shader vorab übersetzen, sonst stockt das erste Bild (auf dem Handy spürbar).
  L.textContent = 'Shader werden übersetzt …'; await tick(); await renderer.compileAsync(scene, camera);
  L.remove();
  const hs = !!store.get(SAVE), best = +store.get(BEST) || 0;
  $('#go-load').hidden = !hs; $('#best').textContent = best ? 'Bester Lauf: ' + fmtDur(best) : '';
  setOnLightning(thunder); initStick();
  renderer.setAnimationLoop(frame);
  if (store.get(AUTO) && hs) { store.del(AUTO); loadGame() } else { store.del(AUTO); $('#intro').hidden = false }
  // Debug-Zugriff für Tests (tools/shot.mjs) und die Konsole.
  window.__g = {
    TPL, snap: () => camT.copy(player.position), updChunks, buildChunk, chunkOf, ENV, explore: () => explored.fill(1), camera, E, ET, rebuildAll, openMap,
    setView: (y, p, z) => { G.yaw = y; G.pitch = p; G.zoom = z }, structs, chunks, player, makeStruct, openObj, simulate, give, newGame, saveGame, loadGame, SPAWN, H,
    get S() { return S }, get act() { return G.act }, G, pick, renderer, scene, get composer() { return pipeline }, backend: isWebGPU ? 'WebGPU' : 'WebGL2', RAYS, animals, piles, addPile, structActs
  };
})();
