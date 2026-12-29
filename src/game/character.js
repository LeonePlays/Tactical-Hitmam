// Personagens blocky modulares — 100% primitivos coloridos, sem assets externos.
import * as THREE from 'three';
import { mulberry32 } from '../data/missions.js';

const UNIT = new THREE.BoxGeometry(1, 1, 1);
const SHADOW_GEO = new THREE.PlaneGeometry(1, 1);
let shadowTexture = null;

function getShadowTexture() {
  if (shadowTexture) return shadowTexture;
  const c = document.createElement('canvas');
  c.width = 64;
  c.height = 64;
  const g = c.getContext('2d');
  const grad = g.createRadialGradient(32, 32, 3, 32, 32, 31);
  grad.addColorStop(0, 'rgba(0,0,0,0.62)');
  grad.addColorStop(0.55, 'rgba(0,0,0,0.34)');
  grad.addColorStop(1, 'rgba(0,0,0,0)');
  g.fillStyle = grad;
  g.fillRect(0, 0, 64, 64);
  shadowTexture = new THREE.CanvasTexture(c);
  return shadowTexture;
}

function pick(rng, arr) {
  return arr[Math.min(arr.length - 1, Math.floor(rng() * arr.length))];
}

const SKINS = ['#d9a47c', '#c98f66', '#a56c48', '#f0c19c', '#825336', '#e3b38f'];
const HAIRS = ['#19161c', '#2b1d16', '#3c2a20', '#12141b', '#5a3b24', '#87766a', '#cfc6b8'];
const GUEST_JACKETS = [
  ['#7a3b53', '#59283c'], ['#385a7a', '#27415b'], ['#b3653c', '#8b4a29'],
  ['#4f6b52', '#364c3a'], ['#6c5687', '#4c3b63'], ['#a98a44', '#836a30'],
  ['#b8ad98', '#968b77'],
];
const GUEST_SHIRTS = ['#f2eee4', '#222733', '#d8c9b5', '#7a2633', '#dfe7ef'];
const GUEST_PANTS = ['#202636', '#2d2a2e', '#3a3340', '#514b45', '#1b2533'];

export const PLAYER_OUTFITS = {
  civil: {
    jacket: '#214955', jacketDark: '#16343f', shirt: '#efe9dc', accent: '#ff5d68',
    pants: '#1a2232', shoe: '#0b1018', capColor: '#214955', skin: '#d6a07a', hair: '#1a1920',
    tie: true, badge: false, stripe: false, cap: false, glasses: false, radio: false, apron: false, earpiece: false,
  },
  funcionario: {
    jacket: '#2f8d7e', jacketDark: '#20685d', shirt: '#f2eddf', accent: '#ffd15c',
    pants: '#24343a', shoe: '#10171b', capColor: '#2f8d7e', skin: '#d6a07a', hair: '#1a1920',
    tie: false, badge: true, stripe: false, cap: true, glasses: false, radio: false, apron: false, earpiece: false,
  },
  seguranca: {
    jacket: '#1d2c4a', jacketDark: '#121c32', shirt: '#cbd5e6', accent: '#ffd35c',
    pants: '#162033', shoe: '#090d15', capColor: '#121c32', skin: '#d6a07a', hair: '#1a1920',
    tie: false, badge: true, stripe: true, cap: true, glasses: true, radio: true, apron: false, earpiece: true,
  },
};

const TARGET_OUTFITS = {
  coral: {
    jacket: '#7c2f3c', jacketDark: '#591f2a', shirt: '#f5efe2', accent: '#ffb36b',
    pants: '#2a1e25', shoe: '#120c10', tie: true, badge: false, stripe: false, glasses: false,
    radio: false, apron: false, earpiece: false, pocketsquare: true, cap: false,
  },
  ima: {
    jacket: '#1e4d5a', jacketDark: '#153842', shirt: '#edf4f0', accent: '#46e1d0',
    pants: '#172d34', shoe: '#0c1418', tie: true, badge: false, stripe: false, glasses: false,
    radio: false, apron: false, earpiece: false, pocketsquare: true, cap: false,
  },
  vertice: {
    jacket: '#5d4a20', jacketDark: '#423416', shirt: '#f5efe2', accent: '#ffc65c',
    pants: '#1e1b16', shoe: '#0e0c09', tie: true, badge: false, stripe: false, glasses: false,
    radio: false, apron: false, earpiece: false, pocketsquare: true, cap: false,
  },
};

