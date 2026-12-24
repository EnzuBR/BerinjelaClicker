# Berinjela Clicker

As berinjelas sempre foram usadas pelos humanos. Mas uma berinjela se cansou disso, e agora vai dominar o mundo. Falta o seu dedo.

**[Jogar no navegador](https://enzubr.github.io/BerinjelaClicker/)**, no PC ou no celular. Não instala nada e não pede cadastro.

![A fazenda no primeiro ato, com a Beri no meio e a banca de melhorias do lado](docs/ato1.png)

É um clicker: você clica na berinjela, colhe berinjela e compra quem colha por você. A colheita paga uma guerra. São doze regiões, da cozinha da Dona Neide até o resto do mundo, e cada chefe se defende de um jeito. Tem a hora de parar de clicar por causa da frigideira, a conta do garçom que come o seu tempo, o formulário do deputado que só vale se for carimbado na ordem.

Entre uma briga e outra aparece gente na horta: fiscal atrás de um cafezinho, um sujeito que vende terreno na lua, formiga levando a colheita, chefe que perdeu e quer revanche. Dá pra ignorar todo mundo.

A história tem três atos e um final (dois, na verdade). Leva de oito a catorze horas, conforme o seu ritmo. Com o jogo fechado quem cuida da horta é a raposa, depois que você contrata ela. E depois do final dá pra replantar: assume outro legume, que leu o diário do anterior e jura que com ele vai ser diferente. A horta dele tem construções que a primeira nunca viu.

| | |
|---|---|
| ![Batalha contra o Rei do Agro, com o mapa do Brasil do lado](docs/ato2.png) | ![A fazenda no terceiro ato, de noite, com satélites e a lua sorrindo](docs/ato3.png) |

Cada chefe que cai sai na capa do jornal, e a capa sai do jogo como imagem, pronta pro grupo. O link que vai junto leva o seu tempo, pra quem receber tentar bater.

As 27 skins mudam a cara, o som, as partículas e as falas, e nenhuma muda número. Tem também um pintor, que rebaixa a Kombi, troca o toldo da banca e reforma o celeiro. O nome do jogo é sorteado cada vez que ele abre, porque ninguém no grupo escreve berinjela igual.

Se o chefe passar atrás de você, aperte P.

O jogo salva sozinho no navegador. Pra levar a horta pra outro aparelho, é só copiar o código do save na aba Mais.

## A v1

Esta é a segunda versão. A [primeira](https://github.com/kikepuppi/PyGame-BeringelaClicker) é de 2023, um trabalho do primeiro semestre da faculdade de Engenharia de Computação, feito em Pygame pelo Raposo Studios: Zeba, Kike e Sid. Tem um [vídeo dela funcionando](https://youtu.be/gaHF5bncJI4).

O código é todo novo, mas muita coisa veio de lá. As três frases da abertura são as mesmas. O "Click" ainda é a primeira melhoria e ainda custa 50. Beri, Beringuela e Zé da Manga usam os desenhos originais, e o resto do jogo foi desenhado pra combinar com eles, na mesma grade de pixels. A raposa do logo do estúdio virou a vigia da horta: trabalha quando você fecha o jogo, e dorme enquanto você joga. Não acorda ela.

## Rodar

Precisa de Node 22 ou mais novo.

```
npm install
npm run dev
```

| Comando | O que faz |
|---|---|
| `npm test` | confere as regras, os textos e o ritmo da campanha |
| `npm run build` | gera o site em `dist/` |
| `npm run simular` | um robô joga a campanha inteira e mostra a que horas cada região cai e cada skin fica ao alcance |
| `npm run arte` | redesenha toda a pixel art (precisa de Python 3.10 ou mais novo, com Pillow e numpy) |

Todo push na `main` passa pelos testes e vai pro ar.

## Onde fica cada coisa

| Pasta | O que tem |
|---|---|
| `src/dados` | chefes, falas, preços, skins, reformas, missões e notícias. Quase todo o conteúdo se mexe por aqui |
| `src/jogo` | as regras, sem tela e sem som. Os testes e o robô usam as mesmas |
| `src/cena` | o palco em canvas: fazenda, batalhas, mapa e as imagens pra mandar no grupo |
| `src/ui` | a banca, as abas e as cenas, em Preact |
| `src/som` | a trilha em MML e os efeitos, sintetizados na hora. Não tem arquivo de áudio |
| `ferramentas` | o gerador da arte e o robô que mede o ritmo |

As decisões de projeto estão em [docs/design.md](docs/design.md).

As fontes são Jersey 10, Tiny5 e Jacquard 12, todas com licença OFL.
