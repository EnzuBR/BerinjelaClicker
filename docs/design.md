# Notas de design

O que foi decidido e por quê, pra não ter que descobrir de novo lendo código.

## A ideia

A v1 dizia na abertura que a berinjela ia dominar o mundo. A v2 leva isso a sério: clicar rende berinjela, berinjela compra fazenda, e a fazenda é o exército. Uma coisa puxa a outra. Travou num chefe, volta pra horta. A horta ficou lenta, o próximo chefe libera uma construção que rende muito mais.

A arte fica presa à grade de 35 por 35 dos desenhos de 2023. Nada tem meio pixel, nada é suavizado, e a tela sempre aumenta em número inteiro.

Fantasia é roupa em cima do corpo da v1: chapéu e acessório cabem no tamanho dela, e a silhueta continua sendo de berinjela. Na briga, na mesa e nas conversas ela olha pra quem está na frente, então tudo que muda de lado na fantasia tem desenho próprio, em vez de um espelho da figura inteira. Se algum desenho encostar na borda do quadro, o `npm run arte` para e diz qual foi: já teve frigideira cortada no meio e ninguém viu.

## A história

São três atos: o Bairro, o Brasil e o Mundo. A graça é a mesma do começo ao fim, e o que muda é quem está rindo. A revolução começa com razão e termina com os mesmos defeitos de quem ela derrubou.

Isso quase nunca é dito em voz alta. Aparece nas beiradas:

- a placa do celeiro muda sozinha, sem aviso nenhum além de um "!" que sai dela (o mesmo que aparece quando a missão manda ler). Ele já foi vermelho e ficava na ponta do telhado, onde parecia um galo de vento, e no celular o cartão da missão tapava tudo. Agora é amarelo como o das abas e desce até aparecer
- o narrador é trocado no meio do jogo
- o jornal vai perdendo os assuntos
- na banca, a frase de cada construção muda de conversa quando o ato vira (`viradas`, em `src/dados/construcoes.ts`)
- a interface escurece junto

Quem só quer clicar não perde nada. O segundo final não tem dica clara, e é de propósito. Quem chega nele encontra o trono vazio, com um cachecol esquecido no encosto, e o cachecol vira skin. Na loja, até lá, só tem a silhueta e a frase "A Dona Neide ainda não arrematou".

### A segunda revolução

Nos ciclos pares quem manda achou o diário da primeira no celeiro, leu até o fim e jurou que com ela ia ser diferente. Os erros são os mesmos, na língua de firma moderna: lei vira combinado, medalha vira crachá, decreto vira termo de uso, e a fritadeira vira airfryer. Nos ímpares volta a história de sempre.

Está tudo em `src/dados/segunda.ts`, no mesmo formato da primeira (`Revolucao`, em `src/dados/historia.ts`): os cartões de ato, o jornal, a placa, as conversas, as visitas, os recados do narrador, o final, o letreiro, as frases da banca e os títulos do cartão. Do Brasil em diante a horta também troca de cenário, e o jornal vira newsletter e depois notificação, com foto colorida. Os chefes, as contas e a ordem das coisas são os mesmos.

O diário é um só. No segundo ciclo ele já vem inteiro, com a letra da primeira, e a caneta da segunda risca mais uma página a cada região tomada. Do terceiro em diante chega com as duas letras, e quem acha só escreve a primeira página. Um teste confere que por baixo dos riscos está a página original, palavra por palavra.

## A economia

