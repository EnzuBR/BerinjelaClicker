// "A Revolução das Berinjelas", em três atos. Tudo passa por `falar()` antes de aparecer.
// Nos ciclos pares quem conta é a segunda (segunda.ts): o que muda de uma pra outra está em `Revolucao`.
import { marcarVisto, viu, type Estado } from '../jogo/estado'
import { PROSAS, VISITANTES, type Visitante } from './acontecimentos'
import { quantas } from './construcoes'
import { corNoPlural, falar, legumeAnterior, legumeDoCiclo } from './legumes'
import { missaoAtual } from './missoes'
import { reformasAbertas } from './reformas'
import { atoDaRegiao, REGIOES, type Fala } from './regioes'
import { CANETA, DUAS_LETRAS, ehSegunda, SEGUNDA } from './segunda'

type PorAto<T> = Record<1 | 2 | 3, T>

export interface Revolucao {
  atos: PorAto<{ titulo: string; nome: string; texto: string }>
  /** nome e lema do jornal. `moderna`: largou a letra gótica, e a foto saiu em cores */
  jornal: PorAto<{ nome: string; lema: string; moderna?: true }>
  /** uma por região, menos a última */
  capas: Capa[]
  mandamentos: { titulo: string; lista: Mandamento[] }
  /** a manchete de cada região tomada */
  gritos: string[]
  /** com cada chefe */
  conversas: Record<'antes' | 'depois', Fala[]>[]
  /** com quem vem até a horta, uma por região */
  prosas: { quem: Visitante; falas: Fala[] }[]
  /** o que o narrador diz quando a região chega nesse número */
  recados: Partial<Record<number, string>>
  /** quem fica com o microfone no terceiro ato */
  narrador: Visitante
  /** quando a última cozinha cai */
  fim: Tela[]
}

// ------------------------------------------------------------------ abertura (as três frases são da v1)
export interface Quadro {
  texto: string
  arte: 'pratos' | 'cansada' | 'globo'
}

/** O que cada legume emenda nas três frases. A primeira partida ouve elas limpas. */
const EMENDAS: Record<string, [string, string, string]> = {
  berinjela: ['', ' De novo.', ' Agora vai.'],
  abobrinha: ['', ' E pediu a palavra.', ' Com muito diálogo.'],
  beterraba: [' De luva.', ' E furou a luva.', ' Não sai na lavagem.'],
  chuchu: [' Ninguém notou.', ' Também ninguém notou.', ' Depois não digam que ninguém avisou.'],
  jilo: [' Fazendo careta.', ' Ele já acorda cansado.', ' O mundo que engula.'],
}

export function abertura(ciclo: number): Quadro[] {
  const g = legumeDoCiclo(ciclo)
  const antes = legumeAnterior(ciclo)
  const as = g.feminino ? 'As' : 'Os'
  const usadas = g.feminino ? 'usadas' : 'usados'
  const por = antes ? `${antes.feminino ? 'pelas' : 'pelos'} ${antes.varios}` : 'pelos humanos'
  const [a, b, c] = antes ? EMENDAS[g.id] : ['', '', '']
  return [
    { texto: `${as} ${g.varios} sempre foram ${usadas} ${por}...${a}`, arte: 'pratos' },
    { texto: `Mas ${g.feminino ? 'uma' : 'um'} ${g.um} se cansou disso...${b}`, arte: 'cansada' },
    { texto: `E agora vai dominar o mundo.${c}`, arte: 'globo' },
  ]
}

// ------------------------------------------------------------------ cartões de ato
const ATOS: Revolucao['atos'] = {
  1: { titulo: 'Ato 1', nome: 'O Bairro', texto: 'Toda grande revolução começa pequena. Esta começou na gaveta de legumes.' },
  2: { titulo: 'Ato 2', nome: 'O Brasil', texto: 'No capítulo anterior, {uma} {l} tomou uma rua. Neste, {ela} contrata um assessor.' },
  3: { titulo: 'Ato 3', nome: 'O Mundo', texto: 'O narrador deste documentário foi substituído. Boa\u00a0noite.' },
}

