// Sessão de missão 3D: jogador, câmera, NPCs, suspeita, disfarces, iscas, objetivos e extração.
import * as THREE from 'three';
import { buildWorld, cellToWorld } from './world.js';
import { CELLS, ROLE_META, TRUST_RULES, DISFARCES, mulberry32 } from '../data/missions.js';
import {
  createCharacter, updateRig, applyOutfit, disposeRig, PLAYER_OUTFITS,
} from './character.js';
import { makePillSprite, pillTexture, suspicionIconTexture } from './markers.js';

const DEG = Math.PI / 180;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const TAU = Math.PI * 2;

function angleDelta(a, b) {
  let d = (b - a) % TAU;
  if (d > Math.PI) d -= TAU;
  if (d < -Math.PI) d += TAU;
  return d;
}

function turnToward(cur, target, maxStep) {
  const d = angleDelta(cur, target);
  if (Math.abs(d) <= maxStep) return target;
  return cur + Math.sign(d) * maxStep;
}

function sectorGeometry(radius, fov) {
  const seg = 22;
  const half = fov / 2;
  const pos = [0, 0, 0];
  const idx = [];
  for (let i = 0; i <= seg; i++) {
    const a = -half + (fov * i) / seg;
    pos.push(Math.sin(a) * radius, 0, Math.cos(a) * radius);
  }
  for (let i = 1; i <= seg; i++) idx.push(0, i, i + 1);
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(idx);
  return g;
}

const OUT_W = 1.55;

export class MissionSession {
  constructor({ mission, save, audio, controls, aspect = 1, onToast, onFinish }) {
    this.mission = mission;
    this.save = save;
    this.audio = audio;
    this.controls = controls;
    this.onToast = onToast || (() => {});
    this.onFinish = onFinish || (() => {});
    this.upgrades = save.upgrades || {};

    this.maxLures = this.upgrades.bolsa ? 3 : 2;
    this.attackRange = this.upgrades.estilete ? 2.7 : 2.35;
    this.rateMult = this.upgrades.forro ? 0.85 : 1;

    this.owned = new Set(['civil']);
    if (this.upgrades.reserva) this.owned.add('funcionario');
    this.disguise = this.upgrades.reserva ? 'funcionario' : 'civil';

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color('#050a12');
    this.scene.fog = new THREE.Fog('#050a12', 25, 55);
    this.camera = new THREE.PerspectiveCamera(56, aspect, 0.1, 90);

    this.world = buildWorld(mission, this.scene);

    this.time = 0;
    this.elapsed = 0;
    this.timeLeft = mission.tempoLimite;
    this.finished = false;
    this.success = false;
    this.failReason = '';
    this.notified = false;
    this.yaw = 1.0; // câmera em três quartos, dentro da sala, sem paredes em primeiro plano
    this.pitch = 0.66;
    this.camInit = false;
    this.camPos = new THREE.Vector3();
    this.camLook = new THREE.Vector3();
    this.currentMaxSuspicion = 0;
    this.stats = { maxSuspicion: 0, witnesses: 0 };
    this.context = null;
    this.lureState = null;
    this.toastCooldown = {};

    // ------------------------------------------------------------- jogador
    const sp = cellToWorld(CELLS.spawn[0], CELLS.spawn[1]);
    const rig = createCharacter({ role: 'player', disguise: this.disguise, seed: 7 });
    const startFacing = Math.PI + this.yaw;
    rig.outer.position.set(sp.x, 0, sp.z);
    rig.outer.rotation.y = startFacing;
    this.scene.add(rig.outer);
    applyOutfit(rig, PLAYER_OUTFITS[this.disguise]);
    this.player = {
      x: sp.x, z: sp.z, facing: startFacing, crouched: false, moving: false, running: false,
      attackTime: -1, attackCooldown: 0, attackHit: false, stepTimer: 0,
      switchCooldown: 0, lures: this.maxLures, targetDown: false, loot: false, rig,
    };

    // ------------------------------------------------------------- NPCs
    this.npcs = this.world.npcSpecs.map((spec, i) => this.createNpc(spec, i));

    // ------------------------------------------------------------- marcadores do mundo
    this.extraSprites = [];
    this.extraGeos = [];
    this.addLootMarkers();

    // ------------------------------------------------------------- isca
    this.buildLureMesh();

    this.setViewport(window.innerWidth, window.innerHeight, aspect);
    this.updateCamera(0.016, true);
  }

