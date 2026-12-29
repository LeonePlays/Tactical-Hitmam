// Painéis modais, pausa e resultados do SOMBRA FREELANCE.
import { icon } from './icons.js';
import { SINDICATOS, generateMission, isUnlocked, syndicateById } from '../data/missions.js';
import {
  UPGRADES, formatCredits, formatNumber, formatTime, prestigeInfo,
} from '../game/save.js';
import { esc } from './screens.js';

function sheetHead(eyebrow, title, sub = '') {
  return `
    <header class="sheet-head">
      <div class="sheet-head-text">
        <span class="eyebrow">${eyebrow}</span>
        <h2>${title}</h2>
        ${sub ? `<p class="sheet-sub">${sub}</p>` : ''}
      </div>
      <button type="button" class="icon-btn sheet-close" data-act="close-modal" aria-label="Fechar">${icon('close')}</button>
    </header>`;
}

function shortSynName(s) {
  return s.nome.replace('Sindicato ', '');
}

function difficultyDots(level) {
  let out = '';
  for (let i = 1; i <= 3; i++) out += `<i class="${i <= level ? 'on' : ''}"></i>`;
  return `<span class="diff-dots" title="Dificuldade ${level}/3">${out}</span>`;
}

function backdrop(inner, closable = true) {
  return `<div class="modal-backdrop" ${closable ? 'data-act="close-modal"' : ''}>${inner}</div>`;
}

// ------------------------------------------------------------------ CONTRATOS
export function contractsPanel(save, selectedId) {
  const sel = syndicateById(selectedId);
  const unlocked = isUnlocked(save, sel.id);
  const done = save.completed[sel.id] || 0;
  const mission = generateMission(sel.id, done);
  const prev = SINDICATOS[SINDICATOS.findIndex((s) => s.id === sel.id) - 1];
  const tabs = SINDICATOS.map((s) => {
    const u = isUnlocked(save, s.id);
    const c = save.completed[s.id] || 0;
    return `
      <button type="button" class="syn-tab ${s.id === sel.id ? 'active' : ''} ${u ? '' : 'locked'}" style="--sc:${s.cor}" data-act="select-syndicate" data-id="${s.id}">
        <span class="syn-dot"></span>
        <span class="syn-tab-txt"><b>${esc(shortSynName(s))}</b><em>${u ? (c > 0 ? `${c} concluído(s)` : 'Disponível') : 'Bloqueado'}</em></span>
        <span class="syn-tab-ic">${u ? (c > 0 ? icon('check') : icon('chevronRight')) : icon('lock')}</span>
      </button>`;
  }).join('');

  return backdrop(`
    <section class="sheet sheet-contracts" role="dialog" aria-modal="true" aria-label="Mesa de missões">
      ${sheetHead('MESA DE MISSÕES', 'Contratos disponíveis', 'Cada conclusão gera uma nova variação do contrato.')}
      <div class="syn-tabs">${tabs}</div>
      <div class="contract-card" style="--sc:${sel.cor}; --sc2:${sel.cor2}">
        <div class="contract-top">
          <div>
            <span class="eyebrow" style="color:${sel.cor}">${esc(sel.nome)} · ${esc(sel.tema)}</span>
            <h3>${esc(mission.titulo)}</h3>
            <p class="contract-local">${icon('pin')} ${esc(mission.local)}</p>
          </div>
          ${difficultyDots(mission.dificuldade)}
        </div>
        <div class="target-box">
          <span class="target-kicker">${icon('target')} ALVO PRINCIPAL</span>
          <strong>${esc(mission.alvo.nome)}</strong>
          <em>${esc(mission.alvo.cargo)}</em>
          <p>${esc(mission.alvo.descricao)}</p>
        </div>
        <div class="hint-row">${icon('pin')} <span><b>Pista de campo:</b> ${esc(mission.pista)}</span></div>
        <ul class="obj-list">
          <li>${icon('check')} Neutralize o alvo com a lâmina e alcance a extração</li>
          <li class="opt">${icon('briefcase')} Opcional: apreenda a pasta de dados <b>+150 CR</b></li>
          <li class="opt">${icon('eye')} Bônus de discrição: suspeita máxima abaixo de 70% e nenhuma testemunha neutralizada <b>+200 CR</b></li>
        </ul>
        <div class="contract-meta">
          <div><span>TEMPO LIMITE</span><strong>${formatTime(mission.tempoLimite)}</strong></div>
          <div><span>PAGAMENTO BASE</span><strong>${formatCredits(mission.recompensaBase)}</strong></div>
          <div><span>VARIAÇÃO</span><strong>#${mission.runIndex + 1}</strong></div>
        </div>
        ${unlocked
    ? `<button type="button" class="btn btn-primary btn-lg btn-block" data-act="launch" data-id="${sel.id}">${icon('play')} Iniciar operação</button>`
    : `<div class="locked-note">${icon('lock')} <span>Conclua <b>${esc(prev?.nome || 'o contrato anterior')}</b> para desbloquear este sindicato.</span></div>`}
      </div>
    </section>`);
}