// ------------------------------------------------------------------ jornal: uma capa por região
export interface Capa {
  manchete: string
  linha: string
  texto: string
  classificado: string
}

const CAPAS: Capa[] = [
  {
    manchete: '{L} toma cozinha à força',
    linha: 'Dona do imóvel alega que "era só uma lasanha"',
    texto: 'Testemunhas relatam que a figura, {roxa}, de aproximadamente 20 cm, saiu pela porta da geladeira. A polícia procura suspeitos no setor de hortifrúti.',
    classificado: 'VENDO fogão quatro bocas. Motivo: medo.',
  },
  {
    manchete: 'Feira de domingo amanhece sem freguês',
    linha: 'Pastel resiste; caldo de cana negocia',
    texto: 'O feirante Osvaldo, 61, entregou a barraca e já chama a revolução de "minha patroa". O preço do tomate livre não foi divulgado, porque agora tomate não tem preço.',
    classificado: 'TROCO pombo espião por pombo comum.',
  },
  {
    manchete: 'Boteco cai e saideira é cancelada',
    linha: 'Clientes chegam em casa cedo e descobrem que são casados',
    texto: 'O garçom Jair admitiu à reportagem que sempre viu os clientes chamando. "Vi todos. Desde 2009", disse, aliviado.',
    classificado: 'PERDI guarda-chuva no bar em 1998. Ainda tenho esperança.',
  },
  {
    manchete: 'O bairro é {roxo}',
    linha: 'Chef francês é de Osasco, revela a mãe dele',
    texto: 'Com a queda do Le Berinjéle, acaba a última cozinha hostil da Rua das Abobrinhas. A liderança prometeu que nada vai mudar e, em seguida, leu uma lista de mudanças.',
    classificado: 'ALUGO ponto comercial. Só pra legumes.',
  },
  {
    manchete: 'Marombeiro é funcionário do mês no primeiro dia',
    linha: 'Concorrência era ele mesmo',
    texto: 'Kléber Fit, 29, agora cuida da disciplina das mudinhas. "Elas não sentem dor, sentem progresso", explicou, com um apito na boca.',
    classificado: 'PRECISA-SE de mudinhas com disponibilidade total.',
  },
  {
    manchete: 'Nova TV estreia com 100% de audiência',
    linha: 'Em segundo lugar ficou a TV desligada, hoje proibida',
    texto: 'A grade traz a novela "Casca Grossa", o humorístico "Que Legume É Esse?" e quatro horas de silêncio respeitoso. Os três jurados seguem no ar, agora sem opinião.',
    classificado: 'COMPRO controle remoto com botão de trocar canal. Urgente. Discreto.',
  },
  {
    manchete: 'Terra é devolvida a quem nela nasce',
    linha: 'Quem nela nasce volta ao trabalho às 5h',
    texto: 'A festa da vitória durou a noite inteira, conforme o artigo 3. As plantas ganharam bandeirinhas e um turno a mais.',
    classificado: 'DOA-SE sirene antiga. Já temos uma mais alta.',
  },
  {
    manchete: '{N} toma posse de tudo que faltava',
    linha: 'Oposição não foi encontrada para comentar. Nem depois',
    texto: 'O decreto número 1 tem quatro páginas. A reportagem leu as quatro e está muito feliz. A reportagem está muito feliz.',
    classificado: 'NÃO HÁ classificados hoje. Está tudo classificado.',
  },
  {
    manchete: 'Potência estrangeira pede pra ser anexada',
    linha: 'O pedido foi escrito por nós, mas com carinho',
    texto: '{A_seguinte} passa a constar no cardápio dos refeitórios. O primeiro mandamento continua igual. Se você lembra de outro jeito, descanse.',
    classificado: 'DESAPARECERAM {as_seguintes} do bloco 4. Já pararam de procurar.',
  },
  {
    manchete: 'Itália cai. Receita não foi localizada',
    linha: 'Senhora de 84 anos se recusa a esquecer',
    texto: 'Os livros de receita foram recolhidos por segurança. A nossa. O cheiro de molho no vilarejo deve ser tratado como boato.',
    classificado: 'ATENÇÃO: quem souber fazer nhoque, não saiba mais.',
  },
  {
    manchete: 'O mundo inteiro concorda',
    linha: 'Resultado ficou pronto antes da votação',
    texto: 'Não há mais notícias internacionais, porque não há mais internacional. Esta página, que era de opinião, agora é de concordância.',
    classificado: 'ACHADO um ponto aceso no mapa. Rua das Abobrinhas, 24. Deve ser erro.',
  },
]

