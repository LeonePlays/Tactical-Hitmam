// Mapa modular blocky/low-poly — 6 salas + corredor, variações procedurais por missão.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import {
  CELL, GRID_COLS, GRID_ROWS, ROOMS, CELLS, generateNpcs, mulberry32,
} from '../data/missions.js';

const COLS = GRID_COLS;
const ROWS = GRID_ROWS;
const idx = (c, r) => r * COLS + c;
const inBounds = (c, r) => c >= 0 && c < COLS && r >= 0 && r < ROWS;
const ckey = (c, r) => `${c},${r}`;

export function cellToWorld(c, r) {
  return { x: (c - 12) * CELL, z: (r - 9) * CELL };
}

export function worldToCell(x, z) {
  return {
    c: Math.max(0, Math.min(COLS - 1, Math.floor((x + (COLS * CELL) / 2) / CELL))),
    r: Math.max(0, Math.min(ROWS - 1, Math.floor((z + (ROWS * CELL) / 2) / CELL))),
  };
}

const FLOOR_COLORS = {
  arquivo: ['#31465d', '#2c4055'],
  terraco: ['#4c3f36', '#453931'],
  servidores: ['#234145', '#203a3e'],
  vestiario: ['#373454', '#322f4c'],
  recepcao: ['#453a40', '#3f353b'],
  escritorio: ['#423142', '#3c2d3c'],
  corredor: ['#283548', '#243143'],
};

const SHORTCUT_CELL = {
  'left-top': [8, 4],
  'right-top': [16, 4],
  'left-bottom': [8, 14],
  'right-bottom': [16, 14],
};

const DOOR_CELLS = [[5, 8], [9, 8], [10, 8], [19, 8], [5, 11], [9, 11], [10, 11], [19, 11]];

const ROOM_SLOTS = {
  arquivo: [
    { c: 2, r: 1, type: 'shelf' }, { c: 4, r: 1, type: 'shelf' }, { c: 6, r: 1, type: 'shelf' },
    { c: 7, r: 2, type: 'crate' }, { c: 1, r: 3, type: 'crate' }, { c: 7, r: 5, type: 'crate' },
    { c: 3, r: 4, type: 'desk' }, { c: 6, r: 4, type: 'desk' },
    { c: 1, r: 5, type: 'cabinet' }, { c: 7, r: 7, type: 'cabinet' }, { c: 1, r: 7, type: 'planter' },
  ],
  terraco: [
    { c: 11, r: 1, type: 'sofa' }, { c: 14, r: 1, type: 'sofa' },
    { c: 15, r: 2, type: 'planter' }, { c: 9, r: 5, type: 'planter' },
    { c: 13, r: 5, type: 'counter' }, { c: 11, r: 4, type: 'table' },
    { c: 15, r: 7, type: 'crate' }, { c: 15, r: 6, type: 'cabinet' },
  ],
  servidores: [
    { c: 18, r: 1, type: 'rack' }, { c: 20, r: 1, type: 'rack' }, { c: 22, r: 1, type: 'rack' },
    { c: 21, r: 3, type: 'rack' }, { c: 17, r: 3, type: 'rack' }, { c: 23, r: 4, type: 'rack' },
    { c: 21, r: 5, type: 'rack' }, { c: 17, r: 7, type: 'crate' }, { c: 20, r: 7, type: 'table' },
  ],
  vestiario: [
    { c: 1, r: 12, type: 'locker' }, { c: 7, r: 12, type: 'locker' },
    { c: 1, r: 14, type: 'locker' }, { c: 3, r: 14, type: 'locker' },
    { c: 4, r: 15, type: 'bench' }, { c: 5, r: 15, type: 'bench' },
    { c: 3, r: 17, type: 'cabinet' }, { c: 7, r: 16, type: 'planter' },
  ],
  recepcao: [
    { c: 14, r: 17, type: 'sofa' }, { c: 10, r: 17, type: 'sofa' },
    { c: 15, r: 13, type: 'planter' }, { c: 9, r: 16, type: 'planter' },
    { c: 13, r: 15, type: 'table' }, { c: 15, r: 17, type: 'cabinet' },
  ],
  escritorio: [
    { c: 17, r: 12, type: 'shelf' }, { c: 23, r: 12, type: 'shelf' },
    { c: 17, r: 16, type: 'cabinet' }, { c: 23, r: 14, type: 'cabinet' },
    { c: 19, r: 17, type: 'sofa' }, { c: 21, r: 14, type: 'desk' },
  ],
};

const CORRIDOR_CRATE_SLOTS = [
  { c: 3, r: 10, type: 'crate' }, { c: 6, r: 10, type: 'crate' }, { c: 14, r: 10, type: 'crate' },
  { c: 17, r: 10, type: 'crate' }, { c: 21, r: 10, type: 'crate' }, { c: 23, r: 10, type: 'crate' },
];

const SUPPLY_CANDIDATES = [
  [11, 13], [13, 17], [3, 15], [12, 2], [13, 13], [3, 6], [21, 7], [10, 16],
  [14, 14], [18, 17], [12, 17], [4, 13],
];

// Dimensões de colisão/cobertura dos props
const WALL_H = 1.62; // paredes baixas em estilo diorama: a câmera enxerga por cima sem travar

const PROP_SPECS = {
  shelf: { w: 1.26, d: 0.64, h: 2.1 },
  crate: { w: 1.16, d: 1.16, h: 1.72 },
  desk: { w: 1.34, d: 0.82, h: 0.88 },
  sofa: { w: 1.34, d: 0.82, h: 0.86 },
  planter: { w: 0.8, d: 0.8, h: 0.94 },
  rack: { w: 1.18, d: 0.86, h: 2.24 },
  locker: { w: 1.14, d: 0.64, h: 2.04 },
  bench: { w: 1.28, d: 0.5, h: 0.52 },
  counter: { w: 1.34, d: 0.82, h: 1.0 },
  cabinet: { w: 1.08, d: 0.68, h: 1.36 },
  table: { w: 1.22, d: 0.8, h: 0.84 },
};

