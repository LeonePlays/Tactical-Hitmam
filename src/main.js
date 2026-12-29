// SOMBRA FREELANCE — ponto de entrada: renderer, telas, save, áudio e loop principal.
import './styles.css';
import * as THREE from 'three';
import { Safehouse } from './game/safehouse.js';
import { MissionSession } from './game/mission.js';
import { MissionControls } from './game/controls.js';
import { GameAudio } from './game/audio.js';
import { SINDICATOS, generateMission, syndicateById, isUnlocked } from './data/missions.js';
import {
  UPGRADES, loadSave, writeSave, resetSave, buyUpgrade, applyMissionResult, registerFail,
  prestigeInfo, formatTime, formatCredits, formatNumber,
} from './game/save.js';
import { icon } from './ui/icons.js';
import * as UI from './ui/screens.js';
import * as Panels from './ui/panels.js';

const canvas = document.getElementById('scene');
const ui = document.getElementById('ui');
const modalRoot = document.getElementById('modal-root');

let renderer = null;
try {
  renderer = new THREE.WebGLRenderer({
    canvas,
    antialias: (window.devicePixelRatio || 1) < 2,
    powerPreference: 'high-performance',
  });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.75));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.setClearColor('#050a12', 1);
} catch (err) {
  console.error('[SOMBRA] WebGL indisponível', err);
  document.getElementById('app').innerHTML = `
    <div class="fatal-screen">
      <span class="eyebrow">SOMBRA FREELANCE</span>
      <h1>WebGL indisponível</h1>
      <p>Este navegador não conseguiu iniciar o renderizador 3D. Ative a aceleração de hardware ou abra em um navegador atualizado (Chrome, Safari, Firefox ou Edge).</p>
    </div>`;
  throw err;
}

const load = loadSave();
const state = {
  save: load,
  audio: new GameAudio(load.sound),
  view: 'boot',
  safeScene: null,
  safehouse: null,
  session: null,
  controls: null,
  selected: 'coral',
  panel: null,
  panelData: {},
  confirmReset: false,
  outcome: null,
  resultMeta: null,
  hudEls: null,
  lastCtxKey: '',
  hubPan: { x: 0, y: 0, tx: 0, ty: 0 },
  hubDrag: null,
  lastTime: performance.now(),
  aspect: window.innerWidth / Math.max(1, window.innerHeight),
};

// Sindicato inicial: primeiro disponível ainda não concluído.
{
  const pick = SINDICATOS.find((s) => isUnlocked(state.save, s.id) && (state.save.completed[s.id] || 0) === 0)
    || SINDICATOS.find((s) => isUnlocked(state.save, s.id))
    || SINDICATOS[0];
  state.selected = pick.id;
}

function resize() {
  const w = window.innerWidth;
  const h = window.innerHeight;
  state.aspect = w / Math.max(1, h);
  renderer.setSize(w, h, false);
  if (state.session) state.session.setViewport(w, h, state.aspect);
  if (state.safehouse) state.safehouse.applyView(state.safehouse.view, state.aspect, false);
}
window.addEventListener('resize', resize);
window.addEventListener('orientationchange', () => window.setTimeout(resize, 120));

function ensureSafehouse() {
  if (state.safehouse) return;
  const scene = new THREE.Scene();
  state.safeScene = scene;
  state.safehouse = new Safehouse(scene);
}

function resetHubPan() {
  state.hubPan.x = 0; state.hubPan.y = 0; state.hubPan.tx = 0; state.hubPan.ty = 0;
}

function clearModal() {
  state.panel = null;
  state.panelData = {};
  state.confirmReset = false;
  modalRoot.innerHTML = '';
}

function teardownMission() {
  if (state.controls) {
    state.controls.dispose();
    state.controls = null;
  }
  if (state.session) {
    state.session.dispose();
    state.session = null;
  }
  state.hudEls = null;
  state.lastCtxKey = '';
}