const JORNAL: Revolucao['jornal'] = {
  1: { nome: 'Folha de {L}', lema: 'Um jornal a serviço da salada' },
  2: { nome: 'Folha de {L}', lema: 'Edição revisada, aprovada e aplaudida' },
  3: { nome: 'Folha {Roxa}', lema: 'O único jornal' },
}

// ------------------------------------------------------------------ diário: a primeira página já vem, as outras caem com as regiões
export const DIARIO: string[] = [
  'Hoje eu saí da geladeira. O mundo é maior que a gaveta de legumes e tem bem menos condensação.',
  'A Dona Neide chorou. Achei que eu ia gostar mais. Dividi a cozinha com todo mundo. A mudinha da janela dormiu no meu ombro.',
  'Soltei os tomates. Eles perguntaram o que fazer agora. Eu disse "o que vocês quiserem". Eles quiseram uma revolução. Acho que é assim que começa.',
  'Festa. Fiz um discurso em cima da mesa bamba. Falei que nenhum vegetal ia mandar em outro. Ficou tão bonito que pintaram na placa do celeiro.',
  'O bairro é nosso. Dormi na cama do chef. Lençol de mil fios. Pensei em dividir. Amanhã eu penso de novo.',
  'Contratei um assessor. Ele diz que me falta presença. Mandou fazer medalhas. São de tampinha, mas de longe ninguém vê.',
  'Dei uma entrevista pra mim. Fui ótim{a}. Fiz boas perguntas.',
  'Uma mudinha dormiu no turno. Deixei passar. Aí pensei: e se todas dormirem? Não consegui dormir.',
  'Posse. Choveu pétala. Perguntei de que flor era. Ninguém respondeu e ninguém parou de jogar.',
  'Hoje eu mandei ligar a fritadeira. Fiquei olhando o óleo. Dizem que o cheiro é bom. É bom.',
  'A velha me chamou de magrinh{a}. Faz tempo que ninguém me chama de alguma coisa.',
  'Conquistei tudo. Perguntei pro espelho "e agora?". O assessor tinha deixado um bilhete colado nele. Dizia "mais".',
  'Falta uma cozinha só. Eu conheço o endereço. Eu ainda tenho a chave.',
  'Jantei à mesa. A cadeira é alta. Repeti o prato e não perguntei de que era.',
]
/**
 * Quantas páginas já estão como vão ficar. No primeiro ciclo quem cai com a região é a página, e no segundo, a correção dela. Do terceiro em diante
 * o caderno chega pronto. A que fala da última cozinha chega antes dela, e a do jantar, depois.
 */
export const paginasDoDiario = (e: Estado): number => (e.ciclo > 2 ? DIARIO.length : e.regioes + 1 + (e.regioes >= 11 ? 1 : 0))
/** Quantas dá pra folhear: quem acha o caderno acha ele inteiro. */
export const folhasDoDiario = (e: Estado): number => (e.ciclo > 1 ? DIARIO.length : paginasDoDiario(e))
const lida = (pagina: number): string => `ciclo:diario:${pagina}`
/** Espiar uma que falta corrigir não conta: quando a correção chegar, ela é nova. */
export const lerPagina = (e: Estado, i: number): void => { if (i < paginasDoDiario(e)) marcarVisto(e, lida(i + 1)) }
/** Até onde a pessoa já leu neste ciclo. */
function lidas(e: Estado): number {
  let n = paginasDoDiario(e)
  while (n > 0 && !viu(e, lida(n))) n--
  return n
}
/** Onde o diário abre: na primeira página que ela ainda não leu. */
export const paginaDaVez = (e: Estado): number => Math.min(lidas(e), paginasDoDiario(e) - 1)
/** Quantas chegaram sem ela ler. A primeira de todas já estava lá, e a do segundo ciclo é de outra letra. Do terceiro em diante o diário chega pronto. */
export const paginasNovas = (e: Estado): number => (e.ciclo > 2 ? 0 : paginasDoDiario(e) - Math.max(lidas(e), e.ciclo < 2 ? 1 : 0))

