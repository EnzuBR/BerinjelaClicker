// O letreiro de notícias. Cada linha diz quando pode aparecer; sem condição, vale sempre.
import type { Estado } from '../jogo/estado'
import type { Sorteio } from '../jogo/numeros'
import { quantas } from './construcoes'
import { diaDe, ehAnoNovo, ehNatal, ehRessaca, vesperaDaVirada } from './datas'
import { PORTAS } from './missoes'
import { REFORMAS } from './reformas'
import { atoDaRegiao } from './regioes'
import { ehSegunda, LETREIRO_DA_SEGUNDA } from './segunda'

export interface Noticia {
  texto: string
  quando?: (e: Estado, hoje: Date) => boolean
  peso?: number
}

const ato = (...n: number[]) => (e: Estado): boolean => n.includes(atoDaRegiao(e.regioes))
/** o regime da primeira revolução (historia.ts) não aparece no jornal da segunda, nem o contrário */
const regime = (n: number, segunda = false) => (e: Estado): boolean => ehSegunda(e.ciclo) === segunda && atoDaRegiao(e.regioes) === n
const tem = (id: string, n = 1) => (e: Estado): boolean => quantas(e, id) >= n
const caiu = (r: number) => (e: Estado): boolean => e.regioes > r
const lista = (quando: Noticia['quando'], textos: string[], peso?: number): Noticia[] => textos.map((texto) => ({ texto, quando, peso }))
const no = (id: string, n: number, texto: string): Noticia => ({ texto, quando: tem(id, n) })
const em = (...dias: ((d: Date) => boolean)[]) => (_: Estado, hoje: Date): boolean => dias.some((f) => f(hoje))

/** As primeiras manchetes, em ordem, enquanto a pessoa aprende a jogar. */
export const ESTREIA = [
  '{L} foge da geladeira. Autoridades procuram pistas no hortifrúti.',
  'Especialista explica por que a salada está te encarando.',
  'Dona Neide nega: "Aqui em casa nunca faltou respeito com {l}".',
]