export class GeoBuilder {
  constructor() {
    this.lists = { lambert: [], glow: [] };
  }
  box(mat, w, h, d, x, y, z, color, opts = {}) {
    const g = new THREE.BoxGeometry(w, h, d);
    if (opts.rx) g.rotateX(opts.rx);
    if (opts.rz) g.rotateZ(opts.rz);
    if (opts.ry) g.rotateY(opts.ry);
    g.translate(x, y, z);
    const col = new THREE.Color(color);
    const n = g.attributes.position.count;
    const arr = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) {
      arr[i * 3] = col.r;
      arr[i * 3 + 1] = col.g;
      arr[i * 3 + 2] = col.b;
    }
    g.setAttribute('color', new THREE.BufferAttribute(arr, 3));
    this.lists[mat].push(g);
  }
  build(group) {
    const out = {};
    for (const [key, list] of Object.entries(this.lists)) {
      if (!list.length) continue;
      const merged = mergeGeometries(list, false);
      list.forEach((g) => g.dispose());
      const material = key === 'glow'
        ? new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false })
        : new THREE.MeshLambertMaterial({ vertexColors: true });
      const mesh = new THREE.Mesh(merged, material);
      mesh.matrixAutoUpdate = false;
      mesh.frustumCulled = true;
      group.add(mesh);
      out[key] = mesh;
    }
    this.lists = { lambert: [], glow: [] };
    return out;
  }
}

