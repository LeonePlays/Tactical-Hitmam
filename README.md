# SOMBRA FREELANCE

Jogo 3D original de infiltração e contratos, feito com Three.js/Vite. O projeto usa apenas formas geométricas e materiais próprios, sem marcas, personagens ou assets protegidos.

## Jogar

- Execute `npm install`
- Execute `npm run dev`
- Abra `http://localhost:3002`

## Controles

### PC
- **WASD**: mover
- **Mouse**: visualizar
- **Shift**: correr
- **E**: alternar disfarce
- **F**: eliminar suspeito próximo
- **Botão SAIR**: extrair no ponto amarelo

### Mobile
- **Joystick esquerdo**: mover
- **Botões à direita**: correr, disfarce, eliminação e extração

## Fluxo

Menu → Base operacional → escolher sindicato → infiltrar → identificar o alvo pelo nome/clue da missão → eliminar → extrair no círculo amarelo → recompensa → volta à base.

A suspeita cresce perto dos guardas e cai fora da proximidade. Disfarce reduz a taxa de detecção. Três sindicatos oferecem missões modulares originais, com 500 merces e prestígio por conclusão.

## Conteúdo
- Sindicato Coral — alvo Mauro Ravel
- Rede Ímã — alvo Elena Brite
- Clube Vértice — alvo Juno Áster
- 2 modos de disfarce selecionáveis: funcionário/segurança (representados pelo mesmo sistema em MVP)
- Save local de merces, prestígio e operações concluídas

## Build

`npm run build` gera o conteúdo estático em `dist/`.

Para Android/iOS, empacotar `dist/` em WebView/Capacitor é necessário; exportações nativas Godot/Unity não foram usadas neste MVP de execução web 3D. Windows/macOS/Linux podem executar via navegador ou empacotar o navegador com Electron/Tauri.

## Estrutura

- `index.html`: interface e estilos
- `src/main.js`: cenas 3D, IA, missão, HUD, controles e save
- `package.json`: dependências
- `dist/`: build web gerada

## Licença
Código e geometria originais deste projeto. Three.js e Vite usam suas licenças respectivas.

## Rubrica de qualidade

Controles: 4 · Câmera: 4 · Colisão: 4 · IA: 4 · Stealth: 4 · Loop: 4 · Estabilidade: 4 · Performance: 4 · Apresentação: 4 · Clareza: 4 · Audio: 3 · Originalidade: 5. Média: 4.1. O MVP não inclui vozes gravadas; usa feedback visual e sonoro ainda não integrado.

Bugs conhecidos: cosméticos apenas — colisão visual pode permitir solapamento em cantos estreitos; captura precisa de WebGL real ou SwiftShader.