  createNpc(spec, i) {
    const mission = this.mission;
    const rng = mulberry32((mission.seed ^ Math.imul(i + 3, 0x45d9f3b)) >>> 0);
    const rig = createCharacter({
      role: spec.role, seed: mission.seed + i * 131 + 1, variant: spec.variant ?? 0,
      syndicateId: mission.sindicatoId,
    });
    const wps = spec.waypoints.map(([c, r]) => ({ c, r, ...cellToWorld(c, r) }));
    const start = wps[0];
    const roleMeta = ROLE_META[spec.role];
    const npc = {
      id: spec.id, role: spec.role, nome: spec.nome, cargo: spec.cargo || '',
      rig, wps, wpIndex: 0, x: start.x, z: start.z, facing: 0, baseFacing: 0,
      suspicion: 0, state: 'calm', down: false, seen: false, bodySeen: false,
      lastKnown: null, path: null, pathIndex: 0, navMode: 'route', waitTimer: 0.6 + rng() * 1.4,
      arrived: false, investTimer: 0, investFacing: 0, repathTimer: 0,
      stationary: Boolean(spec.stationary), scanPhase: rng() * TAU, rng,
      movingNow: false, lastNotice: -99, lastShout: -99,
    };
    if (wps.length > 1) {
      npc.facing = Math.atan2(wps[1].x - start.x, wps[1].z - start.z);
      npc.baseFacing = npc.facing;
    }
    rig.outer.position.set(npc.x, 0, npc.z);
    rig.outer.rotation.y = npc.facing;

    const coneGeo = sectorGeometry(roleMeta.visao, roleMeta.fov * DEG);
    const coneMat = new THREE.MeshBasicMaterial({
      color: '#4fd8c4', transparent: true, opacity: 0.065, depthWrite: false,
      side: THREE.DoubleSide, toneMapped: false,
    });
    const cone = new THREE.Mesh(coneGeo, coneMat);
    cone.position.y = 0.045;
    cone.renderOrder = 1;
    rig.outer.add(cone);
    npc.cone = cone;
    npc.coneMat = coneMat;
    npc.coneGeo = coneGeo;

    const sMat = new THREE.SpriteMaterial({
      map: suspicionIconTexture('?', '#ffc65c'), transparent: true, depthTest: false, depthWrite: false,
    });
    const sIcon = new THREE.Sprite(sMat);
    sIcon.scale.set(0.54, 0.54, 1);
    sIcon.position.set(0, 2.24, 0);
    sIcon.renderOrder = 31;
    sIcon.visible = false;
    rig.outer.add(sIcon);
    npc.sIcon = sIcon;
    npc.sIconMat = sMat;

    this.scene.add(rig.outer);
    return npc;
  }

  addSprite(opts, { width = 2.1, y = 2.2, x = 0, z = 0, parent = null } = {}) {
    const sp = makePillSprite(opts, { width, y });
    sp.position.x = x;
    sp.position.z = z;
    (parent || this.scene).add(sp);
    if (!parent) this.extraSprites.push(sp);
    return sp;
  }

  addLootMarkers() {
    const w = this.world;
    const mission = this.mission;
    const target = this.npcs.find((n) => n.role === 'alvo');
    this.targetMarker = null;
    if (target) {
      this.targetMarker = this.addSprite(
        { key: `target-${mission.sindicatoId}`, text: 'ALVO', icon: 'target', border: '#ff6b6b' },
        { width: 1.7, y: 2.86, parent: target.rig.outer },
      );
    }

    this.exitMarker = this.addSprite(
      { key: 'exit-locked', text: 'EXTRAÇÃO', icon: 'exit', border: '#6a7b91' },
      { width: 2.0, y: 2.3, x: w.exit.x, z: w.exit.z },
    );
    this.lootMarker = this.addSprite(
      { key: 'loot', text: 'PASTA DE DADOS', icon: 'briefcase', border: '#ffc65c', fg: '#fff6dc' },
      { width: 2.35, y: 1.72, x: w.loot.x, z: w.loot.z },
    );
    this.supplyMarker = this.addSprite(
      { key: 'supply', text: '+ ISCAS', icon: 'supply', border: '#46e1d0' },
      { width: 1.65, y: 1.6, x: w.supply.x, z: w.supply.z },
    );
    this.stationMarkers = w.stations.map((s) => {
      const sp = this.addSprite(
        {
          key: `station-${s.key}`, text: s.key === 'funcionario' ? 'FUNCIONÁRIO' : 'SEGURANÇA',
          icon: s.icon || 'hanger', border: s.color,
        },
        { width: 2.25, y: 2.82, x: s.x, z: s.z },
      );
      return { key: s.key, sprite: sp };
    });
  }

  buildLureMesh() {
    const g = new THREE.Group();
    const ringGeo = new THREE.TorusGeometry(0.42, 0.045, 6, 28);
    const ringMat = new THREE.MeshBasicMaterial({ color: '#46e1d0', transparent: true, opacity: 0.95, toneMapped: false });
    const ring = new THREE.Mesh(ringGeo, ringMat);
    ring.rotation.x = -Math.PI / 2;
    const coreGeo = new THREE.SphereGeometry(0.12, 10, 8);
    const coreMat = new THREE.MeshBasicMaterial({ color: '#d8fff9', toneMapped: false });
    const core = new THREE.Mesh(coreGeo, coreMat);
    core.position.y = 0.12;
    const colGeo = new THREE.CylinderGeometry(0.22, 0.34, 1.5, 14, 1, true);
    const colMat = new THREE.MeshBasicMaterial({
      color: '#46e1d0', transparent: true, opacity: 0.14, depthWrite: false, side: THREE.DoubleSide, toneMapped: false,
    });
    const col = new THREE.Mesh(colGeo, colMat);
    col.position.y = 0.75;
    g.add(ring, core, col);
    g.position.y = 0.07;
    g.visible = false;
    this.scene.add(g);
    this.lureMesh = g;
    this.lureMats = { ringMat, coreMat, colMat };
    this.lureGeos = [ringGeo, coreGeo, colGeo];
  }

  setViewport(w, h, hintAspect = null) {
    const aspect = hintAspect || w / Math.max(1, h);
    this.camera.aspect = aspect;
    this.camera.fov = aspect < 0.82 ? 58 : 52;
    this.camera.updateProjectionMatrix();
  }

  // ------------------------------------------------------------- entrada / ações
  rotateCamera(dx, dy) {
    this.yaw -= dx * 0.0048;
    this.pitch = clamp(this.pitch + dy * 0.0026, 0.45, 0.86);
  }

  handleAction(action) {
    if (this.finished) return;
    switch (action) {
      case 'crouch': {
        this.player.crouched = !this.player.crouched;
        this.audio.ui();
        this.toast(this.player.crouched ? 'Agachado: mais silencioso e protegido por coberturas baixas.' : 'De pé.', 'info', 1.5);
        break;
      }
      case 'disguise': this.cycleDisguise(); break;
      case 'distract': this.throwLure(); break;
      case 'interact': this.interact(); break;
      case 'attack': this.startAttack(); break;
      case 'extract':
        if (this.getContext()?.type === 'exit') this.interact();
        else { this.toast('Vá até o anel de extração (verde) para sair.', 'info', 2); }
        break;
      default: break;
    }
  }

