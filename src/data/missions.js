// SOMBRA FREELANCE — conteúdo original de campanha e gerador de missões.
// Nenhum nome, marca, mapa ou personagem de terceiros é utilizado aqui.

export const CELL = 1.5;
export const GRID_COLS = 25;
export const GRID_ROWS = 19;

export const ROOMS = {
  arquivo: { id: 'arquivo', nome: 'Arquivo', rect: [1, 1, 7, 7], cor: '#62c8ff' },
  terraco: { id: 'terraco', nome: 'Terraço', rect: [9, 1, 15, 7], cor: '#ffc65c' },
  servidores: { id: 'servidores', nome: 'Servidores', rect: [17, 1, 23, 7], cor: '#50e3c2' },
  vestiario: { id: 'vestiario', nome: 'Vestiário', rect: [1, 12, 7, 17], cor: '#b49cff' },
  recepcao: { id: 'recepcao', nome: 'Recepção', rect: [9, 12, 15, 17], cor: '#ff9873' },
  escritorio: { id: 'escritorio', nome: 'Escritório', rect: [17, 12, 23, 17], cor: '#ff86a1' },
};

export const CELLS = {
  spawn: [11, 14],
  exit: [12, 13],
  staffStation: [2, 16],
  secStation: [22, 16],
  loot: {
    arquivo: [4, 6],
    terraco: [12, 6],
    servidores: [20, 6],
    escritorio: [22, 13],
  },
};

export const SINDICATOS = [
  {
    id: 'coral',
    ordem: 1,
    nome: 'Sindicato Coral',
    tema: 'Rede hoteleira e lavagem de ativos',
    resumo: 'Controla hotéis de luxo e financia a própria impunidade com reservas falsas.',
    cor: '#ff6b6b',
    cor2: '#ffb36b',
    alvo: {
      nome: 'Mira Vasconcelos',
      cargo: 'Gestora de hospitalidade',
      descricao: 'Move hóspedes ilustres e maletas sigilosas sem deixar rastro nos livros.',
    },
    locais: ['Hotel Coral', 'Casa Coral', 'Mirante Coral'],
    salasAlvo: ['terraco', 'escritorio'],
    tempoLimite: 200,
    recompensaBase: 500,
    dificuldade: 1,
  },
  {
    id: 'ima',
    ordem: 2,
    nome: 'Rede Ímã',
    tema: 'Logística clandestina',
    resumo: 'Transporta cargas sigilosas por rotas que não existem nos sistemas.',
    cor: '#46e1d0',
    cor2: '#5ea8ff',
    alvo: {
      nome: 'Dante Ferraz',
      cargo: 'Coordenador de rotas',
      descricao: 'Despacha remessas ilegais e apaga registros de carga antes de qualquer auditoria.',
    },
    locais: ['Entreposto Ímã', 'Galpão Ímã', 'Central Ímã'],
    salasAlvo: ['arquivo', 'servidores'],
    tempoLimite: 230,
    recompensaBase: 750,
    dificuldade: 2,
  },
  {
    id: 'vertice',
    ordem: 3,
    nome: 'Clube Vértice',
    tema: 'Clube privado e chantagem',
    resumo: 'Coleciona segredos de autoridades entre uísque e apostas altas.',
    cor: '#ffc65c',
    cor2: '#ff8c5a',
    alvo: {
      nome: 'Yara Monteiro',
      cargo: 'Presidente do conselho',
      descricao: 'Usa informações privilegiadas para dobrar votos, contratos e silêncios.',
    },
    locais: ['Clube Vértice', 'Casa Vértice', 'Círculo Vértice'],
    salasAlvo: ['escritorio', 'terraco'],
    tempoLimite: 260,
    recompensaBase: 1000,
    dificuldade: 3,
  },
];

export const OPERACOES = [
  'Água Mansa', 'Vidro Frio', 'Névoa Escarlate', 'Cobre Vivo', 'Ruído Neutro',
  'Seda Oculto', 'Eclipse Silencioso', 'Coral Tardio', 'Ímã Partido', 'Vértice Cego',
  'Âmbar Noturno', 'Prisma Morto', 'Sinal Falso', 'Chuva Seca', 'Pulso Zero',
];

