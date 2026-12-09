# Tiny Globe: guia para o Claude

Simulador de sociedade em pixel art 16-bits, de 12.000 a.C. ao espaço. JavaScript puro, sem dependências nem build: abre com duplo clique no `index.html`, offline. Leia também o [context.md](context.md), com as decisões de projeto e o porquê delas.

## Comandos

```
node tests/sim.test.js            # testes da simulação (leva cerca de dez minutos)
node tests/sim.test.js guerra     # só os testes com esse trecho no nome
node tests/sim.test.js balance    # relatório de balanceamento por perfil de povo
```

Só faça commit e push com todos os testes passando. Encadeie com `&&`: um envio já saiu com teste falhando por falta disso.

## Regras do projeto

- Interface, textos, comentários e commits em português do Brasil.
- Nada de dependências, imagens externas, rede ou etapa de build. Arte e som são gerados por código.
- Poderes e controles livres existem só no Sandbox (`S.free`). Nunca na História nem no Observar.
- Observar (`S.watch`) não abre decisão nem aceita ordem. Toda nova ação do jogador precisa recusar `S.watch`.
- Mundos salvos antigos precisam abrir. Todo campo novo do estado ganha valor padrão num `init...` (ex.: `initEcon`).
- O jogo se chamava Simu Society. As chaves do `localStorage` (`simusociety.*`) e o namespace `SS` ficam com o nome antigo de propósito: trocar as chaves perderia os mundos salvos.
- Nomes de pessoas e povos são inventados.
- Nada de avisos invasivos em velocidade alta: a partir de 8×, desastres ficam no mapa e na crônica.

## Arquitetura

- Scripts clássicos no namespace global `SS`. A ordem de carga está no `index.html`, e a lista de arquivos no topo de `tests/sim.test.js` deve acompanhá-la (só os que não dependem do navegador).
- `World` guarda as camadas do mapa; `Sim` é um povo, com todo o estado serializável em `S`; `Planet` reúne vários `Sim` no mesmo `World`. `planet.host` é o povo do jogador e marca o relógio.
- `events.js`, `faith.js`, `hunt.js`, `army.js`, `economy.js`, `realm.js`, `water.js`, `bonds.js`, `crisis.js`, `minds.js`, `lore.js`, `rift.js`, `ascent.js`, `doom.js`, `league.js`, `spirit.js`, `polity.js` e `watch.js` estendem `Sim.prototype` e `Planet.prototype`. Vários embrulham o mesmo método (`applyEff`, `eventsTick`, `peace`, `drop`), então a ordem de carga importa.
- A simulação não conhece a tela: emite eventos (`log`, `fx`, `quiet`, `dip`, `decision`, `econ`, `host`...) que `main.js` e `render.js` escutam.
- Decisões passam por `ask()` → `decision()` → `choose(i)`. `decision()` pode ser chamada várias vezes para a mesma pergunta: sorteios devem ser guardados em `S.pending`.
- `polity.js` embrulha `decision`, `choose` e `applyEff`: calcula `odds`, sorteia o resultado e troca o efeito por `failEff` quando falha. Por isso carrega depois de todos os arquivos que criam dilemas ou tratam efeitos. Falhar significa não implementar: só os custos valem. Nos testes, `sim.luck = 1` ou `0` força o resultado, e escolhas manuais dão certo por padrão. Fins do mundo sorteados ficam desligados nos testes; quem testa um deles chama `begin` ou liga `planet.allowDoom`.
- `spirit.js` ajusta os ganhos às aptidões do povo (`yields`, `tuned`) e sorteia o valor final. Heranças de decisões entram em `S.mods` com `dyn: 1` e são recalculadas em `computeMods`. Os cartões nunca mostram números: só o que se ganha e o que se perde.
- Povos do computador escolhem com `pick(opts)`, que pesa apoio, ousadia (`S.bold`) e ambição (`S.amb`).
- Povos menores ficam em `planet.tribes`. Não são `Sim`: são objetos leves, com tags a partir de `SS.TRIBE_TAG` (200). `w.own` pode apontar para eles, então `byTag` pode não achar ninguém: use também `tribeAt`.
- O que é do mundo inteiro mora em `planet.fate` (fim do mundo em curso, guerra mundial, uniões, obra global, o que já aconteceu) e usa `planet.rng`. Perguntas dessas entram em `S.fateAsk` por `askAll` e se registram em `SS.FATE[k] = { name, ok, ask, act }`. Notícia que todos ouvem sai por `cry`.
- Um apocalipse evitado termina em `close`; não evitado, em `doomed`, que abre o desfecho (`doom.fall`): em nove meses `fallMonth` esvazia todos os povos e `finish` encerra a partida, com a causa em `S.fim`. Antes disso, as perdas usam `cull`, que nunca deixa menos de 12 unidades. `unleash` só funciona no Sandbox e passa `sure`: sem perguntas e sem saída.
- Catástrofe com lugar usa `zoneHit(id, força, mortes, livre)`, que atinge os prédios de todos os povos naquele ponto. Força 1 derruba qualquer material. `b.wd` guarda a marca do estrago para o desenho (`MARK` em `sim.js`).
- Sociedades se abrem por feitos (`DEEDS`) e evoluem por saltos (`STAGES`, `TOP`). Nenhum requisito olha valor ou mazela. O que precisa ser sustentado por anos conta em `S.deed`, e os efeitos de regra são perguntados com `boon(k)`.
- Novos tipos de pergunta se registram em `SS.ASK[tipo] = { decide, choose }`. Opção com `sure: 1` não tem sorteio.
- Tags de povo e ids de prédios e pessoas nunca se repetem. Para criar um povo durante a partida, use `planet.found(origem, opções)`.
- Cada construção guarda a própria época (`lv`), estilo (`sty`), bandeira (`gv`), nome (`nm`) e reforma (`up`). Nunca mude a cidade inteira de uma vez. `w.road` guarda o piso de cada trecho (estilo + 1), e `w.wall`, o tipo de muro.
- `S.people` são unidades da simulação, não pessoas. Para exibir, use `sim.people(n)`, `sim.P(n)`, `sim.toll(n)` ou `sim.money(v)`, que aplicam `S.mult`.
- Sorteios da simulação usam `this.rng`, nunca `Math.random()`: a mesma semente repete a história nos testes. `Math.random()` só no desenho e na interface.

