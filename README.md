# Simu Society

Simulador cozy de sociedade em pixel art 16-bits, com visão de cima. Você cria o mundo, define os valores de um povo, escolhe onde ele acende a primeira fogueira e observa a história: da pré-história à era espacial, ou até a extinção.

## Como jogar

Abra o `index.html` no navegador. Não precisa instalar nada nem ter internet.

| Ação | Controle |
|---|---|
| Mover o mapa | arrastar, WASD ou setas |
| Zoom | roda do mouse, `+` / `-`, pinça no celular |
| Pausar | espaço |
| Velocidade 1×, 3×, 8×, 20× | teclas `1` a `4` |
| Ver pessoa, prédio ou terreno | clicar nele |
| Voltar à cidade / ver do espaço | `H` / `O` |
| Fechar ou cancelar | Esc |

O jogo salva sozinho no navegador a cada cinco ciclos de estações. No menu dá para baixar o mundo em arquivo e abrir depois. Há um único espaço de salvamento automático: começar um novo mundo substitui o anterior.

## Como funciona

- **Mundo**: gerado por semente, com formato, tamanho, água, recursos, florestas, relevo, temperatura e chuva. Também dá para pintar o mapa à mão, baixar e abrir mapas.
- **Formato do mundo**: mapa aberto, planeta esférico (dá a volta de leste a oeste, com polos, equador e hemisférios) ou Terra plana (disco com muralha de gelo e vazio). Os dois últimos têm uma vista do espaço, pelo botão "Espaço" ou afastando o zoom ao máximo.
- **Povo**: oito valores (cooperação, liberdade, curiosidade...) decidem como as pessoas dividem o trabalho, o que constroem, o que pesquisam e que escolhas apoiam. Podem ser ajustados durante a partida.
- **Tempo**: a história começa em 12.000 a.C. Um ciclo de quatro estações vale séculos no Neolítico e um ano na Era Digital, então chegar ao espaço acontece por volta de 2060 d.C. ou depois. Sociedades exemplares adiantam um pouco; mentores alienígenas adiantam muito.
- **Mazelas**: criminalidade, corrupção, desigualdade, intolerância, fanatismo e vícios têm causas, efeitos e uma propensão que você ajusta.
- **Decisões**: a cada era o povo escolhe como se governar, entre 74 formas de governo, e dilemas surgem no caminho. Cada governo muda a produção, as mazelas, as cores e o traçado da cidade. Também dá para propor reformas.
- **Sociedades alternativas**: arcana, clockpunk, steampunk, dieselpunk, atompunk, cyberpunk, solarpunk, biopunk e pós-apocalíptica. Cada uma pede que a sociedade tenha vivido certas coisas.
- **Desastres**: naturais (terremoto, vulcão, seca...) e consequências do que a sociedade faz (chuva ácida, desertificação, avanço do mar, acidente nuclear...). O painel "Ambiente e riscos" mostra a chance, a causa e o estrago possível de cada um. A destruição depende do desastre e do material: vento leva tendas, tremor derruba adobe e tijolo. Há um teto por evento, menor se a cidade acabou de sofrer.

## Código

JavaScript puro, sem dependências nem build. Arte e música são geradas por código.

| Arquivo | Papel |
|---|---|
| `js/data.js` | Eras, valores, tecnologias, construções e dilemas. Comece por aqui para criar conteúdo. |
| `js/society.js` | Governos, mazelas, sociedades alternativas, calendário e os dilemas ligados a eles |
| `js/world.js` | Geração do mapa, camadas e caminhos |
| `js/sim.js` | Simulação: economia, população, ambiente, desastres e política. Não depende do navegador. |
| `js/sprites.js` | Pixel art procedural |
| `js/render.js` | Desenho do mapa, pessoas, clima e efeitos |
| `js/orbit.js` | Vista do espaço: globo e disco |
| `js/audio.js` | Trilha e efeitos sonoros |
| `js/ui.js`, `js/main.js` | Painéis, fluxo do jogo, entrada e salvamento |

```
node tests/sim.test.js            # testes da simulação
node tests/sim.test.js balance    # relatório de balanceamento por perfil de povo
```

Fontes: Jersey 15 e Pixelify Sans, ambas sob a SIL Open Font License (em `assets/fonts`).
