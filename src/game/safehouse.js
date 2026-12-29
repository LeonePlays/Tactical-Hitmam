// Casa segura 3D (fundo do menu e do hub) — low-poly, sem assets externos.
import * as THREE from 'three';
import { createCharacter, updateRig, disposeRig } from './character.js';
import { GeoBuilder } from './world.js';
import { mulberry32 } from '../data/missions.js';

function makeNeonTexture() {
  const c = document.createElement('canvas');
  c.width = 1024;
  c.height = 300;
  const g = c.getContext('2d');
  g.clearRect(0, 0, 1024, 300);
  // tubo coral
  g.save();
  g.font = '900 178px Lato, "Arial Black", Arial, sans-serif';
  g.textBaseline = 'alphabetic';
  g.shadowColor = 'rgba(255,93,104,0.95)';
  g.shadowBlur = 36;
  g.fillStyle = '#ff6570';
  g.fillText('SOMBRA', 22, 172);
  g.shadowBlur = 14;
  g.fillStyle = '#ffd9cf';
  g.globalAlpha = 0.25;
  g.fillText('SOMBRA', 22, 172);
  g.restore();
  // subtítulo ciano
  g.save();
  g.font = '900 54px Lato, "Arial Black", Arial, sans-serif';
  g.shadowColor = 'rgba(70,225,208,0.9)';
  g.shadowBlur = 22;
  g.fillStyle = '#46e1d0';
  g.fillText('F R E E L A N C E', 30, 252);
  g.restore();
  // linha e selo
  g.fillStyle = 'rgba(255,255,255,0.28)';
  g.fillRect(652, 236, 120, 4);
  g.font = '700 26px Lato, Arial, sans-serif';
  g.fillStyle = 'rgba(210,225,240,0.72)';
  g.fillText('CASA SEGURA · SETOR 09', 792, 246);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

function makeWindowTexture() {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 640;
  const g = c.getContext('2d');
  const rng = mulberry32(90210);
  const grad = g.createLinearGradient(0, 0, 0, 640);
  grad.addColorStop(0, '#07101f');
  grad.addColorStop(0.55, '#0f2138');
  grad.addColorStop(1, '#1c2d42');
  g.fillStyle = grad;
  g.fillRect(0, 0, 512, 640);
  // lua / brilho
  const mg = g.createRadialGradient(402, 108, 4, 402, 108, 82);
  mg.addColorStop(0, 'rgba(210,236,255,0.65)');
  mg.addColorStop(1, 'rgba(210,236,255,0)');
  g.fillStyle = mg;
  g.fillRect(300, 10, 212, 212);
  g.fillStyle = 'rgba(205,228,246,0.8)';
  g.beginPath();
  g.arc(402, 108, 26, 0, Math.PI * 2);
  g.fill();
  // prédios distantes
  for (let i = 0; i < 14; i++) {
    const bw = 28 + rng() * 54;
    const bx = rng() * 512 - 20;
    const bh = 150 + rng() * 300;
    g.fillStyle = `rgba(${8 + i % 4 * 3}, ${17 + i % 5 * 3}, ${31 + i % 4 * 5}, 0.92)`;
    g.fillRect(bx, 640 - bh, bw, bh);
    for (let k = 0; k < 24; k++) {
      if (rng() < 0.42) continue;
      const wx = bx + 5 + rng() * (bw - 12);
      const wy = 640 - bh + 12 + rng() * (bh - 30);
      g.fillStyle = rng() < 0.68 ? 'rgba(255,205,120,0.75)' : 'rgba(95,218,212,0.65)';
      g.fillRect(wx, wy, 3 + rng() * 4, 5 + rng() * 5);
    }
  }
  // primeiro plano
  g.fillStyle = '#060c16';
  g.fillRect(0, 560, 512, 80);
  g.fillStyle = 'rgba(255,190,110,0.5)';
  for (let i = 0; i < 20; i++) g.fillRect(rng() * 512, 580 + rng() * 40, 4, 4);
  // reflexo diagonal no vidro
  const rg = g.createLinearGradient(0, 0, 512, 640);
  rg.addColorStop(0, 'rgba(255,255,255,0.09)');
  rg.addColorStop(0.28, 'rgba(255,255,255,0.015)');
  rg.addColorStop(0.4, 'rgba(255,255,255,0.07)');
  rg.addColorStop(0.52, 'rgba(255,255,255,0)');
  g.fillStyle = rg;
  g.fillRect(0, 0, 512, 640);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

function makeMapTexture() {
  const c = document.createElement('canvas');
  c.width = 640;
  c.height = 380;
  const g = c.getContext('2d');
  const rng = mulberry32(4411);
  g.fillStyle = '#0b1726';
  g.fillRect(0, 0, 640, 380);
  // quarteirões
  for (let y = 20; y < 380; y += 46) {
    for (let x = 20; x < 640; x += 58) {
      g.fillStyle = rng() < 0.22 ? '#163046' : '#102338';
      g.fillRect(x + 4, y + 4, 46 + rng() * 8, 32 + rng() * 6);
    }
  }
  // rio / avenida curva
  g.strokeStyle = '#1d4b63';
  g.lineWidth = 20;
  g.lineCap = 'round';
  g.beginPath();
  g.moveTo(-10, 300);
  g.bezierCurveTo(150, 250, 240, 360, 660, 270);
  g.stroke();
  g.strokeStyle = '#2c6a82';
  g.lineWidth = 3;
  g.stroke();
  // malha viária
  g.strokeStyle = 'rgba(130,170,200,0.28)';
  g.lineWidth = 2;
  for (let x = 48; x < 640; x += 58) {
    g.beginPath();
    g.moveTo(x, 0);
    g.lineTo(x + (rng() - 0.5) * 24, 380);
    g.stroke();
  }
  for (let y = 42; y < 380; y += 46) {
    g.beginPath();
    g.moveTo(0, y);
    g.lineTo(640, y + (rng() - 0.5) * 10);
    g.stroke();
  }
  // rota tracejada
  g.strokeStyle = '#ff6b6b';
  g.lineWidth = 4;
  g.setLineDash([9, 8]);
  g.beginPath();
  g.moveTo(96, 300);
  g.bezierCurveTo(190, 230, 270, 250, 330, 160);
  g.bezierCurveTo(390, 84, 470, 120, 520, 78);
  g.stroke();
  g.setLineDash([]);
  // pontos
  const pins = [
    [96, 300, '#ffc65c'], [330, 160, '#46e1d0'], [520, 78, '#ff6b6b'], [230, 96, '#b49cff'],
  ];
  for (const [x, y, col] of pins) {
    g.fillStyle = 'rgba(0,0,0,0.55)';
    g.beginPath();
    g.arc(x + 2, y + 4, 11, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = col;
    g.beginPath();
    g.arc(x, y, 8, 0, Math.PI * 2);
    g.fill();
    g.strokeStyle = 'rgba(255,255,255,0.7)';
    g.lineWidth = 2;
    g.beginPath();
    g.arc(x, y, 12, 0, Math.PI * 2);
    g.stroke();
  }
  // alvo
  g.strokeStyle = 'rgba(255,107,107,0.8)';
  g.lineWidth = 1.5;
  g.beginPath();
  g.arc(520, 78, 24, 0, Math.PI * 2);
  g.moveTo(486, 78);
  g.lineTo(554, 78);
  g.moveTo(520, 44);
  g.lineTo(520, 112);
  g.stroke();
  // textos
  g.fillStyle = 'rgba(230,238,246,0.86)';
  g.font = '900 19px Lato, Arial, sans-serif';
  g.fillText('MAPA DE OPERAÇÕES', 20, 32);
  g.fillStyle = 'rgba(130,170,200,0.75)';
  g.font = '700 13px Lato, Arial, sans-serif';
  g.fillText('SETOR 09 · ATUALIZADO AGORA', 20, 54);
  g.strokeStyle = 'rgba(120,170,200,0.5)';
  g.lineWidth = 1;
  g.strokeRect(8, 8, 624, 364);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

export class Safehouse {
  constructor(scene) {
    this.scene = scene;
    scene.background = new THREE.Color('#070b12');
    scene.fog = new THREE.Fog('#070b12', 11, 30);
    this.group = new THREE.Group();
    scene.add(this.group);
    this.camera = new THREE.PerspectiveCamera(38, 16 / 9, 0.1, 80);
    this.pos = new THREE.Vector3();
    this.look = new THREE.Vector3();
    this.desiredPos = new THREE.Vector3();
    this.desiredLook = new THREE.Vector3();
    this.time = 0;
    this.view = 'menu';
    this.aspect = 16 / 9;
    this.textures = [];
    // Pontos do cenário usados pelos botões de navegação do hub.
    this.anchors = {
      table: [-1.35, 1.55, 0.85],
      armory: [3.15, 2.32, -2.72],
      syndicates: [-6.55, 2.25, -2.3],
      prestige: [1.3, 4.08, -2.8],
    };
    this.build();
    this.applyView('menu', 16 / 9, true);
  }

  build() {
    const b = new GeoBuilder();
    const g = this.group;

    // piso em placas
    for (let ix = 0; ix < 11; ix++) {
      for (let iz = 0; iz < 8; iz++) {
        const x = -8 + ix * 1.6;
        const z = -3.2 + iz * 1.6;
        b.box('lambert', 1.58, 0.1, 1.58, x, -0.05, z, (ix + iz) % 2 === 0 ? '#1a202b' : '#151b25');
      }
    }

    // parede de fundo
    b.box('lambert', 16.6, 5.8, 0.3, 0, 2.9, -3.1, '#0f1927');
    b.box('lambert', 16.6, 1.2, 0.38, 0, 0.6, -3.04, '#0a121e');
    b.box('lambert', 16.6, 0.09, 0.44, 0, 1.22, -3.02, '#2a4360');
    b.box('lambert', 16.6, 0.3, 0.44, 0, 5.62, -3.02, '#2c4a6b');
    for (let x = -7.2; x <= 7.3; x += 1.6) {
      b.box('lambert', 0.12, 4.3, 0.16, x, 3.35, -2.93, '#1a2b41');
    }
    b.box('glow', 14.4, 0.035, 0.05, 0, 2.72, -2.88, '#ff6b6b');
    b.box('glow', 10.5, 0.025, 0.05, -2.6, 2.55, -2.885, '#2c6c75');
    // paredes laterais (dão profundidade à cena)
    b.box('lambert', 0.3, 5.8, 12, -8.15, 2.9, 2.8, '#0c1522');
    b.box('lambert', 0.3, 5.8, 12, 8.15, 2.9, 2.8, '#0c1522');
    // teto escuro com viga
    b.box('lambert', 16.6, 0.25, 11.8, 0, 5.85, 2.7, '#070b12');
    b.box('lambert', 16.6, 0.35, 0.6, 0, 5.45, -2.72, '#0b1522');
    b.box('lambert', 16.6, 0.2, 0.3, 0, 5.45, 3.4, '#0b1522');

    // tapete
    b.box('lambert', 5.9, 0.035, 4.1, 0.0, 0.03, 0.75, '#152d36');
    b.box('lambert', 5.5, 0.02, 3.72, 0.0, 0.052, 0.75, '#19343d');
    b.box('lambert', 5.6, 0.04, 0.08, 0.0, 0.045, -1.14, '#2f7a7c');
    b.box('lambert', 5.6, 0.04, 0.08, 0.0, 0.045, 2.64, '#2f7a7c');
    b.box('lambert', 0.08, 0.04, 3.8, -2.8, 0.045, 0.75, '#2f7a7c');
    b.box('lambert', 0.08, 0.04, 3.8, 2.8, 0.045, 0.75, '#2f7a7c');

    // mesa de missões (centro-esquerda)
    const tx = -1.65, tz = 0.85;
    b.box('lambert', 2.95, 0.15, 1.4, tx, 0.94, tz, '#423127');
    b.box('lambert', 2.75, 0.16, 1.2, tx, 0.78, tz, '#221915');
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
      b.box('lambert', 0.16, 0.76, 0.16, tx + sx * 1.28, 0.38, tz + sz * 0.52, '#1c1512');
      b.box('lambert', 0.2, 0.05, 0.2, tx + sx * 1.28, 0.03, tz + sz * 0.52, '#c39a55');
    }
    // caixa/arquivo sob a mesa
    b.box('lambert', 0.95, 0.52, 0.72, tx - 0.62, 0.32, tz - 0.1, '#253a4e');
    b.box('lambert', 0.99, 0.07, 0.76, tx - 0.62, 0.6, tz - 0.1, '#34536e');
    b.box('glow', 0.5, 0.035, 0.02, tx - 0.62, 0.45, tz + 0.27, '#46e1d0');
    // itens na mesa
    b.box('lambert', 0.52, 0.035, 0.38, tx + 1.02, 1.03, tz + 0.35, '#d9d1bf');
    b.box('lambert', 0.46, 0.02, 0.07, tx + 1.02, 1.055, tz + 0.32, '#6f89a3');
    b.box('lambert', 0.2, 0.17, 0.2, tx + 1.12, 1.1, tz + 0.38, '#ff6b6b');
    b.box('lambert', 0.14, 0.14, 0.14, tx + 0.82, 1.085, tz + 0.2, '#ffc65c');
    b.box('lambert', 0.14, 0.14, 0.14, tx + 1.2, 1.085, tz - 0.05, '#46e1d0');
    // luminária de mesa
    b.box('lambert', 0.28, 0.05, 0.28, tx - 1.1, 1.04, tz - 0.35, '#171c25');
    b.box('lambert', 0.055, 0.62, 0.055, tx - 1.1, 1.35, tz - 0.35, '#2a3340', { rz: 0.18 });
    b.box('lambert', 0.055, 0.46, 0.055, tx - 0.9, 1.69, tz - 0.35, '#2a3340', { rz: -1.05 });
    b.box('lambert', 0.44, 0.2, 0.34, tx - 0.68, 1.72, tz - 0.35, '#1b222c');
    b.box('glow', 0.36, 0.04, 0.26, tx - 0.68, 1.61, tz - 0.35, '#ffd89c');

    // armário/cofre e caixotes no canto esquerdo
    b.box('lambert', 1.25, 2.3, 0.75, -6.9, 1.15, -2.55, '#1d3044');
    b.box('lambert', 0.04, 1.9, 0.03, -6.9, 1.15, -2.16, '#0c1520');
    for (const sx of [-1, 1]) {
      b.box('lambert', 0.53, 1.9, 0.05, -6.9 + sx * 0.3, 1.15, -2.15, '#27425c');
      b.box('glow', 0.2, 0.04, 0.03, -6.9 + sx * 0.3, 1.72, -2.11, '#ffc65c');
    }
    b.box('lambert', 0.95, 0.82, 0.95, -5.5, 0.41, -1.75, '#7a5a3a');
    b.box('lambert', 1.0, 0.09, 1.0, -5.5, 0.78, -1.75, '#a17c4e');
    b.box('lambert', 0.76, 0.66, 0.76, -5.42, 1.14, -1.7, '#8a6841');
    b.box('lambert', 0.81, 0.07, 0.81, -5.42, 1.44, -1.7, '#a17c4e');
    b.box('lambert', 1.05, 0.62, 0.85, -4.35, 0.31, -2.15, '#33495f');
    b.box('glow', 0.5, 0.035, 0.02, -4.35, 0.46, -1.71, '#46e1d0');
    // prateleira alta esquerda
    b.box('lambert', 1.7, 0.08, 0.5, -3.2, 2.45, -2.72, '#31465e');
    b.box('lambert', 1.7, 0.08, 0.5, -3.2, 1.85, -2.72, '#31465e');
    b.box('lambert', 0.08, 2.5, 0.5, -4.0, 1.25, -2.72, '#24374c');
    b.box('lambert', 0.08, 2.5, 0.5, -2.4, 1.25, -2.72, '#24374c');
    b.box('lambert', 0.3, 0.36, 0.3, -3.65, 2.66, -2.68, '#ff6b6b');
    b.box('lambert', 0.28, 0.28, 0.3, -3.2, 2.62, -2.68, '#e8dfc9');
    b.box('lambert', 0.34, 0.34, 0.3, -2.72, 2.65, -2.68, '#46e1d0');
    b.box('lambert', 0.4, 0.3, 0.3, -3.55, 2.04, -2.68, '#c79b58');
    b.box('lambert', 0.26, 0.34, 0.3, -2.95, 2.06, -2.68, '#8f6d4a');

    // painel do armeiro (direita no fundo)
    const ax = 3.15, ay = 2.08, az = -2.88;
    b.box('lambert', 2.3, 2.15, 0.14, ax, ay, az, '#132235');
    b.box('lambert', 2.42, 0.1, 0.22, ax, ay + 1.1, az + 0.03, '#3f6286');
    b.box('lambert', 2.42, 0.1, 0.22, ax, ay - 1.1, az + 0.03, '#3f6286');
    b.box('lambert', 0.09, 2.2, 0.2, ax - 1.18, ay, az + 0.03, '#2c4868');
    b.box('lambert', 0.09, 2.2, 0.2, ax + 1.18, ay, az + 0.03, '#2c4868');
    // lâmina principal
    b.box('lambert', 1.2, 0.075, 0.04, ax - 0.45, ay + 0.35, az + 0.1, '#c9d4e0', { rz: 0.62 });
    b.box('lambert', 0.3, 0.11, 0.055, ax - 0.83, ay - 0.12, az + 0.11, '#ff6b6b', { rz: 0.62 });
    b.box('lambert', 0.3, 0.05, 0.07, ax - 0.57, ay + 0.03, az + 0.11, '#27364a', { rz: 0.62 });
    // lâmina secundária
    b.box('lambert', 0.9, 0.065, 0.04, ax + 0.48, ay + 0.42, az + 0.1, '#a9b9c8', { rz: -0.45 });
    b.box('lambert', 0.26, 0.1, 0.055, ax + 0.77, ay + 0.13, az + 0.11, '#46e1d0', { rz: -0.45 });
    // iscas sônicas
    for (const [dx, dy] of [[-0.78, -0.55], [-0.24, -0.62]]) {
      b.box('lambert', 0.34, 0.34, 0.08, ax + dx, ay + dy, az + 0.11, '#1a2d40');
      b.box('glow', 0.18, 0.18, 0.04, ax + dx, ay + dy, az + 0.16, '#58ece0');
    }
    // colete
    b.box('lambert', 0.62, 0.62, 0.09, ax + 0.62, ay - 0.42, az + 0.12, '#223a5a');
    b.box('glow', 0.6, 0.07, 0.03, ax + 0.62, ay - 0.3, az + 0.18, '#ffd35c');
    b.box('glow', 0.6, 0.045, 0.03, ax + 0.62, ay - 0.5, az + 0.18, '#ffd35c');

    // janela com vista noturna
    const wx = 5.62, wy = 2.95;
    b.box('lambert', 2.35, 2.75, 0.12, wx, wy, -2.97, '#0a121d');
    b.box('lambert', 2.15, 0.1, 0.3, wx, wy - 1.41, -2.78, '#2b4563');
    b.box('lambert', 0.1, 2.62, 0.26, wx - 1.03, wy, -2.8, '#243c57');
    b.box('lambert', 0.1, 2.62, 0.26, wx + 1.03, wy, -2.8, '#243c57');
    b.box('lambert', 0.07, 2.4, 0.2, wx, wy, -2.82, '#1a2d44');
    b.box('lambert', 1.9, 0.07, 0.2, wx, wy + 0.15, -2.82, '#1a2d44');

    // planta grande no canto direito
    b.box('lambert', 0.78, 0.62, 0.78, 6.35, 0.31, 1.25, '#253447');
    b.box('lambert', 0.86, 0.09, 0.86, 6.35, 0.66, 1.25, '#36506a');
    b.box('lambert', 0.12, 0.7, 0.12, 6.35, 0.95, 1.25, '#3a2b20');
    b.box('lambert', 0.95, 0.35, 0.85, 6.3, 1.45, 1.25, '#2f6b50', { rz: 0.12 });
    b.box('lambert', 0.8, 0.4, 0.75, 6.45, 1.85, 1.2, '#3d8062', { rz: -0.2 });
    b.box('lambert', 0.55, 0.34, 0.55, 6.22, 2.22, 1.28, '#4d9876', { rz: 0.25 });

    // iluminação
    const hemi = new THREE.HemisphereLight('#86a8dc', '#251c1c', 1.05);
    const key = new THREE.DirectionalLight('#ffd2a2', 2.1);
    key.position.set(4.5, 6.5, 5.5);
    const fill = new THREE.DirectionalLight('#5aa6ff', 0.95);
    fill.position.set(-5, 4, 3);
    const coralLamp = new THREE.PointLight('#ff6570', 22, 8, 2);
    coralLamp.position.set(1.2, 3.3, -1.8);
    const deskLamp = new THREE.PointLight('#ffd08c', 8, 4.5, 2);
    deskLamp.position.set(-2.33, 1.55, 0.5);
    g.add(hemi, key, fill, coralLamp, deskLamp);
    this.lamps = { coralLamp, deskLamp };

    const built = b.build(g);
    this.staticMeshes = Object.values(built);

    // texturas em planos
    const neonTex = makeNeonTexture();
    const winTex = makeWindowTexture();
    const mapTex = makeMapTexture();
    this.textures.push(neonTex, winTex, mapTex);

    const neonMat = new THREE.MeshBasicMaterial({ map: neonTex, transparent: true, toneMapped: false, depthWrite: false });
    const neon = new THREE.Mesh(new THREE.PlaneGeometry(5.25, 1.54), neonMat);
    neon.position.set(1.3, 3.92, -2.86);
    neon.renderOrder = 3;
    g.add(neon);
    this.neon = neon;

    const winMat = new THREE.MeshBasicMaterial({ map: winTex, toneMapped: false });
    const win = new THREE.Mesh(new THREE.PlaneGeometry(1.94, 2.42), winMat);
    win.position.set(wx, wy, -2.89);
    g.add(win);

    const mapMat = new THREE.MeshBasicMaterial({ map: mapTex, toneMapped: false });
    const map = new THREE.Mesh(new THREE.PlaneGeometry(1.8, 1.07), mapMat);
    map.rotation.x = -Math.PI / 2;
    map.rotation.z = 0.03;
    map.position.set(tx + 0.18, 1.03, tz);
    g.add(map);

    // agente
    const rig = createCharacter({ role: 'player', disguise: 'civil', seed: 7, scale: 1.14 });
    rig.outer.position.set(1.42, 0, 0.32);
    rig.outer.rotation.y = 0.46;
    rig.parts.backBlade.visible = true;
    g.add(rig.outer);
    this.rig = rig;

    // partículas de poeira flutuando na luz
    const dustGeo = new THREE.BufferGeometry();
    const count = 56;
    const pos = new Float32Array(count * 3);
    const rng = mulberry32(777);
    for (let i = 0; i < count; i++) {
      pos[i * 3] = -5.5 + rng() * 11.5;
      pos[i * 3 + 1] = 0.4 + rng() * 4.6;
      pos[i * 3 + 2] = -2.2 + rng() * 6.5;
    }
    dustGeo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    const dustMat = new THREE.PointsMaterial({
      color: '#ffd9ab', size: 0.045, transparent: true, opacity: 0.46, depthWrite: false, sizeAttenuation: true,
    });
    this.dust = new THREE.Points(dustGeo, dustMat);
    this.dustGeo = dustGeo;
    this.dustMat = dustMat;
    g.add(this.dust);
  }

  applyView(view, aspect, immediate = false) {
    this.view = view;
    this.aspect = aspect;
    const portrait = aspect < 0.85;
    const presets = {
      menu: portrait
        ? { pos: [2.55, 1.95, 7.6], look: [0.55, 1.28, -0.15], fov: 48 }
        : { pos: [4.55, 2.05, 5.65], look: [-0.72, 1.36, -0.12], fov: 37 },
      hub: portrait
        ? { pos: [3.2, 2.55, 9.0], look: [0.15, 1.1, -0.3], fov: 48 }
        : { pos: [5.55, 3.05, 7.25], look: [-0.92, 1.08, -0.5], fov: 39 },
    };
    const p = presets[view] || presets.menu;
    this.desiredPos.set(...p.pos);
    this.desiredLook.set(...p.look);
    this.camera.fov = p.fov;
    this.camera.aspect = aspect;
    this.camera.updateProjectionMatrix();
    if (immediate) {
      this.pos.copy(this.desiredPos);
      this.look.copy(this.desiredLook);
      this.camera.position.copy(this.pos);
      this.camera.lookAt(this.look);
    }
  }

  update(dt, cameraOverride = null, pan = null) {
    this.time += dt;
    const t = this.time;
    if (cameraOverride) {
      this.applyView(this.view, cameraOverride.aspect < 0.85 ? 0.6 : 1.6, true);
    }
    // balanço suave de câmera
    const swayX = Math.sin(t * 0.22) * 0.1;
    const swayY = Math.sin(t * 0.31) * 0.035;
    const targetPos = this._tp || (this._tp = new THREE.Vector3());
    const targetLook = this._tl || (this._tl = new THREE.Vector3());
    targetPos.copy(this.desiredPos);
    targetPos.x += swayX;
    targetPos.y += swayY;
    targetLook.copy(this.desiredLook);
    targetLook.y += swayY * 0.35;
    if (pan) {
      targetPos.x += pan.x * 1.25;
      targetPos.y += pan.y * 0.45;
      targetPos.z -= Math.abs(pan.x) * 0.35;
      targetLook.x += pan.x * 0.55;
      targetLook.y += pan.y * 0.25;
    }
    const k = 1 - Math.exp(-3.2 * Math.min(dt, 0.05));
    this.pos.lerp(targetPos, k);
    this.look.lerp(targetLook, k);
    this.camera.position.copy(this.pos);
    this.camera.lookAt(this.look);

    updateRig(this.rig, dt, { moving: false });
    // olhar do agente levemente vivo
    this.rig.outer.rotation.y = 0.46 + Math.sin(t * 0.4) * 0.07;
    if (this.dust) {
      this.dust.rotation.y = Math.sin(t * 0.09) * 0.08;
      this.dust.position.y = Math.sin(t * 0.35) * 0.08;
    }
    if (this.lamps) {
      this.lamps.coralLamp.intensity = 22 + Math.sin(t * 2.6) * 1.8 + Math.sin(t * 7.3) * 0.6;
      this.lamps.deskLamp.intensity = 8 + Math.sin(t * 3.4) * 0.5;
    }
    if (this.neon) {
      this.neon.material.opacity = 0.93 + Math.sin(t * 8.5) * 0.025;
    }
  }

  dispose() {
    this.scene.remove(this.group);
    disposeRig(this.rig);
    this.group.traverse((o) => {
      if (o.isMesh || o.isPoints) {
        if (o.geometry) o.geometry.dispose?.();
        if (o.material) {
          if (o.material.map) o.material.map.dispose?.();
          o.material.dispose?.();
        }
      }
    });
    this.scene.fog = null;
  }
}