  toast(text, tone = 'info', duration = 2.4) {
    const now = this.time;
    if (this.toastCooldown[text] && now - this.toastCooldown[text] < 0.8) return;
    this.toastCooldown[text] = now;
    this.onToast({ text, tone, duration: duration * 1000 });
  }

  setDisguise(d) {
    if (!PLAYER_OUTFITS[d]) return;
    this.disguise = d;
    applyOutfit(this.player.rig, PLAYER_OUTFITS[d]);
  }

  cycleDisguise() {
    const p = this.player;
    if (p.switchCooldown > 0) return;
    const order = ['civil', 'funcionario', 'seguranca'].filter((k) => this.owned.has(k));
    if (order.length <= 1) {
      this.toast('Nenhum disfarce coletado. Procure os armários no Vestiário e no Escritório.', 'warn', 2.8);
      this.audio.deny();
      return;
    }
    const next = order[(order.indexOf(this.disguise) + 1) % order.length];
    this.setDisguise(next);
    p.switchCooldown = 0.8;
    this.audio.disguise();
    this.toast(`Disfarce: ${DISFARCES[next].nome}.`, 'info', 1.7);
  }

  useStation(key) {
    const nm = key === 'funcionario' ? 'funcionário' : 'segurança';
    const had = this.owned.has(key);
    this.owned.add(key);
    if (this.disguise === key) {
      if (had) this.toast(`Você já está usando o disfarce de ${nm}.`, 'info', 1.6);
      else this.toast(`Disfarce de ${nm} equipado.`, 'good', 1.8);
      if (!had) { this.audio.disguise(); this.audio.pickup(); }
      return;
    }
    this.setDisguise(key);
    this.audio.disguise();
    if (!had) this.audio.pickup();
    this.toast(had ? `Disfarce trocado para ${nm}.` : `Disfarce adquirido: ${nm}.`, 'good', 2.1);
  }

  startAttack() {
    const p = this.player;
    if (p.attackCooldown > 0 || p.attackTime >= 0) return;
    p.attackTime = 0;
    p.attackHit = false;
    p.attackCooldown = 0.7;
    this.audio.swing();
  }

  applyAttack() {
    const p = this.player;
    let best = null;
    let bestDist = Infinity;
    for (const npc of this.npcs) {
      if (npc.down) continue;
      const dx = npc.x - p.x;
      const dz = npc.z - p.z;
      const dist = Math.hypot(dx, dz);
      if (dist > this.attackRange + 0.15) continue;
      const ang = Math.atan2(dx, dz);
      if (Math.abs(angleDelta(p.facing, ang)) > 84 * DEG) continue;
      if (dist < bestDist) { best = npc; bestDist = dist; }
    }
    if (!best) {
      this.toast('Ninguém ao alcance da lâmina.', 'warn', 1.4);
      for (const npc of this.npcs) {
        if (npc.down) continue;
        if (Math.hypot(npc.x - p.x, npc.z - p.z) < 7 && npc.seen) npc.suspicion = Math.min(100, npc.suspicion + 16);
      }
      return;
    }
    this.neutralizeNpc(best);
  }

  neutralizeNpc(npc) {
    const p = this.player;
    npc.down = true;
    npc.state = 'down';
    npc.suspicion = 0;
    npc.path = null;
    npc.seen = false;
    npc.cone.visible = false;
    npc.sIcon.visible = false;

    for (const other of this.npcs) {
      if (other === npc || other.down) continue;
      const dx = other.x - p.x;
      const dz = other.z - p.z;
      const d = Math.hypot(dx, dz);
      if (d < 7.2 && other.seen) other.suspicion = Math.min(100, other.suspicion + 58);
      else if (d < 3.0) other.suspicion = Math.min(100, other.suspicion + 28);
    }

    if (npc.role === 'alvo') {
      p.targetDown = true;
      this.world.setExitActive(true);
      this.audio.targetDown();
      this.updateExitMarker(true);
      if (this.targetMarker) {
        this.targetMarker.material.map = pillTexture({
          key: 'target-down', text: 'NEUTRALIZADO', icon: 'check', border: '#56f0a1', fg: '#effff7',
        });
        this.targetMarker.material.needsUpdate = true;
        this.targetMarker.scale.set(2.15, 2.15 * 0.25, 1);
      }
      this.toast(`Alvo neutralizado: ${npc.nome}. Extraia pelo anel verde!`, 'good', 3.4);
    } else {
      this.stats.witnesses += 1;
      this.audio.neutralize();
      this.toast(`Neutralizado: ${npc.nome}. Testemunhas por perto podem perceber.`, 'info', 2.4);
    }
  }

  updateExitMarker(active) {
    this.exitMarker.material.map = pillTexture(active
      ? { key: 'exit-active', text: 'EXTRAÇÃO', icon: 'exit', border: '#56f0a1', fg: '#effff7' }
      : { key: 'exit-locked', text: 'EXTRAÇÃO', icon: 'exit', border: '#6a7b91' });
    this.exitMarker.material.needsUpdate = true;
    this.exitMarker.scale.set(active ? 2.3 : 2.0, (active ? 2.3 : 2.0) * 0.25, 1);
  }