## Onde mexer

| Para | Arquivo |
|---|---|
| Eras, valores, descobertas, construções, dilemas | `js/data.js` |
| Governos, mazelas, sociedades alternativas | `js/society.js` |
| Pré-requisitos, custos, escala da população | `js/rules.js` |
| Fauna, tropas, posturas, saberes de caça e guerra | `js/branches.js` |
| Etapas da economia, rumos, motivos de guerra | `js/economy.js` |
| Que construção cada decisão funda | `WORKS` em `js/realm.js` |
| Estações, colheita e chuva por região | `js/climate.js` |
| Gestos entre povos | `ACTS` em `js/bonds.js` |
| Crises e suas respostas | `CRISES` em `js/crisis.js` |
| Projetos de gênios e seus desfechos | `IDEAS` em `js/minds.js` (cada área precisa de ideias em toda era) |
| Aptidões e ambições | `APT`, `AMBITIONS` em `js/spirit.js` |
| Preço e sorte do saber, povos menores | `js/lore.js` |
| Motivos e respostas da cisão | `js/rift.js` |
| Requisitos e saltos das sociedades | `DEEDS`, `STAGES`, `TOP` em `js/ascent.js` |
| Fins do mundo e estranhezas | `DOOMS`, `EGGS` em `js/doom.js` |
| Obras globais, níveis de união | `WONDERS`, `LV` em `js/league.js` |
| O que alivia o peso do território | `ease4` em `js/realm.js` |

Uma construção nova pede: entrada em `BLD`, descoberta com `unlock`, desejo em `chooseGoal`, material em `matOf`, sprite em `TYPE` (`sprites.js`) e, se for o caso, regra em `findSpot`. Um efeito novo de decisão (`eff`) pede tratamento em `applyEff` e etiqueta em `effChips` (`ui.js`). Um dilema novo deve ter ganho e custo em cada opção; o que faltar é completado em `polity.js`.

## Interface e acessibilidade

- O arranjo vem de classes no `<html>`, postas por `js/screen.js`: `compact` (celular ou janela estreita), `low` (celular deitado), `tiny`, `mid`, `slim`, `tight`, `touch` e `still` (menos movimento). Não use `@media` de largura: a conta já desconta a escala da interface.
- Medidas de interface em `rem`, nunca em `px`. A fonte da raiz cresce em monitores grandes e com a preferência "Tamanho da interface".
- `--top` e `--tw` dizem quanto o topo e a barra de painéis ocupam. Use-os para posicionar, em vez de números fixos.
- No arranjo compacto, a barra tem cinco botões (`NAV` em `main.js`) e o resto fica em "Mais". Um painel novo entra lá sozinho, por estar em `PNAME`.
- Conteúdo que se redesenha usa `swap()`, que preserva o foco do teclado. Controle novo precisa de um `data-*` que o identifique, e `details`, de `data-k`.
- Todo botão tem nome que faz sentido sozinho (`aria-label` se só houver ícone ou número), alvo de toque de 44 px na classe `touch` e contraste de 4,5:1. Cor nunca é o único sinal.
- O que o clique no mapa faz, Enter com o mapa em foco também faz (`center()`).

## Cuidados

- O código é denso, com linhas longas. Nunca insira comentário `//` no meio de uma linha; use `/* */`.
- Em Windows, o git pode trazer CRLF. Normalize para LF antes de substituições por texto exato.
- O placar da guerra (`r.war.s`) é positivo quando vence o povo que vem antes em `planet.sims`. Mudar a ordem da lista exige inverter o sinal, como faz `promote`.
- O mapa gigante com muitos povos deve ficar perto de 60 quadros por segundo. Evite varrer o mapa inteiro por quadro ou por povo e calcule rotas só para o que está perto da câmera.
- Depois de mexer na economia, na guerra ou na comida, rode o balanceamento e simule mundos com vários povos: números razoáveis isolados já causaram extinção em massa.