// ------------------------------------------------------------------ SINDICATOS
export function syndicatesPanel(save) {
  const cards = SINDICATOS.map((s) => {
    const unlocked = isUnlocked(save, s.id);
    const done = save.completed[s.id] || 0;
    const prev = SINDICATOS[s.ordem - 2];
    return `
      <article class="dossier ${unlocked ? '' : 'locked'}" style="--sc:${s.cor}; --sc2:${s.cor2}">
        <div class="dossier-head">
          <span class="dossier-index">0${s.ordem}</span>
          <div><h3>${esc(s.nome)}</h3><em>${esc(s.tema)}</em></div>
          <span class="dossier-state">${unlocked ? (done > 0 ? `${icon('check')} ${done}` : 'ATIVO') : icon('lock')}</span>
        </div>
        <p class="dossier-resumo">${esc(s.resumo)}</p>
        <div class="dossier-alvo"><span>${icon('target')} ${esc(s.alvo.nome)}</span><em>${esc(s.alvo.cargo)}</em></div>
        <div class="dossier-meta"><span>${icon('clock')} ${formatTime(s.tempoLimite)}</span><span>${icon('coin')} ${formatCredits(s.recompensaBase)}</span>${difficultyDots(s.dificuldade)}</div>
        ${unlocked
    ? `<button type="button" class="btn btn-soft btn-block" data-act="go-contracts" data-id="${s.id}">Ver contrato ${icon('arrowRight')}</button>`
    : `<div class="locked-note">${icon('lock')} <span>Conclua <b>${esc(prev?.nome || '')}</b> para abrir o dossiê.</span></div>`}
      </article>`;
  }).join('');
  return backdrop(`
    <section class="sheet sheet-syndicates" role="dialog" aria-modal="true" aria-label="Sindicatos">
      ${sheetHead('MAPA DE SINDICATOS', 'Três organizações. Três contratos.', 'A campanha avança em cadeia: cada sindicato libera o próximo.')}
      <div class="dossier-list">${cards}</div>
    </section>`);
}