function buildPropVisual(b, type, x, z, accent = null, variant = 0) {
  switch (type) {
    case 'shelf': {
      b.box('lambert', 1.25, 2.02, 0.62, x, 1.05, z, '#34475d');
      b.box('lambert', 1.31, 0.1, 0.68, x, 2.09, z, '#1a2738');
      b.box('lambert', 1.3, 0.12, 0.68, x, 0.1, z, '#1a2738');
      const folderCols = ['#ff6b6b', '#ffc65c', '#46e1d0', '#e9e0cc', '#a795ff', '#5ea8ff', '#e08b5a'];
      for (const side of [-1, 1]) {
        const zf = z + side * 0.33;
        for (const yy of [0.62, 1.12, 1.6, 2.0]) b.box('lambert', 1.14, 0.045, 0.035, x, yy, zf, '#5a7591');
        for (let row = 0; row < 3; row++) {
          const by = 0.84 + row * 0.49;
          for (let k = 0; k < 3; k++) {
            const bw = 0.2 + ((row + k + variant) % 3) * 0.035;
            const bx = x - 0.38 + k * 0.34 + ((row + k) % 2) * 0.03;
            const bh = 0.3 + ((k + variant) % 2) * 0.06;
            b.box('lambert', bw, bh, 0.04, bx, by, zf + side * 0.015, folderCols[(row * 3 + k + variant) % folderCols.length]);
          }
        }
      }
      break;
    }
    case 'crate': {
      const wood = '#7d5e3b';
      const trim = '#a17c4e';
      b.box('lambert', 1.14, 0.84, 1.14, x, 0.43, z, wood);
      b.box('lambert', 1.2, 0.09, 1.2, x, 0.12, z, trim);
      b.box('lambert', 1.2, 0.09, 1.2, x, 0.75, z, trim);
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
        b.box('lambert', 0.11, 0.86, 0.11, x + sx * 0.52, 0.43, z + sz * 0.52, trim);
      }
      b.box('lambert', 0.92, 0.82, 0.92, x, 1.27, z, '#8a6841');
      b.box('lambert', 0.97, 0.09, 0.97, x, 1.69, z, trim);
      b.box('lambert', 0.97, 0.08, 0.97, x, 0.89, z, trim);
      for (const side of [-1, 1]) {
        b.box('lambert', 0.24, 0.25, 0.035, x, 1.3, z + side * 0.47, '#ff6b6b');
        b.box('glow', 0.12, 0.05, 0.018, x, 1.3, z + side * 0.495, '#ffe1d6');
      }
      break;
    }
    case 'desk': {
      b.box('lambert', 1.32, 0.08, 0.8, x, 0.84, z, '#9a7c5c');
      b.box('lambert', 0.1, 0.82, 0.74, x - 0.56, 0.42, z, '#3c2e31');
      b.box('lambert', 0.1, 0.82, 0.74, x + 0.56, 0.42, z, '#3c2e31');
      b.box('lambert', 0.96, 0.4, 0.06, x, 0.55, z - 0.29, '#4d3c3d');
      b.box('lambert', 0.12, 0.2, 0.08, x, 0.98, z - 0.2, '#1a222e');
      b.box('lambert', 0.52, 0.32, 0.06, x, 1.19, z - 0.2, '#101824');
      b.box('glow', 0.44, 0.22, 0.022, x, 1.19, z - 0.164, '#57cfc4');
      b.box('lambert', 0.42, 0.045, 0.16, x, 0.9, z + 0.14, '#d9d4c7');
      b.box('lambert', 0.09, 0.11, 0.09, x + 0.42, 0.93, z + 0.18, '#ff6b6b');
      break;
    }
    case 'sofa': {
      const cols = ['#7b4050', '#3c5d72', '#8a6d3c', '#4f6657'];
      const main = cols[(variant + Math.abs(Math.round(x * 3 + z))) % cols.length];
      b.box('lambert', 1.3, 0.14, 0.76, x, 0.1, z, '#1c2330');
      b.box('lambert', 1.32, 0.3, 0.78, x, 0.3, z, main);
      b.box('lambert', 0.6, 0.16, 0.62, x - 0.31, 0.5, z + 0.06, main);
      b.box('lambert', 0.6, 0.16, 0.62, x + 0.31, 0.5, z + 0.06, main);
      b.box('lambert', 1.3, 0.56, 0.2, x, 0.66, z - 0.3, main);
      b.box('lambert', 0.16, 0.48, 0.78, x - 0.58, 0.42, z, main);
      b.box('lambert', 0.16, 0.48, 0.78, x + 0.58, 0.42, z, main);
      b.box('lambert', 0.3, 0.24, 0.1, x - 0.3, 0.62, z - 0.16, '#e6d8bf', { rz: 0.12 });
      break;
    }
    case 'planter': {
      b.box('lambert', 0.68, 0.4, 0.68, x, 0.2, z, '#5a4a40');
      b.box('lambert', 0.76, 0.08, 0.76, x, 0.41, z, '#6e5a4d');
      b.box('lambert', 0.56, 0.04, 0.56, x, 0.46, z, '#2e2a25');
      b.box('lambert', 0.62, 0.24, 0.6, x, 0.58, z, '#3d7a58');
      b.box('lambert', 0.5, 0.22, 0.48, x + 0.03, 0.8, z - 0.02, '#4f9468', { ry: 0.3 });
      b.box('lambert', 0.32, 0.2, 0.3, x - 0.04, 0.99, z + 0.03, '#68aa76', { ry: -0.25 });
      break;
    }
    case 'rack': {
      b.box('lambert', 1.14, 2.2, 0.82, x, 1.1, z, '#121b2b');
      b.box('lambert', 1.22, 0.1, 0.88, x, 2.15, z, '#273a56');
      b.box('lambert', 1.22, 0.1, 0.88, x, 0.07, z, '#273a56');
      for (const sx of [-1, 1]) {
        b.box('lambert', 0.08, 2.2, 0.86, x + sx * 0.56, 1.1, z, '#2a4060');
      }
      const leds = ['#46e1d0', '#6af29a', '#ff6b6b', '#ffc65c'];
      for (const side of [-1, 1]) {
        const zf = z + side * 0.425;
        for (let row = 0; row < 4; row++) {
          const yy = 0.42 + row * 0.45;
          b.box('lambert', 0.94, 0.22, 0.03, x, yy, zf, '#09101a');
          for (let k = 0; k < 3; k++) {
            b.box('glow', 0.07, 0.05, 0.025, x - 0.3 + k * 0.3, yy + 0.03, zf + side * 0.022, leds[(row + k + variant) % leds.length]);
          }
          b.box('lambert', 0.34, 0.03, 0.025, x + 0.22, yy - 0.06, zf + side * 0.02, '#31445e');
        }
      }
      break;
    }
    case 'locker': {
      const acc = accent || '#6b88a8';
      b.box('lambert', 1.12, 2.0, 0.62, x, 1.02, z, '#35465d');
      b.box('lambert', 1.18, 0.09, 0.68, x, 2.06, z, '#1a2739');
      b.box('lambert', 1.18, 0.1, 0.68, x, 0.05, z, '#1a2739');
      for (const side of [-1, 1]) {
        const zf = z + side * 0.325;
        for (const sx of [-1, 1]) {
          b.box('lambert', 0.49, 1.64, 0.035, x + sx * 0.275, 1.0, zf, '#41546e');
          for (let v = 0; v < 3; v++) {
            b.box('lambert', 0.3, 0.03, 0.02, x + sx * 0.275, 1.6 - v * 0.1, zf + side * 0.022, '#1a2536');
          }
          b.box('lambert', 0.05, 0.22, 0.05, x + sx * 0.07, 1.02, zf + side * 0.03, '#c6d0dd');
          b.box('glow', 0.3, 0.055, 0.028, x + sx * 0.275, 1.79, zf + side * 0.025, acc);
        }
      }
      break;
    }
    case 'bench': {
      b.box('lambert', 1.28, 0.12, 0.46, x, 0.44, z, '#a5845f');
      b.box('lambert', 1.28, 0.04, 0.46, x, 0.51, z, '#bd9a71');
      b.box('lambert', 0.12, 0.38, 0.4, x - 0.46, 0.19, z, '#2c3643');
      b.box('lambert', 0.12, 0.38, 0.4, x + 0.46, 0.19, z, '#2c3643');
      break;
    }
    case 'counter': {
      b.box('lambert', 1.32, 0.92, 0.74, x, 0.47, z, '#3c303e');
      b.box('lambert', 1.4, 0.09, 0.86, x, 0.965, z, '#b79a75');
      b.box('lambert', 1.4, 0.05, 0.86, x, 0.9, z, '#6d5a48');
      for (const side of [-1, 1]) {
        b.box('lambert', 0.92, 0.48, 0.03, x, 0.48, z + side * 0.385, '#2f2532');
        b.box('glow', 1.12, 0.055, 0.03, x, 0.16, z + side * 0.394, accent || '#ffb36b');
      }
      b.box('lambert', 0.1, 0.26, 0.1, x - 0.32, 1.14, z - 0.1, '#59c2ae');
      b.box('lambert', 0.09, 0.2, 0.09, x - 0.15, 1.11, z - 0.16, '#c98a56');
      b.box('lambert', 0.12, 0.15, 0.12, x + 0.28, 1.08, z + 0.12, '#8a94a8');
      break;
    }
    case 'cabinet': {
      b.box('lambert', 1.06, 1.3, 0.63, x, 0.65, z, '#3a4558');
      b.box('lambert', 1.13, 0.07, 0.7, x, 1.34, z, '#1c2637');
      for (const side of [-1, 1]) {
        const zf = z + side * 0.33;
        b.box('lambert', 0.45, 1.06, 0.03, x - 0.245, 0.67, zf, '#46546b');
        b.box('lambert', 0.45, 1.06, 0.03, x + 0.245, 0.67, zf, '#46546b');
        b.box('lambert', 0.05, 0.14, 0.045, x - 0.07, 0.72, zf + side * 0.025, '#c8d2df');
        b.box('lambert', 0.05, 0.14, 0.045, x + 0.07, 0.72, zf + side * 0.025, '#c8d2df');
      }
      break;
    }
    case 'table': {
      b.box('lambert', 1.2, 0.08, 0.78, x, 0.79, z, '#9a7c5c');
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
        b.box('lambert', 0.08, 0.75, 0.08, x + sx * 0.5, 0.375, z + sz * 0.3, '#3a2b22');
      }
      b.box('lambert', 0.28, 0.045, 0.2, x + 0.12, 0.855, z + 0.08, accent || '#ffc65c');
      b.box('lambert', 0.09, 0.12, 0.09, x - 0.3, 0.89, z - 0.14, '#e7dfd0');
      break;
    }
    default:
      break;
  }
}