function buildPalette(role, rng, variant, opts) {
  const skin = pick(rng, SKINS);
  const hair = pick(rng, HAIRS);
  const hairStyle = Math.floor(rng() * 5);
  const base = {
    skin, hair, hairStyle, tie: false, badge: false, stripe: false, cap: false, glasses: false,
    radio: false, apron: false, earpiece: false, pocketsquare: false, capColor: '#1d2c4a',
  };

  if (role === 'player') {
    return { ...PLAYER_OUTFITS[opts.disguise || 'civil'], hairStyle: 1, hair, skin: PLAYER_OUTFITS.civil.skin, pocketsquare: false };
  }
  if (role === 'seguranca') {
    const j = pick(rng, ['#1d2c4a', '#223358', '#1a2742', '#24344b']);
    return {
      ...base, jacket: j, jacketDark: '#111b31', shirt: '#c9d4e6', accent: '#ffd35c',
      pants: '#151f31', shoe: '#080c14', capColor: j, tie: false, badge: true, stripe: true,
      cap: true, glasses: rng() < 0.8, radio: true, earpiece: true,
    };
  }
  if (role === 'funcionario') {
    const j = pick(rng, ['#2c8c7d', '#2f8274', '#347f95', '#5d834f', '#2a7b7f']);
    return {
      ...base, jacket: j, jacketDark: '#1e5b52', shirt: '#f0ebde', accent: '#ffcf5c',
      pants: pick(rng, ['#24343a', '#35302d', '#253138', '#2d3330']), shoe: '#10171b', capColor: j,
      tie: false, badge: true, stripe: false, cap: rng() < 0.72, glasses: rng() < 0.14,
      apron: rng() < 0.38, radio: false, earpiece: false,
    };
  }
  if (role === 'convidado') {
    const [j, jd] = pick(rng, GUEST_JACKETS);
    return {
      ...base, jacket: j, jacketDark: jd, shirt: pick(rng, GUEST_SHIRTS), accent: pick(rng, ['#ffcf5c', '#efe6d6', '#ff6b6b', '#46e1d0', '#c8a7ff']),
      pants: pick(rng, GUEST_PANTS), shoe: pick(rng, ['#141016', '#241a15', '#e6e0d6', '#1b1c22']),
      tie: rng() < 0.42, badge: rng() < 0.18, stripe: false, cap: false, glasses: rng() < 0.26,
      radio: false, apron: false, earpiece: false, pocketsquare: rng() < 0.3,
    };
  }
  if (role === 'alvo') {
    const t = TARGET_OUTFITS[opts.syndicateId] || TARGET_OUTFITS.coral;
    return {
      ...base, ...t, skin, hair, hairStyle: (variant + 2) % 5, cap: false,
      glasses: variant === 1, capColor: t.jacket,
    };
  }
  // fallback civil
  return { ...PLAYER_OUTFITS.civil, skin, hair, hairStyle };
}

function box(parent, mat, sx, sy, sz, x, y, z, opts = {}) {
  const m = new THREE.Mesh(UNIT, mat);
  m.scale.set(sx, sy, sz);
  m.position.set(x, y, z);
  if (opts.rx) m.rotation.x = opts.rx;
  if (opts.ry) m.rotation.y = opts.ry;
  if (opts.rz) m.rotation.z = opts.rz;
  m.visible = opts.visible !== false;
  if (opts.renderOrder) m.renderOrder = opts.renderOrder;
  parent.add(m);
  return m;
}

/**
 * Cria um personagem blocky modular.
 * role: 'player' | 'alvo' | 'seguranca' | 'funcionario' | 'convidado'
 */