// ------------------------------------------------------------------ ARMEIRO
export function armoryPanel(save, notice = '', noticeTone = 'good') {
  const up = save.upgrades;
  const items = UPGRADES.map((u) => {
    const owned = Boolean(up[u.id]);
    const affordable = save.credits >= u.custo;
    return `
      <article class="upgrade ${owned ? 'owned' : ''}">
        <div class="upgrade-ic">${icon(u.icone)}</div>
        <div class="upgrade-body">
          <span class="eyebrow">${esc(u.categoria)}</span>
          <h3>${esc(u.nome)}</h3>
          <p>${esc(u.desc)}</p>
          <span class="upgrade-effect">${icon('spark')} ${esc(u.efeito)}</span>
        </div>
        <div class="upgrade-buy">
          ${owned
    ? `<span class="owned-badge">${icon('check')} Adquirido</span>`
    : `<button type="button" class="btn btn-buy ${affordable ? 'btn-primary' : 'is-poor'}" data-act="buy" data-upgrade="${u.id}" aria-disabled="${affordable ? 'false' : 'true'}">${formatCredits(u.custo)}</button>`}
        </div>
      </article>`;
  }).join('');
  return backdrop(`
    <section class="sheet sheet-armory" role="dialog" aria-modal="true" aria-label="Armeiro">
      ${sheetHead('ARMEIRO', 'Equipamento de campo', 'Melhorias permanentes para todas as operações.')}
      ${notice ? `<div class="sheet-notice ${noticeTone}">${icon(noticeTone === 'good' ? 'check' : 'alert')} <span>${esc(notice)}</span></div>` : ''}
      <div class="wallet-row"><span>Créditos disponíveis</span><strong>${icon('coin')} ${formatCredits(save.credits)}</strong></div>
      <div class="loadout-summary">
        <div><span>Alcance da lâmina</span><b>${up.estilete ? '2,70 m' : '2,35 m'}</b></div>
        <div><span>Iscas por missão</span><b>${up.bolsa ? '3' : '2'}</b></div>
        <div><span>Suspeita</span><b>${up.forro ? '−15%' : 'normal'}</b></div>
        <div><span>Disfarce inicial</span><b>${up.reserva ? 'Funcionário' : 'Civil'}</b></div>
      </div>
      <div class="upgrade-list">${items}</div>
      <p class="sheet-foot-note">${icon('info')} Compre com os créditos ganhos nas operações. Se faltar saldo, conclua contratos ou colete a pasta de dados.</p>
    </section>`);
}

// ------------------------------------------------------------------ PRESTÍGIO
export function prestigePanel(save, confirmReset = false) {
  const rank = prestigeInfo(save.prestige);
  const st = save.stats;
  const bestRows = SINDICATOS.map((s) => {
    const b = save.best[s.id];
    const done = save.completed[s.id] || 0;
    return `
      <div class="best-row">
        <span class="best-dot" style="background:${s.cor}"></span>
        <span class="best-name">${esc(s.nome)}</span>
        <span class="best-val">${done > 0 ? `${done}×` : '—'}</span>
        <span class="best-val">${b ? formatTime(b.tempo) : '—'}</span>
        <span class="best-val">${b ? formatCredits(b.payout) : '—'}</span>
      </div>`;
  }).join('');
  return backdrop(`
    <section class="sheet sheet-prestige" role="dialog" aria-modal="true" aria-label="Prestígio">
      ${sheetHead('CARREIRA', 'Prestígio e histórico', 'Seu nome não existe em nenhum registro. Seus números, sim.')}
      <div class="rank-card">
        <div class="rank-top"><span class="eyebrow">NÍVEL ${rank.nivel}</span><strong>${esc(rank.titulo)}</strong></div>
        <div class="rank-bar"><i style="width:${(rank.progresso * 100).toFixed(1)}%"></i></div>
        <div class="rank-meta"><span>${formatNumber(rank.xp)} XP</span><span>${rank.proximo ? `Próximo: ${esc(rank.proximo.titulo)} (${formatNumber(rank.proximo.xp)} XP)` : 'Patente máxima'}</span></div>
      </div>
      <div class="stats-grid">
        <div><span>Operações</span><b>${st.runs}</b></div>
        <div><span>Concluídas</span><b>${st.wins}</b></div>
        <div><span>Falhas</span><b>${st.fails}</b></div>
        <div><span>Sem alerta</span><b>${st.cleanWins}</b></div>
        <div><span>Créditos ganhos</span><b>${formatNumber(st.creditsEarned)}</b></div>
        <div><span>Saldo atual</span><b>${formatNumber(save.credits)}</b></div>
      </div>
      <div class="best-table">
        <div class="best-row best-head"><span></span><span>Sindicato</span><span>Feitos</span><span>Recorde</span><span>Melhor pago</span></div>
        ${bestRows}
      </div>
      <div class="settings-row">
        <button type="button" class="btn btn-soft" data-act="sound"><span data-sound-icon>${icon(save.sound ? 'volumeOn' : 'volumeOff')}</span> <span data-sound-label>${save.sound ? 'Som ligado' : 'Som desligado'}</span></button>
        <button type="button" class="btn btn-ghost btn-danger-ghost" data-act="reset-save">${icon('retry')} Apagar progresso</button>
      </div>
      ${confirmReset ? `
      <div class="confirm-box">
        <p>${icon('alert')} Isso apaga créditos, prestígio, upgrades e contratos concluídos. Não há como desfazer.</p>
        <div class="confirm-actions">
          <button type="button" class="btn btn-danger" data-act="reset-confirm">Sim, apagar tudo</button>
          <button type="button" class="btn btn-ghost" data-act="reset-cancel">Cancelar</button>
        </div>
      </div>` : ''}
      <p class="sheet-foot-note">${icon('info')} O progresso é gravado automaticamente neste navegador (localStorage).</p>
    </section>`);
}