- Construção custa 15% a mais a cada unidade comprada.
- Cada chefe derrotado libera a construção seguinte, que chega rendendo umas dez vezes mais.
- Cada construção tem sete níveis de melhoria (`NIVEIS`, em `src/dados/construcoes.ts`), em 5, 20, 45, 75, 100, 125 e 150 unidades. Quanto mais longe, mais valem: de 2 até 10 vezes, e o último dá 10% pra horta inteira. Já valeram o dobro sempre, e cem mudinhas de 17 milhões rendiam uns trocados. Insistir numa construção velha tem que aparecer no total, sem passar a que acabou de chegar, e um teste confere os dois lados.
- O dano da fazenda é 20% da produção por segundo. O do clique vem da mesma conta que a colheita. Um número só pra entender.
- Com o jogo fechado a horta só rende se a raposa foi contratada, e ela é uma das primeiras melhorias. De cada quatro berinjelas, três ficam com ela e uma com a pessoa, e o cartão dela diz isso com todas as letras. O turno começa em meia hora e cresce com o que ela leva de lanche: 1h, 2h, 4h e 8h. É um agrado pra quem volta. Já foi metade por oito horas logo de saída, e uma noite de sono pulava uma região inteira. Depois teve um teto que ninguém via, e a conta não batia com o que estava escrito.
- A raposa dorme enquanto a pessoa joga porque o turno dela é o outro. Quem volta logo pega ela acordada por uns segundos.
- Melhoria que a pessoa ainda não pode pagar mostra a etiqueta enchendo. Já foi um relógio, e parecia que a melhoria estava trancada até ele zerar.
- O que já foi comprado fica na notinha, da última compra pra primeira. O preço ali é o de tabela.
- O que a dourada dá só vale na horta. Na briga o relógio dele para, e continua de onde estava quando a pessoa volta: chefe não pode depender de sorte. Já valeu menos na briga do que na horta, e ninguém entendia por quê.
- Skin nunca mexe em número.
- Gema só compra aparência: a dela, na loja das skins, e a da horta, com o pintor. Missão paga de 100 a 500, conforme o trabalho que dá, e chefe paga de 1.000 pra cima. A primeira skin sai em uns quatro minutos, a segunda por volta do primeiro chefe, e quem zera ainda deixa umas quatro na loja pros próximos ciclos. Toda missão já pagou 1.000, e em cinco minutos dava pra levar três. O `npm run simular` mostra a que horas cada uma fica ao alcance.

Os custos e as vidas não foram chutados. O comando `npm run simular -- calibrar gravar` põe um robô pra jogar com hora marcada e escreve em `src/dados` os valores que fazem cada região cair perto do alvo (`ALVOS_MIN`, em `src/jogo/robo.ts`). Mexeu em preço ou produção, rode de novo. Se a conta é só com os inimigos, `npm run simular -- vidas gravar` acerta as vidas e deixa os preços como estão. Se a colheita de um ciclo inteiro mudar muito, acerte a `COLHEITA` (`src/jogo/campanha.ts`), some um em `TABELA` (`src/jogo/estado.ts`) e anote a antiga em `pediaAntes` (`src/jogo/salvar.ts`), senão quem terminou um ciclo na tabela velha perde as sementes que a tela prometia. Os testes reclamam se a campanha sair de oito a dez horas de robô, ou se a Dona Neide cair antes de sete minutos ou depois de quinze. Gente de verdade demora um pouco mais.

O primeiro capanga de cada região cai de um a sete minutos depois do chefe de antes, que é quando a vontade de brigar está no máximo. O muro fica pro chefe seguinte (`FRACOES`, em `src/jogo/robo.ts`). Do Brasil em diante ele já demorou de oito a vinte e três minutos, e quem saía da festa do chefe dava de cara com um "Nem tenta".

`calibrar` mede com um robô de ritmo comum, mas o jogo tem que servir pra quem clica devagar e pra quem é fera. Depois de mexer, vale conferir os dois, que os testes também jogam.

Perto do fim de cada região a horta quase para de crescer, porque o que tinha pra comprar já foi comprado. Pra isso existe o cerco: quem está na vez perde 1% da resistência por minuto de jogo, até sobrar 40%, e o próximo chega inteiro. O narrador conta a regra uma vez, e a ficha da briga mostra quanto já caiu. Antes dele, quem clicava devagar ficava parado na última cozinha por mais de dez horas.

## Os chefes

Cada chefe tem um truque só, que dá pra vencer com um dedo. Quem ensina é o desenho e o som, sem frase de dica: na hora boa ele ganha um contorno dourado e o golpe sai amarelo, na hora ruim o golpe sai apagado, e o que precisa de mais de um toque mostra quantos faltam. A frase existe só pro leitor de tela.

