import { SINDICATOS } from '../data/missions.js';

export const SAVE_KEY = 'sombra-freelance-save-v1';

export const UPGRADES = [
  {
    id: 'estilete',
    nome: 'Estilete Afiado',
    categoria: 'Arma corpo a corpo',
    desc: 'Lâmina mais longa e silenciosa. Aumenta o alcance da eliminação.',
    efeito: 'Alcance 2,35 m → 2,70 m',
    custo: 300,
    icone: 'blade',
  },
  {
    id: 'bolsa',
    nome: 'Bolsa de Iscas',
    categoria: 'Item de distração',
    desc: 'Um compartimento extra no cinto para carregar mais uma isca sônica.',
    efeito: 'Iscas por missão: 2 → 3',
    custo: 250,
    icone: 'lure',
  },
  {
    id: 'forro',
    nome: 'Forro Acolchoado',
    categoria: 'Traje',
    desc: 'Tecido que absorve o brilho do uniforme e retarda o olhar atento.',
    efeito: 'Suspeita acumulada: −15%',
    custo: 450,
    icone: 'shield',
  },
  {
    id: 'reserva',
    nome: 'Traje Reserva',
    categoria: 'Infiltração',
    desc: 'Um uniforme de funcionário já separado no gancho antes de cada operação.',
    efeito: 'Começa com disfarce de Funcionário',
    custo: 600,
    icone: 'hanger',
  },
];

export const PRESTIGIO_NIVEIS = [
  { xp: 0, titulo: 'Recruta Neblina' },
  { xp: 150, titulo: 'Batedor de Sombras' },
  { xp: 350, titulo: 'Operador Fantasma' },
  { xp: 600, titulo: 'Especialista Silencioso' },
  { xp: 900, titulo: 'Mestre da Infiltração' },
  { xp: 1300, titulo: 'Lenda Sem Nome' },
  { xp: 1800, titulo: 'Espectro do Véu' },
];

export function defaultSave() {
  return {
    version: 1,
    credits: 0,
    prestige: 0,
    completed: { coral: 0, ima: 0, vertice: 0 },
    upgrades: { estilete: false, bolsa: false, forro: false, reserva: false },
    stats: { runs: 0, wins: 0, fails: 0, cleanWins: 0, creditsEarned: 0 },
    best: {},
    sound: true,
    createdAt: Date.now(),
  };
}

function sanitize(raw) {
  const base = defaultSave();
  if (!raw || typeof raw !== 'object') return base;
  const out = { ...base, ...raw };
  out.credits = Number.isFinite(raw.credits) ? Math.max(0, Math.floor(raw.credits)) : 0;
  out.prestige = Number.isFinite(raw.prestige) ? Math.max(0, Math.floor(raw.prestige)) : 0;
  out.completed = { ...base.completed, ...(raw.completed || {}) };
  for (const s of SINDICATOS) out.completed[s.id] = Math.max(0, Math.floor(Number(out.completed[s.id]) || 0));
  out.upgrades = { ...base.upgrades, ...(raw.upgrades || {}) };
  for (const u of UPGRADES) out.upgrades[u.id] = Boolean(out.upgrades[u.id]);
  out.stats = { ...base.stats, ...(raw.stats || {}) };
  out.best = raw.best && typeof raw.best === 'object' ? raw.best : {};
  out.sound = raw.sound !== false;
  return out;
}

export function loadSave() {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (!raw) return defaultSave();
    return sanitize(JSON.parse(raw));
  } catch (err) {
    console.warn('[SOMBRA] Falha ao ler save local; iniciando novo.', err);
    return defaultSave();
  }
}

export function writeSave(save) {
  try {
    localStorage.setItem(SAVE_KEY, JSON.stringify(save));
    return true;
  } catch (err) {
    console.warn('[SOMBRA] Não foi possível gravar o save local.', err);
    return false;
  }
}

export function resetSave(save) {
  const fresh = defaultSave();
  fresh.sound = save?.sound !== false;
  writeSave(fresh);
  return fresh;
}

export function hasProgress(save) {
  return save.stats.runs > 0 || save.credits > 0 || save.prestige > 0 || Object.values(save.completed).some((n) => n > 0);
}

export function prestigeInfo(xp) {
  let idx = 0;
  for (let i = 0; i < PRESTIGIO_NIVEIS.length; i++) {
    if (xp >= PRESTIGIO_NIVEIS[i].xp) idx = i;
  }
  const atual = PRESTIGIO_NIVEIS[idx];
  const prox = PRESTIGIO_NIVEIS[idx + 1] || null;
  const base = atual.xp;
  const topo = prox ? prox.xp : Math.max(xp, base + 600);
  return {
    nivel: idx + 1,
    titulo: atual.titulo,
    xp,
    base,
    topo,
    proximo: prox,
    progresso: Math.max(0, Math.min(1, (xp - base) / (topo - base))),
    restante: prox ? Math.max(0, prox.xp - xp) : 0,
  };
}

export function buyUpgrade(save, id) {
  const up = UPGRADES.find((u) => u.id === id);
  if (!up || save.upgrades[id] || save.credits < up.custo) return false;
  save.credits -= up.custo;
  save.upgrades[id] = true;
  writeSave(save);
  return true;
}

/**
 * Aplica o resultado de uma missão bem-sucedida ao save.
 * Retorna dados para a UI (novo sindicato desbloqueado etc.).
 */
export function applyMissionResult(save, mission, result) {
  const prevCompleted = { ...save.completed };
  save.credits += result.total;
  save.prestige += result.xp;
  save.completed[mission.sindicatoId] = (save.completed[mission.sindicatoId] || 0) + 1;
  save.stats.runs += 1;
  save.stats.wins += 1;
  save.stats.creditsEarned += result.total;
  if (result.clean) save.stats.cleanWins += 1;

  const tempoGasto = Math.max(0, mission.tempoLimite - result.timeLeft);
  const anterior = save.best[mission.sindicatoId];
  const novoRecorde = !anterior || tempoGasto < anterior.tempo;
  if (novoRecorde) {
    save.best[mission.sindicatoId] = {
      tempo: tempoGasto,
      payout: Math.max(anterior?.payout || 0, result.total),
      clean: Boolean(result.clean || anterior?.clean),
    };
  } else if (result.total > (anterior?.payout || 0)) {
    anterior.payout = result.total;
  }

  // Descobre se algum sindicato foi recém-desbloqueado
  let unlocked = null;
  for (let i = 1; i < SINDICATOS.length; i++) {
    const s = SINDICATOS[i];
    const prev = SINDICATOS[i - 1];
    const wasUnlocked = (prevCompleted[prev.id] || 0) > 0;
    if (!wasUnlocked && (save.completed[prev.id] || 0) > 0) {
      unlocked = s;
      break;
    }
  }
  writeSave(save);
  return { unlocked, novoRecorde };
}

export function registerFail(save) {
  save.stats.runs += 1;
  save.stats.fails += 1;
  writeSave(save);
}

export function formatNumber(n) {
  return Math.round(Number(n) || 0).toLocaleString('pt-BR');
}

export function formatCredits(n) {
  return `${formatNumber(n)} CR`;
}

export function formatTime(seconds) {
  const s = Math.max(0, Math.ceil(seconds));
  const m = Math.floor(s / 60);
  const r = s % 60;
  return `${String(m).padStart(2, '0')}:${String(r).padStart(2, '0')}`;
}
