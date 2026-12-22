# Notas de design

O que foi decidido e por quê, pra não ter que descobrir de novo lendo código.

## A ideia

A v1 dizia na abertura que a berinjela ia dominar o mundo. A v2 leva isso a sério: clicar rende berinjela, berinjela compra fazenda, e a fazenda é o exército. Uma coisa puxa a outra. Travou num chefe, volta pra horta. A horta ficou lenta, o próximo chefe libera uma construção que rende muito mais.

A arte fica presa à grade de 35 por 35 dos desenhos de 2023. Nada tem meio pixel, nada é suavizado, e a tela sempre aumenta em número inteiro.

## A história

São três atos: o Bairro, o Brasil e o Mundo. A graça é a mesma do começo ao fim, e o que muda é quem está rindo. A revolução começa com razão e termina com os mesmos defeitos de quem ela derrubou.

Isso quase nunca é dito em voz alta. Aparece nas beiradas:

- a placa do celeiro muda sozinha, sem aviso nenhum além de um "!" em cima do celeiro
- o narrador é trocado no meio do jogo
- o jornal vai perdendo os assuntos
- a interface escurece junto

Quem só quer clicar não perde nada. O segundo final não tem dica clara, e é de propósito.

## A economia

- Construção custa 15% a mais a cada unidade comprada.
- Cada chefe derrotado libera a construção seguinte, que chega rendendo umas dez vezes mais.
- O dano da fazenda é 20% da produção por segundo. O do clique vem da mesma conta que a colheita. Um número só pra entender.
- Com o jogo fechado a horta rende um quarto, por até duas horas, e nunca mais do que a pessoa já colheu. É um agrado pra quem volta. Já foi metade por oito horas, e uma noite de sono pulava uma região inteira.
- Bônus dourado na batalha ajuda, mas vale bem menos que na horta: chefe não pode depender de sorte.
- Skin nunca mexe em número.

Os custos e as vidas não foram chutados. `npm run simular -- calibrar gravar` põe um robô pra jogar com hora marcada e escreve em `src/dados` os valores que fazem cada região cair perto do alvo (`ALVOS_MIN`, em `src/jogo/robo.ts`). Mexeu em preço, produção ou vida, rode de novo. Os testes reclamam se a campanha sair de quatro horas e meia a oito horas de robô. Gente de verdade demora um pouco mais.

## Os chefes

Cada chefe tem um truque só, explicado em uma frase antes da luta, e que dá pra vencer com um dedo:

| Região | Chefe | O que ele faz |
|---|---|---|
| Cozinha | Dona Neide | levanta a frigideira, e aí é hora de parar |
| Feira | Seu Osvaldo | joga fruta, que volta nele se levar um clique no ar |
| Boteco | Garçom Jair | traz a conta, que acelera o relógio até ser paga |
| Restaurante | Chef Gaston | se cobre de espuma |
| Academia | Kléber Fit | abre a guarda quando levanta a barra |
| Estúdio | Os Três Jurados | só um está com a luz acesa |
| Agro | Rei do Agro | manda um avião em cima da fazenda |
| Brasília | Deputado Alcatra | tem imunidade até carimbarem os papéis na ordem |
| Fritópolis | Tio Combo | tem camadas: uma só sente clique, outra só sente a fazenda |
| Vilarejo | La Nonna | enche o seu prato e se cura se você não comer |
| Cúpula | Madame Fouet | põe propostas em votação, e tem que ler |
| A última | Dona Neide | você já conhece |

Perder não custa nada.

## O replantio

Cada ciclo troca o legume no poder (berinjela, abobrinha, beterraba, chuchu, jiló) e tinge o mundo com a cor dele. Quem governava no ciclo passado agora ocupa o lugar dos chefes. Os textos usam marcadores, tipo `{A} {n}` e `{roxa}`, que concordam em gênero com o legume da vez. Eles passam por `falar()`, em `src/dados/legumes.ts`.

## Escrevendo texto novo

- Uma piada por frase. Se precisar explicar, troca.
- Sem travessão, e notícia com até 100 letras. Os testes conferem os dois.
- Usar os marcadores no lugar de "berinjela" e "roxo", senão o segundo ciclo fica errado.
- Os três autores da v1 só aparecem de passagem, pelo apelido, em notícia e figurante. A piada tem que funcionar pra quem nunca ouviu falar deles, e nunca estar no caminho de quem só quer jogar.

## Som

Não tem arquivo de áudio. As músicas são MML (texto) tocadas por um sintetizador escrito em cima do Web Audio, com as vozes de um console de 8 bits. Cada ato tem a sua, e elas repetem o mesmo tema cada vez mais solene.