function buildSignTexture(setor, title, accent) {
  const W = 640;
  const H = 176;
  const c = document.createElement('canvas');
  c.width = W;
  c.height = H;
  const g = c.getContext('2d');
  g.clearRect(0, 0, W, H);
  g.fillStyle = 'rgba(9,15,25,0.92)';
  g.beginPath();
  g.roundRect(8, 12, W - 16, H - 24, 26);
  g.fill();
  g.strokeStyle = 'rgba(255,255,255,0.12)';
  g.lineWidth = 4;
  g.stroke();
  g.fillStyle = accent;
  g.beginPath();
  g.roundRect(24, 30, 14, H - 60, 7);
  g.fill();
  g.fillStyle = accent;
  g.font = '900 30px Lato, Arial, sans-serif';
  g.textBaseline = 'middle';
  g.fillText(setor, 62, 56);
  g.fillStyle = '#f4f1e8';
  g.font = '900 66px Lato, "Arial Black", Arial, sans-serif';
  g.fillText(title.toUpperCase(), 60, 112);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

/**
 * Constrói o mundo da missão. Retorna geometria, colisores, navegação e pontos de interação.
 */
export function buildWorld(mission, scene) {
  const rng = mulberry32((mission.seed ^ 0xa511e9b3) >>> 0);
  const npcSpecs = generateNpcs(mission);
  const shortcut = SHORTCUT_CELL[mission.shortcut] || SHORTCUT_CELL['left-top'];

  // ------------------------------------------------------------- grid base
  const grid = new Uint8Array(COLS * ROWS).fill(1);
  for (let r = 9; r <= 10; r++) for (let c = 1; c <= 23; c++) grid[idx(c, r)] = 0;
  for (const room of Object.values(ROOMS)) {
    const [c1, r1, c2, r2] = room.rect;
    for (let r = r1; r <= r2; r++) for (let c = c1; c <= c2; c++) grid[idx(c, r)] = 0;
  }
  for (const [c, r] of DOOR_CELLS) grid[idx(c, r)] = 0;
  grid[idx(shortcut[0], shortcut[1])] = 0;

  // ------------------------------------------------------------- células protegidas
  const protectedSet = new Set();
  const protect = (c, r) => { if (inBounds(c, r)) protectedSet.add(ckey(c, r)); };
  const protectAround = (c, r, rad = 1) => {
    for (let dc = -rad; dc <= rad; dc++) for (let dr = -rad; dr <= rad; dr++) protect(c + dc, r + dr);
  };
  const protectCross = (c, r) => { protect(c, r); protect(c - 1, r); protect(c + 1, r); protect(c, r - 1); protect(c, r + 1); };

  // corredor e portas
  for (let c = 1; c <= 23; c++) protect(c, 9);
  for (const [c, r] of DOOR_CELLS) protectAround(c, r, 1);
  protectAround(shortcut[0], shortcut[1], 1);
  // spawn / extração / eixo central da recepção
  protectAround(CELLS.spawn[0], CELLS.spawn[1], 1);
  protectAround(CELLS.exit[0], CELLS.exit[1], 1);
  for (let r = 12; r <= 17; r++) { protect(12, r); protect(11, r); protect(13, r); }
  protect(14, 14); protect(14, 15); protect(10, 14); protect(10, 15);
  // centros das salas
  for (const [c, r] of [[4, 4], [12, 4], [20, 4], [20, 14]]) protect(c, r);
  // pontos fixos
  const stationDefs = [
    { key: 'funcionario', label: 'Traje de Funcionário', short: 'FUNCIONÁRIO', cell: CELLS.staffStation, sala: 'Vestiário', color: '#46e1d0', room: 'vestiario', icon: 'hanger' },
    { key: 'seguranca', label: 'Uniforme de Segurança', short: 'SEGURANÇA', cell: CELLS.secStation, sala: 'Escritório', color: '#7ea6ff', room: 'escritorio', icon: 'shield' },
  ];
  for (const s of stationDefs) protectCross(s.cell[0], s.cell[1]);
  const lootCell = mission.lootCell;
  protectCross(lootCell[0], lootCell[1]);
  // waypoints dos NPCs
  for (const spec of npcSpecs) {
    for (const [c, r] of spec.waypoints) {
      protect(c, r);
      // corredor das rotas: protege vizinhos imediatos para não estrangular passagens
      if (r === 9 || r === 10) protect(c, r);
      else protectAround(c, r, 0);
    }
  }

  // ------------------------------------------------------------- suprimentos
  let supplyCell = null;
  for (const [c, r] of SUPPLY_CANDIDATES) {
    if (grid[idx(c, r)] === 0 && !protectedSet.has(ckey(c, r))) { supplyCell = [c, r]; break; }
  }
  if (!supplyCell) {
    for (const c of [11, 13, 14, 3, 10, 18, 21]) {
      for (const r of [13, 15, 17, 6, 7, 2]) {
        if (grid[idx(c, r)] === 0 && !protectedSet.has(ckey(c, r))) { supplyCell = [c, r]; break; }
      }
      if (supplyCell) break;
    }
  }
  if (!supplyCell) supplyCell = [13, 17];
  protect(supplyCell[0], supplyCell[1]);
  protectCross(supplyCell[0], supplyCell[1]);

  // ------------------------------------------------------------- seleção de props
  const blocked = new Uint8Array(grid);
  const propList = [];
  const tryAddProp = (slot, extra = {}) => {
    const i = idx(slot.c, slot.r);
    if (grid[i] !== 0 || blocked[i] === 1) return false;
    if (protectedSet.has(ckey(slot.c, slot.r))) return false;
    const spec = PROP_SPECS[slot.type];
    if (!spec) return false;
    const w = cellToWorld(slot.c, slot.r);
    const p = { ...slot, ...extra, x: w.x, z: w.z, variant: Math.floor(rng() * 7) };
    propList.push(p);
    blocked[i] = 1;
    return true;
  };

  // estações de disfarce
  for (const s of stationDefs) {
    const w = cellToWorld(s.cell[0], s.cell[1]);
    const p = { c: s.cell[0], r: s.cell[1], type: 'locker', accent: s.color, stationKey: s.key, variant: 0, x: w.x, z: w.z };
    propList.push(p);
    blocked[idx(s.cell[0], s.cell[1])] = 1;
  }
  // pedestal da pasta de dados
  const lootPos = cellToWorld(lootCell[0], lootCell[1]);
  const lootProp = { c: lootCell[0], r: lootCell[1], type: 'lootPedestal', variant: 0, x: lootPos.x, z: lootPos.z };
  propList.push(lootProp);
  blocked[idx(lootCell[0], lootCell[1])] = 1;

  for (const [roomId, slots] of Object.entries(ROOM_SLOTS)) {
    const baseCount = { arquivo: 4, terraco: 4, servidores: 5, vestiario: 3, recepcao: 3, escritorio: 4 }[roomId] || 3;
    const want = baseCount + (rng() < 0.35 ? 1 : 0);
    const pool = [...slots];
    for (let i = pool.length - 1; i > 0; i--) {
      const j = Math.floor(rng() * (i + 1));
      [pool[i], pool[j]] = [pool[j], pool[i]];
    }
    let added = 0;
    for (const slot of pool) {
      if (added >= want) break;
      if (tryAddProp(slot)) added++;
    }
  }
  // caixas variáveis no corredor (metade sul, sempre deixando a faixa norte livre)
  const cratePool = [...CORRIDOR_CRATE_SLOTS];
  const crateWant = 1 + (rng() < 0.55 ? 1 : 0);
  let cratesAdded = 0;
  while (cratesAdded < crateWant && cratePool.length) {
    const k = Math.floor(rng() * cratePool.length);
    const slot = cratePool.splice(k, 1)[0];
    if (tryAddProp(slot)) cratesAdded++;
  }
  // garante que o corredor não fique sem cobertura nenhuma
  if (cratesAdded === 0) {
    for (const slot of CORRIDOR_CRATE_SLOTS) { if (tryAddProp(slot)) break; }
  }

  // ------------------------------------------------------------- colisores
  const colliders = [];
  for (let r = 0; r < ROWS; r++) {
    for (let c = 0; c < COLS; c++) {
      if (grid[idx(c, r)] === 1) {
        // parede relevante: vizinha (8-dir) de piso
        let touches = false;
        for (let dc = -1; dc <= 1 && !touches; dc++) for (let dr = -1; dr <= 1; dr++) {
          const cc = c + dc, rr = r + dr;
          if (inBounds(cc, rr) && grid[idx(cc, rr)] === 0) { touches = true; break; }
        }
        if (touches) {
          const w = cellToWorld(c, r);
          colliders.push({ x: w.x, z: w.z, hx: CELL / 2, hz: CELL / 2, h: WALL_H, kind: 'wall' });
        }
      }
    }
  }
  for (const p of propList) {
    const spec = PROP_SPECS[p.type];
    if (p.type === 'lootPedestal') {
      colliders.push({ x: p.x, z: p.z, hx: 0.38, hz: 0.32, h: 0.86, kind: 'loot' });
    } else if (spec) {
      colliders.push({ x: p.x, z: p.z, hx: spec.w / 2, hz: spec.d / 2, h: spec.h, kind: p.type });
    }
  }

  // ------------------------------------------------------------- visuais
  const group = new THREE.Group();
  group.name = 'world';
  scene.add(group);
  const b = new GeoBuilder();

  // piso externo
  b.box('lambert', 160, 0.2, 160, 0, -0.28, 0, '#060b13');

  // piso por célula (xadrez sutil + cor por ambiente)
  for (let r = 0; r < ROWS; r++) {
    for (let c = 0; c < COLS; c++) {
      if (grid[idx(c, r)] !== 0) continue;
      let roomId = 'corredor';
      if (!(r === 8 || r === 11 || (r >= 9 && r <= 10))) {
        for (const room of Object.values(ROOMS)) {
          const [c1, r1, c2, r2] = room.rect;
          if (c >= c1 && c <= c2 && r >= r1 && r <= r2) { roomId = room.id; break; }
        }
      }
      const pal = FLOOR_COLORS[roomId] || FLOOR_COLORS.corredor;
      let color = pal[(c + r) % 2];
      if (r === 8 || r === 11 || grid[idx(c, r)] === 0 && (r === 9 || r === 10)) color = FLOOR_COLORS.corredor[(c + r) % 2];
      if (c === shortcut[0] && r === shortcut[1]) color = '#33485f';
      const w = cellToWorld(c, r);
      b.box('lambert', CELL, 0.1, CELL, w.x, -0.05, w.z, color);
    }
  }

  // faixas de cor nos pisos das salas (tapetes geométricos)
  for (const room of Object.values(ROOMS)) {
    const [c1, r1, c2, r2] = room.rect;
    const a = cellToWorld(c1, r1);
    const z = cellToWorld(c2, r2);
    const cx = (a.x + z.x) / 2;
    const cz = (a.z + z.z) / 2;
    const w = (z.x - a.x) + CELL;
    const d = (z.z - a.z) + CELL;
    b.box('lambert', w - 1.6, 0.02, 0.08, cx, 0.012, cz - 0.7, room.cor);
    b.box('lambert', w - 1.6, 0.02, 0.08, cx, 0.012, cz + 0.7, room.cor);
  }

  // paredes
  for (let r = 0; r < ROWS; r++) {
    for (let c = 0; c < COLS; c++) {
      if (grid[idx(c, r)] !== 1) continue;
      let touches = false;
      for (let dc = -1; dc <= 1 && !touches; dc++) for (let dr = -1; dr <= 1; dr++) {
        const cc = c + dc, rr = r + dr;
        if (inBounds(cc, rr) && grid[idx(cc, rr)] === 0) { touches = true; break; }
      }
      if (!touches) continue;
      const w = cellToWorld(c, r);
      b.box('lambert', CELL, WALL_H, CELL, w.x, WALL_H / 2, w.z, '#1d2a3d');
      b.box('lambert', CELL + 0.02, 1.06, CELL + 0.02, w.x, 0.53, w.z, '#172234');
      b.box('lambert', CELL + 0.035, 0.065, CELL + 0.035, w.x, 1.08, w.z, '#31496a');
      b.box('lambert', CELL + 0.05, 0.12, CELL + 0.05, w.x, WALL_H - 0.02, w.z, '#3c587a');
    }
  }
  // soleiras iluminadas nas portas (marcam os vãos sem fechar a visão)
  for (const [c, r] of DOOR_CELLS) {
    const w = cellToWorld(c, r);
    const horizontal = (r === 8 || r === 11);
    b.box('glow', horizontal ? CELL - 0.3 : 0.12, 0.025, horizontal ? 0.12 : CELL - 0.3, w.x, 0.03, w.z, '#ffd58a');
  }

  // props
  for (const p of propList) {
    if (p.type === 'lootPedestal') {
      b.box('lambert', 0.72, 0.8, 0.6, p.x, 0.4, p.z, '#24374c');
      b.box('lambert', 0.78, 0.06, 0.66, p.x, 0.83, p.z, '#3d5a78');
      b.box('glow', 0.5, 0.03, 0.06, p.x, 0.86, p.z + 0.26, '#ffcf5c');
    } else {
      buildPropVisual(b, p.type, p.x, p.z, p.accent || null, p.variant || 0);
    }
  }
  // silhueta urbana externa (sem colisão)
  const cityBlocks = [
    [-24, -19, 9, 7, 9], [-11, -25, 11, 7, 14], [4, -25, 9, 7, 11], [17, -23, 8, 7, 16],
    [26, -11, 7, 9, 10], [27, 4, 7, 8, 13], [24, 17, 10, 7, 9], [10, 23, 12, 7, 12],
    [-6, 23, 8, 7, 15], [-21, 20, 8, 6, 9], [-27, 5, 6, 9, 12], [-26, -6, 6, 8, 15],
  ];
  const winCols = ['#c1934f', '#4f9b96', '#b7864b', '#6d7fb8'];
  cityBlocks.forEach(([cx, cz, w, d, h], bi) => {
    b.box('lambert', w, h, d, cx, h / 2 - 0.1, cz, '#0d1726');
    b.box('lambert', w + 0.3, 0.3, d + 0.3, cx, h - 0.1, cz, '#17263b');
    const faceZ = cz > 0 ? cz - d / 2 - 0.02 : cz + d / 2 + 0.02;
    const faceX = cx > 0 ? cx - w / 2 - 0.02 : cx + w / 2 + 0.02;
    for (let row = 0; row < 3; row++) {
      const yy = h * (0.3 + row * 0.22);
      for (let k = 0; k < 3; k++) {
        if ((row + k + bi) % 3 === 1) continue;
        const off = (k - 1) * (w * 0.28);
        b.box('glow', w * 0.16, 0.16, 0.04, cx + off, yy, faceZ, winCols[(bi + row + k) % winCols.length]);
        b.box('glow', 0.04, 0.16, d * 0.16, faceX, yy, cz + off * (d / w), winCols[(bi + row + k + 1) % winCols.length]);
      }
    }
  });

  b.build(group);

  // placas de ambiente
  const signTextures = [];
  const signMeshes = [];
  let signIndex = 0;
  for (const room of Object.values(ROOMS)) {
    signIndex++;
    const [c1, r1, c2] = room.rect;
    const top = r1 < 9;
    const tex = buildSignTexture(`SETOR 0${signIndex}`, room.nome, room.cor);
    signTextures.push(tex);
    const mat = new THREE.MeshBasicMaterial({ map: tex, transparent: true, toneMapped: false });
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(2.7, 0.74), mat);
    const x = ((c1 + c2) / 2 - 12) * CELL;
    mesh.position.set(x, 1.18, top ? -12.705 : 12.705);
    if (!top) mesh.rotation.y = Math.PI;
    group.add(mesh);
    signMeshes.push(mesh);
  }

  // ------------------------------------------------------------- anéis de marcação
  const torusGeo = new THREE.TorusGeometry(0.72, 0.045, 6, 28);
  const stationObjs = stationDefs.map((s, i) => {
    const pos = cellToWorld(s.cell[0], s.cell[1]);
    const mat = new THREE.MeshBasicMaterial({ color: s.color, transparent: true, opacity: 0.85, toneMapped: false });
    const ring = new THREE.Mesh(torusGeo, mat);
    ring.rotation.x = -Math.PI / 2;
    ring.position.set(pos.x, 0.045, pos.z);
    ring.scale.set(1.18, 1.18, 1);
    ring.renderOrder = 3;
    group.add(ring);
    const sprite = null;
    return { ...s, x: pos.x, z: pos.z, ring, ringMat: mat, owned: false, equipped: false };
  });

  // extração: anel, disco e coluna de luz
  const exitPos = cellToWorld(CELLS.exit[0], CELLS.exit[1]);
  const exitGroup = new THREE.Group();
  exitGroup.position.set(exitPos.x, 0, exitPos.z);
  const exitRingMat = new THREE.MeshBasicMaterial({ color: '#6a7b91', transparent: true, opacity: 0.5, toneMapped: false });
  const exitRing = new THREE.Mesh(new THREE.TorusGeometry(0.86, 0.07, 6, 32), exitRingMat);
  exitRing.rotation.x = -Math.PI / 2;
  exitRing.position.y = 0.055;
  exitGroup.add(exitRing);
  const exitDiscMat = new THREE.MeshBasicMaterial({ color: '#6a7b91', transparent: true, opacity: 0.08, depthWrite: false, toneMapped: false });
  const exitDisc = new THREE.Mesh(new THREE.CircleGeometry(0.8, 28), exitDiscMat);
  exitDisc.rotation.x = -Math.PI / 2;
  exitDisc.position.y = 0.03;
  exitGroup.add(exitDisc);
  const exitColMat = new THREE.MeshBasicMaterial({ color: '#6a7b91', transparent: true, opacity: 0.04, depthWrite: false, side: THREE.DoubleSide, toneMapped: false });
  const exitCol = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.74, 2.3, 18, 1, true), exitColMat);
  exitCol.position.y = 1.18;
  exitGroup.add(exitCol);
  group.add(exitGroup);
  const exit = {
    cell: CELLS.exit, x: exitPos.x, z: exitPos.z, active: false,
    ring: exitRing, ringMat: exitRingMat, discMat: exitDiscMat, colMat: exitColMat, col: exitCol,
  };

  // ------------------------------------------------------------- objetos coletáveis (malhas próprias)
  // pasta de dados
  const lootGroup = new THREE.Group();
  lootGroup.position.set(lootPos.x, 0.86, lootPos.z);
  const leather = new THREE.MeshLambertMaterial({ color: '#a87445' });
  const darkMat = new THREE.MeshLambertMaterial({ color: '#2a2019' });
  const goldMat = new THREE.MeshLambertMaterial({ color: '#ffd15c' });
  const caseBody = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.36, 0.2), leather);
  caseBody.position.y = 0.2;
  const caseTop = new THREE.Mesh(new THREE.BoxGeometry(0.64, 0.06, 0.22), darkMat);
  caseTop.position.y = 0.39;
  const caseHandle = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.05, 0.07), darkMat);
  caseHandle.position.set(0, 0.45, 0);
  const caseClasp = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.09, 0.04), goldMat);
  caseClasp.position.set(0, 0.25, 0.105);
  const caseGlow = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.025, 0.02), new THREE.MeshBasicMaterial({ color: '#ffd15c', toneMapped: false }));
  caseGlow.position.set(0, 0.1, 0.105);
  lootGroup.add(caseBody, caseTop, caseHandle, caseClasp, caseGlow);
  group.add(lootGroup);
  const loot = { cell: lootCell, x: lootPos.x, z: lootPos.z, collected: false, group: lootGroup };

  // caixa de iscas
  const supPos = cellToWorld(supplyCell[0], supplyCell[1]);
  const supplyGroup = new THREE.Group();
  supplyGroup.position.set(supPos.x, 0.02, supPos.z);
  const supBody = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.5, 0.5), new THREE.MeshLambertMaterial({ color: '#2d5668' }));
  supBody.position.y = 0.25;
  const supLid = new THREE.Mesh(new THREE.BoxGeometry(0.63, 0.08, 0.55), new THREE.MeshLambertMaterial({ color: '#1a3545' }));
  supLid.position.y = 0.52;
  const supPlusA = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.075, 0.03), new THREE.MeshBasicMaterial({ color: '#72f0e2', toneMapped: false }));
  supPlusA.position.set(0, 0.27, 0.258);
  const supPlusB = new THREE.Mesh(new THREE.BoxGeometry(0.075, 0.32, 0.03), new THREE.MeshBasicMaterial({ color: '#72f0e2', toneMapped: false }));
  supPlusB.position.set(0, 0.27, 0.258);
  const supTopGlow = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.02, 0.06), new THREE.MeshBasicMaterial({ color: '#72f0e2', toneMapped: false }));
  supTopGlow.position.set(0, 0.565, 0);
  supplyGroup.add(supBody, supLid, supPlusA, supPlusB, supTopGlow);
  group.add(supplyGroup);
  const supply = { cell: supplyCell, x: supPos.x, z: supPos.z, collected: false, group: supplyGroup };

  // ------------------------------------------------------------- iluminação
  const hemi = new THREE.HemisphereLight('#b9d4ff', '#3a2f2b', 1.35);
  const ambient = new THREE.AmbientLight('#5f789c', 0.55);
  const sun = new THREE.DirectionalLight('#ffe2c0', 2.2);
  sun.position.set(9, 18, 7);
  const rim = new THREE.DirectionalLight('#6aa7ff', 0.85);
  rim.position.set(-11, 10, -9);
  group.add(hemi, ambient, sun, rim);

  // ------------------------------------------------------------- navegação
  function nearestFreeCell(c, r, maxR = 6) {
    const cc = Math.max(0, Math.min(COLS - 1, Math.round(c)));
    const rr = Math.max(0, Math.min(ROWS - 1, Math.round(r)));
    for (let rad = 0; rad <= maxR; rad++) {
      for (let dr = -rad; dr <= rad; dr++) {
        for (let dc = -rad; dc <= rad; dc++) {
          if (Math.max(Math.abs(dc), Math.abs(dr)) !== rad) continue;
          const x = cc + dc, y = rr + dr;
          if (inBounds(x, y) && grid[idx(x, y)] === 0 && blocked[idx(x, y)] === 0) return [x, y];
        }
      }
    }
    return null;
  }

  function findPath(start, goal) {
    const sc = Math.max(0, Math.min(COLS - 1, start[0]));
    const sr = Math.max(0, Math.min(ROWS - 1, start[1]));
    let gc = Math.max(0, Math.min(COLS - 1, goal[0]));
    let gr = Math.max(0, Math.min(ROWS - 1, goal[1]));
    if (blocked[idx(gc, gr)] === 1) {
      const nf = nearestFreeCell(gc, gr, 5);
      if (!nf) return [[sc, sr]];
      [gc, gr] = nf;
    }
    if (blocked[idx(sc, sr)] === 1) {
      const nf = nearestFreeCell(sc, sr, 3);
      if (!nf) return [[sc, sr]];
      return [[sc, sr], ...findPath(nf, [gc, gr])];
    }
    const prev = new Int16Array(COLS * ROWS).fill(-1);
    const q = new Int16Array(COLS * ROWS);
    let head = 0, tail = 0;
    const startI = idx(sc, sr), goalI = idx(gc, gr);
    prev[startI] = -2;
    q[tail++] = startI;
    while (head < tail) {
      const cur = q[head++];
      if (cur === goalI) break;
      const c = cur % COLS, r = (cur / COLS) | 0;
      const nbs = [[c + 1, r], [c - 1, r], [c, r + 1], [c, r - 1]];
      for (const [nc, nr] of nbs) {
        if (!inBounds(nc, nr)) continue;
        const ni = idx(nc, nr);
        if (blocked[ni] === 1 || prev[ni] !== -1) continue;
        prev[ni] = cur;
        q[tail++] = ni;
      }
    }
    if (prev[goalI] === -1) return [[sc, sr]];
    const path = [];
    let cur = goalI;
    while (cur !== -2 && cur !== -1) {
      path.push([cur % COLS, (cur / COLS) | 0]);
      cur = prev[cur];
    }
    path.reverse();
    return path;
  }

  // ------------------------------------------------------------- colisão / visão
  function resolveMove(pos, dx, dz, radius) {
    pos.x += dx;
    for (const c of colliders) {
      if (pos.x > c.x - c.hx - radius && pos.x < c.x + c.hx + radius &&
          pos.z > c.z - c.hz - radius && pos.z < c.z + c.hz + radius) {
        if (dx > 0) pos.x = c.x - c.hx - radius;
        else if (dx < 0) pos.x = c.x + c.hx + radius;
      }
    }
    pos.z += dz;
    for (const c of colliders) {
      if (pos.x > c.x - c.hx - radius && pos.x < c.x + c.hx + radius &&
          pos.z > c.z - c.hz - radius && pos.z < c.z + c.hz + radius) {
        if (dz > 0) pos.z = c.z - c.hz - radius;
        else if (dz < 0) pos.z = c.z + c.hz + radius;
      }
    }
    pos.x = Math.max(-18.1, Math.min(18.1, pos.x));
    pos.z = Math.max(-13.6, Math.min(13.6, pos.z));
    return pos;
  }

  function segmentHitsBox(x1, z1, x2, z2, c) {
    const minX = c.x - c.hx, maxX = c.x + c.hx;
    const minZ = c.z - c.hz, maxZ = c.z + c.hz;
    if (Math.max(x1, x2) < minX || Math.min(x1, x2) > maxX || Math.max(z1, z2) < minZ || Math.min(z1, z2) > maxZ) return false;
    const dx = x2 - x1, dz = z2 - z1;
    let tmin = 0, tmax = 1;
    if (Math.abs(dx) < 1e-8) {
      if (x1 < minX || x1 > maxX) return false;
    } else {
      let t1 = (minX - x1) / dx, t2 = (maxX - x1) / dx;
      if (t1 > t2) [t1, t2] = [t2, t1];
      tmin = Math.max(tmin, t1);
      tmax = Math.min(tmax, t2);
      if (tmin > tmax) return false;
    }
    if (Math.abs(dz) < 1e-8) {
      if (z1 < minZ || z1 > maxZ) return false;
    } else {
      let t1 = (minZ - z1) / dz, t2 = (maxZ - z1) / dz;
      if (t1 > t2) [t1, t2] = [t2, t1];
      tmin = Math.max(tmin, t1);
      tmax = Math.min(tmax, t2);
      if (tmin > tmax) return false;
    }
    return true;
  }

  /** Linha de visão bloqueada por paredes e coberturas (baixas só bloqueiam se o jogador agachar). */
  function segmentBlocked(x1, z1, x2, z2, crouched = false) {
    const minH = crouched ? 0.72 : 1.5;
    for (const c of colliders) {
      if (c.h < minH) continue;
      if (segmentHitsBox(x1, z1, x2, z2, c)) return true;
    }
    return false;
  }

  function cameraBlocked(x, y, z, pad = 0.22) {
    if (y < 0.32) return true;
    for (const c of colliders) {
      // Móveis altos podem ficar entre a câmera e o agente sem puxar a câmera para dentro do cenário.
      if (c.kind !== 'wall') continue;
      if (y > c.h + 0.12) continue;
      if (Math.abs(x - c.x) < c.hx + pad && Math.abs(z - c.z) < c.hz + pad) return true;
    }
    return false;
  }

  function circleBlocked(x, z, radius = 0.3, y = 0.6) {
    for (const c of colliders) {
      if (c.h < y) continue;
      const nx = Math.max(c.x - c.hx, Math.min(x, c.x + c.hx));
      const nz = Math.max(c.z - c.hz, Math.min(z, c.z + c.hz));
      const dx = x - nx, dz = z - nz;
      if (dx * dx + dz * dz < radius * radius) return true;
    }
    return false;
  }

  // ------------------------------------------------------------- estados visuais
  function setExitActive(active) {
    exit.active = active;
    const col = active ? '#56f0a1' : '#6a7b91';
    exitRingMat.color.set(col);
    exitDiscMat.color.set(col);
    exitColMat.color.set(col);
    exitRingMat.opacity = active ? 0.95 : 0.48;
    exitDiscMat.opacity = active ? 0.2 : 0.07;
    exitColMat.opacity = active ? 0.11 : 0.035;
  }

  function update(time, dt) {
    for (let i = 0; i < stationObjs.length; i++) {
      const s = stationObjs[i];
      const pulse = 1 + Math.sin(time * 2.0 + i * 1.7) * 0.035;
      s.ring.scale.set(1.18 * pulse, 1.18 * pulse, 1);
      s.ringMat.opacity = 0.62 + Math.sin(time * 2.0 + i * 1.7) * 0.2;
    }
    if (exit.active) {
      const pulse = 1 + Math.sin(time * 3.0) * 0.045;
      exitRing.scale.set(pulse, pulse, 1);
      exitCol.rotation.y += dt * 0.45;
      exitDiscMat.opacity = 0.17 + Math.sin(time * 3.0) * 0.05;
    } else {
      exitRing.scale.set(1, 1, 1);
    }
    if (loot.group.visible) {
      loot.group.rotation.y = Math.sin(time * 1.1) * 0.12;
    }
    if (supply.group.visible) {
      supply.group.position.y = 0.02 + Math.sin(time * 2.2) * 0.025;
    }
  }

  function dispose() {
    scene.remove(group);
    group.traverse((o) => {
      if (o.isMesh) {
        if (o.geometry && !o.geometry.userData?.shared) o.geometry.dispose?.();
        if (o.material) {
          if (o.material.map && signTextures.includes(o.material.map)) o.material.map.dispose();
          o.material.dispose?.();
        }
      }
    });
    signTextures.forEach((t) => t.dispose?.());
    torusGeo.dispose();
  }

  setExitActive(false);

  return {
    group, grid, blocked, colliders, rooms: ROOMS, npcSpecs,
    stations: stationObjs, loot, supply, exit, shortcut, supplyCell,
    cellToWorld, worldToCell, findPath, nearestFreeCell, resolveMove,
    segmentBlocked, cameraBlocked, circleBlocked, setExitActive, update, dispose,
    cols: COLS, rows: ROWS,
  };
}