// ------------------------------------------------------------------ COMO JOGAR
export function helpPanel(fromPause = false) {
  return backdrop(`
    <section class="sheet sheet-help" role="dialog" aria-modal="true" aria-label="Como jogar">
      ${sheetHead('MANUAL DE CAMPO', 'Como jogar', 'Stealth em terceira pessoa: observe, disfarce-se, aja e desapareça.')}
      <div class="help-grid">
        <div class="help-block">
          <h3>${icon('target')} Objetivo</h3>
          <ul>
            <li>Elimine o <b>alvo</b> com a lâmina e chegue ao <b>ponto de extração</b> (anel verde).</li>
            <li>Opcional: pegue a <b>pasta de dados</b> (+150 CR) e mantenha a suspeita baixa (+200 CR).</li>
            <li>Falha se: a suspeita de alguém chegar a 100%, o alvo ficar alertado ou o tempo acabar.</li>
          </ul>
        </div>
        <div class="help-block">
          <h3>${icon('eye')} Suspeita e visão</h3>
          <ul>
            <li>Os <b>cones no chão</b> mostram o campo de visão de cada NPC. Eles mudam de cor: ciano (calmo), âmbar (suspeito) e vermelho (alerta).</li>
            <li>Quebre a linha de visão para a suspeita diminuir. <b>Agachado</b> você fica mais discreto e some atrás de coberturas baixas (mesas, sofás, balcões).</li>
            <li><b>Correr</b> faz barulho e chama atenção. Andar ou agachar é mais seguro.</li>
          </ul>
        </div>
        <div class="help-block">
          <h3>${icon('hanger')} Disfarces e iscas</h3>
          <ul>
            <li>Interaja com os <b>armários</b> (Vestiário e Escritório) para obter os uniformes de <b>Funcionário</b> e <b>Segurança</b>. Use <b>Disfarce</b> para alternar entre os que você possui.</li>
            <li>Disfarces reduzem o alcance e a velocidade com que a suspeita sobe.</li>
            <li>A <b>isca sônica</b> atrai NPCs próximos para investigar o ponto onde caiu. Recarregue na caixa ciano.</li>
          </ul>
        </div>
        <div class="help-block">
          <h3>${icon('hand')} Controles</h3>
          <div class="key-grid">
            <span><kbd>Joystick</kbd> mover</span><span><kbd>Arrastar</kbd> câmera</span>
            <span><kbd>Correr</kbd> segurar</span><span><kbd>Agachar</kbd> alternar</span>
            <span><kbd>Interagir</kbd> contexto</span><span><kbd>Atacar</kbd> lâmina</span>
            <span><kbd>Disfarce</kbd> alternar</span><span><kbd>Isca</kbd> distrair</span>
          </div>
          <p class="help-keys"><b>Teclado:</b> WASD/setas mover · mouse arrastar câmera · Shift correr · C agachar · E interagir · F atacar · G disfarce · R isca · X extrair · Esc pausar.</p>
        </div>
      </div>
      <button type="button" class="btn btn-primary btn-block btn-lg" data-act="close-modal">${fromPause ? 'Voltar para a pausa' : 'Entendi'}</button>
    </section>`);
}