export const NOTICIAS: Noticia[] = [
  // ------------------------------------------------ o bairro
  ...lista(ato(1), [
    'Vizinha jura que viu {uma} {l} de capacete. Ninguém duvida mais.',
    'Homem confunde revolução com feira e volta com três alfaces.',
    'Cachorro do 32 late pra {l}. {L} late de volta.',
    'Síndico convoca reunião sobre legumes falantes. Pauta vira a garagem.',
    'Rua das Abobrinhas nega envolvimento com abobrinhas.',
    'Previsão: sol, com pancadas de frigideira no fim da tarde.',
    'Geladeira depõe: "Eu só fechava a porta".',
    'Criança come legume sem reclamar e é levada ao pediatra.',
    'Vaga de espantalho: exigimos experiência e rosto expressivo.',
    'Receita sai do ar a pedido da família {da} {l}.',
    'Couve-flor se declara neutra. Brócolis não acredita.',
    'Grupo do condomínio tem 400 mensagens sobre {a} {n} e um bom-dia com rosa.',
    'Alface passa mal com a notícia e murcha.',
    'Carteiro entrega carta pra "{A} {L} Brav{a}" e acerta o endereço.',
    'Pesquisa: 70% apoiam a revolução. 30% estavam mastigando.',
    'Banana é detida por escorregão culposo.',
    'Livro de receitas é reclassificado como terror.',
    'Tio do pavê é visto rindo sozinho no quintal.',
    'Vendedor de panelas muda de ramo e de cidade.',
    'Bairro cria ciclovia. {L} usa pra invadir mais rápido.',
  ]),
  // ------------------------------------------------ o reino vegetal (atos 1 e 2)
  ...lista(ato(1, 2), [
    'Estudo revela: 9 em cada 10 legumes preferiam não.',
    'Abacate segue sem saber se é doce ou salgado. Cada país diz uma coisa.',
    'Batata-doce desabafa: "Eu nem sou tão doce assim".',
    'Alho afasta vampiros, amigos e a cunhada.',
    'Cebola nega ter feito alguém chorar: "Eles já vinham tristes".',
    'Quiabo escapa do interrogatório. Duas vezes.',
    'Coentro racha a revolução ao meio.',
    'Uva-passa é encontrada no arroz. Ninguém assume a autoria.',
    'Feijão em cima ou embaixo? Assembleia termina em empurra-empurra.',
    'Mamão com açúcar garante que não foi fácil assim.',
    'Abobrinha é flagrada falando abobrinha.',
    'Chuchu passa despercebido na passeata. Era ele o organizador.',
    'Jiló pede uma segunda chance. Não lembram de ter dado a primeira.',
    'Pimenta diz que não ofendeu ninguém. Olhos discordam.',
    'Pepino larga tudo pra virar picles e não se arrepende.',
    'Mandioca, aipim e macaxeira descobrem que são a mesma pessoa.',
    'Rúcula é amarga, sim, mas com motivo.',
    'Caju explica pela última vez que a castanha não mora dentro.',
  ]),
  // ------------------------------------------------ o Brasil
  ...lista(regime(2), [
    'Kléber Fit lança apito. Mudinhas lançam olhares.',
    '{N} visita obra, põe capacete e aponta pro lado errado. Aplausos.',
    'Aprovação {da} {n} chega a 104%, diz instituto {da} {n}.',
    'Decreto proíbe a palavra "refogado". Sinônimos aguardam análise.',
    'Feriado é transferido pro mesmo dia, só que trabalhando.',
    'Estátua {da} {n} fica pronta. Escultor pede pra ver a família.',
    'Hino novo tem 14 minutos e um solo de reco-reco.',
    'Produção bate recorde. Mudinhas não comentam.',
    'Dia da Colheita é adiado para todos os dias.',
    'Oposição grava comercial elogiando o governo. Piscou duas vezes.',
    '{L} que perguntou da lasanha já está melhor.',
    'Fila pra elogiar {a} {n} dá volta no quarteirão. Quem chora passa na frente.',
    'Concurso de melhor {l} do país é vencido pela organização.',
    'Economia cresce pros lados.',
    'Aplicativo do governo trava, mas com patriotismo.',
    'Trio elétrico atropela discurso. Discurso continua.',
    'Medalhas acabam. Tampinhas também.',
    'Ponte liga o nada a lugar nenhum e é inaugurada pelos dois lados.',
    'Turista pergunta onde fica a praia. Resposta: "Agora é horta".',
    '{N} promete acabar com a fome. Dos outros, por enquanto.',
  ]),
  // ------------------------------------------------ o mundo
  ...lista(regime(3), [
    'Restaurante reabre com cardápio novo: {seguinte}.',
    '{Seguintes} somem da feira. "Foram viajar", diz o Ministério.',
    'Bom dia. Todos são.',
    'Espelhos são recolhidos. Você está ótim{a}, garante o porta-voz.',
    'O Sol se põe às 18h, com autorização.',
    'Esta notícia foi corrigida antes de acontecer.',
    'Narrador antigo passa bem e mora longe.',
    'Erramos: ontem publicamos uma dúvida.',
    'Último tomate livre dá entrevista. Foi curta.',
    'Moradores elogiam o silêncio novo.',
    'Astronautas confirmam: a Terra está {roxa}. Pediram pra eles confirmarem.',
    'Pesquisa de satisfação volta com a mesma resposta oito bilhões de vezes.',
    'Cheiro de lasanha na Rua das Abobrinhas é boato antigo.',
    'Falta pouco. Pra quê, ninguém lembrou de anotar.',
    'Mudinha pergunta o que tem depois de tudo. Pergunta anotada. Mudinha também.',
    'Mapa-múndi ganha versão econômica: uma cor só.',
    'Placa do celeiro continua igual, diz a placa do celeiro.',
    'Risada é encontrada em gravação de 2023. Perícia analisa.',
  ]),
  // ------------------------------------------------ e as da segunda revolução
  ...([1, 2, 3] as const).flatMap((n) => lista(regime(n, true), LETREIRO_DA_SEGUNDA[n])),
  // ------------------------------------------------ quem apareceu na horta
  ...lista((e) => e.contadores.negocios > 0, [
    'Juca do Rolo nega tudo, inclusive o nome.',
    'Polícia compra de Juca do Rolo o endereço de Juca do Rolo. Era outro.',
  ]),
  ...lista((e) => e.contadores.golpes > 1, ['Golpe novo na praça é igual ao golpe velho na praça. Funcionou.']),
  ...lista((e) => e.contadores.propinas > 0, ['Cafezinho sobe de novo. O café continua no mesmo preço.', 'Fiscal é visto sorrindo e colegas abrem sindicância.']),
  ...lista((e) => e.contadores.recusas > 1, ['Fiscal volta pra casa sem café e reclama do clima de honestidade.']),
  ...lista((e) => e.contadores.pragas > 0, ['Formigueiro abre processo por danos morais. São 40 mil autores.']),
  ...lista((e) => e.contadores.pragas > 0 && atoDaRegiao(e.regioes) > 1, ['Gafanhoto dá entrevista de boca cheia.']),
  ...lista((e) => e.contadores.bichos > 0 && atoDaRegiao(e.regioes) === 3, ['Boato de que não existem mais boatos é confirmado.']),
  // ------------------------------------------------ por construção
  no('mudinha', 1, 'Mudinha aprende a primeira palavra: "sol". A segunda foi "boleto".'),
  no('mudinha', 25, 'Copos de requeijão somem das cozinhas do bairro.'),
  no('mudinha', 100, 'Mudinhas já são maioria e pedem pra falar com o gerente.'),
  no('fazendeiro', 1, 'Fazendeiro acorda às 4h e não acha ninguém pra contar.'),
  no('fazendeiro', 20, 'Fazendeiros pedem folga. A enxada foi ouvida antes.'),
  no('barraca', 1, 'Barraca nova oferece degustação e arrependimento.'),
  no('barraca', 25, 'Moça bonita não paga, mas agora pede nota fiscal.'),
  no('kombi', 1, 'Kombi da Colheita passa na vistoria. A vistoria também era uma Kombi.'),
  no('kombi', 20, 'Engarrafamento de Kombis vira bloco de carnaval.'),
  no('boteco', 1, 'Boteco lança porção de {l} que pede desculpas.'),
  no('boteco', 20, 'Campeonato de sinuca termina quando alguém come a bola 8. Era uva.'),
  no('estufa', 1, 'Estufa Gourmet cobra couvert das abelhas.'),
  no('estufa', 20, 'Mudinha criada no jazz se recusa a crescer com sertanejo.'),
  no('robo', 1, 'Planta Robotizada pede férias e recebe uma atualização.'),
  no('robo', 25, 'Planta Robotizada passa no teste "não sou um robô". Ficou ofendida.'),
  no('tv', 1, 'Novela tem final feliz todos os dias, por decreto.'),
  no('tv', 20, 'Vilã da novela, um garfo, é vaiada no mercado.'),
  no('predio', 1, 'Wanderley, o porteiro, completa 40 dias sem descer.'),
  no('predio', 20, 'Segundo Wanderley é visto no andar 80. O primeiro nega.'),
  no('ministerio', 1, 'Ministério cria comissão pra avaliar a comissão.'),
  no('ministerio', 20, 'Ministério informa que este aviso não foi emitido pelo Ministério.'),
  no('satelite', 1, 'Satélite registra você lendo esta notícia. Postura horrível.'),
  no('satelite', 15, 'Estrela cadente é multada por excesso de velocidade.'),
  no('planeta', 1, 'Planeta {L} já tem lua, maré e taxa de condomínio.'),
  no('planeta', 10, 'Plutão pede pra entrar. Vai pra fila.'),
  no('composteira', 1, 'Vizinho reclama do cheiro da Composteira. Composteira reclama do perfume do vizinho.'),
  no('composteira', 10, 'Minhoca é promovida e não sabe pra que lado cumprimentar.'),
  no('composteira', 40, 'Placa antiga do celeiro aparece na Composteira. Ainda dava pra ler.'),
  no('espantalho', 1, 'Espantalho completa um mês sem faltar, sem falar e sem ter sido contratado.'),
  no('espantalho', 5, 'Diretoria de Espantalhos aprova tudo por unanimidade. Estava ventando.'),
  no('colmeia', 1, 'As abelhas são autônomas. Com horário, meta e rainha.'),
  no('colmeia', 3, 'Urso procura emprego na Colmeia. Diz que é pela cultura da empresa.'),
  no('maozinha', 1, 'Dedo dispensado pela Mãozinha é visto de pijama às três da tarde.'),
  no('maozinha', 5, 'Cinco Mãozinhas tentam bater palma e descobrem que uma sobra.'),
  // ------------------------------------------------ pelo que o pintor fez
  ...REFORMAS.map(({ id, obra, noticia }): Noticia => ({ texto: noticia, quando: (e) => e.tinta[obra] === id, peso: 2 })),
  // ------------------------------------------------ por conquista de região
  { texto: 'Dona Neide é vista comprando {seguinte}. "É pra um amigo."', quando: (e) => e.regioes > 0 && e.regioes < 9 },
  { texto: 'Seu Osvaldo grita mais baixo agora. O bairro acorda mais tarde.', quando: caiu(1) },
  { texto: 'Garçom Jair atende uma mesa de primeira. Vídeo passa de 2 milhões.', quando: caiu(2) },
  { texto: 'Chef Gaston abre carrinho de lanche em Osasco. É a melhor comida que já fez.', quando: caiu(3) },
  { texto: 'Kléber Fit posta foto da marmita. Comentários desativados.', quando: caiu(4) },
  { texto: 'Jurado Berro fala baixo pela primeira vez. Ninguém reconhece.', quando: caiu(5) },
  { texto: 'Rei do Agro planta um pé de couve na varanda e chora.', quando: caiu(6) },
  { texto: 'Deputado Alcatra troca de partido por hábito.', quando: caiu(7) },
  { texto: 'Tio Combo perde 40 quilos. Era tudo pão.', quando: caiu(8) },
  { texto: 'La Nonna manda marmita pro quartel. Quartel deserta.', quando: caiu(9) },
  // ------------------------------------------------ por jeito de jogar
  { texto: 'Dedo é visto clicando {na} {l} mil vezes. Polícia pede que continue.', quando: (e) => e.contadores.cliques >= 1000 },
  { texto: 'Fisioterapeuta compra casa na praia e agradece ao seu dedo.', quando: (e) => e.contadores.cliques >= 10000 },
  { texto: 'Frigideira faz TÓIN pela décima vez. "Eu avisei", diz a frigideira.', quando: (e) => e.contadores.toins >= 10 },
  { texto: 'Alguém está deixando {as} {douradas} irem embora. Não vamos dizer quem.', quando: (e) => e.contadores.douradasPerdidas >= 5 },
  ...lista((e) => e.melhorias.includes('raposa'), [
    'Raposa contratada pra vigiar a horta dorme em serviço. O serviço ainda não começou.',
    'Raposa bate ponto assim que você sai. Sindicato elogia a pontualidade.',
  ]),
  { texto: 'Raposa acha ovo na marmita e sorri em serviço pela primeira vez.', quando: (e) => e.melhorias.includes('turno_1') },
  { texto: 'Vizinhos reclamam de raposa que discute com o juiz às três da manhã.', quando: (e) => e.melhorias.includes('turno_4') },
  { texto: 'Raposa dorme em reunião do conselho. Foi a única a votar certo.', quando: (e) => e.skins.includes('raposa') },
  { texto: 'Cliente devolve skin da Beringuela: "É igual". Loja aponta o dente.', quando: (e) => e.skins.includes('beringuela') },
  { texto: 'Fruta é aceita na revolução dos legumes. Tomate finge que não ouviu.', quando: (e) => e.skins.includes('zedamanga') },
  { texto: 'Partida perdida é chamada de "recuo gastronômico".', quando: (e) => e.contadores.derrotas >= 3 },
  // ------------------------------------------------ do segundo ciclo em diante
  ...lista((e) => e.ciclo >= 2, [
    '{L} nega semelhanças com o regime anterior e manda pintar a placa de volta.',
    'Historiadores notam que a história se repete. Historiadores são transferidos.',
    '"Comigo vai ser diferente", diz {a} {n}. Jornal reaproveita a página.',
    'Celeiro ganha placa nova. É a antiga, virada.',
    'Antig{as} líderes agora vendem curso: "Como dominar sem perder a horta".',
    'Dona Neide compra uma frigideira nova. "Essa dura uns ciclos."',
  ]),
  { texto: 'Emoji de berinjela é declarado símbolo nacional. Jovens riem. Ninguém explica.', quando: (e) => e.ciclo === 1 && e.regioes >= 4 },
  // ------------------------------------------------ fim de ano
  { texto: 'Panetone de {l} aparece na porta da horta. Ninguém assinou o cartão.', quando: (e, hoje) => ehNatal(hoje) && PORTAS.skins.aberta(e) && e.panetone?.dia !== diaDe(hoje), peso: 12 },
  ...lista(em(ehNatal), [
    'Peru pede asilo na horta. Horta pergunta o que ele sabe fazer.',
    'Uva-passa sai no indulto de Natal e é vista perto do arroz.',
    'Papai Noel é parado na blitz. As renas estavam sem placa.',
    'Amigo secreto do condomínio deixa de ser secreto e de ser amigo.',
    'Tio do pavê aquece a voz desde novembro.',
    'Rabanada diz que é só pão dormido com autoestima.',
    'Pisca-pisca desce do armário com mais nós do que fio.',
    'Brócolis é contratado como árvore de Natal. Pediu pra sentar.',
    'Farofa confirma presença em todas as ceias da cidade, na mesma hora.',
    'Criança pede bicicleta, paz e que {a} {n} pare de olhar pela janela.',
  ], 3),
  ...lista((e, hoje) => ehNatal(hoje) && atoDaRegiao(e.regioes) === 3, [
    'Papai Noel passa a ser {roxo} por decreto. Sempre foi, corrige o decreto.',
    'Sai a lista de quem se comportou este ano: {a} {n}.',
    'Noite feliz é confirmada pras 20h. Presença obrigatória.',
  ], 5),
  ...lista(em(ehRessaca), [
    'Panetone encalhado sai por um real. Ninguém confessa quem comprou doze.',
    'Ceia entra no quarto dia como almoço, janta e marmita.',
    'Semana entre o Natal e o ano novo não existe, confirma o calendário.',
  ], 5),
  ...lista(em(vesperaDaVirada, ehAnoNovo), [
    'Moradores pulam sete ondas na caixa-d\'água. Síndico pula junto, de raiva.',
    'Lentilha é convidada de honra e chega se achando.',
    'Vidente prevê doze meses pro ano novo.',
    'Retrospectiva do ano tem {uma} {l} em todas as cenas.',
  ], 6),
  ...lista(em(vesperaDaVirada), [
    'Dedo promete clicar menos no ano que vem e aproveita hoje.',
    'Roupa branca some das lojas. Molho de tomate agradece.',
  ], 6),
  ...lista(em(ehAnoNovo), [
    'Academia lota no primeiro dia do ano. Estava fechada.',
    'Primeiro bebê do ano nasce e já reclama dos fogos.',
  ], 6),
  { texto: 'Fogos estouram a noite toda. Raposa não ficou sabendo.', quando: (e, hoje) => ehAnoNovo(hoje) && e.melhorias.includes('raposa'), peso: 6 },
  // ------------------------------------------------ participações especiais (raras, e funcionam pra quem não conhece ninguém)
  ...lista(undefined, [
    'Sid anota a revolução num iPad de 2012 com a tela trincada. "É o que tem", diz.',
    'Kike arremessa {l} de 40 jardas. Marcada falta por segurar o legume.',
    'Óleo de fritura pra um dia dura oito. Kike diz que já viu isso acontecer.',
    'Sexta à noite, Kike desliga o celular e perde o melhor touchdown do ano.',
    'Mãe do Kike quer saber se a revolução já comeu.',
    'Kike aposta tudo no {L} Bowl e perde pra um tomate.',
    'Kike paga a rodada pra todo mundo. Zeba escolhe a garrafa mais cara.',
    'Kike discorda dele mesmo e pede uma terceira opinião.',
    'Zeba explica por 40 minutos a diferença entre mexer e bater. Ninguém perguntou.',
    'Zeba compra a décima quarta garrafa de amaro "porque estava em promoção".',
    'Zeba convida pra "um drink rápido". São sete ingredientes e um maçarico.',
    'Sid empresta a caneta do iPad. É uma caneta comum. Riscou.',
  ], 0.3),
  ...lista(ato(2), [
    '{L} anuncia descobrimento do Brasil. Sid avisa que já tinha gente.',
    'Revolução promete devolver as terras. Sid pede por escrito, desta vez.',
  ], 0.5),
  { texto: 'Berinjela é planta asiática, lembra Sid. Climão na revolução.', quando: (e) => e.ciclo === 1, peso: 0.4 },
  { texto: 'Zeba pede desculpas à Nonna antes da batalha. Ganha um prato de massa.', quando: (e) => e.regioes === 9, peso: 2 },
]

/** Sorteia a próxima, fugindo das que acabaram de passar. */
export function proximaNoticia(e: Estado, recentes: readonly string[], r: Sorteio, hoje: Date): string {
  const estreia = ESTREIA[recentes.length]
  if (estreia && e.ciclo === 1 && e.contadores.cliques < 60 && e.regioes === 0) return estreia
  const cabem = NOTICIAS.filter((n) => !recentes.includes(n.texto) && (n.quando?.(e, hoje) ?? true))
  const soma = cabem.reduce((s, n) => s + (n.peso ?? 1), 0)
  let alvo = r() * soma
  for (const n of cabem) {
    alvo -= n.peso ?? 1
    if (alvo <= 0) return n.texto
  }
  return ESTREIA[0]
}
