# Contexto do projeto

O que o Tiny Globe (antes, Simu Society) quer ser, o que já foi decidido e por quê. Para o funcionamento de cada sistema, veja o [README.md](README.md). Para trabalhar no código, veja o [CLAUDE.md](CLAUDE.md).

## A ideia

Um jogo de navegador cozy, em pixel art 16-bits e visão de cima, em que uma sociedade vai da primeira fogueira às estrelas. Quem joga cria o mundo, define o caráter do povo e participa das grandes decisões, sem microgerenciar. Cada partida deve ser única e cada mudança deve ter causa.

## Decisões tomadas

**Tempo e história**
- Começa em 12.000 a.C., e o calendário anda com o progresso. Só escolhas excelentes ou visitantes amistosos aceleram a história.
- Povos iniciais têm nomes que cabem no fim da Era do Gelo.

**Modos**
- História: só grandes decisões, com pré-requisitos. Sandbox: poderes e controles livres. Observar: tudo automático, com câmera que segue os acontecimentos.

**Mundo**
- Quem joga escolhe quantos continentes o mundo tem. Ilhas e gelo polar não contam como continente.
- Mapas seguem regras geográficas por semente: placas, relevo, chuva, rios. Formatos: aberto, esférico e Terra plana.
- Rio e mar são águas diferentes. Enchente só de água doce, onde a chuva supera o escoamento, e só no trecho atingido. Tsunami só perto de falhas tectônicas, nunca global.
- A pé só se cruza água rasa. A funda pede barcos.
- Erupções só acontecem em vulcões que existem no mapa. Os distantes mudam a paisagem sem aviso.

**Sociedade**
- Números do povo mudam com o que ele vive. Todo avanço e toda obra consomem recursos.
- O povo prefere o recurso farto e próximo que combina com seus traços, sem abandonar os outros.
- Governo só muda por ideia conhecida, defensor influente, figura, revolta ou reforma. Sociedades laicas resistem a Estados religiosos.
- Sociedades especiais se abrem por feitos específicos, nunca por pontuação de traço, e evoluem em saltos com a passagem do tempo.
- Sociedades alternativas têm evolução própria. Quem escolhe uma só recebe proposta de fusão que combine.
- População em escala estatística, como em jogos de cidade: poucos bonecos representam milhões.

**Decisões e governo**
- Toda decisão tem ganhos, perdas e chance de falhar, além do apoio popular. Falhar é não implementar: paga-se o custo, o tempo passa e a evolução atrasa.
- O cartão diz o que se ganha e o que se perde, nunca quanto. O ganho depende da sociedade e muda com ela. As interações se aprendem jogando, sem textos explicativos.
- Gênios só propõem projetos da própria área.
- Povos do computador não buscam sempre o caminho seguro: têm ousadia e ambição próprias.
- Deixar uma figura falar é um risco que quem joga assume, não uma troca certa de governo ou de fé.
- Gênios trazem propostas de desfecho escondido, e algumas prejudicam.
- O que se decide tem que aparecer no mapa: divindade vira templo, escola vira escola, fronteira vira muro.
- A mudança de época e de rumo é gradual. Prédios gastam material para evoluir, e a troca de governo leva alguns ciclos, não séculos.
- Nenhum rumo pode prender um povo: sociedades ecológicas e religiosas também chegam ao espaço em tempo razoável.
- Aprovação a partir da Era Moderna, pela tríade saúde, educação e segurança. Um povo que não conhece não cobra, e quem joga pode se valer disso com autoritarismo, censura ou religião.

**Crises e relações**
- Crises atingem o povo de verdade, não passam sozinhas e podem fazê-lo sumir.
- Todo extremo tem preço: quem só conquista carrega um território caro, quem só vive em paz e enriquece é explorado.
- Território grande não é uma crise. É um peso: consome mais, custa mais para manter e melhorar, evolui de forma desigual, atrasa o povo diante dos vizinhos e favorece as outras crises.
- Nem tudo é guerra: há tensão, pactos, embargos, fronteiras fechadas, espionagem e mediação.
- Absorver um povo traz tensão duradoura, e ele pode voltar a existir.
- Conquista dá uma chance de aprender; compra é quase certa e cara.
- Povos menores têm evolução limitada e seguem os vizinhos. Servem de apoio: conquista, compra de saber e absorção.
- Um povo pode nascer de outro, por divisão ou insatisfação.
- O peso do território cede com terreno fácil, governo adequado, recursos por perto e distância dos outros povos.
- Os povos precisam ser fáceis de distinguir no mapa e do espaço.

**Eventos globais**
- O fim do mundo é um segredo raro, não um ciclo: uma partida comum pode não ver nenhum. Atinge todos e, se não for evitado, acaba mesmo com o mundo e com a partida. Evitar é possível e difícil; convocado no Sandbox, é certo.
- Com a frequência de desastres em zero, só a guerra nuclear pode acontecer, porque é obra dos povos.
- A mente de uma era surge no máximo uma vez por mundo.
- Uniões impedem guerra entre os membros. Quem quer atacar precisa romper antes e paga com a confiança dos outros.
- O tom das estranhezas é leve, sem explicação e sem tutorial.

**Clima**
- Cada região tem estações próprias. Neve não aparece nos trópicos, que têm chuva e seca.

**Desastres e guerra**
- Catástrofe quebra o que está no lugar, de qualquer povo, e o estrago precisa ser visível nos prédios e próprio de cada uma.
- O estrago segue o material: enchente leva lavoura e barro, poupa pedra.
- Escassez prolongada leva a negociar, lutar, migrar ou definhar.
- Guerra tem consequência visível: cerco, mortos, ruínas, refugiados, covas e balanço no fim. Há trégua entre os mesmos povos depois da paz, e ninguém segue atacando um punhado de sobreviventes.
- Manter uma guerra é caro, e vencer rende muito: terras, espólio, tributo, saberes. Os povos pesam isso antes de lutar.
- Qualquer povo pode fazer as pazes, por mais combativo que seja.

**Caça, exército e economia**
- Caça sustenta a Pré-história e se esgota, o que empurra o povo para a lavoura.
- Saberes de caça e guerra vêm da prática e não travam a virada de era.
- A economia surge aos poucos, uma etapa por vez, e o painel só aparece quando ela passa a existir.
- Dinheiro é motivo de guerra: dívida, tarifa e embargo, novos mercados, riqueza do vizinho, caravanas saqueadas e calotes. Comércio forte reduz a chance.

**Interface**
- O jogo precisa funcionar bem em telas grandes e pequenas, com toque, mouse ou só teclado. Foi conferido de 320 px de largura até 4K.
- No celular, o mapa vem primeiro: poucos números à vista, barra com nomes embaixo (ou ao lado, deitado) e o resto em "Mais".

## Estado atual

- Todos os sistemas acima estão no jogo, cobertos por 85 testes.
- O Clã guerreiro e os Trocadores de conchas seguem mais lentos que os outros, mas sobrevivem: um aprende conquistando, o outro comprando. Cada povo sente a vida conforme seus valores, como a honra das armas ou o gosto pelo ofício.
- Campanhas militares saem sozinhas, conforme a postura escolhida no conselho.
- Há três espaços com salvamento automático e exclusão, além de baixar e abrir mundos em arquivo.

## Ideias ainda não decididas

- Escolher alvo e objetivo de cada campanha: saquear, conquistar ou cercar.