export function createCharacter(opts = {}) {
  const { role = 'convidado', seed = 1, variant = 0, disguise = 'civil', syndicateId = 'coral', scale = 1 } = opts;
  const rng = mulberry32(((seed * 2654435761) ^ (variant * 40503) ^ (role.length * 7919)) >>> 0);
  const pal = buildPalette(role, rng, variant, { disguise, syndicateId });

  const mats = {
    jacket: new THREE.MeshLambertMaterial({ color: pal.jacket }),
    jacketDark: new THREE.MeshLambertMaterial({ color: pal.jacketDark }),
    shirt: new THREE.MeshLambertMaterial({ color: pal.shirt }),
    accent: new THREE.MeshLambertMaterial({ color: pal.accent }),
    pants: new THREE.MeshLambertMaterial({ color: pal.pants }),
    shoe: new THREE.MeshLambertMaterial({ color: pal.shoe }),
    skin: new THREE.MeshLambertMaterial({ color: pal.skin }),
    skinDark: new THREE.MeshLambertMaterial({ color: new THREE.Color(pal.skin).multiplyScalar(0.82) }),
    hair: new THREE.MeshLambertMaterial({ color: pal.hair }),
    dark: new THREE.MeshLambertMaterial({ color: '#12151c' }),
    cap: new THREE.MeshLambertMaterial({ color: pal.capColor || pal.jacket }),
    badge: new THREE.MeshLambertMaterial({ color: '#f4edda', emissive: '#4a4434', emissiveIntensity: 0.35 }),
    stripe: new THREE.MeshLambertMaterial({ color: '#ffd35c', emissive: '#5a4510', emissiveIntensity: 0.45 }),
    glasses: new THREE.MeshLambertMaterial({ color: '#0c1119' }),
    metal: new THREE.MeshLambertMaterial({ color: '#b9c4cf' }),
  };

  const outer = new THREE.Group();
  outer.name = `char-${role}`;
  const inner = new THREE.Group();
  outer.add(inner);

  // Sombra falsa (barata): blob circular translúcido
  const shadow = new THREE.Mesh(SHADOW_GEO, new THREE.MeshBasicMaterial({
    map: getShadowTexture(), transparent: true, depthWrite: false, opacity: 0.75,
  }));
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.025;
  shadow.scale.set(1.45, 1.45, 1);
  shadow.renderOrder = 2;
  outer.add(shadow);

  // ---------------------------------------------------------------- pernas
  const hipY = 0.86;
  const legL = new THREE.Group();
  const legR = new THREE.Group();
  legL.position.set(-0.165, hipY, 0);
  legR.position.set(0.165, hipY, 0);
  for (const [leg, side] of [[legL, -1], [legR, 1]]) {
    box(leg, mats.pants, 0.25, 0.78, 0.29, 0, -0.39, 0);
    box(leg, mats.shoe, 0.27, 0.16, 0.38, 0, -0.78, 0.045);
    // barra discreta no sapato
    box(leg, mats.dark, 0.275, 0.035, 0.3, 0, -0.845, 0.04);
  }
  inner.add(legL, legR);

  // ---------------------------------------------------------------- tronco
  const upper = new THREE.Group();
  inner.add(upper);
  const parts = {};
  parts.torso = box(upper, mats.jacket, 0.68, 0.7, 0.36, 0, 1.2, 0);
  // camisa e gola em V
  box(upper, mats.shirt, 0.24, 0.46, 0.03, 0, 1.31, 0.185);
  box(upper, mats.jacketDark, 0.075, 0.35, 0.028, -0.115, 1.36, 0.192, { rz: -0.28 });
  box(upper, mats.jacketDark, 0.075, 0.35, 0.028, 0.115, 1.36, 0.192, { rz: 0.28 });
  // gravata / lenço
  parts.tie = new THREE.Group();
  box(parts.tie, mats.accent, 0.072, 0.075, 0.03, 0, 1.44, 0.203);
  box(parts.tie, mats.accent, 0.085, 0.3, 0.03, 0, 1.27, 0.205);
  parts.tie.visible = Boolean(pal.tie);
  upper.add(parts.tie);
  // lapela do paletó
  box(upper, mats.jacketDark, 0.2, 0.05, 0.025, 0.215, 1.4, 0.186);
  // cinto
  box(upper, mats.dark, 0.7, 0.075, 0.372, 0, 0.885, 0);
  box(upper, mats.metal, 0.09, 0.055, 0.025, 0, 0.885, 0.192);
  // crachá
  parts.badge = new THREE.Group();
  box(parts.badge, mats.badge, 0.14, 0.1, 0.028, 0, 0, 0);
  box(parts.badge, mats.dark, 0.1, 0.022, 0.032, 0, -0.022, 0);
  parts.badge.position.set(0.175, 1.31, 0.192);
  parts.badge.visible = Boolean(pal.badge) && role !== 'alvo';
  upper.add(parts.badge);
  // faixa refletiva de segurança
  parts.stripe = box(upper, mats.stripe, 0.69, 0.085, 0.372, 0, 1.105, 0, { visible: Boolean(pal.stripe) });
  // rádio no ombro
  parts.radio = new THREE.Group();
  box(parts.radio, mats.dark, 0.075, 0.17, 0.07, 0, 0, 0);
  box(parts.radio, mats.dark, 0.025, 0.11, 0.025, 0.035, 0.14, 0);
  box(parts.radio, mats.metal, 0.04, 0.025, 0.075, 0, 0.045, 0.002);
  parts.radio.position.set(-0.195, 1.37, 0.2);
  parts.radio.visible = Boolean(pal.radio);
  upper.add(parts.radio);
  // avental de funcionário
  parts.apron = box(upper, mats.shirt, 0.54, 0.46, 0.032, 0, 1.05, 0.195, { visible: Boolean(pal.apron) });
  // lenço de bolso do alvo
  parts.pocketsquare = box(upper, mats.accent, 0.09, 0.055, 0.025, 0.2, 1.425, 0.193, { visible: Boolean(pal.pocketsquare) && role !== 'player' });

  // ---------------------------------------------------------------- braços
  const armL = new THREE.Group();
  const armR = new THREE.Group();
  armL.position.set(-0.45, 1.48, 0);
  armR.position.set(0.45, 1.48, 0);
  for (const arm of [armL, armR]) {
    box(arm, mats.jacket, 0.19, 0.6, 0.25, 0, -0.3, 0);
    box(arm, mats.jacketDark, 0.2, 0.055, 0.26, 0, -0.58, 0);
    box(arm, mats.skin, 0.18, 0.15, 0.22, 0, -0.675, 0);
  }
  // relógio/pulseira no braço esquerdo
  box(armL, mats.dark, 0.2, 0.045, 0.26, 0, -0.52, 0);
  upper.add(armL, armR);

  // ---------------------------------------------------------------- cabeça
  const head = new THREE.Group();
  head.position.set(0, 1.56, 0);
  upper.add(head);
  box(head, mats.skin, 0.44, 0.42, 0.42, 0, 0.23, 0);
  box(head, mats.skinDark, 0.075, 0.085, 0.06, 0, 0.185, 0.225);
  // olhos
  box(head, mats.dark, 0.07, 0.06, 0.025, -0.105, 0.265, 0.212);
  box(head, mats.dark, 0.07, 0.06, 0.025, 0.105, 0.265, 0.212);
  // sobrancelhas
  box(head, mats.hair, 0.095, 0.028, 0.02, -0.105, 0.325, 0.214);
  box(head, mats.hair, 0.095, 0.028, 0.02, 0.105, 0.325, 0.214);
  // boca
  box(head, mats.skinDark, 0.12, 0.03, 0.025, 0, 0.105, 0.213);

  // cabelo modular
  const hairCap = box(head, mats.hair, 0.46, 0.15, 0.45, 0, 0.425, -0.01);
  const hairFringe = box(head, mats.hair, 0.46, 0.095, 0.1, 0, 0.385, 0.17);
  const hairBack = box(head, mats.hair, 0.46, 0.26, 0.11, 0, 0.3, -0.185);
  const hairSideL = box(head, mats.hair, 0.05, 0.18, 0.3, -0.22, 0.33, -0.04);
  const hairSideR = box(head, mats.hair, 0.05, 0.18, 0.3, 0.22, 0.33, -0.04);
  const topKnot = box(head, mats.hair, 0.2, 0.16, 0.2, 0.02, 0.56, -0.1, { rz: 0.2 });
  const longHair = box(head, mats.hair, 0.46, 0.5, 0.16, 0, 0.08, -0.2);
  for (const h of [topKnot, longHair]) h.visible = false;
  const hairStyle = pal.hairStyle ?? 0;
  if (hairStyle === 2) {
    topKnot.visible = true;
    hairFringe.visible = false;
    hairCap.scale.y = 0.1;
  } else if (hairStyle === 3) {
    longHair.visible = true;
    hairSideL.scale.y = 0.5;
    hairSideR.scale.y = 0.5;
  } else if (hairStyle === 4) {
    hairCap.visible = false;
    hairFringe.visible = false;
    hairBack.visible = false;
    hairSideL.visible = false;
    hairSideR.visible = false;
  } else if (hairStyle === 1) {
    hairFringe.position.x = 0.055;
    hairFringe.scale.x = 0.34;
    hairFringe.rotation.z = -0.08;
  }

  // óculos escuros
  parts.glasses = new THREE.Group();
  box(parts.glasses, mats.glasses, 0.155, 0.095, 0.035, -0.108, 0.265, 0.224);
  box(parts.glasses, mats.glasses, 0.155, 0.095, 0.035, 0.108, 0.265, 0.224);
  box(parts.glasses, mats.glasses, 0.09, 0.028, 0.035, 0, 0.275, 0.226);
  box(parts.glasses, mats.glasses, 0.035, 0.03, 0.34, -0.225, 0.28, 0.06);
  box(parts.glasses, mats.glasses, 0.035, 0.03, 0.34, 0.225, 0.28, 0.06);
  parts.glasses.visible = Boolean(pal.glasses);
  head.add(parts.glasses);

  // boné
  const capGroup = new THREE.Group();
  box(capGroup, mats.cap, 0.485, 0.16, 0.46, 0, 0.455, -0.012);
  box(capGroup, mats.cap, 0.44, 0.05, 0.24, 0, 0.39, 0.25);
  box(capGroup, mats.cap, 0.12, 0.035, 0.12, 0, 0.5, 0.255, { visible: role === 'seguranca' });
  capGroup.visible = Boolean(pal.cap);
  head.add(capGroup);

  // ponto de ouvido / comunicador
  box(head, mats.dark, 0.045, 0.1, 0.07, 0.228, 0.245, 0.0, { visible: Boolean(pal.earpiece) });
  box(head, mats.dark, 0.025, 0.025, 0.16, 0.23, 0.2, 0.075, { visible: Boolean(pal.earpiece) });

  // lâmina nas costas (usada no agente da casa segura)
  const backBlade = new THREE.Group();
  box(backBlade, mats.dark, 0.09, 0.22, 0.07, 0, -0.42, 0);
  box(backBlade, mats.metal, 0.07, 0.66, 0.035, 0, 0.02, 0);
  box(backBlade, mats.dark, 0.19, 0.045, 0.08, 0, -0.3, 0);
  backBlade.position.set(0.05, 1.28, -0.235);
  backBlade.rotation.z = 0.62;
  backBlade.visible = false;
  upper.add(backBlade);

  outer.scale.setScalar(scale);

  const rig = {
    role,
    outer,
    inner,
    upper,
    legL,
    legR,
    armL,
    armR,
    head,
    parts: {
      tie: parts.tie, badge: parts.badge, stripe: parts.stripe, radio: parts.radio, apron: parts.apron,
      pocketsquare: parts.pocketsquare, glasses: parts.glasses, capGroup, backBlade,
      hairCap, hairFringe, hairBack, hairSideL, hairSideR, topKnot, longHair, shadow,
    },
    mats,
    palette: pal,
    anim: {
      time: Math.random() * 10, phase: Math.random() * Math.PI * 2, crouch: 0, move: 0,
      down: 0, attack: 0, idlePhase: Math.random() * Math.PI * 2,
    },
  };

  applyOutfit(rig, pal);
  return rig;
}