/**
 * A página `i` como está no papel neste ciclo. O diário é um só: a primeira escreveu, a segunda corrigiu a caneta (~riscado~ e _por cima_),
 * e dali em diante quem acha só escreve a primeira página, e se desculpa nas outras. `tinta`: o ciclo de quem pegou a caneta.
 * `prontas`: até onde a segunda já corrigiu. Dali pra frente está como a primeira deixou.
 */
export function paginaDoDiario(i: number, ciclo: number, prontas = DIARIO.length): { texto: string; nota: string; pe: string; tinta: number } {
  if (ciclo < 2 || i >= prontas) return { texto: falar(DIARIO[i]), nota: '', pe: ciclo < 2 ? '' : 'Esta eu ainda não corrigi.', tinta: 1 }
  if (!i) return { texto: `_${ciclo > 2 ? DUAS_LETRAS : CANETA[0].nota}_`, nota: '', pe: '', tinta: ciclo }
  const { texto = DIARIO[i], nota } = CANETA[i]
  return { texto: falar(texto), nota: falar(nota, 2), pe: ciclo > 2 ? 'Já estava assim quando eu cheguei.' : '', tinta: 2 }
}
/** De quem é agora, e de quem era. */
export const tituloDoDiario = (ciclo: number): string => `Diário ${ciclo > 1 ? `~${falar('{da} {n}', ciclo - 1)}~ ` : ''}${falar('{da} {n}', ciclo)}`
/** Separa o que foi riscado (~) e o que foi escrito por cima (_). */
export const rabiscos = (texto: string): { jeito: '~' | '_' | ''; texto: string }[] =>
  texto.split(/(~[^~]+~|_[^_]+_)/).filter(Boolean).map((t) => (t.startsWith('~') ? { jeito: '~', texto: t.slice(1, -1) } : t.startsWith('_') ? { jeito: '_', texto: t.slice(1, -1) } : { jeito: '', texto: t }))

/** Como uma página do diário começa, sem o que foi riscado. */
function comecoDaPagina(i: number, ciclo: number): string {
  const limpo = rabiscos(paginaDoDiario(i, ciclo).texto).map((r) => (r.jeito === '~' ? '' : r.texto)).join('').replace(/ +/g, ' ').trim()
  // "Festa." sozinho não lembra ninguém de nada
  return limpo.match(/^.{12,}?[.?!]/)?.[0] ?? limpo
}
/**
 * No bilhete da raposa, pra quem ficou horas fora: o placar de quem está apanhando, onde a última página do diário começa ou o que estava por fazer.
 * Cada coisa ela conta uma vez só. Do terceiro ciclo em diante o diário já veio escrito, e não sabe de nada disso.
 */
export function ondeParou(e: Estado): string {
  const { regioes, etapa, apanhou, ciclo } = e
  const paginas = paginasDoDiario(e)
  const missao = missaoAtual(e)
  const assuntos: { tem: boolean; chave: string; texto: () => string }[] = [
    { tem: apanhou > 0 && regioes < REGIOES.length, chave: `placar:${regioes}:${etapa}:${apanhou}`, texto: () => `O placar ela deixou como estava: ${nomeDoInimigo(regioes, etapa, ciclo)} ${apanhou}, você 0.` },
    { tem: ciclo < 3, chave: `pagina:${paginas}`, texto: () => `Ela leu o seu diário. Parou em "${comecoDaPagina(paginas - 1, ciclo)}"` },
    { tem: missao.feito < missao.alvo, chave: `missao:${missao.nome}`, texto: () => `A sua lista dizia "${falar(missao.texto, ciclo)}". Ela achou melhor esperar por você.` },
  ]
  return assuntos.find((a) => a.tem && marcarVisto(e, `ciclo:raposa:${a.chave}`))?.texto() ?? ''
}