  getContext() {
    const p = this.player;
    const w = this.world;
    const dTo = (x, z) => Math.hypot(p.x - x, p.z - z);
    let best = null;
    const consider = (ctx, d, range) => {
      if (d <= range && (!best || d < best._d)) best = { ...ctx, _d: d };
    };
    consider({ type: 'exit', label: 'Extrair', btnLabel: !p.targetDown ? 'Bloqueado' : 'Extrair', locked: !p.targetDown }, dTo(w.exit.x, w.exit.z), 1.95);
    if (!w.loot.collected) consider({ type: 'loot', label: 'Pegar pasta', btnLabel: 'Pegar pasta' }, dTo(w.loot.x, w.loot.z), 1.7);
    if (!w.supply.collected) consider({ type: 'supply', label: 'Recarregar iscas', btnLabel: 'Recarregar' }, dTo(w.supply.x, w.supply.z), 1.75);
    for (const s of w.stations) {
      const owned = this.owned.has(s.key);
      const cur = this.disguise === s.key;
      const nm = s.key === 'funcionario' ? 'funcionário' : 'segurança';
      const label = !owned ? `Pegar ${nm}` : cur ? 'Disfarce em uso' : `Vestir ${nm}`;
      const btnLabel = !owned ? 'Pegar' : cur ? 'Em uso' : 'Trocar';
      consider({ type: 'station', key: s.key, label, btnLabel, owned, current: cur }, dTo(s.x, s.z), 1.8);
    }
    if (best) delete best._d;
    return best;
  }

  interact() {
    if (this.finished) return;
    const ctx = this.getContext();
    if (!ctx) {
      this.toast('Nada por perto. Olhe os marcadores coloridos no cenário.', 'info', 1.8);
      return;
    }
    const w = this.world;
    if (ctx.type === 'exit') {
      if (!this.player.targetDown) {
        this.audio.deny();
        this.toast('Extraia somente depois de neutralizar o alvo.', 'warn', 2.2);
        return;
      }
      this.audio.success();
      this.finish(true);
      this.flushOutcome();
    } else if (ctx.type === 'loot') {
      w.loot.collected = true;
      this.player.loot = true;
      w.loot.group.visible = false;
      this.lootMarker.visible = false;
      this.audio.pickup();
      this.toast('Pasta de dados apreendida (+150 CR).', 'good', 2.6);
    } else if (ctx.type === 'supply') {
      w.supply.collected = true;
      w.supply.group.visible = false;
      this.supplyMarker.visible = false;
      this.player.lures = this.maxLures;
      this.audio.pickup();
      this.toast(`Iscas recarregadas (${this.maxLures}).`, 'good', 2.2);
    } else if (ctx.type === 'station') {
      this.useStation(ctx.key);
    }
  }

  throwLure() {
    const p = this.player;
    if (this.lureState) {
      this.toast('A isca ainda está ativa. Espere terminar.', 'info', 1.6);
      return;
    }
    if (p.lures <= 0) {
      this.audio.deny();
      this.toast('Sem iscas. Recarregue na caixa ciano (+ ISCAS).', 'warn', 2.4);
      return;
    }
    const tx = p.x + Math.sin(p.facing) * 4.6;
    const tz = p.z + Math.cos(p.facing) * 4.6;
    const cell = this.world.worldToCell(tx, tz);
    const free = this.world.nearestFreeCell(cell.c, cell.r, 3);
    if (!free) {
      this.toast('Não há espaço para lançar a isca aqui.', 'warn', 1.8);
      return;
    }
    p.lures -= 1;
    const w = cellToWorld(free[0], free[1]);
    this.lureState = { x: w.x, z: w.z, timer: 0, igniteAt: 0.8, activeTime: 0, duration: 3.2, active: false, pulse: 0 };
    this.lureMesh.position.set(w.x, 0.07, w.z);
    this.lureMesh.rotation.set(0, 0, 0);
    this.lureMesh.scale.setScalar(0.25);
    this.lureMesh.visible = true;
    this.audio.toss();
    this.toast('Isca sônica lançada. Ela vai apitar em instantes…', 'info', 2);
  }

  emitNoise(x, z, radius, amount) {
    for (const npc of this.npcs) {
      if (npc.down) continue;
      const d = Math.hypot(npc.x - x, npc.z - z);
      if (d > radius) continue;
      if (this.world.segmentBlocked(npc.x, npc.z, x, z, false)) continue;
      npc.suspicion = Math.min(100, npc.suspicion + amount * (1 - 0.45 * (d / radius)));
    }
  }

  // ------------------------------------------------------------- encerramento
  finish(success) {
    if (this.finished) return;
    this.finished = true;
    this.success = success;
    this.player.moving = false;
    this.player.running = false;
    if (!success) this.audio.fail();
  }

  fail(reason) {
    if (this.finished) return;
    // Garante que a suspeita que disparou a falha apareça no relatório final.
    let current = 0;
    for (const n of this.npcs || []) {
      if (!n.down) current = Math.max(current, n.suspicion || 0);
    }
    this.currentMaxSuspicion = Math.max(this.currentMaxSuspicion || 0, current);
    this.stats.maxSuspicion = Math.max(this.stats.maxSuspicion || 0, this.currentMaxSuspicion);
    this.failReason = reason;
    this.finish(false);
  }

  flushOutcome() {
    if (!this.finished || this.notified) return;
    this.notified = true;
    if (this.success) this.onFinish(this.buildSuccess());
    else this.onFinish(this.buildFailure());
  }