| Região | Chefe | O que ele faz | Pra quem volta |
|---|---|---|---|
| Cozinha | Dona Neide | levanta a frigideira, e aí é hora de parar | finge que vai levantar |
| Feira | Seu Osvaldo | joga fruta, cada uma por um caminho, e ela volta nele se levar um clique no ar | já começa com duas |
| Boteco | Garçom Jair | traz a conta, que escorrega pela mesa e acelera o relógio até ser paga, e dá troco | cobra os 10% por cima |
| Restaurante | Chef Gaston | se cobre de espuma, que amortece os golpes e a fazenda | a espuma racha em duas |
| Academia | Kléber Fit | abre a guarda quando levanta a barra, e com ela embaixo só as pernas ficam de fora | para a barra no peito, e às vezes ela desce de novo |
| Estúdio | Os Três Jurados | só um está com a luz acesa | trocam de cadeira |
| Agro | Rei do Agro | manda um avião em cima da fazenda, que muda de altura a cada pancada | manda dois, um de cada lado |
| Brasília | Deputado Alcatra | tem imunidade até carimbarem os papéis na ordem | os papéis mudam de lugar a cada carimbo |
| Fritópolis | Tio Combo | tem camadas: uma só sente clique, outra só sente a fazenda, e nela a bebida pula de um lado pro outro | vem de dois andares |
| Vilarejo | La Nonna | enche o seu prato, que foge do garfo, e se cura se você não comer | serve o segundo sem perguntar |
| Cúpula | Madame Fouet | põe propostas em votação, e tem que ler | metade foi escrita ao contrário |
| A última | Dona Neide | você já conhece | |

A última coluna é o truque torcido, que vale do segundo ciclo em diante. Ele existe pra enganar quem está jogando de memória, e não pra deixar o chefe mais duro: pra quem presta atenção dá quase o mesmo trabalho.

A Dona Neide perdoa quem só martela, que ela é a primeira. Do segundo chefe em diante, sem o truque não passa nem quem tem um terço a mais de força, e um teste confere isso. Também ninguém fica só assistindo:

- Quem está atrás de ferro não abre a guarda enquanto estiver apanhando. Parou de bater, ele abre.
- Na escaramuça aparece um ponto fraco na beirada do inimigo, sempre longe de onde a mão está, porque no celular o dedo tapa o que nasce perto dele. É pequeno e some em pouco mais de um segundo: quem erra perde a sequência, e acertar um atrás do outro vale cada vez mais. Já ficou quase dois segundos no meio do corpo, e era só esperar.
- Nenhum truque se resolve clicando num lugar só. No Osvaldo já teve um ponto em que toda fruta passava, e quem parava a mão ali ganhava sem olhar. Agora o que é pra acertar nasce ou foge pra longe da mão, e um teste martela o melhor ponto da tela contra cada chefe pra ver se algum cai.
- Na metade da vida o chefe aperta o passo, e não volta atrás nem se curando.
- Na Dona Neide, o segundo depois que a frigideira baixa vale o dobro.

O veredito, de "Moleza" a "Nem tenta", não sai de uma conta. O jogo simula seis brigas no ritmo de quem está jogando, com tempo de reação e tudo, e diz no que deu. Ele aparece na ficha e na placa que a visita segura quando vem chamar.

Apanhar cresce com a história. Quem joga bem perde uma vez ou nenhuma de cada chefe do bairro, umas duas de cada chefe do mundo, e no Brasil fica no meio. Quem regula é a hora do convite (`CHAMA`, em `src/jogo/palpite.ts`): no bairro o chefe só vem quando o jogo ganhou cinco das seis brigas simuladas, e no mundo basta uma. Depois de apanhar, a pessoa cresce mais um pouco antes de ser chamada de novo. Lutar antes da hora sempre pode.

Chefe derrotado tem pose de derrotado (os desenhos `_ferida`), e é ela que vai pra conversa de depois, pra foto do jornal e pro troféu. Já foi a pose de briga com outra cara, e teve feirante perdendo de braço levantado.

### Revanche

É pra quem já sabe o chefe de cor: ele entra com a pressa que teria na metade da vida, e com o truque torcido. Quem abre é a Dona Neide, que aparece na horta cobrando a louça depois que o bairro cai. Dali em diante todos os que já perderam ficam à mão na aba Batalha.

A resistência sai da força que a pessoa tem na hora (`vidaBrava`, em `src/jogo/palpite.ts`). O jogo procura o quanto derrubaria alguém de mão mais lenta que não erra nada, e o chefe vem com quase isso. Então crescer não ajuda, martelar não resolve, e quem tem reflexo de gente comum não fica de fora.

Ela não vale região nem mexe na campanha. A primeira vitória em cada um paga 500 gemas e uma tampinha, das que viraram medalha no primeiro ato, e as onze viram um cinturão. Daí pra frente é contra o próprio relógio, ou contra o de quem mandou o link. A da última cozinha já disse o que tinha pra dizer, e não volta.

### Perder