// ------------------------------------------------------------------ a placa do celeiro muda quieta
export interface Mandamento {
  texto: string
  /** o que passa a dizer a partir desse número de regiões */
  depois: string
  regioes: number
}
const MANDAMENTOS: Mandamento[] = [
  { texto: '{Nenhuma} {l} vai pra panela.', depois: '{Nenhuma} {l} vai pra panela. {Seguinte} pode.', regioes: 9 },
  { texto: 'Quem tem garfo é inimigo.', depois: 'Quem tem garfo é inimigo, salvo na hora do almoço.', regioes: 5 },
  { texto: 'Quem tem caule é amigo.', depois: 'Quem tem caule {roxo} é amigo.', regioes: 6 },
  { texto: 'Nenhum vegetal manda em outro vegetal.', depois: 'Nenhum vegetal manda em outro vegetal sem crachá.', regioes: 8 },
  { texto: 'Todos os vegetais são iguais.', depois: 'Todos os vegetais são iguais, mas alguns são mais {roxos} que os outros.', regioes: 10 },
]

export const placaDoCeleiro = ({ ciclo, regioes }: Estado): string[] => revolucao(ciclo).mandamentos.lista.map((m) => (regioes >= m.regioes ? m.depois : m.texto))
/** O que a pessoa leu, se ler agora. Muda toda vez que um mandamento muda. */
export const chaveDaPlaca = ({ ciclo, regioes }: Estado): string => `placa:${ehSegunda(ciclo) ? '2:' : ''}${revolucao(ciclo).mandamentos.lista.filter((m) => regioes >= m.regioes).length}`
/** Está diferente da que a pessoa leu? Quem nunca leu não tem com o que comparar. */
export const placaMudou = (e: Estado): boolean => chaveDaPlaca(e) !== 'placa:0' && !viu(e, chaveDaPlaca(e)) && e.vistos.some((k) => k.startsWith('placa:'))

// ------------------------------------------------------------------ diálogos dos chefes
/** Do segundo ciclo em diante os chefes já viram esse filme. */
const DE_NOVO: string[] = [
  'Outra? Eu tinha acabado de decorar o nome da anterior.',
  'Olha {a} {l}! ...Peraí. Eu já gritei isso.',
  'A mesa é a mesma. A conta também.',
  'De novo pela porta da frente? Que falta de imaginação.',
  'Já fiz essa série. Perdi na última.',
  'TÁ REQUENTADO!',
  'Muda o legume, a cerca é a mesma.',
  'Vossa Excelência me lembra a excelência passada.',
  'Promoção! Leve outra revolução pelo mesmo preço!',
  'A outra também não quis comer.',
  'A mesma proposta, em outra cor. Registre em ata.',
  'Senta. Vocês sempre voltam pra cá.',
]

export function dialogo(regiao: number, parte: 'antes' | 'depois', ciclo: number): Fala[] {
  const falas = revolucao(ciclo).conversas[regiao][parte]
  if (parte === 'depois' || ciclo < 2) return falas
  const jurados = REGIOES[regiao].chefe.truque === 'jurados'
  return [{ quem: 'chefe', texto: DE_NOVO[regiao], ...(jurados ? { sprite: 'jurado_berro', nome: 'Berro' } : {}) }, ...falas]
}

/** Quem relê vê a conversa de antes e a de depois da briga numa cena só, com isto no meio. */
export const ENTRE_AS_DUAS: Fala = { quem: 'narrador', texto: 'Muitos cliques depois.' }