  buildSuccess() {
    const m = this.mission;
    const p = this.player;
    const timeLeft = Math.max(0, this.timeLeft);
    const timeSpent = m.tempoLimite - timeLeft;
    const base = m.recompensaBase;
    const speed = timeLeft >= m.tempoLimite * 0.3 ? 100 : 0;
    const data = p.loot ? 150 : 0;
    const clean = this.stats.witnesses === 0 && this.stats.maxSuspicion < 70;
    const cleanBonus = clean ? 200 : 0;
    const total = base + speed + data + cleanBonus;
    const xp = 60 + m.dificuldade * 30 + (clean ? 30 : 0) + (p.loot ? 15 : 0);
    return {
      success: true, mission: m, timeLeft, timeSpent, total, xp, clean, loot: p.loot,
      witnesses: this.stats.witnesses, maxSuspicion: this.stats.maxSuspicion,
      breakdown: [
        { label: 'Recompensa base', value: base },
        { label: 'Bônus de rapidez (30%+ do tempo restante)', value: speed, note: 'tempo esgotado demais' },
        { label: 'Pasta de dados', value: data, note: 'não recolhida' },
        { label: 'Bônus de discrição (suspeita < 70%, sem testemunhas)', value: cleanBonus, note: 'discrição comprometida' },
      ],
    };
  }

  buildFailure() {
    return {
      success: false, mission: this.mission, reason: this.failReason || 'A operação falhou.',
      timeLeft: Math.max(0, this.timeLeft), timeSpent: this.mission.tempoLimite - Math.max(0, this.timeLeft),
      maxSuspicion: this.stats.maxSuspicion, witnesses: this.stats.witnesses, targetDown: this.player.targetDown,
    };
  }

  // ------------------------------------------------------------- loop principal
  update(dt) {
    if (this.finished) {
      if (!this.notified) this.flushOutcome();
      return;
    }
    dt = Math.min(Math.max(dt, 0.0005), 0.05);
    this.time += dt;
    this.elapsed += dt;
    this.timeLeft = Math.max(0, this.timeLeft - dt);
    if (this.timeLeft <= 0) {
      this.fail('O tempo da operação acabou. A segurança fechou o perímetro.');
      this.flushOutcome();
      return;
    }
    this.updatePlayer(dt);
    this.updateLure(dt);
    this.updateNpcs(dt);
    if (this.finished) { this.flushOutcome(); return; }
    this.updateCamera(dt);
    this.world.update(this.time, dt);
    this.context = this.getContext();
  }

  updatePlayer(dt) {
    const p = this.player;
    const c = this.controls;
    p.attackCooldown = Math.max(0, p.attackCooldown - dt);
    p.switchCooldown = Math.max(0, p.switchCooldown - dt);
    if (p.attackTime >= 0) {
      p.attackTime += dt;
      if (!p.attackHit && p.attackTime >= 0.14) {
        p.attackHit = true;
        this.applyAttack();
      }
      if (p.attackTime >= 0.46) p.attackTime = -1;
    }
    const mv = c ? c.getMove() : { x: 0, y: 0 };
    let mag = Math.min(1, Math.hypot(mv.x, mv.y));
    if (mag < 0.1) { mv.x = 0; mv.y = 0; mag = 0; }
    const moving = mag > 0;
    const runHeld = c ? c.isRunHeld() : false;
    const running = moving && runHeld && !p.crouched && p.attackTime < 0;
    const speed = p.crouched ? 1.8 : running ? 5.0 : 3.15;
    if (moving) {
      const yaw = this.yaw;
      const dx = Math.cos(yaw) * mv.x - Math.sin(yaw) * mv.y;
      const dz = -Math.sin(yaw) * mv.x - Math.cos(yaw) * mv.y;
      let mul = speed * dt;
      if (p.attackTime >= 0) mul *= 0.4;
      this.world.resolveMove(p, dx * mul, dz * mul, 0.32);
      p.facing = turnToward(p.facing, Math.atan2(dx, dz), (running ? 15 : 13) * dt);
    }
    p.moving = moving;
    p.running = running;

    if (moving) {
      p.stepTimer -= dt;
      if (p.stepTimer <= 0) {
        p.stepTimer = running ? 0.25 : p.crouched ? 0.46 : 0.34;
        this.audio.step(running);
        if (running) this.emitNoise(p.x, p.z, 5.1, 5.0);
        else if (p.crouched) this.emitNoise(p.x, p.z, 0.85, 1.3);
        else this.emitNoise(p.x, p.z, 1.95, 2.5);
      }
    } else {
      p.stepTimer = 0;
    }

    const rig = p.rig;
    rig.outer.position.set(p.x, 0, p.z);
    rig.outer.rotation.y = p.facing;
    const attackProg = p.attackTime >= 0 ? clamp(p.attackTime / 0.46, 0, 1) : 0;
    updateRig(rig, dt, {
      moving: moving && p.attackTime < 0, run: running, crouch: p.crouched,
      attack: attackProg, speedFactor: running ? 1 : 0.75,
    });
  }

  updateLure(dt) {
    const L = this.lureState;
    const g = this.lureMesh;
    if (!L) {
      if (g.visible) g.visible = false;
      return;
    }
    L.timer += dt;
    if (!L.active) {
      g.scale.setScalar(clamp(0.25 + L.timer * 1.1, 0.25, 1));
      g.position.y = 0.07 + Math.sin(L.timer * 9) * 0.03;
      if (L.timer >= L.igniteAt) {
        L.active = true;
        this.audio.lurePop();
        let attracted = 0;
        for (const npc of this.npcs) {
          if (npc.down || npc.state === 'alert') continue;
          if (Math.hypot(npc.x - L.x, npc.z - L.z) <= 10.5) {
            this.sendNpcInvestigate(npc, L.x, L.z);
            npc.suspicion = Math.max(0, npc.suspicion - 10);
            attracted++;
          }
        }
        this.toast(
          attracted ? `Isca ativa: ${attracted} pessoa(s) foram investigar.` : 'Isca ativa, mas ninguém estava ao alcance.',
          attracted ? 'good' : 'warn', 2.4,
        );
      }
    } else {
      L.activeTime += dt;
      g.scale.setScalar(1 + Math.sin(L.activeTime * 12) * 0.2);
      g.position.y = 0.07 + Math.abs(Math.sin(L.activeTime * 6)) * 0.05;
      g.rotation.y += dt * 6;
      if (L.activeTime >= L.duration) {
        this.lureState = null;
        g.visible = false;
      }
    }
  }