/** Recolore o personagem (usado para trocar o disfarce do jogador em tempo real). */
export function applyOutfit(rig, outfit) {
  const { mats, parts } = rig;
  mats.jacket.color.set(outfit.jacket);
  mats.jacketDark.color.set(outfit.jacketDark);
  mats.shirt.color.set(outfit.shirt);
  mats.accent.color.set(outfit.accent);
  mats.pants.color.set(outfit.pants);
  mats.shoe.color.set(outfit.shoe);
  mats.cap.color.set(outfit.capColor || outfit.jacket);
  if (outfit.skin) mats.skin.color.set(outfit.skin);
  if (outfit.hair) mats.hair.color.set(outfit.hair);
  parts.tie.visible = Boolean(outfit.tie) && rig.role !== 'alvo' ? Boolean(outfit.tie) : Boolean(outfit.tie);
  parts.badge.visible = Boolean(outfit.badge) && rig.role !== 'alvo';
  parts.stripe.visible = Boolean(outfit.stripe);
  parts.radio.visible = Boolean(outfit.radio);
  parts.glasses.visible = Boolean(outfit.glasses);
  parts.capGroup.visible = Boolean(outfit.cap);
  parts.apron.visible = Boolean(outfit.apron);
  parts.pocketsquare.visible = Boolean(outfit.pocketsquare);
  rig.palette = { ...rig.palette, ...outfit };
}