// ------------------------------------------------------------------ RENDER DE TELAS
function showMenu() {
  teardownMission();
  clearModal();
  ensureSafehouse();
  state.view = 'menu';
  state.safehouse.applyView('menu', state.aspect, false);
  ui.innerHTML = UI.menuScreen(state.save);
  state.audio.setAmbient('hub');
  resetHubPan();
}

function showHub() {
  teardownMission();
  clearModal();
  ensureSafehouse();
  state.view = 'hub';
  if (!isUnlocked(state.save, state.selected)) {
    state.selected = (SINDICATOS.find((s) => isUnlocked(state.save, s.id)) || SINDICATOS[0]).id;
  }
  state.safehouse.applyView('hub', state.aspect, false);
  ui.innerHTML = UI.hubScreen(state.save);
  state.audio.setAmbient('hub');
  resetHubPan();
}

function refreshHub() {
  if (state.view === 'hub' && !state.panel) {
    ui.innerHTML = UI.hubScreen(state.save);
  }
}

function renderPanel() {
  if (!state.panel) {
    modalRoot.innerHTML = '';
    return;
  }
  modalRoot.innerHTML = Panels.panelModal(state.panel, {
    save: state.save,
    selected: state.selected,
    panelData: state.panelData,
    confirmReset: state.confirmReset,
    mission: state.session?.mission,
  });
  const sheet = modalRoot.querySelector('.sheet');
  if (sheet && state.panel !== 'pause') sheet.scrollTop = 0;
}

function openPanel(name, data = {}) {
  state.panel = name;
  state.panelData = data;
  state.confirmReset = false;
  if (name === 'contracts' && data.select) state.selected = data.select;
  if (state.session && !state.session.finished && state.controls) state.controls.setEnabled(false);
  renderPanel();
}

function closePanel() {
  if (state.panel === 'help' && state.panelData.fromPause) {
    state.panel = 'pause';
    state.panelData = {};
    renderPanel();
    return;
  }
  const wasPause = state.panel === 'pause';
  clearModal();
  if (state.view === 'mission' && state.session && !state.session.finished && state.controls) {
    state.controls.setEnabled(true);
  } else if (state.view === 'hub' && !wasPause) {
    refreshHub();
  }
}

function refreshSoundUi() {
  document.querySelectorAll('[data-sound-icon]').forEach((el) => {
    el.innerHTML = icon(state.save.sound ? 'volumeOn' : 'volumeOff');
  });
  document.querySelectorAll('[data-sound-label]').forEach((el) => {
    el.textContent = state.save.sound ? 'Som ligado' : 'Som desligado';
  });
}

function toggleSound() {
  state.save.sound = !state.save.sound;
  writeSave(state.save);
  state.audio.setEnabled(state.save.sound);
  state.audio.unlock();
  if (state.save.sound) state.audio.ui();
  refreshSoundUi();
}

// ------------------------------------------------------------------ TOASTS
function pushToast({ text, tone = 'info', duration = 2400 }) {
  const stack = document.getElementById('toast-stack');
  if (!stack) return;
  while (stack.children.length >= 3) stack.firstElementChild.remove();
  const el = document.createElement('div');
  el.className = `toast toast-${tone}`;
  el.appendChild(document.createElement('i'));
  const span = document.createElement('span');
  span.textContent = text;
  el.appendChild(span);
  stack.appendChild(el);
  requestAnimationFrame(() => el.classList.add('show'));
  window.setTimeout(() => {
    el.classList.remove('show');
    window.setTimeout(() => el.remove(), 280);
  }, duration);
}