Perder não custa nada. O fim da briga é uma faixa na própria cena, com o que dá pra fazer em seguida. A da vitória sai sozinha, a da derrota espera a pessoa. Quem trocou de aba no meio da briga volta com a contagem de três antes de ela continuar. E na última cozinha ninguém comemora.

## Quem aparece na horta

Do meio de uma região em diante dava pra ficar quinze minutos sem ver nada novo. Mais coisa pra comprar não resolve isso, e mais briga cansa. Quem resolve é visita. De cinco a nove minutos depois da última, chega um destes:

- Praga: formiga no bairro, gafanhoto no Brasil, boato no mundo. Cada bicho espantado larga o que estava levando, e quem não deixa passar nenhum ganha um prêmio.
- Juca do Rolo, que vende terreno na lua. O dinheiro volta quatro vezes maior ou não volta, e o cartão avisa antes. Três de cada cinco golpes ele aplica suando. Isso o jogo não conta pra ninguém.
- Fiscal. No começo ele quer um cafezinho e dá uma Safra de Ouro em troca. No terceiro ato é ele que vem pagar.
- Chefe que perdeu e quer revanche. O motivo de cada um está em `src/dados/regioes.ts`, em `volta`.

Só se arrisca quem quer. Ignorar, recusar ou fechar o cartão não custa nada, e quem ficou esperando vai embora sozinho. Também não vem ninguém na primeira cozinha da vida, que já tem novidade de sobra, nem enquanto a dourada está na tela.

No meio de cada região alguém aparece só pra conversar, uma vez: o narrador, a Dona Neide, o Alho. A conversa sai em balão ali mesmo, sem trocar de cena, porque quem chegou é a visita. Dá pra rever pelo jornal guardado na aba Mais.

Preço e prêmio são contados em segundos de horta (`src/jogo/casos.ts`), pra um golpe doer igual no copo e no planeta. Os textos moram em `src/dados/acontecimentos.ts`.

## O pintor

Quem joga vários ciclos esvazia a loja das skins, e dali em diante a gema não comprava mais nada. O pintor vende cara nova pra Kombi, pra banca e pro celeiro, quatro de cada, de 2.000 a 12.000 gemas. As doze custam 67.500 ao todo, e a loja das skins, 80.000.

- Reforma não rende nada, como skin. O que é da pessoa fica de um ciclo pro outro, e o original continua na loja, de graça.
- Ele chega com a primeira Kombi, ou já no começo pra quem replantou. A loja dele mora dentro da aba Skins, e o botão que troca de uma pra outra divide a linha com a primeira arara: no celular deitado, cada linha a menos é um cabide a mais.
- O toldo de cima da banca e o da barraca lá na horta são o mesmo pano, e trocam juntos. O da casa muda com o ato, os outros ficam.
- Arara completa ganha carimbo na conta. Quem leva a última peça de uma das duas lojas ganha fogos e manchete. No celular em pé a loja tapa a horta, e a festa espera a pessoa voltar pra lá.
- Os textos estão em `src/dados/reformas.ts`, e os desenhos em `ferramentas/arte/reformas.py`. O que era roxo continua mudando de cor com o legume da vez.

## O que aparece na tela, e quando