// ------------------------------------------------------------------ PAUSA
export function pausePanel(save, mission) {
  return backdrop(`
    <section class="sheet sheet-pause" role="dialog" aria-modal="true" aria-label="Operação pausada">
      <div class="pause-icon">${icon('pause')}</div>
      <span class="eyebrow">OPERAÇÃO PAUSADA</span>
      <h2>${esc(mission.titulo)}</h2>
      <p class="sheet-sub">${esc(mission.sindicato.nome)} · ${esc(mission.local)} · Alvo: ${esc(mission.alvo.nome)}</p>
      <div class="pause-actions">
        <button type="button" class="btn btn-primary btn-lg btn-block" data-act="resume">${icon('play')} Continuar</button>
        <button type="button" class="btn btn-soft btn-block" data-act="retry-mission">${icon('retry')} Reiniciar missão</button>
        <div class="pause-row">
          <button type="button" class="btn btn-ghost" data-act="open" data-panel="help" data-from-pause="1">${icon('info')} Como jogar</button>
          <button type="button" class="btn btn-ghost" data-act="sound"><span data-sound-icon>${icon(save.sound ? 'volumeOn' : 'volumeOff')}</span> <span data-sound-label>${save.sound ? 'Som ligado' : 'Som desligado'}</span></button>
        </div>
        <button type="button" class="btn btn-danger-ghost btn-block" data-act="abandon">${icon('home')} Abandonar e voltar à casa segura</button>
      </div>
    </section>`, false);
}

// ------------------------------------------------------------------ RESULTADO
function failTip(reason) {
  const r = reason.toLowerCase();
  if (r.includes('alvo')) return 'Disfarces reduzem o alcance e a velocidade da suspeita. Aproxime-se pelas costas, agache atrás de coberturas ou use uma isca para afastar quem está olhando.';
  if (r.includes('tempo')) return 'Planeje a rota antes de sair: a pista de campo indica a sala do alvo e os disfarces ficam no Vestiário e no Escritório.';
  return 'Os cones mostram exatamente quem pode ver você. Agache atrás de mesas e balcões, evite correr perto de NPCs e quebre a linha de visão para a suspeita cair.';
}