export const ROLE_META = {
  alvo: { rotulo: 'Alvo', visao: 9.6, fov: 84, velocidade: 1.3 },
  seguranca: { rotulo: 'Segurança', visao: 11.4, fov: 80, velocidade: 1.42 },
  funcionario: { rotulo: 'Funcionário', visao: 9.0, fov: 82, velocidade: 1.26 },
  convidado: { rotulo: 'Convidado', visao: 8.2, fov: 78, velocidade: 1.16 },
};

// Multiplicadores de (taxa de suspeita, alcance de visão) por disfarce do jogador.
export const TRUST_RULES = {
  alvo: {
    civil: { rate: 0.72, range: 0.82 },
    funcionario: { rate: 0.30, range: 0.46 },
    seguranca: { rate: 0.34, range: 0.50 },
  },
  seguranca: {
    civil: { rate: 1.0, range: 1.0 },
    funcionario: { rate: 0.72, range: 0.82 },
    seguranca: { rate: 0.28, range: 0.42 },
  },
  funcionario: {
    civil: { rate: 1.0, range: 1.0 },
    funcionario: { rate: 0.28, range: 0.42 },
    seguranca: { rate: 0.70, range: 0.80 },
  },
  convidado: {
    civil: { rate: 0.55, range: 0.68 },
    funcionario: { rate: 0.38, range: 0.48 },
    seguranca: { rate: 0.38, range: 0.48 },
  },
};

export const DISFARCES = {
  civil: { nome: 'Civil', descricao: 'Roupas discretas, sem credencial.' },
  funcionario: { nome: 'Funcionário', descricao: 'Uniforme verde-água com crachá.' },
  seguranca: { nome: 'Segurança', descricao: 'Colete azul-marinho com faixa refletiva.' },
};