- Aviso é um por vez, numa faixa embaixo da fazenda. Missão cumprida comemora no próprio cartão. No meio de briga ou de conversa ninguém interrompe.
- Missão pede o que a pessoa ainda não fez. As de contar (cliques, douradas, batalhas) contam de quando chegam, e as que mesmo assim já estavam feitas saem todas num cartão só. Já foram contadas desde o começo do jogo, e metade da fila passava voando, pedindo o que a pessoa tinha acabado de fazer.
- Quem replanta e sai do Banco Genético sem plantar nada recebe uma missão extra, fora da numeração, até achar o caminho de volta.
- A capa já conta o que a raposa guardou, e quem passou mais de cinco minutos em outra aba fica sabendo que a horta não parou. Quem já joga em outro lugar traz a partida direto da capa.
- No iPhone e no Safari, o que um site guarda some depois de uma semana sem visita, e só o ícone da tela de início escapa. Quem joga lá fica sabendo na segunda região e na oitava, até copiar o salvamento uma vez. A explicação inteira está em Opções, e só aparece pra essa gente (`esquece`, em `src/ui/pecas.tsx`). Pros outros navegadores o jogo pede, calado, que não apaguem a horta quando o aparelho encher.
- Quem ficou mais de seis horas fora lê também onde parou: o placar, se estava apanhando de um chefe, ou o começo da última página do diário. Não é resumo. Uma frase chega pra lembrar.
- A Beri da capa sente cutucão. Ali clique não colhe, então ela só reclama, cada vez mais.
- A tecla P é pra quem joga no trabalho. Uma planilha cobre tudo, o som cala, e a aba do navegador troca de nome e de ícone. Os números são os da horta, com nome de firma, e dá pra jogar por ela: célula colhe, preço contrata. Atrás dela a briga para, e na volta conta até três. É a única tela fora do estilo da casa. No celular ela mora em Opções, no botão "O chefe tá vindo". Os textos estão em `src/dados/planilha.ts`.
- A Beri puxa assunto a cada 130 a 240 cliques, e nunca duas vezes em vinte segundos. Cada skin tem de oito a onze falas, e nenhuma volta antes de saírem todas.
- Na fazenda também é uma voz por vez: a Beri fica quieta enquanto a dourada anuncia o prêmio ou a visita chama pra briga, e a visita só vem depois que a dourada saiu. Manchete passa na frente de balão, e balão na frente de palavra e de número. Quem perde a vez espera calado, com o tempo de leitura parado.
- O número que ia passar por trás de um balão nasce embaixo dele. Na briga cada um sobe na sua coluna, do lado de quem apanha, e a cara dele fica à vista. O "Nocaute!" procura um pedaço de parede sem placa, e um teste confere isso em catorze telas.
- Placa de cenário é um desenho à parte (`src/cena/placas.ts`), com uma faixa por onde pode escorregar e uma versão menor. Se nem a menor couber inteira, ela não aparece. Já foi pintada no fundo, e sumia pela metade atrás das barras da briga.
- Quem joga no teclado vê a tecla desenhada do lado do que ela alcança, e só nessa hora. Se a pessoa volta pro dedo ou pro mouse, a tecla some.
- O espaço é sempre da horta e da briga, e botão em foco se aperta com o Enter. Já foi do botão, como em qualquer site, e a cada compra a colheita parava sem avisar.
- O X já sai no alvo, então no teclado o que se acerta é a hora. Martelado sem ter o que acertar ele para de valer, e a tecla desenhada some junto, até a pessoa parar um instante.
- Página que abre pelo teclado já vem com o foco dentro, e a que fecha devolve ele pro item de onde a pessoa saiu. O que cada tecla faz mora em `src/ui/teclado.ts`, e a lista pra quem joga fica em Mais.
- Esc e o voltar do celular tiram uma camada por vez (`src/ui/volta.ts`). Na história eles fazem o mesmo que o "Pular", e na briga perguntam antes de fugir. Só o fim da campanha e o banco do ciclo novo esperam o botão deles.
- As abas abrem conforme a história chega nelas. Até lá ficam à vista, com um cadeado, e respondem quando abrem a quem tenta entrar. Já foram escondidas, e o buraco na barra parecia defeito. A regra e a resposta de cada uma moram juntas, em `PORTAS` (`src/dados/missoes.ts`).
- A pessoa não precisa descobrir que existe batalha: o próximo inimigo vai até a fazenda chamar, na primeira vez e sempre que a briga já dá pra ganhar.
- No celular a aba aberta ocupa a tela, o que importa vem primeiro, e uma barra de rolagem na beirada mostra que a página continua, porque o celular esconde a dele. Já foi uma seta no pé da página, e ela parecia apontar pra aba Skins.
- O botão de seguir nunca fica abaixo da dobra. Ele mora no pé da cena, que não sai da tela, e o que for alto demais passa por baixo.
- O número na aba conta o que espera a pessoa lá dentro e ela não está vendo: melhoria que já dá pra pagar, troféu novo, página nova do diário, gene que as sementes compram. O "!" é outra coisa, e só uma aba por vez tem o seu: ele diz onde vale a pena ir agora.
- No celular as melhorias ficam numa fileira que anda de lado, com um pontinho pra cada uma, pra lista de construções começar na primeira tela. A notinha é o último cartaz da fila.
- O que não tem volta pede dois toques: plantar um gene, trocar de partida, apagar o jogo.
- Palco em cima e banca embaixo vale pra tela em pé até 899 px de largura e pra janela até 799. A condição mora em `emPe` (`src/cena/janela.ts`), e o `palco.css` repete a mesma. Celular deitado fica com o palco de um lado e a banca do outro.
- Tela pequena perde primeiro o enfeite, depois a frase de apoio, e nunca o número nem o botão.
- Letra grande sobe o texto de 20 pra 30 pixels, que é o degrau seguinte da fonte. Já vem ligada pra quem aumentou a letra no aparelho e pra quem joga num monitor de 2560 por 1440 ou maior, onde a fazenda cresce e a letra de sempre some do lado dela. A caixinha das Opções manda mais que os dois. Tudo que muda está em `letra.css`, pra tela de quem não pediu ficar igual. No celular as abas, a missão e as barras da briga continuam pequenas, porque maiores tampariam a Beri ou o chefe.