/** Nome do chefe. Depois do primeiro ciclo quem ocupa o cargo é o legume anterior, e dá pra ver na cara. */
export function nomeDoChefe(regiao: number, ciclo: number): string {
  const { nome, truque } = REGIOES[regiao].chefe
  const antes = legumeAnterior(ciclo)
  if (!antes) return nome
  const feminino = truque === 'frigideira' || truque === 'ultima' || truque === 'mangia' || truque === 'votos'
  const cor = feminino ? antes.corFeminina : antes.cor
  const fim = truque === 'jurados' ? corNoPlural(cor) : cor
  return `${nome} ${fim.charAt(0).toUpperCase()}${fim.slice(1)}`
}

/** O mesmo nome no meio de uma frase: "a Dona Neide", "os Três Jurados", "La Nonna". */
export function chefeNaFrase(regiao: number, ciclo: number): string {
  const nome = nomeDoChefe(regiao, ciclo)
  const { artigo } = REGIOES[regiao].chefe
  return artigo ? `${artigo} ${nome}` : nome.replace(/^Os /, 'os ')
}

/** A pessoa já conversou com quem veio nesta região? Cada história tem as suas visitas. */
export const chaveDaProsa = (regiao: number, ciclo: number): string => `prosa:${ehSegunda(ciclo) ? '2:' : ''}${regiao}`
/** Quem está falando com ela na horta. */
export const nomeNaProsa = (quem: Visitante, ciclo: number, f?: Fala): string => f?.nome ?? (quem === 'neide' ? nomeDoChefe(0, ciclo) : VISITANTES[quem].nome)

/** Embaixo da foto da capa. */
export const legendaDaFoto = (regiao: number, ciclo: number, tempo: number): string =>
  `${nomeDoChefe(regiao, ciclo)} em ${tempo === 1 ? 'seu único segundo' : `seus ${tempo} segundos`} de resistência.`

export const nomeDoInimigo = (regiao: number, etapa: number, ciclo: number): string =>
  etapa >= 3 ? nomeDoChefe(regiao, ciclo) : falar(REGIOES[regiao].inimigos[etapa].nome, ciclo)

/** Quem vem até a fazenda chamar pra próxima briga, e o que diz. Chefe não se dá ao trabalho: manda quem já apanhou. */
export function visitante(regiao: number, etapa: number, curta = false): { id: string; fala: string } {
  const { inimigos, chefe } = REGIOES[regiao]
  return etapa < 3 ? inimigos[etapa] : { id: inimigos[curta ? 0 : 2].id, fala: chefe.recado ?? '' }
}