  updateCamera(dt, immediate = false) {
    const p = this.player;
    const target = this._camTarget || (this._camTarget = new THREE.Vector3());
    const desired = this._camDesired || (this._camDesired = new THREE.Vector3());
    // O alvo fica um pouco à frente do jogador para revelar mais do cenário.
    const portrait = this.camera.aspect < 0.82;
    const ahead = portrait ? 0.35 : 0.75;
    const tx = p.x - Math.sin(this.yaw) * ahead;
    const tz = p.z - Math.cos(this.yaw) * ahead;
    target.set(tx, p.crouched ? 0.95 : 1.2, tz);
    const baseDist = portrait ? 9.6 : 7.6;
    const cosP = Math.cos(this.pitch);
    const ox = Math.sin(this.yaw) * cosP;
    const oz = Math.cos(this.yaw) * cosP;
    const oy = Math.sin(this.pitch);
    // Marcha do alvo em direção à câmera ideal: para no primeiro obstáculo.
    const minDist = 1.5;
    let blockedAt = baseDist;
    for (let d = 0.6; d <= baseDist + 1e-4; d += 0.18) {
      const step = Math.min(d, baseDist);
      const cx = tx + ox * step;
      const cy = target.y + oy * step;
      const cz = tz + oz * step;
      if (this.world.cameraBlocked(cx, cy, cz, 0.2)) {
        blockedAt = Math.max(minDist, step - 0.24);
        break;
      }
      blockedAt = step;
    }
    desired.set(tx + ox * blockedAt, target.y + oy * blockedAt, tz + oz * blockedAt);
    if (!this.camInit || immediate) {
      this.camPos.copy(desired);
      this.camLook.copy(target);
      this.camInit = true;
    } else {
      const camInWall = this.world.cameraBlocked(this.camPos.x, this.camPos.y, this.camPos.z, 0.1);
      this.camPos.lerp(desired, 1 - Math.exp((camInWall ? -22 : -11) * dt));
      this.camLook.lerp(target, 1 - Math.exp(-16 * dt));
    }
    this.camera.position.copy(this.camPos);
    this.camera.lookAt(this.camLook);
  }

  getHud() {
    const p = this.player;
    const anyAlert = this.npcs.some((n) => !n.down && n.state === 'alert');
    const anySusp = this.npcs.some((n) => !n.down && n.state === 'suspicious');
    const level = anyAlert ? 'alert' : anySusp ? 'suspicious' : 'calm';
    const ctx = this.getContext();
    return {
      timeLeft: this.timeLeft,
      timeLimit: this.mission.tempoLimite,
      suspicion: clamp(this.currentMaxSuspicion / 100, 0, 1),
      level,
      disguise: this.disguise,
      disguiseName: DISFARCES[this.disguise].nome,
      lures: p.lures,
      maxLures: this.maxLures,
      owned: [...this.owned],
      crouched: p.crouched,
      targetDown: p.targetDown,
      loot: this.world.loot.collected,
      context: ctx,
      disguiseCooldown: p.switchCooldown > 0,
      attacking: p.attackTime >= 0,
    };
  }

  // ------------------------------------------------------------- IA dos NPCs
  sendNpcInvestigate(npc, x, z) {
    if (npc.down || npc.stationary || npc.state === 'alert') return;
    const start = this.world.worldToCell(npc.x, npc.z);
    const target = this.world.worldToCell(x, z);
    const free = this.world.nearestFreeCell(target.c, target.r, 2);
    if (!free) return;
    const cells = this.world.findPath([start.c, start.r], free);
    npc.navMode = 'investigate';
    npc.arrived = false;
    npc.investTimer = 0;
    npc.waitTimer = 0;
    npc.path = cells.map(([c, r]) => ({ ...cellToWorld(c, r), c, r }));
    npc.pathIndex = 0;
  }

  followPath(npc, speed, dt) {
    if (!npc.path || npc.pathIndex >= npc.path.length) { npc.path = null; return true; }
    const target = npc.path[npc.pathIndex];
    const dx = target.x - npc.x;
    const dz = target.z - npc.z;
    const dist = Math.hypot(dx, dz);
    const step = speed * dt;
    if (dist <= Math.max(step, 0.05)) {
      npc.x = target.x;
      npc.z = target.z;
      npc.pathIndex++;
      if (npc.pathIndex >= npc.path.length) { npc.path = null; return true; }
    } else {
      npc.x += (dx / dist) * step;
      npc.z += (dz / dist) * step;
      npc.facing = turnToward(npc.facing, Math.atan2(dx, dz), 9 * dt);
    }
    return false;
  }

  buildRoutePath(npc) {
    const n = npc.wps.length;
    if (!n) { npc.waitTimer = 1; return; }
    npc.wpIndex = (npc.wpIndex + 1) % n;
    const wp = npc.wps[npc.wpIndex];
    const start = this.world.worldToCell(npc.x, npc.z);
    const cells = this.world.findPath([start.c, start.r], [wp.c, wp.r]);
    if (cells.length <= 1) { npc.path = null; npc.waitTimer = 0.7; return; }
    npc.path = cells.map(([c, r]) => ({ ...cellToWorld(c, r), c, r }));
    npc.pathIndex = 0;
  }