## O que vai pro grupo

O jogo não tem servidor nem ranking. Quem espalha é a pessoa, com uma imagem e um link.

- A edição guardada fica como saiu: com a skin e o tempo daquele dia, mesmo depois de trocar de roupa ou de ganhar a revanche em menos.
- Cada região que cai vira uma edição da Folha, e a capa sai como imagem de 1080 por 1350, com a foto da briga e o tempo do chefe na legenda. O cartão da revolução é a outra imagem, com os números da partida. Nas duas o nome do jogo vai escrito certo: a grafia sorteada não sai daqui, que quem recebe acha que é erro.
- O link leva o desafio: `?gaston=31` quer dizer que alguém derrubou o Gaston em 31 segundos. Quem abre é provocado na capa, vê o tempo na ficha da briga e no relógio da luta, e o jornal responde por ele. O tempo só para de valer quando é batido, e atravessa o replantio. A regra e as frases moram em `src/dados/desafio.ts`.
- Só vão no link o nome do chefe e os segundos. A última cozinha fica de fora, porque contaria o fim pra quem nem começou.
- As edições ficam guardadas na aba Mais, com a conversa de cada chefe pra reler.
- O botão responde nele mesmo ("Mandado", "Baixou, e o link tá copiado"), porque aviso não aparece enquanto tem cena aberta. No celular abre o compartilhar do aparelho, no computador baixa a imagem e copia o texto.

## Datas

Vale o relógio do aparelho, e tudo que depende de data mora em `src/dados/datas.ts`.

- De 1 a 25 de dezembro a cerca e o celeiro ganham pisca-pisca, a raposa dorme de gorro e todo dia aparece um panetone na frente da horta. São quatro fatias, cada uma rende uns 45 segundos de produção, e no fundo do primeiro panetone tem a skin de Natal. Ele chega junto com a aba das skins, porque antes disso o brinde não teria onde morar.
- Na noite do dia 31 escurece, sobem fogos, os dez últimos segundos aparecem em letra grande e o ano vira na tela. Clicar no céu solta um rojão. Quem só abre o jogo no dia 1 também recebe o "Feliz ano novo".

Data é enfeite. Quem estava viajando não perde força nenhuma, e a skin volta no ano que vem.

## O replantio

Cada ciclo troca o legume no poder (berinjela, abobrinha, beterraba, chuchu, jiló) e tinge o mundo com a cor dele. Quem governava no ciclo passado agora ocupa o lugar dos chefes, e cada um ganhou uma pegadinha no truque. Os textos usam marcadores, tipo `{A} {n}` e `{roxa}`, que concordam em gênero com o legume da vez. Eles passam por `falar()`, em `src/dados/legumes.ts`. As três frases da abertura são as da v1 na primeira partida, e dali em diante cada legume emenda alguma coisa nelas (`EMENDAS`, em `src/dados/historia.ts`).

A vida dos inimigos acompanha as sementes que a pessoa juntou e os genes que multiplicam a produção, pra nenhum ciclo virar passeio nem parede. Os genes já ficaram de fora dessa conta. Ela servia pra quem comprava na mesma ordem que o robô, e quem comprava em outra terminava um ciclo em vinte minutos e empacava no seguinte. Gene plantado no meio de uma região só pesa da próxima em diante: quem planta pra passar do chefe que está na porta tem que sentir a diferença. Em cima disso cada região tem o seu número em cada ciclo (`DUREZA`, em `src/dados/regioes.ts`), que o robô acha jogando com hora marcada, como na campanha: `npm run simular -- voltas gravar`, um minuto. Já foram dois números por ciclo, e com a segunda horta não deu mais, porque ela cresce de um jeito diferente em cada pedaço.