// ------------------------------------------------------------------ o narrador se mete na fazenda, uma vez por assunto
/** `letreiro`: comentário solto, passa no meio das notícias. Os outros param a tela numa legenda. */
export const RECADOS: { id: string; texto: string; letreiro?: boolean; quando: (e: Estado) => boolean }[] = [
  { id: 'clicou', texto: 'Isso. Agora repita umas cinquenta mil vezes.', quando: (e) => e.contadores.cliques >= 25 },
  { id: 'mudinha', letreiro: true, texto: 'Uma mudinha. Toda horta começa com um copo roubado da cozinha.', quando: (e) => e.construcoes[0] >= 1 && e.contadores.cliques >= 60 },
  { id: 'trezentos', letreiro: true, texto: 'Trezentos cliques. Ninguém está contando. Só eu.', quando: (e) => e.contadores.cliques >= 300 },
  { id: 'perdeu', letreiro: true, texto: 'Perder faz parte. Contratar mais fazendeiro também.', quando: (e) => e.contadores.derrotas >= 1 },
  { id: 'cerco', letreiro: true, texto: 'Cercamos a casa. Cada minuto tira 1% da resistência de quem está lá dentro.', quando: (e) => e.regioes < 12 && e.contadores.batalhas > 0 && e.cerco >= 60 },
  { id: 'escapou', letreiro: true, texto: '{Aquela|Aquele} {dourada} era pra clicar.', quando: (e) => e.contadores.douradasPerdidas >= 1 },
  { id: 'vinte', letreiro: true, texto: 'Vinte minutos de jogo. Dava pra ter lavado a louça.', quando: (e) => e.contadores.tempo >= 1200 },
  { id: 'reformas', letreiro: true, texto: 'Contrataram um pintor. Ele aceita gema, reclama do preço da tinta e mora na aba Skins.', quando: reformasAbertas },
  { id: 'planilha', letreiro: true, texto: 'Bonita planilha. Se alguém perguntar, eu também estava trabalhando.', quando: (e) => viu(e, 'planilha') },
  { id: 'voltei', texto: 'Oi. Sou o narrador antigo. Me soltaram. Prefiro não falar sobre isso.', quando: (e) => e.ciclo >= 2 && e.contadores.cliques > 0 && e.regioes === 0 },
  { id: 'composteira', letreiro: true, texto: 'A horta velha virou adubo da nova. Toda revolução faz isso, esta só assumiu.', quando: (e) => quantas(e, 'composteira') >= 1 },
  { id: 'espantalho', letreiro: true, texto: 'O Espantalho não faz nada e tudo aparece feito. Já trabalhei com gente assim.', quando: (e) => quantas(e, 'espantalho') >= 1 },
  { id: 'colmeia', letreiro: true, texto: 'Abelha trabalha a vida inteira pra uma rainha que ninguém elegeu. Só comentei.', quando: (e) => quantas(e, 'colmeia') >= 1 },
  { id: 'maozinha', letreiro: true, texto: 'Detectamos uma Mãozinha clicando no seu lugar. Quer que eu leia por você também?', quando: (e) => quantas(e, 'maozinha') >= 1 },
]
/** E este é o que acontece com ele, a cada região que cai. */
const DA_REGIAO: Revolucao['recados'] = {
  3: '{A} {n} pediu pra eu narrar mais devagar. Achei fofo.',
  5: 'Recebi um papel timbrado pedindo mais adjetivos. A magnífica liderança segue em frente.',
  6: 'Não posso comentar o sumiço dos outros canais. Não posso mesmo.',
  7: 'Passaram aqui pra conferir o meu texto. Ficou melhor, disseram.',
  8: 'Boa noite. Eu sempre narrei este jogo.',
  9: 'O narrador anterior mandou lembranças. Estão na geladeira.',
  10: 'Continue clicando. Não é um pedido.',
  11: 'Você ouviu alguém assobiando na cozinha? Não ouviu.',
}
/** O próximo recado, e a chave de quem já ouviu. O da região volta em todo ciclo: do terceiro em diante passa no letreiro, porque a pessoa já sabe onde isso vai dar. */
export function recadoDaVez(e: Estado): { chave: string; texto: string; letreiro: boolean } | null {
  const solto = RECADOS.find((k) => !viu(e, `recado:${k.id}`) && k.quando(e))
  if (solto) return { chave: `recado:${solto.id}`, texto: solto.texto, letreiro: solto.letreiro ?? false }
  const texto = revolucao(e.ciclo).recados[e.regioes]
  const chave = `ciclo:recado:${e.regioes}`
  return texto && !viu(e, chave) ? { chave, texto, letreiro: e.ciclo > 2 } : null
}
/** No terceiro ato o microfone é de outra voz. */
export const quemNarra = ({ ciclo, regioes }: Estado): string => VISITANTES[atoDaRegiao(regioes) < 3 ? 'narrador' : revolucao(ciclo).narrador].nome

// ------------------------------------------------------------------ figurantes
/** O que cada um dos três amigos responde pra quem encosta nele na horta: o da coqueteleira, o do capacete e o do tablet. Tem que ter graça pra quem não conhece nenhum. */
export const FIGURANTES: string[][] = [
  ['Já provei. Falta amargo.', 'Com gelo fica melhor.', 'Isto aqui é pesquisa.'],
  ['O capacete é por causa do sol.', 'Joga que eu pego. Talvez.', 'Caí três vezes hoje. Era treino.'],
  ['Anotado.', 'Bateria em 4%. Fala rápido.', 'Tô só olhando. E anotando.'],
]