// ------------------------------------------------------------------ MISSÃO
function launchMission(id = state.selected) {
  const sid = syndicateById(id).id;
  if (!isUnlocked(state.save, sid)) {
    state.audio.deny();
    return;
  }
  const runIndex = state.save.completed[sid] || 0;
  const mission = generateMission(sid, runIndex);
  state.selected = sid;
  state.audio.unlock();
  state.audio.click();
  clearModal();
  teardownMission();
  if (state.safehouse) {
    state.safehouse.dispose();
    state.safehouse = null;
    state.safeScene = null;
  }
  state.view = 'loading';
  state.panel = null;
  ui.innerHTML = UI.loadingScreen(mission);
  state.audio.setAmbient(null);
  requestAnimationFrame(() => requestAnimationFrame(() => beginMission(mission)));
}

function beginMission(mission) {
  if (state.view !== 'loading') return;
  ui.innerHTML = UI.missionScreen(mission);
  const root = document.getElementById('mission-screen');
  state.hudEls = null;
  state.lastCtxKey = '';
  const controls = new MissionControls({
    root,
    onAction: (action) => {
      if (state.view === 'mission' && !state.panel) state.session?.handleAction(action);
    },
    onCamera: (dx, dy) => {
      if (state.view === 'mission' && !state.panel) state.session?.rotateCamera(dx, dy);
    },
  });
  state.controls = controls;
  const session = new MissionSession({
    mission,
    save: state.save,
    audio: state.audio,
    controls,
    aspect: state.aspect,
    onToast: (payload) => pushToast(payload),
    onFinish: (outcome) => handleMissionFinish(outcome),
  });
  state.session = session;
  session.setViewport(window.innerWidth, window.innerHeight, state.aspect);
  state.view = 'mission';
  state.outcome = null;
  state.resultMeta = null;
  controls.setEnabled(true);
  state.audio.setAmbient('mission');
  state.audio.unlock();
  updateMissionHud(true);
}

function handleMissionFinish(outcome) {
  if (!outcome || state.view !== 'mission') return;
  if (!outcome.mission) outcome.mission = state.session.mission;
  const rankBefore = prestigeInfo(state.save.prestige);
  let unlocked = null;
  if (outcome.success) {
    const res = applyMissionResult(state.save, outcome.mission, outcome);
    unlocked = res.unlocked;
  } else {
    registerFail(state.save);
  }
  const rankAfter = prestigeInfo(state.save.prestige);
  state.outcome = outcome;
  state.resultMeta = { unlocked, rankBefore, rankAfter };
  state.view = 'result';
  if (state.controls) state.controls.setEnabled(false);
  state.audio.setAmbient(null);
  if (outcome.success && unlocked) state.selected = unlocked.id;
  modalRoot.innerHTML = Panels.resultModal(outcome, state.resultMeta, state.save);
}

function pauseMission() {
  if (state.view !== 'mission' || !state.session || state.session.finished) return;
  state.audio.ui();
  state.panel = 'pause';
  state.panelData = {};
  if (state.controls) state.controls.setEnabled(false);
  renderPanel();
}

function tryBuy(id) {
  const up = UPGRADES.find((u) => u.id === id);
  if (!up) return;
  if (state.save.upgrades[id]) {
    state.audio.deny();
    return;
  }
  if (state.save.credits < up.custo) {
    state.audio.deny();
    state.panelData = { notice: `Saldo insuficiente: faltam ${formatCredits(up.custo - state.save.credits)} para ${up.nome}.`, noticeTone: 'warn' };
    renderPanel();
    return;
  }
  if (buyUpgrade(state.save, id)) {
    state.audio.buy();
    state.panelData = { notice: `${up.nome} instalado. ${up.efeito}.`, noticeTone: 'good' };
    renderPanel();
  }
}