  updateNpcs(dt) {
    const p = this.player;
    let maxSusp = 0;
    const suspSfxAllowed = this.time - (this._lastSuspSfx ?? -99) > 0.8;

    // 1) percepção, ruído de passos e descoberta de corpos
    for (const npc of this.npcs) {
      if (npc.down) { npc.seen = false; continue; }
      const meta = ROLE_META[npc.role];
      const rule = TRUST_RULES[npc.role][this.disguise];
      const dx = p.x - npc.x;
      const dz = p.z - npc.z;
      const dist = Math.hypot(dx, dz) || 0.0001;
      const range = meta.visao * rule.range * (p.crouched ? 0.78 : 1) * (p.running ? 1.12 : 1);
      let seen = false;
      if (dist <= range) {
        const fdot = (dx * Math.sin(npc.facing) + dz * Math.cos(npc.facing)) / dist;
        const halfFov = (meta.fov * 0.5 + (npc.state === 'suspicious' || npc.state === 'alert' ? 12 : 0)) * DEG;
        const inFov = fdot >= Math.cos(halfFov) || dist < 0.72;
        if (inFov && !this.world.segmentBlocked(npc.x, npc.z, p.x, p.z, p.crouched)) seen = true;
      }
      npc.seen = seen;
      const prevState = npc.state;

      if (seen) {
        npc.lastKnown = { x: p.x, z: p.z };
        const prox = 1 + 0.55 * (1 - dist / range);
        let rate = rule.rate * prox;
        rate *= p.running ? 1.8 : (p.moving ? 1 : 0.9);
        rate *= p.crouched ? 0.72 : 1;
        rate *= this.rateMult;
        if (dist < 0.9) rate += 0.5;
        npc.suspicion += rate * 27 * dt;
      } else {
        const decay = npc.state === 'alert' ? 7 : npc.state === 'suspicious' ? 11 : 18;
        npc.suspicion -= decay * dt;
      }

      if (!seen && npc.state !== 'alert') {
        for (const body of this.npcs) {
          if (!body.down) continue;
          const bdx = body.x - npc.x;
          const bdz = body.z - npc.z;
          const bd = Math.hypot(bdx, bdz);
          if (bd > 7.2) continue;
          if (bd > 0.85) {
            const fdot = (bdx * Math.sin(npc.facing) + bdz * Math.cos(npc.facing)) / bd;
            if (fdot < Math.cos(72 * DEG)) continue;
          }
          if (this.world.segmentBlocked(npc.x, npc.z, body.x, body.z, true)) continue;
          npc.suspicion += 40 * dt;
          if (this.time - (npc.lastBodyNotice ?? -99) > 5) {
            npc.lastBodyNotice = this.time;
            this.toast(`${npc.nome} avistou um corpo!`, 'danger', 2);
          }
          break;
        }
      }

      npc.suspicion = clamp(npc.suspicion, 0, 100);
      let nextState = 'calm';
      if (npc.suspicion >= 80) nextState = 'alert';
      else if (npc.suspicion >= 35 || (prevState === 'suspicious' && npc.suspicion > 22)) nextState = 'suspicious';
      npc.state = nextState;

      if (nextState === 'alert' && prevState !== 'alert') {
        if (npc.role === 'alvo') {
          this.fail('O alvo percebeu a ameaça e abortou a operação.');
          return;
        }
        this.audio.alert();
        this.toast(`${npc.nome} deu o alarme! Quebre a linha de visão.`, 'danger', 2.6);
      } else if (nextState === 'suspicious' && prevState === 'calm') {
        if (suspSfxAllowed) {
          this._lastSuspSfx = this.time;
          this.audio.suspicious(1);
        }
        if (this.time - (npc.lastNotice ?? -99) > 6) {
          npc.lastNotice = this.time;
          this.toast(npc.role === 'alvo' ? `${npc.nome} desconfiou de você. Afaste-se!` : `${npc.nome} está desconfiado.`, 'warn', 1.9);
        }
      }
      if (npc.suspicion >= 100) {
        this.fail('Você foi identificado e cercado pela segurança.');
        return;
      }
      if (npc.suspicion > maxSusp) maxSusp = npc.suspicion;
    }

    // 2) alerta se espalha para NPCs próximos
    for (const npc of this.npcs) {
      if (npc.down || npc.state !== 'alert') continue;
      for (const other of this.npcs) {
        if (other === npc || other.down) continue;
        if (Math.hypot(other.x - npc.x, other.z - npc.z) < 6.2) {
          other.suspicion = Math.min(100, other.suspicion + 22 * dt);
        }
      }
    }
    for (const npc of this.npcs) {
      if (npc.down) continue;
      if (npc.suspicion >= 80 && npc.state !== 'alert') {
        if (npc.role === 'alvo') {
          npc.state = 'alert';
          this.fail('O alvo percebeu a ameaça e abortou a operação.');
          return;
        }
        npc.state = 'alert';
        this.audio.alert();
        this.toast(`${npc.nome} deu o alarme!`, 'danger', 2.2);
      }
      if (npc.suspicion >= 100) {
        this.fail('Você foi identificado e cercado pela segurança.');
        return;
      }
      if (npc.suspicion > maxSusp) maxSusp = npc.suspicion;
    }

    this.currentMaxSuspicion = maxSusp;
    this.stats.maxSuspicion = Math.max(this.stats.maxSuspicion, maxSusp);

    // 3) movimento, animação, cones e ícones
    for (const npc of this.npcs) {
      if (npc.down) {
        updateRig(npc.rig, dt, { down: true, moving: false, speedFactor: 0.2 });
        continue;
      }
      this.updateNpcMovement(npc, dt);
      npc.rig.outer.position.set(npc.x, 0, npc.z);
      npc.rig.outer.rotation.y = npc.facing;
      updateRig(npc.rig, dt, { moving: npc.movingNow, run: false, crouch: false, speedFactor: 0.72 });

      const rule = TRUST_RULES[npc.role][this.disguise];
      const coneScale = rule.range * (p.crouched ? 0.78 : 1) * (p.running ? 1.12 : 1);
      npc.cone.scale.set(coneScale, 1, coneScale);
      npc.cone.visible = true;
      if (npc.state === 'alert') { npc.coneMat.color.set('#ff5d68'); npc.coneMat.opacity = 0.2; }
      else if (npc.state === 'suspicious') { npc.coneMat.color.set('#ffc65c'); npc.coneMat.opacity = 0.13; }
      else { npc.coneMat.color.set(npc.role === 'alvo' ? '#ffb36b' : '#4fd8c4'); npc.coneMat.opacity = 0.06; }

      if (npc.state === 'alert' || npc.state === 'suspicious') {
        npc.sIcon.visible = true;
        const key = npc.state === 'alert' ? 'alert' : 'susp';
        if (npc._iconKey !== key) {
          npc._iconKey = key;
          npc.sIconMat.map = suspicionIconTexture(key === 'alert' ? '!' : '?', key === 'alert' ? '#ff5d68' : '#ffc65c');
          npc.sIconMat.needsUpdate = true;
        }
      } else {
        npc.sIcon.visible = false;
        npc._iconKey = null;
      }
    }
  }