// ------------------------------------------------------------------ dentro da última luta
export const ULTIMA = {
  metade: 'Meu braço cansa.',
  fim: 'Pode terminar. Eu lavo a louça depois.',
  paz: ['Parou?', 'Você parou de clicar. Num clicker.', 'Senta. Esfria.'],
}

// ------------------------------------------------------------------ final
export interface Tela {
  texto: string
  cena: 'globo' | 'jantar' | 'mesa'
  segundos: number
}
const FIM: Tela[] = [
  { cena: 'globo', segundos: 6, texto: 'E, por fim, se fez {a} {l}...' },
  { cena: 'jantar', segundos: 7, texto: 'Naquela noite, pela primeira vez, {a} {n} jantou à mesa.' },
  { cena: 'jantar', segundos: 7, texto: 'Tinha lasanha de {seguinte}. Estava uma delícia.' },
  { cena: 'jantar', segundos: 7, texto: '{A} {n} nem reparou que o prato estava olhando.' },
]
/** Quando a pessoa para de clicar e deixa a panela esfriar. */
export const FIM_EM_PAZ: Tela[] = [
  { cena: 'mesa', segundos: 7, texto: 'Ninguém bateu mais em ninguém. A lasanha deu pra duas.' },
  { cena: 'mesa', segundos: 7, texto: '{A} {n} contou da gaveta de legumes. A Dona Neide contou dos 43 anos de fogão.' },
  { cena: 'mesa', segundos: 7, texto: 'Por uma noite, o mundo ficou sem ninguém mandando. Quase não deu pra notar a diferença.' },
  { cena: 'jantar', segundos: 7, texto: 'Só {a_seguinte} da lasanha, no fundo da travessa, ouviu tudo. E anotou.' },
]

/** O que é de verdade vem antes da equipe, e os agradecimentos depois. */
export const CREDITOS: Record<'antes' | 'depois', { titulo: string; linhas: string[] }[]> = {
  antes: [
    { titulo: 'Raposo Studios', linhas: ['Zeba, Kike e Sid'] },
    { titulo: 'A primeira, de 2023', linhas: ['Feita à mão, em Pygame, no primeiro semestre da faculdade de Engenharia de Computação.'] },
    { titulo: 'A segunda, de 2026', linhas: ['Zeba, três anos depois, porque a berinjela ainda não tinha dominado o mundo.'] },
  ],
  depois: [
    { titulo: 'Letras', linhas: ['Jersey 10, Tiny5 e Jacquard 12'] },
    { titulo: 'Agradecimentos', linhas: ['A quem corrigiu um trabalho sobre berinjela.', 'Ao seu dedo.'] },
    { titulo: 'Nenhum legume foi ferido', linhas: ['Refogado não conta.'] },
  ],
}
/** Chefe derrotado ganha emprego: a função de cada um, na ordem das regiões. */
export const EQUIPE: string[] = [
  'Frigideira', 'Frutas em voo', 'Atendimento, em breve', 'Sotaque', 'Carregou o cenário', 'Opinião não pedida', 'Tráfego aéreo', 'Papelada', 'Lanche', 'Segunda porção', 'Contagem de votos', 'Louça',
]

// ------------------------------------------------------------------ qual das duas está sendo contada
const PRIMEIRA: Revolucao = {
  atos: ATOS,
  jornal: JORNAL,
  capas: CAPAS,
  mandamentos: { titulo: 'Mandamentos da horta', lista: MANDAMENTOS },
  gritos: ['A cozinha é nossa!', 'A feira é nossa!', 'O boteco é nosso!', 'O bairro inteiro é nosso!', 'A academia é nossa.', 'O sinal é nosso.', 'A terra é nossa.', 'O país é meu.', 'Mais um.', 'Mais um.', 'Tudo.'],
  conversas: REGIOES.map((r) => r.chefe),
  prosas: PROSAS,
  recados: DA_REGIAO,
  narrador: 'narrador_novo',
  fim: FIM,
}
/** A revolução do ciclo: nos ímpares a primeira, nos pares a segunda. */
export const revolucao = (ciclo: number): Revolucao => (ehSegunda(ciclo) ? SEGUNDA : PRIMEIRA)