// ------------------------------------------------------------------ AÇÕES (delegação)
document.getElementById('app').addEventListener('click', (e) => {
  const el = e.target.closest('[data-act]');
  if (!el) return;
  const act = el.dataset.act;
  if (act === 'close-modal') {
    if (el.classList.contains('modal-backdrop') && e.target !== el) return;
    state.audio.unlock();
    if (!(state.panel === 'help' && state.panelData.fromPause)) state.audio.back();
    closePanel();
    return;
  }
  state.audio.unlock();
  switch (act) {
    case 'start':
      state.audio.click();
      showHub();
      break;
    case 'menu':
      state.audio.back();
      showMenu();
      break;
    case 'open':
      state.audio.ui();
      openPanel(el.dataset.panel, { fromPause: el.dataset.fromPause === '1' });
      break;
    case 'select-syndicate':
      state.audio.ui();
      state.selected = el.dataset.id;
      renderPanel();
      break;
    case 'go-contracts':
      state.audio.ui();
      state.selected = el.dataset.id;
      state.panel = 'contracts';
      state.panelData = {};
      renderPanel();
      break;
    case 'launch':
      launchMission(el.dataset.id || state.selected);
      break;
    case 'buy':
      tryBuy(el.dataset.upgrade);
      break;
    case 'sound':
      toggleSound();
      break;
    case 'reset-save':
      state.audio.ui();
      state.confirmReset = true;
      renderPanel();
      break;
    case 'reset-cancel':
      state.audio.back();
      state.confirmReset = false;
      renderPanel();
      break;
    case 'reset-confirm': {
      const keepSound = state.save.sound;
      state.save = resetSave(state.save);
      state.save.sound = keepSound;
      writeSave(state.save);
      state.audio.setEnabled(keepSound);
      state.selected = SINDICATOS[0].id;
      clearModal();
      state.audio.back();
      showHub();
      break;
    }
    case 'pause':
      pauseMission();
      break;
    case 'resume':
      state.audio.ui();
      closePanel();
      break;
    case 'retry-mission':
      launchMission(state.session?.mission?.sindicatoId || state.selected);
      break;
    case 'abandon':
      state.audio.back();
      showHub();
      break;
    case 'result-retry':
      launchMission(state.outcome?.mission?.sindicatoId || state.selected);
      break;
    case 'hub-after':
      state.audio.click();
      showHub();
      break;
    case 'next-contract':
      launchMission(el.dataset.id);
      break;
    default:
      break;
  }
});

// ------------------------------------------------------------------ ESC: pausar / fechar painel
window.addEventListener('keydown', (e) => {
  if (e.code !== 'Escape' && e.key !== 'Escape') return;
  if (state.view === 'mission' && state.session) {
    if (state.panel === 'pause') { state.audio.ui(); closePanel(); }
    else if (state.panel === 'help') { state.audio.back(); closePanel(); }
    else if (!state.panel && !state.session.finished) pauseMission();
  } else if (state.panel) {
    state.audio.back();
    closePanel();
  }
});

// ------------------------------------------------------------------ HUB: arrastar para olhar
ui.addEventListener('pointerdown', (e) => {
  if (state.view !== 'hub' || state.panel) return;
  if (e.target.closest('button')) return;
  state.hubDrag = {
    id: e.pointerId, x: e.clientX, y: e.clientY, px: state.hubPan.tx, py: state.hubPan.ty,
  };
});
window.addEventListener('pointermove', (e) => {
  const d = state.hubDrag;
  if (!d || e.pointerId !== d.id) return;
  const dx = e.clientX - d.x;
  const dy = e.clientY - d.y;
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  state.hubPan.tx = clamp(d.px - (dx / window.innerWidth) * 1.8, -1, 1);
  state.hubPan.ty = clamp(d.py + (dy / window.innerHeight) * 1.0, -0.5, 0.5);
});
const endHubDrag = (e) => {
  if (state.hubDrag && e.pointerId === state.hubDrag.id) state.hubDrag = null;
};
window.addEventListener('pointerup', endHubDrag);
window.addEventListener('pointercancel', endHubDrag);

