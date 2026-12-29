// Templates de telas do SOMBRA FREELANCE (menu, hub, missão e loading).
import { icon } from './icons.js';
import { formatCredits, formatNumber, formatTime, prestigeInfo, hasProgress } from '../game/save.js';

export function esc(value) {
  return String(value ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

export function statChips(save) {
  return `
    <div class="stat-chips">
      <span class="stat-chip" title="Créditos">${icon('coin')} <b>${formatCredits(save.credits)}</b></span>
      <span class="stat-chip" title="Prestígio">${icon('star')} <b>${formatNumber(save.prestige)} XP</b></span>
    </div>`;
}

// ------------------------------------------------------------------ MENU
export function menuScreen(save) {
  const progress = hasProgress(save);
  const rank = prestigeInfo(save.prestige);
  return `
  <div class="screen menu-screen">
    <div class="menu-vignette"></div>
    <header class="menu-top">
      <div class="brand-chip">${icon('spark')} <span>CASA SEGURA · SETOR 09</span></div>
      <button type="button" class="icon-btn glass" data-act="sound" aria-label="Alternar som"><span data-sound-icon>${icon(save.sound ? 'volumeOn' : 'volumeOff')}</span></button>
    </header>
    <main class="menu-main">
      <div class="title-lockup">
        <span class="eyebrow">OPERAÇÕES PARTICULARES · STEALTH 3D</span>
        <h1 class="logo"><span class="logo-sombra">SOMBRA</span><span class="logo-free">FREELANCE</span></h1>
        <p class="pitch">Contratos clandestinos, disfarces e extração limpa. Estude o sindicato, encontre o alvo e desapareça antes que percebam.</p>
      </div>
      <div class="menu-actions">
        <button type="button" class="btn btn-primary btn-xl" data-act="start">${icon('play')} ${progress ? 'Continuar carreira' : 'Jogar agora'}</button>
        <div class="menu-secondary">
          <button type="button" class="btn btn-ghost" data-act="open" data-panel="help">${icon('info')} Como jogar</button>
        </div>
        ${progress ? `
        <div class="menu-career">
          <div class="career-line"><span>${icon('star')} ${esc(rank.titulo)}</span><b>${formatNumber(save.prestige)} XP</b></div>
          <div class="mini-bar"><i style="width:${(rank.progresso * 100).toFixed(0)}%"></i></div>
          <div class="career-meta"><span>${formatCredits(save.credits)}</span><span>${save.stats.wins} contrato(s) concluído(s)</span></div>
        </div>` : `
        <div class="menu-features">
          <span>${icon('target')} 3 sindicatos</span>
          <span>${icon('hanger')} 2 disfarces</span>
          <span>${icon('exit')} extração furtiva</span>
        </div>`}
      </div>
    </main>
    <footer class="menu-foot"><span>MVP 3D · mobile-first</span><span>Progresso salvo localmente</span></footer>
  </div>`;
}

// ------------------------------------------------------------------ HUB
const HOTSPOTS = [
  { anchor: 'table', panel: 'contracts', icon: 'target', label: 'Mesa de Missões', cls: 'primary' },
  { anchor: 'armory', panel: 'armory', icon: 'blade', label: 'Armeiro' },
  { anchor: 'syndicates', panel: 'syndicates', icon: 'list', label: 'Sindicatos' },
  { anchor: 'prestige', panel: 'prestige', icon: 'star', label: 'Prestígio' },
];

export function hubScreen(save) {
  const rank = prestigeInfo(save.prestige);
  const wins = save.stats.wins;
  return `
  <div class="screen hub-screen">
    <div class="hub-shade"></div>
    <header class="topbar">
      <button type="button" class="brand-mini" data-act="menu" aria-label="Voltar ao menu">${icon('arrowLeft')} <span>SOMBRA</span></button>
      <div class="topbar-right">
        ${statChips(save)}
        <button type="button" class="icon-btn glass" data-act="sound" aria-label="Alternar som"><span data-sound-icon>${icon(save.sound ? 'volumeOn' : 'volumeOff')}</span></button>
      </div>
    </header>
    <div id="hotspot-layer">
      ${HOTSPOTS.map((h) => `
        <button type="button" class="hotspot ${h.cls || ''}" data-anchor="${h.anchor}" data-act="open" data-panel="${h.panel}">
          <span class="hotspot-ic">${icon(h.icon)}</span><span>${h.label}</span>
        </button>`).join('')}
    </div>
    <section class="hub-title">
      <span class="eyebrow">CASA SEGURA · SETOR 09</span>
      <h2>${wins > 0 ? 'A cidade continua de portas abertas.' : 'Seu próximo contrato está na mesa.'}</h2>
      <p>${esc(rank.titulo)} · Nível ${rank.nivel} · ${formatNumber(save.prestige)} XP</p>
    </section>
    <div class="hub-dock">
      <button type="button" class="dock-btn dock-primary" data-act="open" data-panel="contracts">
        <span class="dock-ic">${icon('target')}</span><span class="dock-txt"><b>Missões</b><em>Iniciar operação</em></span>
      </button>
      <button type="button" class="dock-btn" data-act="open" data-panel="syndicates">
        <span class="dock-ic">${icon('list')}</span><span class="dock-txt"><b>Sindicatos</b><em>Dossiês</em></span>
      </button>
      <button type="button" class="dock-btn" data-act="open" data-panel="armory">
        <span class="dock-ic">${icon('blade')}</span><span class="dock-txt"><b>Armeiro</b><em>Equipamento</em></span>
      </button>
      <button type="button" class="dock-btn" data-act="open" data-panel="prestige">
        <span class="dock-ic">${icon('star')}</span><span class="dock-txt"><b>Prestígio</b><em>Carreira</em></span>
      </button>
    </div>
    <div class="hub-hint">${icon('eye')} Arraste o cenário para olhar a casa segura</div>
  </div>`;
}

// ------------------------------------------------------------------ LOADING
export function loadingScreen(mission) {
  return `
  <div class="screen loading-screen">
    <div class="loading-card">
      <span class="eyebrow">PREPARANDO OPERAÇÃO</span>
      <h2>${esc(mission.titulo)}</h2>
      <p>${esc(mission.sindicato.nome)} · ${esc(mission.local)}</p>
      <div class="loading-bar"><i></i></div>
      <small>Montando cenário, rotinas e alvos…</small>
    </div>
  </div>`;
}

// ------------------------------------------------------------------ MISSÃO (HUD + controles)
export function missionScreen(mission) {
  return `
  <div class="screen mission-screen" id="mission-screen">
    <div id="camera-zone" aria-hidden="true"></div>
    <div class="hud">
      <div class="hud-head">
        <button type="button" class="hud-icon-btn" data-act="pause" aria-label="Pausar">${icon('pause')}</button>
        <div class="hud-mission">
          <span class="hud-syndicate">${esc(mission.sindicato.nome)}</span>
          <strong>${esc(mission.titulo)}</strong>
        </div>
        <div class="hud-timer" id="hud-timer-box"><span>TEMPO</span><strong id="hud-timer">${formatTime(mission.tempoLimite)}</strong></div>
      </div>
      <div class="hud-sub">
        <div class="hud-suspicion" id="hud-suspicion" data-level="calm">
          <div class="susp-head"><span>${icon('eye')} SUSPEITA</span><strong id="hud-susp-label">CALMO</strong></div>
          <div class="susp-track"><div class="susp-fill" id="hud-susp-fill"></div><i class="susp-mark" style="left:35%"></i><i class="susp-mark" style="left:80%"></i></div>
        </div>
        <div class="objective-card">
          <span class="eyebrow">OBJETIVO</span>
          <div class="obj-row" id="obj-target"><i>${icon('target')}</i><span>Elimine <b>${esc(mission.alvo.nome)}</b></span></div>
          <div class="obj-row optional" id="obj-data"><i>${icon('briefcase')}</i><span>Pasta de dados <em>+150 CR</em></span></div>
          <div class="obj-row locked" id="obj-exit"><i>${icon('exit')}</i><span>Extraia pelo ponto verde</span></div>
        </div>
        <div class="status-chips">
          <span class="status-chip" id="hud-disguise">${icon('hanger')} <b id="hud-disguise-name">Civil</b></span>
          <span class="status-chip" id="hud-lures">${icon('lure')} <b id="hud-lure-count">2</b> iscas</span>
        </div>
      </div>
      <div class="toast-stack" id="toast-stack" aria-live="polite"></div>
    </div>
    <div id="joystick" class="joystick" aria-label="Joystick de movimento">
      <div class="joy-base"><div id="joystick-knob" class="joy-knob"><span></span></div></div>
      <span class="joy-label">MOVER</span>
    </div>
    <div class="action-cluster">
      <button type="button" class="act-btn act-disguise" data-action="disguise" aria-label="Trocar disfarce">${icon('hanger')}<span>Disfarce</span></button>
      <button type="button" class="act-btn act-crouch" data-action="crouch" aria-label="Agachar">${icon('crouch')}<span>Agachar</span></button>
      <button type="button" class="act-btn act-run" data-action="run" aria-label="Correr (segure)">${icon('run')}<span>Correr</span></button>
      <button type="button" class="act-btn act-lure" data-action="distract" aria-label="Lançar isca sonora">${icon('lure')}<span>Isca</span><b class="badge" id="lure-badge">2</b></button>
      <button type="button" class="act-btn act-interact" data-action="interact" aria-label="Interagir"><span id="interact-ic">${icon('hand')}</span><span id="interact-label">Interagir</span></button>
      <button type="button" class="act-btn act-attack" data-action="attack" aria-label="Atacar com a lâmina">${icon('attack')}<span>Atacar</span></button>
    </div>
    <div class="mission-corner-hint">WASD mover · Shift correr · C agachar · E interagir · F atacar · G disfarce · R isca</div>
  </div>`;
}
