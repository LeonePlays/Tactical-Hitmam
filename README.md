# Tactical-Hitmam · SOMBRA FREELANCE

<!-- omgithub:readme:start -->
## 🚀 Build, play, and remix with OMGithub

**Remixed using [OMGithub.com](https://go.ondev.store/).**

[![OMGithub](https://img.shields.io/badge/OMGithub-Open%20project-orange?style=for-the-badge)](https://go.ondev.store/LeonePlays/Tactical-Hitmam)
[![GitHub](https://img.shields.io/badge/GitHub-Source-181717?logo=github&style=for-the-badge)](https://github.com/LeonePlays/Tactical-Hitmam)

- 🎮 [Open the project](https://go.ondev.store/LeonePlays/Tactical-Hitmam).
- ✨ [Remix this project](https://go.ondev.store/LeonePlays/Tactical-Hitmam?remix=1).
- 💻 [Explore the source](https://github.com/LeonePlays/Tactical-Hitmam).
- 🛠️ [Check build runs](https://github.com/LeonePlays/Tactical-Hitmam/actions).
- 🐛 [Report an issue](https://github.com/LeonePlays/Tactical-Hitmam/issues).
- 👤 [Explore the creator's projects](https://go.ondev.store/LeonePlays).
- 🌍 [Create with OMGithub](https://go.ondev.store/).
- 🧬 [Explore the remix source](https://github.com/LeonePlays/Tactical-Hitmam).
<!-- omgithub:readme:end -->

**SOMBRA FREELANCE** é um MVP jogável de stealth e assassinato tático em 3D, mobile-first, feito com Three.js + Vite. A carreira tem três sindicatos, mapas procedurais em estilo blocky/low-poly, disfarces, iscas sonoras, IA com percepção e suspeita, economia com upgrades, prestígio e progresso salvo no navegador. Todo o conteúdo 3D, texturas, ícones e áudio são gerados em tempo de execução; a única dependência visual externa é a fonte **Lato** (licença OFL), empacotada localmente em `src/assets/fonts/`.

> **Escopo da validação:** o jogo foi validado em Chromium headless com renderização por software (SwiftShader), em viewport desktop 1280×800 e mobile 390×844, além de um teste de fumaça na build de produção. **Não** foi testado em GPU real, celulares físicos, Safari/iOS ou Firefox. Veja [Limitações e bugs conhecidos](#limitações-e-bugs-conhecidos) antes de assumir estabilidade além do que foi medido.

---

## Como rodar

Requisitos: **Node.js 20.19+ ou 22.12+** (Vite 8) e navegador com WebGL habilitado.

```bash
npm install
npm run dev       # servidor de desenvolvimento (Vite)
npm run build     # build de produção em dist/
npm run preview   # serve o dist/ localmente
```

O projeto não usa backend, banco de dados nem assets remotos em runtime. O save fica em `localStorage`, na chave `sombra-freelance-save-v1`.

---

## Controles

| Ação | Toque (mobile) | Teclado / mouse |
| --- | --- | --- |
| Mover | Joystick virtual (canto inferior esquerdo) | `W A S D` ou setas |
| Girar câmera | Arrastar na área da cena | Arrastar com o mouse |
| Correr | Segurar o botão **Correr** | Segurar `Shift` |
| Agachar / levantar | Botão **Agachar** | `C` |
| Interagir (extrair, pegar pasta, recarregar iscas, vestir/pegar disfarce) | Botão **Interagir** | `E` (ou `X` para extrair) |
| Atacar com a lâmina | Botão **Atacar** | `F` |
| Alternar disfarce obtido | Botão **Disfarce** | `G` |
| Lançar isca sonora | Botão **Isca** | `R` |
| Pausar / retomar | Botão de pausa | `Esc` |

Dentro do hub e dos menus, arrastar o cenário da casa segura gira a câmera; os hotspots 3D (Missões, Sindicatos, Armeiro, Prestígio) abrem os painéis.

---

## Fluxo de jogo e sistemas

### Fluxo completo

`menu → casa segura (hub) → contratos → briefing/carregamento → missão → resultado (recompensa ou falha) → casa segura`

- **Menu:** “Jogar agora” (sem progresso) ou “Continuar carreira” (com save), além de “Como jogar”.
- **Hub 3D:** casa segura com hotspots para **Missões/Contratos**, **Sindicatos**, **Armeiro** e **Prestígio**, com saldo de créditos, XP/nível e sindicato atual.
- **Missão:** HUD com tempo, barra de suspeita, objetivo (alvo, pasta opcional, extração), disfarce atual e iscas; pausa com continuar, reiniciar missão, ajuda, som e abandonar.
- **Resultado:** sucesso mostra o detalhamento da recompensa (base, rapidez, pasta, discrição), XP, possível promoção de patente, desbloqueio do próximo sindicato e botões para aceitar o próximo contrato, voltar ao hub ou repetir; falha mostra o motivo, dica contextual, suspeita máxima, tempo e testemunhas neutralizadas.

### Sindicatos e missões

| Sindicato | Dificuldade | Tempo limite | Recompensa base | Salas possíveis do alvo |
| --- | --- | --- | --- | --- |
| Sindicato Coral | 1 | 200 s | 500 CR | Terraço ou Escritório |
| Rede Ímã | 2 | 230 s | 750 CR | Arquivo ou Servidores |
| Clube Vértice | 3 | 260 s | 1.000 CR | Escritório ou Terraço |

- Cada sindicato começa bloqueado até o anterior ser concluído ao menos uma vez (`completed[anterior] > 0`).
- As missões são **determinísticas** por `(sindicato, runIndex)`, onde `runIndex = completed[sindicato]`: o mesmo número de conclusões gera sempre a mesma variante (título da operação, local, sala do alvo, pista, atalho, célula da caixa de iscas, loot, NPCs e rotas). Concluir uma missão avança o índice e muda a variante.
- O mapa é modular e reutilizado: 6 salas (Arquivo, Terraço, Servidores, Vestiário, Recepção, Escritório) cercadas por um corredor em grade 25×19, com paredes baixas em estilo diorama, portas, atalhos, props e decoração procedural. As variações mudam sala do alvo, alvo e patrulhas, NPCs, posição do loot/esconderijo/iscas, rotas, atalho, cores/decoração e obstáculos.

### IA, percepção e suspeita

- NPCs: **alvo**, **seguranças**, **funcionários** e **convidados**, com visão (alcance e ângulo), audição de ruído, patrulhas em BFS na grade e estados **calmo → suspeito → alerta**.
- Cada NPC tem uma barra de suspeita individual (0–100):
  - **≥ 35:** suspeito (para, olha na direção do último ponto conhecido, emite aviso sonoro/toast);
  - **≥ 80:** alerta (persegue o jogador; seguranças dão alarme e espalham suspeita para NPCs a menos de 6,2 m);
  - **100:** o jogador é identificado e a missão falha;
  - **alvo em alerta a partir de 80:** a missão falha imediatamente (“O alvo percebeu a ameaça…”).
- Ver percepção considera distância, ângulo de visão, linha de visão (paredes e, quando o jogador está agachado, coberturas baixas), se o jogador está correndo (mais visível) ou agachado (menos visível).
- **Radição de ruído:** passos andando (1,95 m), correndo (5,1 m) e agachado (0,85 m) elevam a suspeita de quem ouve sem bloqueio de parede.
- **Corpos:** NPCs que veem um corpo caído a até 7,2 m (cones de 72° ou muito perto) acumulam suspeita rapidamente e avisam no toast.
- **Falhas:** tempo esgotado, alvo em alerta ou suspeita individual em 100. A suspeita máxima que causou a falha é registrada no relatório.
- **Extração:** o anel verde só libera depois de neutralizar o alvo (`targetDown`); antes disso, interagir/X mostra aviso e a missão continua.

### Disfarces e iscas

- **Civil** é o disfarce inicial (exceto com o upgrade Traje Reserva). Os uniformes de **Funcionário** e **Segurança** são obtidos por missão nos armários do **Vestiário** e do **Escritório** e podem ser alternados com `G`/botão (cooldown de 0,8 s). Os disfarces coletados valem para a missão atual.
- Cada NPC tem regras próprias de taxa e alcance de visão por disfarce. Exemplos: segurança enxerga muito menos um jogador de uniforme de segurança; funcionários confiam em funcionários; o alvo desconfia menos de funcionário/segurança do que de civil.
- **Isca sônica:** lançada a 4,6 m à frente (encaixada na célula livre mais próxima), apita após 0,8 s e fica ativa por 3,2 s; atrai NPCs em até 10,5 m para investigar o ponto (caminhando até lá e escaneando por 2,3 s antes de retomar a rota). Corpos não são atraídos. A caixa ciano recarrega as iscas até o máximo (2, ou 3 com a Bolsa de Iscas).

### Combate, economia e progressão

- A lâmina tem alcance de 2,35 m (2,70 m com Estilete Afiado) em um cone frontal de 168°; neutraliza o primeiro NPC elegível, registra testemunhas (NPCs não-alvo neutralizados) e espalha suspeita em quem viu ou estava perto.
- Neutralizar o alvo libera a extração e reduz o bônus de discrição se houve testemunhas.
- **Recompensa no sucesso:** base do sindicato + 100 CR de rapidez (≥ 30% do tempo restante) + 150 CR pela pasta de dados + 200 CR de discrição (suspeita máxima < 70 e nenhuma testemunha). XP = 60 + 30×dificuldade + 30 (discrição) + 15 (pasta).
- **Upgrades no Armeiro:** Estilete Afiado (300 CR), Bolsa de Iscas (250 CR), Forro Acolchoado (450 CR, −15% de suspeita acumulada) e Traje Reserva (600 CR, começa com disfarce de Funcionário).
- **Prestígio:** 7 patentes, de Recruta Neblina (0 XP) a Espectro do Véu (1.800 XP), com barra de progresso e histórico por sindicato (vezes concluído, recorde de tempo, melhor pagamento).
- **Save:** créditos, XP, conclusões, upgrades, estatísticas, recordes e preferência de som ficam em `localStorage` (`sombra-freelance-save-v1`). O painel de Prestígio permite apagar o progresso com confirmação.

### Áudio e apresentação

- Áudio 100% procedural via WebAudio (passos, iscas, alarmes, UI, ambiente), com botão de som no menu, hub, pausa e prestígio.
- Personagens, cenário, texturas de canvas, ícones SVG e favicon são gerados no código; não há modelos, imagens ou samples externos.
- Interface em pt-BR, responsiva, com HUD compacto, joystick e botões grandes para toque, respeitando `env(safe-area-inset-*)`.

---

## Estrutura do projeto

```text
index.html                  entrada Vite (canvas, #ui, #modal-root, fontes)
public/favicon.svg          favicon procedural
src/
  main.js                   boot, renderer, loop, telas, HUD, painéis, input global (Esc, clique)
  styles.css                estilos responsivos (menu, hub, HUD, sheets, toque)
  assets/fonts/             Lato (Regular, Bold, Black, Heavy) + licença OFL
  data/missions.js          sindicatos, grid, salas, operações, regras de confiança, gerador de missões/NPCs
  game/
    world.js                construção do mapa, colisões, BFS, linha de visão, props, markers, dispose
    mission.js              sessão de missão: jogador, câmera, NPCs, suspeita, disfarces, iscas, objetivos, resultado
    character.js            modelos blocky, animação (andar/correr/agachar/atacar/caído), roupas
    safehouse.js            cena 3D do menu/hub, câmera, anchors dos hotspots
    controls.js             teclado, mouse, joystick virtual, câmera por arraste, botões touch
    audio.js                áudio procedural WebAudio
    markers.js              sprites/pills de objetivo, extração, suspeita e loot
    save.js                 default/sanitize/load/write, upgrades, prestígio, aplicar resultado/falha
  ui/
    screens.js              templates de menu, hub, carregamento, HUD de missão
    panels.js               contratos, sindicatos, armeiro, prestígio, ajuda, pausa, resultado
    icons.js                ícones SVG inline
screenshots/                capturas de QA (não versionado — ver .gitignore)
dist/                       build de produção gerado por npm run build
```

Em desenvolvimento (`npm run dev`), `src/main.js` expõe `window.__SOMBRA__` como gancho de QA; esse gancho **não** existe na build de produção (`import.meta.env.DEV`).

---

## QA e validação

Ferramenta: `playwright-cli` com Chromium headless e **SwiftShader (renderização por CPU)**. Telas testadas em 1280×800 e 390×844. Datas e tempos de jogo podem variar com a carga da máquina porque a simulação depende dos frames do render por software.

### O que foi executado e observado

1. **Build de produção:** `npm run build` conclui com sucesso (275 ms). Saída: `dist/index.html` (0,97 kB), CSS 52,97 kB (gzip 11,48 kB), JS 694,60 kB (gzip 183,04 kB) + 3 fontes TTF (~1,9 MB no total). O Vite emite o aviso esperado de chunk acima de 500 kB.
2. **Fluxo completo em três sindicatos com movimento real por teclado** (bot que segura `W`+`Shift`, recalcula a rota BFS e orienta a câmera; IA de percepção congelada apenas para medir navegação/colisão puras), em sequência, sem recarregar a página:
   - Sindicato Coral → alvo em 8,3 s de trajeto, pasta coletada com `E`, extração com `X`: sucesso, 13,1 s de jogo, **950 CR** (500 base + 100 rapidez + 150 pasta + 200 discrição), 135 XP, “Discreto”.
   - Rede Ímã → sucesso, 10,4 s, **1.200 CR** (750 + 100 + 150 + 200).
   - Clube Vértice → sucesso, 7,8 s, **1.450 CR** (1.000 + 100 + 150 + 200).
   - Save final: `runs: 3, wins: 3, cleanWins: 3`, `credits: 3.600` (950+1.200+1.450), `completed` 1 em cada sindicato, `best` registrado para os três; nenhum erro de console.
3. **Persistência entre recargas:** após reload, o menu exibe “Continuar carreira” e os créditos/estatísticas/recordes batem com o `localStorage`. Apagar progresso no Prestígio (com confirmação e cancelamento) zera créditos, XP, upgrades, conclusões e recordes; após reload o menu volta a exibir “Jogar agora”.
4. **Controles e telas:** joystick (arrasta, move o jogador e volta ao centro ao soltar), arrastar câmera, botões touch de agachar/correr/disfarce/isca/interagir/atacar/pausar; teclado `WASD`/`Shift`/`C`/`E`/`F`/`G`/`R`/`X`/`Esc`. Pausa congela o relógio; “Como jogar” aberto pela pausa volta para a pausa; reiniciar missão restaura tempo, iscas e caixa de recarga; abandonar volta ao hub. Em 390×844 todos os botões de ação ficaram dentro da viewport e não houve overflow horizontal em menu, hub, contratos ou missão (1280×800 e 390×844).
5. **IA e regras:**
   - Ficar visível ao alvo (acompanhando-o) levou a alerta e falha em ~4,6 s com **80,1%** de suspeita máxima; o modal de falha exibiu **80%**.
   - Ficar visível a um segurança levou a “identificado e cercado” em ~4,2 s com **100%**.
   - Taxa de suspeita no mesmo segurança a 4,5 m em 0,45 s: civil **9,2**, funcionário **7,5**, segurança **2,1** — disfarces reduzem a suspeita como esperado.
   - Isca lançada na Recepção atraiu **5 NPCs** (alvo, 2 seguranças, funcionário e convidado) para investigar; segunda isca com a primeira ativa foi recusada com aviso; a isca expirou (sumiu em ~4,6 s de jogo) e todos os NPCs voltaram ao modo de rota.
   - Corpo neutralizado à frente de um convidado gerou toasts “avistou um corpo!” e aumento de suspeita.
   - Extração bloqueada antes do alvo: `X` manteve a missão ativa e exibiu o aviso; a caixa de iscas recarregou de 0 para 2.
   - Upgrades comprados no Armeiro refletiram na missão seguinte (alcance 2,70 m, 3 iscas, taxa −15%, início com disfarce de Funcionário) e o `G` alternou para Civil.
6. **Build de produção (`npm run preview`):** smoke test sem o gancho de debug (confirmado ausente): menu → hub → contratos → missão → `W`/`C`/`R` → `Esc` → ajuda → voltar → abandonar → hub; depois versão mobile com contratos e missão. **0 erros de console**; apenas avisos de performance/WebGL do SwiftShader (“GPU stall due to ReadPixels”, “glBlitFramebuffer”). HUD atualizou relógio, suspeita “CALMO”, agachar ativo, badge de isca e toasts.
7. **Capturas:** em `screenshots/` (pasta ignorada pelo Git). Evidências principais: `final-menu-desktop.png`, `final-hub-desktop.png`, `final-contracts-desktop.png`, `final-mission-desktop.png`, `final-mission-action-desktop.png`, `final-mission-mobile.png`, `final-hub-mobile.png`, `final-contracts-mobile.png`, `result-desktop.png`, `fail-mobile.png`, `pause-mobile.png`, `armory-desktop.png`, `prestige-desktop.png`, `syndicates-mobile.png`, entre outras.

### Defeitos encontrados e corrigidos durante o QA

- `favicon.ico` 404 → favicon SVG procedural próprio.
- Câmera presa/colidindo em paredes altas e enquadramento ruim no mobile → paredes mais baixas em estilo diorama, colisão de câmera só contra paredes, pitch inicial e distância ajustados, alvo da câmera à frente do jogador.
- Ponto inicial exposto aos NPCs da recepção → spawn movido para a célula `[11, 14]` com câmera em três quartos; simulação offline de 36 variantes (3 sindicatos × 12) com o jogador parado no spawn durante a primeira perna das rotas não acusou suspeita em nenhuma, e o teste ao vivo no spawn confirmou o HUD em “CALMO”.
- `Esc` não pausava apesar de anunciado na ajuda → handler global de `Esc` para pausar/retomar e fechar painéis.
- Falhas por suspeita podiam exibir “Suspeita máxima 0%” → `fail()` passa a consolidar a suspeita atual no relatório.
- Rótulos longos no botão de interagir do HUD mobile → rótulos curtos por contexto (“Pegar”, “Trocar”, “Em uso”, “Extrair”, “Bloqueado”, “Recarregar”, “Pegar pasta”).

---

## Limitações e bugs conhecidos

Nenhum bug crítico aberto foi observado no escopo testado, mas os pontos abaixo são limitações reais e **não** foram validados além do descrito:

- **Render por software:** todo o QA rodou em Chromium headless com SwiftShader (CPU). Não há medição de FPS, consumo de bateria ou memória em GPU real nem em celulares físicos. Em alguns trechos o relógio do jogo avançou mais devagar que o tempo real por causa do render lento; o loop limita `dt` a 0,05 s por frame.
- **Dispositivos e navegadores:** não testado em Android/iOS físicos, Safari, Firefox ou WebViews. Gestos de toque foram emulados com eventos de ponteiro via Playwright; multi-toque simultâneo (mover + girar câmera + segurar Correr) não foi verificado em hardware. Não há suporte a gamepad.
- **Áudio:** os efeitos/ambiente WebAudio não foram validados auditivamente (ambiente sem saída de áudio); verificou-se apenas ausência de erros e o estado do botão de som. Navegadores podem bloquear áudio até a primeira interação do usuário.
- **Save:** apenas `localStorage` (sem nuvem/login); limpar dados do navegador apaga o progresso. Não há save no meio da missão — recarregar a página ou sair durante uma operação perde o progresso dela. Apenas resultados concluídos (vitória ou falha por tempo/alerta/suspeita) alteram estatísticas; abandonar/reiniciar não conta como falha nem paga recompensa.
- **Mapas e missões finitos:** são 3 sindicatos com mapas reutilizados e variações procedurais determinísticas; não há geração infinita de mapas únicos nem novos sindicatos após o Clube Vértice (a repetição continua avançando variantes e upgrades).
- **Colisão e navegação:** o jogador colide com AABBs do cenário, mas **não** com NPCs; NPCs seguem BFS de 4 direções e **não** têm separação entre si (podem se sobrepor em cruzamentos). O bot de QA percorreu rotas reais de spawn→alvo→pasta→extração nas três missões, mas não todas as células/obstáculos do mapa. Não foi feito teste de longa duração (soak) para garantir que nenhum NPC fique preso em cantos sob todas as combinações de perseguição/isca.
- **Câmera:** colisão apenas contra paredes; móveis altos e props podem ocultar parcialmente o agente em cantos. O pitch é limitado a ~0,45–0,86 rad e não há zoom.
- **Acessibilidade e idioma:** textos somente em pt-BR, sem auditoria completa de acessibilidade (leitores de tela, contraste, navegação por Tab nos painéis) nem remapeamento de teclas.
- **Desempenho/tamanho:** chunk principal de 694,60 kB (aviso do Vite acima de 500 kB) e ~1,9 MB em três arquivos TTF de fonte; não há code-splitting nem carregamento sob demanda da cena 3D.
- **Pequenos detalhes visuais:** marcadores 3D (ex.: “EXTRAÇÃO”) podem ser cortados pela borda da tela quando o ponto está fora do enquadramento; é apenas indicação world-space, coberta pelo HUD/botão de interagir ao chegar perto.

---

## Licenças e créditos

- Código e conteúdo procedural do projeto: criados para este repositório.
- Fonte **Lato** (© Łukasz Dziedzic / tyPoland): licença SIL Open Font License 1.1, incluída em `src/assets/fonts/OFL-Lato.txt`.
- [Three.js](https://threejs.org/) (MIT) e [Vite](https://vite.dev/) (MIT) como dependências de runtime/build.