export function mulberry32(seed) {
  let a = seed >>> 0;
  return function rng() {
    a |= 0;
    a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function hashString(str) {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

const pick = (rng, arr) => arr[Math.floor(rng() * arr.length) % arr.length];

const PISTAS = {
  terraco: 'O alvo costuma circular pelo Terraço, entre os convidados.',
  escritorio: 'O alvo despacha do Escritório, no canto sudeste do prédio.',
  arquivo: 'O alvo confere registros no Arquivo, na ala noroeste.',
  servidores: 'O alvo supervisiona a sala de Servidores, a nordeste.',
};

/**
 * Gera uma missão determinística por sindicato + tentativa concluída.
 * O mesmo runIndex produz sempre a mesma variante (seed, salas e recompensas).
 */
export function generateMission(syndicateId, runIndex = 0) {
  const s = SINDICATOS.find((x) => x.id === syndicateId) || SINDICATOS[0];
  const seed = (hashString(`${s.id}:${runIndex}`) + s.ordem * 7919) >>> 0;
  const rng = mulberry32(seed);
  const roomAlvo = pick(rng, s.salasAlvo);
  const local = pick(rng, s.locais);
  const opBase = pick(rng, OPERACOES);
  const shortcuts = ['left-top', 'right-top', 'left-bottom', 'right-bottom'];
  const shortcut = pick(rng, shortcuts);
  const supplyCells = [[6, 13], [14, 15], [4, 15], [18, 16], [18, 13], [20, 7]];
  let supplyCell = pick(rng, supplyCells);
  if (supplyCell[0] === 18 && supplyCell[1] === 13 && roomAlvo === 'escritorio') supplyCell = [14, 15];

  return {
    id: `${s.id}-${runIndex}`,
    runIndex,
    seed,
    sindicatoId: s.id,
    sindicato: s,
    titulo: `Operação ${opBase}`,
    local,
    alvo: { ...s.alvo },
    roomAlvo,
    roomAlvoLabel: ROOMS[roomAlvo].nome,
    pista: PISTAS[roomAlvo],
    tempoLimite: s.tempoLimite,
    recompensaBase: s.recompensaBase,
    dificuldade: s.dificuldade,
    shortcut,
    supplyCell,
    lootCell: CELLS.loot[roomAlvo],
    uniformes: {
      funcionario: { cell: CELLS.staffStation, sala: 'vestiario', nome: 'Vestiário' },
      seguranca: { cell: CELLS.secStation, sala: 'escritorio', nome: 'Escritório' },
    },
  };
}

export function isUnlocked(state, syndicateId) {
  const idx = SINDICATOS.findIndex((s) => s.id === syndicateId);
  if (idx <= 0) return true;
  const prev = SINDICATOS[idx - 1];
  return (state.completed?.[prev.id] || 0) > 0;
}

export function syndicateById(id) {
  return SINDICATOS.find((s) => s.id === id) || SINDICATOS[0];
}

// ---------------------------------------------------------------------------
// Gerador de NPCs, rotinas e pontos de patrulha (células do grid)
// ---------------------------------------------------------------------------
const TARGET_CENTERS = {
  arquivo: [4, 4],
  terraco: [12, 4],
  servidores: [20, 4],
  escritorio: [20, 14],
};

const TARGET_PATROLS = {
  arquivo: [[2, 2], [6, 2]],
  terraco: [[10, 2], [14, 2]],
  servidores: [[18, 2], [22, 2]],
  escritorio: [[18, 13], [20, 15]],
};

const GUARD_ROOM_PAIRS = {
  arquivo: [[2, 5], [6, 5]],
  terraco: [[10, 5], [14, 5]],
  servidores: [[18, 5], [22, 5]],
  escritorio: [[18, 13], [18, 15]],
};

const GUARD_PATROLS = {
  center: [[8, 9], [16, 9], [16, 10], [8, 10]],
  leftLoop: [[5, 9], [5, 6], [2, 3], [2, 6]],
  rightLoop: [[19, 9], [19, 6], [23, 3], [23, 6]],
  southLeft: [[4, 10], [5, 13], [2, 13], [6, 13], [5, 9]],
  southRight: [[20, 10], [19, 13], [20, 16], [18, 16]],
};

const STAFF_PATROLS = {
  vestiario: [[2, 13], [4, 13], [6, 13]],
  recepcao: [[10, 15], [14, 15], [14, 13], [10, 13]],
  arquivo: [[2, 6], [6, 6], [6, 2], [2, 2]],
  terraco: [[10, 5], [14, 5], [14, 2], [10, 2]],
};

const GUEST_PATROLS = [
  [[10, 13], [14, 13], [14, 15], [10, 15]],
  [[11, 9], [11, 2], [14, 2], [14, 9]],
];

const NOMES_FUNCIONARIOS = [
  'Bento Aguiar', 'Célia Prado', 'Dario Lemos', 'Eva Nogueira', 'Fábio Arantes',
  'Gaia Simões', 'Hélio Tavares', 'Íris Camargo', 'Joca Teixeira', 'Luzia Barreto',
];
const NOMES_SEGURANCAS = [
  'Rocha', 'Vilar', 'Sampaio', 'Bastos', 'Moura', 'Coutinho', 'Peixoto', 'Guedes',
];
const NOMES_CONVIDADOS = [
  'Alice Furtado', 'Caio Bittencourt', 'Bruna Seixas', 'Théo Valadares', 'Nara Quirino',
  'Otávio Pacheco', 'Lia Monteiro', 'Rui Albergaria',
];

function rotateToFree(waypoints, used) {
  if (!used) return waypoints;
  for (let i = 0; i < waypoints.length; i++) {
    const key = waypoints[i].join(',');
    if (!used.has(key)) {
      const rotated = [...waypoints.slice(i), ...waypoints.slice(0, i)];
      used.add(key);
      return rotated;
    }
  }
  return waypoints;
}

export function generateNpcs(mission) {
  const rng = mulberry32((mission.seed ^ 0x9e3779b9) >>> 0);
  const used = new Set();
  const npcs = [];
  const push = (spec) => {
    npcs.push(spec);
  };

  // --- Alvo -----------------------------------------------------------------
  const center = TARGET_CENTERS[mission.roomAlvo];
  const alvoPatrulha = rng() < 0.58;
  let targetWp;
  if (alvoPatrulha) {
    targetWp = [center, ...TARGET_PATROLS[mission.roomAlvo]];
  } else {
    targetWp = [center];
  }
  used.add(center.join(','));
  push({
    id: 'alvo',
    role: 'alvo',
    nome: mission.alvo.nome,
    cargo: mission.alvo.cargo,
    waypoints: targetWp,
    stationary: !alvoPatrulha,
    fovBase: (rng() * 0.2 - 0.1),
    variant: mission.sindicato.ordem - 1,
  });

  // --- Seguranças -----------------------------------------------------------
  const guardCount = mission.dificuldade >= 3 ? 4 : 3;
  const corridorLoop = [
    [...GUARD_PATROLS.center],
    [...GUARD_PATROLS.southLeft],
    [...GUARD_PATROLS.southRight],
    [...GUARD_PATROLS.leftLoop],
    [...GUARD_PATROLS.rightLoop],
  ];
  // Um guarda fixo da sala do alvo
  const gPair = GUARD_ROOM_PAIRS[mission.roomAlvo];
  let wpTargetGuard = [gPair[0], gPair[1]];
  wpTargetGuard = rotateToFree(wpTargetGuard, used);
  push({
    id: 'seg-sala',
    role: 'seguranca',
    nome: `Seg. ${pick(rng, NOMES_SEGURANCAS)}`,
    waypoints: wpTargetGuard,
    stationary: false,
    fovBase: (rng() * 0.2 - 0.1),
    variant: Math.floor(rng() * 3),
  });

  // Um guarda de corredor com ronda longa
  const corridorWp = rotateToFree([...GUARD_PATROLS.center], used);
  push({
    id: 'seg-corredor',
    role: 'seguranca',
    nome: `Seg. ${pick(rng, NOMES_SEGURANCAS)}`,
    waypoints: corridorWp,
    stationary: false,
    fovBase: (rng() * 0.2 - 0.1),
    variant: Math.floor(rng() * 3),
  });

  // Guardas extras escolhem rotas diferentes da ronda central
  const extrasPool = [GUARD_PATROLS.southLeft, GUARD_PATROLS.southRight, GUARD_PATROLS.leftLoop, GUARD_PATROLS.rightLoop];
  for (let i = 0; i < guardCount - 2; i++) {
    const wp = rotateToFree([...extrasPool.splice(Math.floor(rng() * extrasPool.length), 1)[0]], used);
    push({
      id: `seg-extra-${i}`,
      role: 'seguranca',
      nome: `Seg. ${pick(rng, NOMES_SEGURANCAS)}`,
      waypoints: wp,
      stationary: false,
      fovBase: (rng() * 0.2 - 0.1),
      variant: Math.floor(rng() * 3),
    });
  }

  // --- Funcionários ---------------------------------------------------------
  const staffOrder = ['vestiario', 'recepcao'];
  const thirdStaff = mission.roomAlvo === 'arquivo' ? 'terraco' : 'arquivo';
  if (mission.dificuldade >= 2) staffOrder.push(thirdStaff);
  for (const room of staffOrder) {
    const wp = rotateToFree([...STAFF_PATROLS[room]], used);
    push({
      id: `func-${room}`,
      role: 'funcionario',
      nome: pick(rng, NOMES_FUNCIONARIOS),
      waypoints: wp,
      stationary: false,
      fovBase: (rng() * 0.2 - 0.1),
      variant: Math.floor(rng() * 3),
    });
  }

  // --- Convidados -----------------------------------------------------------
  const guestCount = mission.dificuldade >= 2 ? 2 : 1;
  for (let i = 0; i < guestCount; i++) {
    let wp = [...GUEST_PATROLS[i % GUEST_PATROLS.length]];
    wp = rotateToFree(wp, used);
    push({
      id: `convidado-${i}`,
      role: 'convidado',
      nome: pick(rng, NOMES_CONVIDADOS),
      waypoints: wp,
      stationary: false,
      fovBase: (rng() * 0.2 - 0.1),
      variant: Math.floor(rng() * 4),
    });
  }

  return npcs;
}