// ------------------------------------------------------------------ HOTSPOTS 3D DO HUB
const _anchorVec = new THREE.Vector3();
function updateHotspots() {
  const layer = document.getElementById('hotspot-layer');
  const house = state.safehouse;
  if (!layer || !house) return;
  const w = window.innerWidth;
  const h = window.innerHeight;
  const portrait = state.aspect < 0.85;
  const compact = w < 620;
  const minY = compact ? 112 : 96;
  const maxY = h - (compact ? 176 : 168);
  layer.querySelectorAll('.hotspot').forEach((btn) => {
    const pt = house.anchors?.[btn.dataset.anchor];
    if (!pt) return;
    _anchorVec.set(pt[0], pt[1], pt[2]).project(house.camera);
    let x = (_anchorVec.x * 0.5 + 0.5) * w;
    let y = (-_anchorVec.y * 0.5 + 0.5) * h;
    const visible = _anchorVec.z < 1 && _anchorVec.z > -1;
    const side = x < w * 0.5 ? -1 : 1;
    const maxX = w - (compact ? 58 : 86);
    const minX = compact ? 58 : 86;
    x = Math.max(minX, Math.min(maxX, x + (portrait ? side * (compact ? 22 : 36) : 0)));
    // evita colidir com o título do hub no topo
    y = Math.max(minY, Math.min(maxY, y));
    btn.style.left = `${x.toFixed(1)}px`;
    btn.style.top = `${y.toFixed(1)}px`;
    btn.style.visibility = visible ? 'visible' : 'hidden';
  });
}

// ------------------------------------------------------------------ HUD DA MISSÃO
const setText = (el, value) => { if (el && el.textContent !== value) el.textContent = value; };
const SUSP_LABEL = { calm: 'CALMO', suspicious: 'ATENTO', alert: 'ALERTA' };

function updateMissionHud(force = false) {
  const s = state.session;
  if (!s || state.view !== 'mission') return;
  let h = state.hudEls;
  const root = document.getElementById('mission-screen');
  if (!h || h.root !== root || !root?.isConnected) {
    if (!root) return;
    h = state.hudEls = {
      root,
      timer: root.querySelector('#hud-timer'),
      timerBox: root.querySelector('#hud-timer-box'),
      susp: root.querySelector('#hud-suspicion'),
      suspLabel: root.querySelector('#hud-susp-label'),
      suspFill: root.querySelector('#hud-susp-fill'),
      objTarget: root.querySelector('#obj-target'),
      objData: root.querySelector('#obj-data'),
      objExit: root.querySelector('#obj-exit'),
      disguiseName: root.querySelector('#hud-disguise-name'),
      disguiseBtn: root.querySelector('[data-action="disguise"]'),
      lureCount: root.querySelector('#hud-lure-count'),
      lureBadge: root.querySelector('#lure-badge'),
      lureBtn: root.querySelector('[data-action="lure"]'),
      interactBtn: root.querySelector('[data-action="interact"]'),
      interactLabel: root.querySelector('#interact-label'),
      interactIc: root.querySelector('#interact-ic'),
      crouchBtn: root.querySelector('[data-action="crouch"]'),
      last: {},
    };
  }
  const d = s.getHud();
  const last = h.last;
  const keys = {};

  keys.time = formatTime(d.timeLeft);
  if (force || keys.time !== last.time) {
    setText(h.timer, keys.time);
    h.timerBox?.classList.toggle('low', d.timeLeft <= 30);
  }
  const suspPct = Math.round(Math.max(0, Math.min(1, d.suspicion)) * 100);
  keys.susp = `${suspPct}|${d.level}`;
  if (force || keys.susp !== last.susp) {
    h.suspFill.style.width = `${Math.max(2, suspPct)}%`;
    h.susp.dataset.level = d.level;
    setText(h.suspLabel, SUSP_LABEL[d.level] || 'CALMO');
  }
  keys.disguise = d.disguiseName;
  if (force || keys.disguise !== last.disguise) {
    setText(h.disguiseName, d.disguiseName);
    h.disguiseBtn?.classList.toggle('no-alt', d.owned.length <= 1);
  }
  keys.lures = `${d.lures}|${d.maxLures}`;
  if (force || keys.lures !== last.lures) {
    setText(h.lureCount, String(d.lures));
    setText(h.lureBadge, String(d.lures));
    h.lureBadge?.classList.toggle('empty', d.lures <= 0);
    h.lureBtn?.classList.toggle('is-empty', d.lures <= 0);
  }
  keys.obj = `${d.targetDown ? 1 : 0}|${d.loot ? 1 : 0}|${d.context?.type === 'exit' ? 1 : 0}`;
  if (force || keys.obj !== last.obj) {
    if (h.objTarget) {
      h.objTarget.classList.toggle('done', d.targetDown);
      h.objTarget.classList.toggle('active', !d.targetDown);
    }
    if (h.objData) {
      h.objData.classList.toggle('done', d.loot);
      h.objData.classList.toggle('optional', !d.loot);
    }
    if (h.objExit) {
      h.objExit.classList.toggle('locked', !d.targetDown);
      h.objExit.classList.toggle('active', d.targetDown && d.context?.type !== 'exit');
      h.objExit.classList.toggle('ready', d.targetDown && d.context?.type === 'exit');
      h.objExit.classList.toggle('done', Boolean(d.targetDown && s.finished && s.success));
    }
  }
  const ctx = d.context;
  const iconFor = { exit: 'exit', loot: 'briefcase', supply: 'lure', station: 'hanger' };
  keys.ctx = ctx ? `${ctx.type}|${ctx.label}|${ctx.locked ? 1 : 0}` : 'none';
  if (force || keys.ctx !== last.ctx) {
    setText(h.interactLabel, ctx ? (ctx.btnLabel || ctx.label) : 'Interagir');
    if (h.interactIc) h.interactIc.innerHTML = icon(ctx ? (iconFor[ctx.type] || 'hand') : 'hand');
    h.interactBtn?.classList.toggle('ready', Boolean(ctx));
    h.interactBtn?.classList.toggle('locked', Boolean(ctx?.locked));
  }
  keys.crouch = d.crouched ? 1 : 0;
  if (force || keys.crouch !== last.crouch) {
    h.crouchBtn?.classList.toggle('active', d.crouched);
  }
  h.last = keys;
}