const lerp = (a, b, t) => a + (b - a) * t;
const damp = (a, b, lambda, dt) => lerp(a, b, 1 - Math.exp(-lambda * dt));

/**
 * Anima o rig com idle, andar, correr, agachar, ataque e queda.
 * opts: { moving, run, crouch, attack (0..1), down (bool), speedFactor, movementLocked }
 */
export function updateRig(rig, dt, opts = {}) {
  const a = rig.anim;
  const { moving = false, run = false, crouch = false, attack = 0, down = false, speedFactor = 1 } = opts;
  a.time += dt;

  const crouchT = crouch && !down ? 1 : 0;
  a.crouch = damp(a.crouch, crouchT, 12, dt);
  a.down = damp(a.down, down ? 1 : 0, 9, dt);
  a.move = damp(a.move, moving && !down ? 1 : 0, 11, dt);
  a.attack = attack;

  const freq = run ? 12.4 : 8.6;
  if (moving && !down) a.phase += dt * freq * (0.55 + 0.45 * speedFactor);
  const moveAmp = a.move * (run ? 0.92 : 0.6) * (1 - 0.3 * a.crouch);
  const swing = Math.sin(a.phase) * moveAmp;
  const bob = Math.abs(Math.sin(a.phase)) * 0.045 * a.move;
  const breathe = Math.sin(a.time * 2.1 + a.idlePhase) * 0.008 * (1 - a.move * 0.6);

  // agachamento: encurta pernas e desce o corpo
  const crouchDrop = 0.86 * 0.3 * a.crouch;
  rig.legL.scale.y = 1 - 0.3 * a.crouch;
  rig.legR.scale.y = 1 - 0.3 * a.crouch;

  // pernas
  rig.legL.rotation.x = swing;
  rig.legR.rotation.x = -swing;
  // braços (balanço oposto)
  const armSwing = -swing * 0.85;
  rig.armL.rotation.x = armSwing + Math.sin(a.time * 1.7) * 0.025 * (1 - a.move);
  rig.armR.rotation.x = -armSwing - Math.sin(a.time * 1.7) * 0.025 * (1 - a.move);
  rig.armL.rotation.z = 0.06 + 0.08 * a.crouch;
  rig.armR.rotation.z = -0.06 - 0.08 * a.crouch;

  // tronco / cabeça
  rig.upper.rotation.y = 0;
  rig.upper.rotation.x = 0.07 * a.crouch;
  rig.upper.position.y = bob + breathe;
  rig.head.rotation.y = Math.sin(a.time * 0.55 + a.idlePhase) * 0.14 * (1 - a.move * 0.7);
  rig.head.rotation.x = -0.035 * a.crouch + Math.sin(a.time * 1.3) * 0.015;
  rig.inner.position.y = -crouchDrop;

  // ataque: estocada rápida com o braço direito + giro do tronco
  if (attack > 0.001) {
    const e = Math.sin(Math.min(1, Math.max(0, attack)) * Math.PI);
    const ease = e * e * (3 - 2 * e);
    rig.armR.rotation.x = lerp(rig.armR.rotation.x, -1.62, ease);
    rig.armR.rotation.z = lerp(rig.armR.rotation.z, -0.18, ease);
    rig.armL.rotation.x = lerp(rig.armL.rotation.x, 0.45, ease);
    rig.upper.rotation.y = -0.42 * ease;
    rig.upper.rotation.x = 0.07 * a.crouch + 0.15 * ease;
  }

  // queda (NPC neutralizado): tomba para trás e relaxa os braços
  if (a.down > 0.001) {
    const d = a.down;
    rig.inner.rotation.x = -1.47 * d;
    rig.inner.position.y = 0.13 * d - crouchDrop * (1 - d);
    rig.armL.rotation.z = 0.06 + 0.55 * d;
    rig.armR.rotation.z = -0.06 - 0.55 * d;
    rig.legL.rotation.x = swing * (1 - d);
    rig.legR.rotation.x = -swing * (1 - d);
    rig.upper.rotation.x = 0.07 * a.crouch * (1 - d);
    rig.parts.shadow.material.opacity = 0.75;
  } else {
    rig.inner.rotation.x = 0;
  }
}

/** Libera materiais exclusivos do rig (geometrias são compartilhadas). */
export function disposeRig(rig) {
  for (const m of Object.values(rig.mats)) m.dispose();
  rig.outer.traverse((o) => {
    if (o.isMesh && o.material && o.material.isMeshBasicMaterial) o.material.dispose();
  });
}