| Ciclo | Gastando as sementes em gene | Sem gene nenhum |
|---|---|---|
| 2 | umas 1h55 | umas 3h05 |
| 3 | 1h35 | |
| 4 | 1h20 | |
| 5 | uma hora | |
| 6 em diante | de 40 a 50 minutos | |

A horta da volta colhe mil vezes mais, e a conta das sementes desconta isso (`COLHEITA`, em `src/jogo/campanha.ts`). Sem o desconto, o segundo replantio pagava o Banco Genético inteiro. O primeiro rende doze, que é o preço da Transgênica, o segundo umas dezenove, e cada um depois dele mais um tanto, o que fecha o banco lá pelo sexto ciclo.

### A segunda horta

Do segundo ciclo em diante chegam quatro construções que não existem no primeiro. Nenhuma delas colhe. Mais uma linha de produção seria a mesma coisa com outro desenho, então cada uma mexe numa parte do jogo que a pessoa já conhece de cor:

| Construção | Chega | O que muda |
|---|---|---|
| Composteira | no replantio | cada uma melhora a horta inteira, e o preço quase dobra |
| Espantalho | com a feira tomada | arruma uma construção de graça por minuto. Cabem dez |
| Colmeia | com a academia tomada | guarda a dourada que ia embora, pra abrir quando a pessoa quiser. Cabem cinco |
| Mãozinha | com Brasília tomada | clica na horta uma vez por segundo. Cabem cinco |

- O que o Espantalho dá não encarece a próxima. Se encarecesse, ele atrapalharia justo quem está juntando pra comprar.
- Duas douradas iguais somam o tempo, até dez minutos. É por isso que vale a pena encher a Colmeia e escolher a hora.
- A Mãozinha não entra na briga e não conta como clique da pessoa. Troféu de clique continua sendo do dedo.
- As quatro aparecem na fazenda, com a quantidade que a pessoa tem, e a Colmeia se abre ali mesmo, com um toque ou com o X.
- No primeiro ciclo ninguém fica sabendo. O convite do replantio fala em quatro construções que a horta nunca viu, e na estante os troféus delas são segredo até lá.

No segundo ciclo a fila de missões também é outra: 17 propósitos (`PROPOSITOS`, em `src/dados/missoes.ts`), no vocabulário de quem jurou fazer diferente. Quem replanta já fechou a fila de sempre, e antes disso passava a volta inteira repetindo as quatro missões que não acabam.

## Escrevendo texto novo

- Uma piada por frase. Se precisar explicar, troca.
- Sem travessão, sem ordinal com letrinha (a fonte desenha "3º" como "3o") e notícia com até 100 letras. Os testes conferem os três.
- Usar os marcadores no lugar de "berinjela" e "roxo", senão o segundo ciclo fica errado. Vale também pro nome e pras falas das skins.
- O lugar se chama horta em todo texto do jogo. Fazenda é só nome de arquivo.
- Chefe no meio da frase leva artigo ("a Dona Neide", "o Kléber Fit"), menos as estrangeiras. Quem sabe disso é `chefeNaFrase()`, em `src/dados/historia.ts`.
- Os três autores da v1 só aparecem de passagem, pelo apelido, em notícia e figurante. A piada tem que funcionar pra quem nunca ouviu falar deles, e nunca estar no caminho de quem só quer jogar.

## Som

Não tem arquivo de áudio. As músicas são MML (texto) tocadas por um sintetizador escrito em cima do Web Audio, com as vozes de um console de 8 bits. Cada ato tem a sua, e elas repetem o mesmo tema cada vez mais solene. Na segunda revolução ele volta como roda de ukulele, vídeo institucional e música de espera.

Música de horta toca por horas, então nenhuma volta é igual à outra: `voltas` diz quem toca em cada uma, e sempre tem uma em que a melodia descansa. Quem sai pra brigar volta na volta seguinte. Até o dia 25 de dezembro entra um guizo.

No iPhone o jogo toca mesmo com a chavinha no silencioso, como um vídeo tocaria. Quem não quer som desliga no próprio jogo.

O volume de cada coisa está na fórmula dela e saiu de medida, com o som padrão: música perto de -25 LUFS, efeito solto entre -24 e -31, o clique de cada skin perto de -31 a oito por segundo, botão e aba lá embaixo, em -35. Quase todo mundo joga no alto-falante do celular, que não toca quase nada abaixo de uns 600 Hz. Por isso todo som grave leva junto um par mais agudo: o aviso do chefe que some no celular vira golpe que ninguém viu chegar.