// ------------------------------------------------------------------ LOOP PRINCIPAL
function frame(now) {
  requestAnimationFrame(frame);
  const rawDt = (now - state.lastTime) / 1000;
  state.lastTime = now;
  const dt = Math.min(0.05, Math.max(0.0005, Number.isFinite(rawDt) ? rawDt : 0.016));

  if (state.view === 'menu' || state.view === 'hub') {
    if (state.safehouse && state.safeScene) {
      const k = 1 - Math.exp(-7 * dt);
      state.hubPan.x += (state.hubPan.tx - state.hubPan.x) * k;
      state.hubPan.y += (state.hubPan.ty - state.hubPan.y) * k;
      state.safehouse.update(dt, null, state.hubPan);
      renderer.render(state.safeScene, state.safehouse.camera);
      if (state.view === 'hub') updateHotspots();
    }
    return;
  }

  if (state.session) {
    const s = state.session;
    const paused = state.panel === 'pause' || (state.panel === 'help' && state.panelData.fromPause);
    if (!paused && !s.finished) {
      s.update(dt);
      if (state.view === 'mission') updateMissionHud(false);
    }
    renderer.render(s.scene, s.camera);
    return;
  }

  renderer.clear();
}

document.addEventListener('visibilitychange', () => {
  state.lastTime = performance.now();
});
window.addEventListener('blur', () => {
  if (state.view === 'mission' && state.session && !state.session.finished && !state.panel) pauseMission();
});

// ------------------------------------------------------------------ BOOT
showMenu();
resize();
requestAnimationFrame((now) => {
  state.lastTime = now;
  frame(now);
});

// Gancho de desenvolvimento para QA automatizado (não aparece na interface).
if (import.meta.env.DEV) {
  window.__SOMBRA__ = {
    state,
    launchMission,
    handleMissionFinish,
    updateMissionHud,
  };
}