  updateNpcMovement(npc, dt) {
    const meta = ROLE_META[npc.role];
    npc.movingNow = false;

    if (npc.stationary) {
      if (npc.state === 'suspicious') {
        const target = npc.lastKnown
          ? Math.atan2(npc.lastKnown.x - npc.x, npc.lastKnown.z - npc.z)
          : npc.baseFacing;
        npc.facing = turnToward(npc.facing, target, 6 * dt);
      } else {
        npc.facing = npc.baseFacing + Math.sin(this.time * 0.42 + npc.scanPhase) * 0.62;
      }
      return;
    }

    if (npc.state === 'alert') {
      if (npc.navMode !== 'chase') {
        npc.navMode = 'chase';
        npc.path = null;
        npc.repathTimer = 0;
      }
      npc.repathTimer -= dt;
      if (npc.repathTimer <= 0) {
        npc.repathTimer = 0.55;
        const sc = this.world.worldToCell(npc.x, npc.z);
        const pc = this.world.worldToCell(this.player.x, this.player.z);
        const free = this.world.nearestFreeCell(pc.c, pc.r, 2);
        if (free) {
          const cells = this.world.findPath([sc.c, sc.r], free);
          npc.path = cells.map(([c, r]) => ({ ...cellToWorld(c, r), c, r }));
          npc.pathIndex = 0;
        }
      }
      const done = this.followPath(npc, 1.8, dt);
      npc.movingNow = !done && Boolean(npc.path);
      if (done) {
        const target = Math.atan2(this.player.x - npc.x, this.player.z - npc.z);
        npc.facing = turnToward(npc.facing, target, 8 * dt);
      }
      return;
    }

    if (npc.navMode === 'chase') {
      npc.navMode = 'route';
      npc.path = null;
      npc.waitTimer = 0.3;
      npc.arrived = false;
    }

    if (npc.state === 'suspicious') {
      const target = npc.lastKnown
        ? Math.atan2(npc.lastKnown.x - npc.x, npc.lastKnown.z - npc.z)
        : npc.facing;
      npc.facing = turnToward(npc.facing, target, 6 * dt);
      return;
    }

    if (npc.navMode === 'investigate') {
      if (!npc.arrived) {
        const done = this.followPath(npc, 1.55, dt);
        npc.movingNow = !done && Boolean(npc.path);
        if (done || !npc.path) {
          npc.arrived = true;
          npc.investTimer = 2.3;
          npc.investFacing = npc.facing;
          npc.path = null;
        }
      } else {
        npc.investTimer -= dt;
        const elapsed = 2.3 - npc.investTimer;
        npc.facing = npc.investFacing + Math.sin(elapsed * 2.6) * 0.95;
        if (npc.investTimer <= 0) {
          npc.navMode = 'route';
          npc.arrived = false;
          npc.path = null;
          npc.waitTimer = 0.25;
        }
      }
      return;
    }

    // rota de patrulha
    if (npc.waitTimer > 0) {
      npc.waitTimer -= dt;
      if (npc.waitTimer <= 0) this.buildRoutePath(npc);
      return;
    }
    if (!npc.path) this.buildRoutePath(npc);
    if (npc.path) {
      const done = this.followPath(npc, meta.velocidade * 0.92, dt);
      npc.movingNow = !done;
      if (done) {
        npc.waitTimer = 0.3 + npc.rng() * 0.7;
        npc.path = null;
      }
    }
  }

  dispose() {
    if (this.targetMarker) {
      this.targetMarker.material.dispose();
      this.targetMarker = null;
    }
    for (const sp of this.extraSprites) {
      sp.material.dispose();
      this.scene.remove(sp);
    }
    this.extraSprites = [];
    for (const npc of this.npcs) {
      this.scene.remove(npc.rig.outer);
      npc.coneGeo.dispose();
      npc.sIconMat.dispose();
      disposeRig(npc.rig);
    }
    this.npcs = [];
    this.scene.remove(this.player.rig.outer);
    disposeRig(this.player.rig);
    for (const g of this.lureGeos) g.dispose();
    for (const m of Object.values(this.lureMats)) m.dispose();
    this.scene.remove(this.lureMesh);
    if (this.world) {
      this.world.dispose();
      this.world = null;
    }
    this.scene.clear();
  }
}