export function resultModal(outcome, meta, save) {
  const m = outcome.mission;
  if (!outcome.success) {
    return backdrop(`
      <section class="sheet sheet-result sheet-fail" role="dialog" aria-modal="true" aria-label="Operação fracassada">
        <div class="result-badge fail">${icon('alert')}</div>
        <span class="eyebrow">CONTRATO FRACASSADO</span>
        <h2>Operação abortada</h2>
        <p class="result-reason">${esc(outcome.reason)}</p>
        <div class="fail-stats">
          <div><span>Suspeita máxima</span><b>${Math.round(outcome.maxSuspicion || 0)}%</b></div>
          <div><span>Tempo em campo</span><b>${formatTime(outcome.timeSpent || 0)}</b></div>
          <div><span>Testemunhas neutralizadas</span><b>${outcome.witnesses || 0}</b></div>
        </div>
        <div class="result-actions">
          <button type="button" class="btn btn-primary btn-lg btn-block" data-act="result-retry">${icon('retry')} Tentar novamente</button>
          <button type="button" class="btn btn-ghost btn-block" data-act="hub-after">${icon('home')} Voltar à casa segura</button>
        </div>
        <p class="result-tip">${icon('spark')} ${esc(failTip(outcome.reason))}</p>
      </section>`, false);
  }
  const rows = outcome.breakdown.map((r) => `
    <div class="res-line ${r.value > 0 ? '' : 'zero'}">
      <span>${esc(r.label)}</span>
      <b>${r.value > 0 ? `+ ${formatCredits(r.value)}` : (r.note || 'não obtido')}</b>
    </div>`).join('');
  const rank = meta.rankAfter;
  const rankUp = rank.nivel > meta.rankBefore.nivel;
  const next = meta.unlocked;
  return backdrop(`
    <section class="sheet sheet-result sheet-success" role="dialog" aria-modal="true" aria-label="Operação concluída">
      <div class="result-badge">${icon('check')}</div>
      <span class="eyebrow">CONTRATO CUMPRIDO</span>
      <h2>Operação concluída</h2>
      <p class="result-sub">${esc(m.titulo)} · ${esc(m.local)} · Alvo: ${esc(m.alvo.nome)}</p>
      <div class="reward-card">
        ${rows}
        <div class="res-line total"><span>Total recebido</span><b>+ ${formatCredits(outcome.total)}</b></div>
      </div>
      <div class="xp-card">
        <div class="xp-top"><span>${icon('star')} Prestígio</span><strong>+ ${result_number(outcome.xp)} XP</strong></div>
        <div class="rank-bar"><i style="width:${(rank.progresso * 100).toFixed(1)}%"></i></div>
        <div class="xp-meta"><span>${esc(rank.titulo)}</span><span>${rank.proximo ? `Faltam ${formatNumber(rank.restante)} XP para ${esc(rank.proximo.titulo)}` : 'Patente máxima'}</span></div>
        ${rankUp ? `<div class="rank-up">${icon('trophy')} Nova patente: ${esc(rank.titulo)}</div>` : ''}
      </div>
      ${next ? `<div class="unlock-banner">${icon('spark')}<div><b>Novo sindicato desbloqueado</b><span>${esc(next.nome)} · ${esc(next.tema)}</span></div></div>` : ''}
      <div class="tag-row">
        ${outcome.clean ? `<span class="tag good">${icon('eye')} Discreto</span>` : `<span class="tag">${icon('alert')} Sem bônus de discrição</span>`}
        ${outcome.loot ? `<span class="tag good">${icon('briefcase')} Pasta apreendida</span>` : `<span class="tag">${icon('briefcase')} Pasta não recolhida</span>`}
        ${outcome.witnesses === 0 ? `<span class="tag good">${icon('check')} Só o alvo</span>` : `<span class="tag">${icon('user')} ${outcome.witnesses} testemunha(s)</span>`}
      </div>
      <div class="result-actions">
        ${next ? `<button type="button" class="btn btn-primary btn-lg btn-block" data-act="next-contract" data-id="${next.id}">${icon('arrowRight')} Aceitar ${esc(next.nome)}</button>` : ''}
        <button type="button" class="btn ${next ? 'btn-soft' : 'btn-primary btn-lg'} btn-block" data-act="hub-after">${icon('home')} Voltar à casa segura</button>
        <button type="button" class="btn btn-ghost btn-block" data-act="result-retry">${icon('retry')} Novo contrato em ${esc(next ? m.sindicato.nome : shortSynName(m.sindicato))}</button>
      </div>
      <p class="result-save">${icon('check')} Progresso salvo localmente · ${formatCredits(save.credits)} disponíveis</p>
    </section>`, false);
}

function result_number(n) {
  return formatNumber(n);
}

// ------------------------------------------------------------------ DISPATCHER
export function panelModal(name, ctx) {
  switch (name) {
    case 'contracts': return contractsPanel(ctx.save, ctx.selected);
    case 'syndicates': return syndicatesPanel(ctx.save);
    case 'armory': return armoryPanel(ctx.save, ctx.panelData?.notice || '', ctx.panelData?.noticeTone || 'good');
    case 'prestige': return prestigePanel(ctx.save, Boolean(ctx.confirmReset));
    case 'help': return helpPanel(Boolean(ctx.panelData?.fromPause));
    case 'pause': return pausePanel(ctx.save, ctx.mission);
    default: return '';
  }
}
