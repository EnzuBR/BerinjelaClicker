// As batalhas. Lógica pura: posições em pixels lógicos do palco (x a partir do meio, y de 0 a 180,
// chão dos personagens em 156). Quem desenha e quem faz barulho só escuta os eventos.
import bordas from '../arte/bordas.json'
import { PROPOSTAS, REGIOES, TEMPO_ESCARAMUCA, type TipoTruque } from '../dados/regioes'
import { CRITICO_VEZES } from './economia'
import { entre, type Sorteio } from './numeros'

export type TipoAlvo = 'fruta' | 'conta' | 'espuma' | 'jurado' | 'aviao' | 'formulario' | 'refri' | 'prato' | 'veto' | 'ponto'

/** `torcido`: o chefe já conhece a pessoa (do segundo ciclo em diante) e pôs mais uma pegadinha no truque dele. `bravo`: a revanche, que é isso e a pressa de quem já perdeu metade da vida. */
export type Jeito = 'comum' | 'torcido' | 'bravo'

export interface Alvo {
  id: number
  tipo: TipoAlvo
  x: number
  y: number
  raio: number
  vida: number
  vidaMax: number
  idade: number
  /** duração, número do formulário, índice do jurado, tipo de fruta... */
  dado: number
  /** pra onde ele está indo, se trocou de lugar */
  para?: Lugar
  /** pra que lado o avião voa. Na fruta, 1 é na frente dela e -1 é por trás, que é por onde a banana vai antes de voltar. Na mão dele, nada */
  lado?: 1 | -1
  /** de onde a fruta sai, e por onde ela vai */
  voo?: { x: number; y: number; rota: Rota }
  /** o x de onde ele pulou, se troca de cadeira por cima do outro */
  pulou?: number
}

export type EventoLuta =
  | { tipo: 'golpe'; valor: number; critico: boolean; x?: number; y?: number }
  /** `seguidos`: era um ponto fraco, o enésimo sem errar nenhum */
  | { tipo: 'golpeEspecial'; valor: number; x: number; y: number; seguidos?: number }
  | { tipo: 'cura'; valor: number }
  /** a fruta que voltou pro dono, ou que chegou na cara */
  | { tipo: 'estouro' | 'splat'; x: number; y: number; fruta: number }
  | {
      tipo:
        | 'toin' | 'frigideira' | 'guardaAberta' | 'furia' | 'arremesso' | 'contaChegou' | 'contaPaga' | 'espumou' | 'plop' | 'barraAlta' | 'barraBaixa' | 'luzMudou'
        | 'reprovado' | 'aviaoVem' | 'aviaoHit' | 'aviaoCaiu' | 'veneno' | 'carimbo' | 'filaErrada' | 'imune' | 'imunidadeCaiu' | 'imunidadeVoltou' | 'camada' | 'mole'
        | 'refrescou' | 'garfada' | 'pratoLimpo' | 'repete' | 'mangia' | 'votacao' | 'vetado' | 'sancao' | 'aprovado' | 'vetouBom' | 'baixouPanela' | 'ultimoGolpe' | 'nada'
        | 'finta' | 'caiuNaFinta' | 'barraMeio' | 'falhou' | 'outroPao' | 'fiado'
      x?: number
      y?: number
      /** qual papel do Jair chegou (a conta, os 10% ou o couvert), quantos segundos o papel pago devolveu, ou o enésimo item que ele pendurou */
      parte?: number
    }

export interface Luta {
  regiao: number
  etapa: number
  chefe: boolean
  truque: TipoTruque | null
  jeito: Jeito
  hp: number
  hpMax: number
  tempo: number
  tempoMax: number
  /** false quando o relógio para (última cozinha) */
  correndo: boolean
  alvos: Alvo[]
  proximoId: number
  fase: number
  relogio: number
  /** sufixo do sprite do chefe */
  pose: string
  poseDura: number
  atordoado: number
  fazendaParada: number
  semClicar: number
  /** segundos em que o golpe ainda vale o dobro: a frigideira acabou de baixar */
  aberta: number
  /** segundos a mais de guarda fechada, por conta de quem não para de bater nela */
  teimou: number
  /** passou da metade da vida e apertou o passo. Daí não volta, nem se curando */
  furia: boolean
  /** pontos fracos acertados em sequência */
  seguidos: number
  /** onde a pessoa bateu por último */
  mao: [number, number]
  /** toques na tela, acertando ou não */
  cliques: number
  /** onde a mão está plantada, quantos toques já deu ali e quando foi o último */
  parada: { x: number; y: number; toques: number; quando: number }
  /** apertos seguidos do X sem ter o que acertar, e quando foi o último */
  vazio: { toques: number; quando: number }
  /** golpes que o Jair levou com a conta na mesa, e já anotou */
  fiado: number
  /** texto da proposta em votação, ou em que camada do sanduíche a briga está */
  proposta: number
  /** as propostas que ainda não foram a votação nesta rodada */
  pauta: number[]
  decorrido: number
  fim: null | 'vitoria' | 'derrota' | 'paz'
}

export interface Ajuda {
  /** dano de um clique comum */
  clique: number
  /** ataque da fazenda por segundo */
  ataque: number
  critico: number
  cascaGrossa: boolean
  r: Sorteio
  emitir: (ev: EventoLuta) => void
}

/** Onde cada um fica (os alvos nascem perto daqui). */
export const LUGAR = { heroi: -37, chefe: 24, chao: 156 }
/** Quanto da vida do chefe vai embora quando a pessoa acerta o truque dele. É uma parte, e não tantos golpes, pra valer igual com qualquer horta. */
const DOI = { fruta: 0.022, aviao: 0.07, refri: 0.03, prato: 0.045, veto: 0.035 }
/** as cadeiras dos jurados: a distância de uma pra outra, a altura, e a do pulo de quem passa por cima */
const CADEIRA = { passo: 28, y: 130, pulo: 38 }

export function novaLuta(regiao: number, etapa: number, hp: number, tempoExtra = 0, jeito: Jeito = 'comum'): Luta {
  const g = REGIOES[regiao]
  const chefe = etapa >= 3
  const tempo = (chefe ? g.tempo : TEMPO_ESCARAMUCA) + tempoExtra
  const l: Luta = {
    regiao, etapa: Math.min(etapa, 3), chefe, truque: chefe ? g.chefe.truque : null, jeito,
    hp, hpMax: hp, tempo, tempoMax: tempo, correndo: true,
    alvos: [], proximoId: 1, fase: 0, relogio: 0, pose: '', poseDura: 0, atordoado: 0, fazendaParada: 0, semClicar: 0, aberta: 0, teimou: 0, furia: jeito === 'bravo', seguidos: 0, mao: [LUGAR.chefe, 130], cliques: 0,
    parada: { x: 0, y: 0, toques: 0, quando: 0 }, vazio: { toques: 0, quando: 0 }, fiado: 0,
    proposta: 0, pauta: [], decorrido: 0, fim: null,
  }
  truqueDe(l).comecar?.(l)
  return l
}

function novoAlvo(l: Luta, tipo: TipoAlvo, x: number, y: number, raio: number, vida: number, dado = 0): Alvo {
  const a: Alvo = { id: l.proximoId++, tipo, x, y, raio, vida, vidaMax: vida, idade: 0, dado }
  l.alvos.push(a)
  return a
}

const torce = (l: Luta): boolean => l.jeito !== 'comum'
/** Com o truque torcido vem mais coisa pra acertar, e cada uma dói menos nele. */
const parte = (l: Luta, inteira: number): number => (torce(l) ? inteira * 0.6 : inteira)
const tirar = (l: Luta, a: Alvo): void => { l.alvos = l.alvos.filter((o) => o !== a) }
const doTipo = (l: Luta, tipo: TipoAlvo): Alvo[] => l.alvos.filter((a) => a.tipo === tipo)
const posar = (l: Luta, pose: string, dura = Infinity): void => { l.pose = pose; l.poseDura = dura }

function embaralhar<T>(v: T[], r: Sorteio): T[] {
  for (let i = v.length - 1; i > 0; i--) {
    const k = Math.floor(r() * (i + 1))
    ;[v[i], v[k]] = [v[k], v[i]]
  }
  return v
}

type Lugar = [number, number]
/** Um lugar longe de onde a mão bateu por último: ali o próprio dedo taparia, e quem bate parado acertaria sem olhar. */
function longeDaMao(l: Luta, longe: number, sortear: () => Lugar): Lugar {
  const folga = ([x, y]: Lugar): number => Math.hypot(x - l.mao[0], y - l.mao[1])
  let melhor = sortear()
  for (let i = 0; i < 12 && folga(melhor) < longe; i++) {
    const outro = sortear()
    if (folga(outro) > folga(melhor)) melhor = outro
  }
  return melhor
}

/** A cena continua uns segundos na tela: o que era pra acertar some, senão a pessoa segue batendo. Os jurados ficam, que eles são o chefe, cada um na sua cadeira. */
function acabar(l: Luta, fim: NonNullable<Luta['fim']>): void {
  l.fim = fim
  l.alvos = doTipo(l, 'jurado')
  for (const j of l.alvos) if (j.para) [j.x, j.y] = j.para
}

/** Bate no chefe respeitando fim de jogo. */
export function ferir(l: Luta, valor: number): void {
  if (l.fim || valor <= 0) return
  l.hp = Math.max(0, l.hp - valor)
  if (l.hp <= 0) acabar(l, 'vitoria')
}
const curar = (l: Luta, fracao: number, a: Ajuda): void => {
  const v = Math.min(l.hpMax - l.hp, l.hpMax * fracao)
  l.hp += v
  a.emitir({ tipo: 'cura', valor: v })
}
const atordoar = (l: Luta, s: number, a: Ajuda): void => { l.atordoado = Math.max(l.atordoado, a.cascaGrossa ? s / 2 : s) }
/** O truque dele voltou contra ele. */
function doer(l: Luta, parte: number, a: Ajuda): void {
  const valor = l.hpMax * parte
  ferir(l, valor)
  a.emitir({ tipo: 'golpeEspecial', valor, x: LUGAR.chefe, y: 110 })
}

/** pixels por segundo de quem troca de lugar */
const PASSADA = 130
function andar(o: Alvo, dt: number): void {
  if (!o.para) return
  const [dx, dy] = [o.para[0] - o.x, o.para[1] - o.y]
  const k = Math.min(1, (PASSADA * dt) / (Math.hypot(dx, dy) || 1))
  o.x += dx * k
  o.y += dy * k
}

interface Truque {
  comecar?(l: Luta): void
  passo?(l: Luta, dt: number, a: Ajuda): void
  /** multiplicador do clique no corpo do chefe; 0 = não entrou */
  clique?(l: Luta, a: Ajuda): number
  /** multiplicador do ataque da fazenda */
  fazenda?(l: Luta): number
  alvo?(l: Luta, alvo: Alvo, a: Ajuda): void
}

/** Ponto fraco: quanto vale o primeiro, até onde chega quem não erra, e o tamanho dele. */
const PONTO = { primeiro: 4, teto: 8, raio: 8 }
export const valorDoPonto = (l: Luta): number => Math.min(PONTO.teto, PONTO.primeiro + l.seguidos)

function noPonto(l: Luta, p: Alvo, a: Ajuda): void {
  tirar(l, p)
  const v = a.clique * valorDoPonto(l)
  l.seguidos++
  ferir(l, v)
  a.emitir({ tipo: 'golpeEspecial', valor: v, x: p.x, y: p.y, seguidos: l.seguidos })
}

const BORDAS = bordas as Record<string, number[][]>

/** segundos até o primeiro ponto fraco: dá tempo de ler o que o inimigo tem a dizer */
export const APRESENTA = 2.8

/** Escaramuça: um ponto fraco aparece na beirada do inimigo, longe de onde a mão está, e some logo. Acertar um atrás do outro vale cada vez mais. */
const ESCARAMUCA: Truque = {
  comecar: (l) => { l.relogio = APRESENTA },
  passo(l, dt, a) {
    const { ato, inimigos } = REGIOES[l.regiao]
    const [p] = doTipo(l, 'ponto')
    if (p) {
      // no bairro ele fica parado, no Brasil balança, e no mundo balança mais
      p.x += Math.cos(p.idade * 3.2) * 3.2 * [0, 5, 9][ato - 1] * dt
      if (p.idade < p.dado) return
      tirar(l, p)
      l.seguidos = 0
      return
    }
    l.relogio -= dt
    if (l.relogio > 0) return
    // a beirada de cada um foi medida no desenho, a partir deste ponto
    const beirada = BORDAS[inimigos[l.etapa].id]
    const [x, y] = longeDaMao(l, 24, () => {
      const [dx, dy] = beirada[Math.floor(a.r() * beirada.length)]
      return [LUGAR.chefe + dx, 134 + dy]
    })
    novoAlvo(l, 'ponto', x, y, PONTO.raio, 1, 1.25 - l.regiao * 0.03)
    l.relogio = entre(0.8, 1.5, a.r)
  },
  alvo: noPonto,
}

/** Quanto tempo o golpe vale o dobro depois que a frigideira baixa. */
export const GUARDA_ABERTA = 1.2

/** Guarda fechada só abre depois deste tempo sem apanhar. */
const FIRME = 1.2
/** Levantou o ferro. O respiro é pro clique que já estava a caminho, que não tem culpa. */
function fechar(l: Luta): void {
  l.semClicar = -0.5
  l.teimou = 0
}
/** até quantos segundos a mais ele segura a guarda por causa de quem não para de bater nela */
const TEIMA = 12
/** Bateu em ferro: não machuca ninguém, e quem insiste fica com a mão formigando. */
function noFerro(l: Luta, teima: number, a: Ajuda): number {
  a.emitir({ tipo: 'toin' })
  if (l.semClicar < 0) return 0
  atordoar(l, 0.8, a)
  const mais = Math.min(FIRME - l.relogio, teima - l.teimou)
  if (mais > 0) {
    l.relogio += mais
    l.teimou += mais
  }
  return 0
}

/** quanto dura a ameaça: a frigideira que só passa na frente, a barra que para no peito */
const AMEACA = 0.8
/** Quem conhece a pessoa ameaça antes, metade das vezes. E metade das ameaças é verdade. Fase 0 é o normal, 1 é o outro lado do truque, 2 é a ameaça. */
const proximaFase = (l: Luta, a: Ajuda): number => (l.fase === 1 ? 0 : l.fase === 0 && torce(l) && a.r() < 0.5 ? 2 : l.fase === 2 && a.r() < 0.5 ? 0 : 1)

/** A frigideira sobe e desce, nas duas vezes em que a Dona Neide aparece. Só na primeira ela finge. */
function panela(l: Luta, dt: number, a: Ajuda, baixa: string, alta: string): void {
  l.aberta = Math.max(0, l.aberta - dt)
  l.relogio -= dt
  if (l.relogio > 0) return
  const antes = l.fase
  const finge = torce(l) && l.truque !== 'ultima'
  l.fase = finge ? proximaFase(l, a) : 1 - antes
  if (l.fase === 2) {
    // passou na frente e não cobriu nada: quem não parou bate dobrado
    l.relogio = l.aberta = AMEACA
    posar(l, 'finge')
    a.emitir({ tipo: 'finta' })
    return
  }
  if (l.fase) {
    l.relogio = (l.furia ? entre(1, 2, a.r) : entre(1.7, 2.3, a.r)) + (finge ? 0.6 : 0)
    l.aberta = 0
    fechar(l)
  } else {
    l.relogio = l.furia ? entre(2.2, 3.4, a.r) : entre(3.4, 4.8, a.r)
    if (antes === 1) l.aberta = GUARDA_ABERTA
    else l.relogio *= 0.6
  }
  posar(l, l.fase ? alta : baixa)
  if (l.fase || antes === 1) a.emitir({ tipo: l.fase ? 'frigideira' : 'guardaAberta' })
  else if (l.semClicar > AMEACA / 2) a.emitir({ tipo: 'caiuNaFinta' })
}

/** Ela perdoa quem ainda está aprendendo. De quem voltou, cobra, e na última cozinha espera a pessoa parar. */
const naPanela = (l: Luta, teima: number, a: Ajuda): number => (l.fase === 1 ? noFerro(l, teima, a) : l.aberta > 0 ? 2 : 1)

/** segundos com a fruta erguida, pra dar tempo de ver qual vem. A segunda sai logo atrás */
const ERGUE = 0.7
const ATRAS = 0.45
/** ...e os primeiros no ar, quando ainda não dá pra pegar */
const ESCAPA = 0.1
/** quanto da vida ele recupera em cada fruta que chega na cara dela: foi mais uma venda */
const VENDA = 0.02
/** onde ele segura cada uma: nas duas mãos e em cima do chapéu */
const FEIRANTE: Lugar[] = [[6, 108], [42, 116], [24, 97]]

/** Onde a fruta está, `k` indo de 0, na mão dele, a 1, no que ela acerta. */
type Rota = (x: number, y: number, k: number) => Lugar
/** De um ponto a outro, subindo `alto` no meio do caminho. */
const arco = (de: number, ate: number, alto: number, k: number): number => de + (ate - de) * k - 4 * alto * k * (1 - k)
/** a altura de uma fruta no chão */
const PISO = 148
const cair = (y: number, k: number): number => y + (PISO - y) * k * k
/** Até onde a banana vai antes de voltar, em x e em parte do caminho. */
const VOLTA = { x: -55, k: 0.64 }
/** A banana passa por ela, dá a volta e chega pelas costas: vai na altura `ida` e volta mirando em `fim`. */
const bumerangue = (ida: number, fim: number): Rota => (x, y, k) => {
  if (k < VOLTA.k) return [x + (VOLTA.x - x) * Math.sin((Math.PI / 2) * (k / VOLTA.k)), arco(y, ida, 0, Math.min(1, k / 0.22))]
  const v = (k - VOLTA.k) / (1 - VOLTA.k)
  return [VOLTA.x + 4 * v * v, arco(ida, fim, 0, v)]
}
/** Tomate, mamão e banana: segundos no ar, e o caminho de cada um, por cima e por baixo. */
const FRUTAS: { dura: number; rotas: [Rota, Rota] }[] = [
  // leve: sobe e cai na cabeça, ou vem reto na barriga
  { dura: 1.8, rotas: [(x, y, k) => [arco(x, -37, 0, 1 - (1 - k) ** 1.6), arco(y, 115, (y + 115) / 2 - 83, k)], (x, y, k) => [arco(x, -24, 0, k), arco(y, 142, 3, k)]] },
  // pesado: cai no chão e pula na cabeça, ou vem rolando no pé
  { dura: 2, rotas: [(x, y, k) => [arco(x, -34, 0, k), k < 0.3 ? cair(y, k / 0.3) : arco(PISO, 116, 34, (k - 0.3) / 0.7)], (x, y, k) => [arco(x, -25, 0, k), k < 0.26 ? cair(y, k / 0.26) : PISO - Math.abs(Math.sin((k - 0.26) * 13)) * 7 * (1 - k)]] },
  // vai por cima da cabeça e volta descendo, ou por trás das pernas e volta subindo
  { dura: 2.6, rotas: [bumerangue(96, 144), bumerangue(146, 118)] },
]
/** Ele joga por onde a mão não está. */
function escolherRota(l: Luta, f: Alvo, a: Ajuda): Rota {
  const { rotas, dura } = FRUTAS[f.dado]
  const folga = (rota: Rota): number => Math.min(...Array.from({ length: 16 }, (_, i) => {
    const [x, y] = rota(f.voo!.x, f.voo!.y, (ESCAPA + ((dura - ESCAPA) * i) / 15) / dura)
    return Math.hypot(x - l.mao[0], y - l.mao[1])
  }))
  const [uma, outra] = a.r() < 0.5 ? rotas : [rotas[1], rotas[0]]
  return folga(uma) > f.raio + 3 || folga(uma) > folga(outra) ? uma : outra
}
/** cliques pra pagar cada papel (a conta, os 10% e o couvert), que são também os segundos que voltam de troco. E até qual deles ele vai */
export const PAPEIS = [3, 2, 1]
const COBRA: Record<Jeito, number> = { comum: 1, torcido: 2, bravo: 3 }
/** Com a conta na mesa, tudo entra nela: a cada tantos golpes no corpo dele vem mais um item, que custa estes segundos. */
export const FIADO = { golpes: 4, segundos: 2 }
/** Papel novo na mesa. O respiro é pro golpe que já estava a caminho. */
function porNaMesa(l: Luta, a: Ajuda, qual: number): void {
  novoAlvo(l, 'conta', ...naMesa(l, a), 17, PAPEIS[qual], qual)
  l.semClicar = -0.5
  a.emitir({ tipo: 'contaChegou', parte: qual })
}
/** onde o Kléber apoia o que sobrou do treino. Uma longe da outra, que ninguém pega as duas com a mão parada no meio */
const PERNAS = [12, 36]
const TEMPO_AVIAO = 4.2
export const TEMPO_REFRI = 3.2
/** segundos pra ler uma proposta comum, e uma escrita por advogado */
const TEMPO_VOTO = { comum: 3, torcido: 3.8 }
/** onde o botão de vetar aparece: em cima dela, entre as duas, e no chão entre as duas. Um longe do outro, que ninguém alcança os três com a mão parada no meio */
const PLENARIO: Lugar[] = [[-38, 108], [-10, 108], [-8, 142]]
const BOTAO = 17
/** o que a votação tira ou devolve, em segundos: a ruim que passou, a boa que passou, e a boa que levou veto */
export const VOTO = { ruim: -5, boa: 4, vetouBoa: -3 }
const contar = (l: Luta, segundos: number): void => { l.tempo = Math.min(l.tempoMax, l.tempo + segundos) }
/** cliques e segundos de cada porção: a primeira e, pra quem volta, a que ela põe sem perguntar. E a cada quantas garfadas o prato escorrega */
const PORCAO = { cliques: 9, segundos: 4 }
const REPETE = { cliques: 6, segundos: 2.9 }
const ESCORREGA = 3
/** Por onde a conta e o prato andam: entre os dois, sem tapar o rosto dele. */
const naMesa = (l: Luta, { r }: Ajuda): Lugar => longeDaMao(l, 26, () => [entre(-46, 4, r), entre(92, 130, r)])
const naToalha = (l: Luta, { r }: Ajuda): Lugar => longeDaMao(l, 28, () => [entre(-38, 4, r), entre(98, 138, r)])
/** as alturas em que o avião voa */
const FAIXAS = [86, 109, 132]
/** a bebida pula de um lado do Tio Combo pro outro: de onde até onde, e em que altura */
const BANDEJA = { x: [LUGAR.chefe - 22, LUGAR.chefe + 22], y: 133, pulo: 40 }
/** De que é cada camada do Tio Combo: 0 pão, 1 salada, 2 carne. Quem volta encontra ele em dobro. */
const CAMADAS = { comum: [0, 1, 2], dobro: [0, 1, 0, 1, 2] }
const camadasDe = (l: Luta): number[] => (torce(l) ? CAMADAS.dobro : CAMADAS.comum)
/** Pra onde a bebida vai: o lado em que a mão não está. */
const outroLado = (l: Luta): number => BANDEJA.x[Number(l.mao[0] < LUGAR.chefe)]
/** Quanto de espuma está na frente. A que rachou vale meia. */
const espumaDe = (l: Luta): number => doTipo(l, 'espuma').reduce((soma, e) => soma + (e.vidaMax > 1 ? 1 : 0.5), 0)

/** O piloto procura uma altura longe da mão, onde não esteja voando mais ninguém. */
function outraFaixa(l: Luta, v: Alvo, a: Ajuda): number {
  const outros = doTipo(l, 'aviao').filter((o) => o !== v).map((o) => o.para?.[1] ?? o.y)
  const livre = (y: number): boolean => [l.mao[1], ...outros].every((o) => Math.abs(y - o) > v.raio + 3)
  const faixas = embaralhar([...FAIXAS], a.r)
  return faixas.find(livre) ?? faixas[0]
}

const TRUQUES: Record<TipoTruque, Truque> = {
  // 1. Dona Neide: panela pra cima, para de clicar. Panela pra baixo, o primeiro segundo vale o dobro. Torcido: ela finge que vai se cobrir.
  frigideira: {
    comecar: (l) => { l.relogio = 4; posar(l, 'normal') },
    passo: (l, dt, a) => panela(l, dt, a, 'normal', 'defesa'),
    clique: (l, a) => naPanela(l, torce(l) ? TEIMA : 0, a),
  },

  // 2. Seu Osvaldo: fruta voando, cada uma por um caminho. Acerte no ar ou leve na cara, que pra ele conta como venda. Torcido: já começa com duas.
  tomates: {
    comecar: (l) => { l.relogio = 1.5; posar(l, 'normal') },
    passo(l, dt, a) {
      l.relogio -= dt
      if (l.relogio <= 0) {
        const qtd = Number(torce(l)) + (l.furia && a.r() < 0.7 ? 2 : 1)
        const lugares = embaralhar([...FEIRANTE], a.r)
        for (let i = 0; i < qtd; i++) {
          const [x, y] = lugares[i]
          const f = novoAlvo(l, 'fruta', x, y, 13, 1, Math.floor(a.r() * 3))
          f.voo = { x, y, rota: FRUTAS[f.dado].rotas[0] }
          // idade negativa: na mão dele, ou perto demais dela
          f.idade = -ERGUE - ESCAPA - i * ATRAS
        }
        l.relogio = entre(2.3, 3.2, a.r)
        posar(l, 'ataque', ERGUE + (qtd - 1) * ATRAS + 0.3)
      }
      for (const f of doTipo(l, 'fruta')) {
        const noAr = f.idade + ESCAPA
        if (noAr < 0) continue
        // o primeiro quadro no ar
        if (noAr < dt) {
          f.voo!.rota = escolherRota(l, f, a)
          a.emitir({ tipo: 'arremesso' })
        }
        const k = Math.min(1, noAr / FRUTAS[f.dado].dura)
        f.lado = f.dado === 2 && k < VOLTA.k ? -1 : 1
        ;[f.x, f.y] = f.voo!.rota(f.voo!.x, f.voo!.y, k)
        if (k < 1) continue
        tirar(l, f)
        atordoar(l, 1.3, a)
        a.emitir({ tipo: 'splat', x: f.x, y: f.y, fruta: f.dado })
        curar(l, parte(l, VENDA), a)
      }
    },
    alvo(l, f, a) {
      tirar(l, f)
      a.emitir({ tipo: 'estouro', x: f.x, y: f.y, fruta: f.dado })
      doer(l, parte(l, DOI.fruta), a)
    },
  },

  // 3. Garçom Jair: com a conta na mesa, o tempo corre 3x mais rápido, ela escorrega do dedo e quem segue batendo nele só faz ela crescer. Quem paga recebe troco. Torcido: depois da conta vêm os 10%, e o bravo ainda lembra do couvert.
  conta: {
    comecar: (l) => { l.relogio = 5; posar(l, 'normal') },
    passo(l, dt, a) {
      if (doTipo(l, 'conta').length) {
        l.tempo -= dt * 2
        return
      }
      l.relogio -= dt
      if (l.relogio > 0) return
      l.fiado = 0
      porNaMesa(l, a, 0)
      l.relogio = l.furia ? entre(3.2, 4.6, a.r) : entre(5, 7, a.r)
    },
    clique(l, a) {
      const [c] = doTipo(l, 'conta')
      if (!c || l.semClicar < 0) return 1
      l.fiado++
      if (l.fiado % FIADO.golpes) return 1
      l.tempo -= FIADO.segundos
      a.emitir({ tipo: 'fiado', x: c.x, y: c.y, parte: l.fiado / FIADO.golpes })
      return 1
    },
    alvo(l, c, a) {
      c.vida--
      l.semClicar = -0.4 // ela escorregou, e o dedo ainda está indo atrás
      if (c.vida > 0) {
        c.para = naMesa(l, a)
        return a.emitir({ tipo: 'plop', x: c.x, y: c.y })
      }
      tirar(l, c)
      const tinha = l.tempo
      l.tempo = Math.min(l.tempoMax, l.tempo + PAPEIS[c.dado])
      a.emitir({ tipo: 'contaPaga', x: c.x, y: c.y, parte: Math.round(l.tempo - tinha) })
      if (c.dado + 1 < COBRA[l.jeito]) porNaMesa(l, a, c.dado + 1)
    },
  },

  // 4. Chef Gaston: espuma amortece tudo até ser estourada. Torcido: cada uma racha em duas.
  espuma: {
    comecar: (l) => { l.relogio = 3; posar(l, 'normal') },
    passo(l, dt, a) {
      l.relogio -= dt
      if (l.relogio > 0) return
      const lugares = [[12, 112], [38, 116], [26, 136], [4, 134], [46, 138]]
      const qtd = (l.furia ? 3 : 2) - Number(torce(l))
      for (let i = 0; i < qtd && espumaDe(l) < 5; i++) {
        const livres = lugares.filter(([x, y]) => !l.alvos.some((o) => Math.hypot(o.x - x, o.y - y) < 8))
        if (!livres.length) break
        // debaixo da mão ela estouraria sozinha
        const longe = livres.filter(([x, y]) => Math.hypot(l.mao[0] - x, l.mao[1] - y) > 17)
        const [x, y] = embaralhar(longe.length ? longe : livres, a.r)[0]
        novoAlvo(l, 'espuma', x, y, 14, 2, Math.floor(a.r() * 2))
      }
      // a que racha dá mais trabalho, e o trabalho tem que valer a pena
      l.relogio = entre(4.4, 5.6, a.r) * (torce(l) ? 1.35 : 1)
      a.emitir({ tipo: 'espumou' })
    },
    clique: (l) => Math.max(torce(l) ? 0.08 : 0.15, 1 - 0.3 * espumaDe(l)),
    fazenda: (l) => Math.max(torce(l) ? 0.2 : 0.4, 1 - (torce(l) ? 0.2 : 0.14) * espumaDe(l)),
    alvo(l, e, a) {
      e.vida--
      a.emitir({ tipo: 'plop', x: e.x, y: e.y })
      if (e.vida > 0) return
      tirar(l, e)
      if (torce(l) && e.vidaMax > 1) for (const lado of [-1, 1]) novoAlvo(l, 'espuma', e.x, e.y, 13, 1).para = [Math.min(50, e.x + lado * 16), e.y - lado * 5]
    },
  },

  // 5. Kléber Fit: o contrário da Dona Neide. Barra no alto, peito aberto. Barra embaixo é ferro, e sobram as pernas, que ele nunca treina.
  // Torcido: às vezes ela para no peito, treme, e desce de novo.
  halter: {
    comecar: (l) => { l.relogio = 2.6; l.fase = 1; posar(l, 'alto') },
    passo(l, dt, a) {
      l.relogio -= dt
      if (l.relogio <= 0) {
        const antes = l.fase
        l.fase = proximaFase(l, a)
        l.alvos = []
        if (l.fase === 2) {
          l.relogio = AMEACA
          posar(l, 'meio')
          a.emitir({ tipo: 'barraMeio' })
        } else {
          l.relogio = l.furia ? (l.fase ? 1.7 : entre(1.8, 2.8, a.r)) : l.fase ? 2.4 : entre(2.8, 3.8, a.r)
          if (antes === 1) fechar(l)
          posar(l, l.fase ? 'alto' : 'baixo')
          a.emitir({ tipo: l.fase ? 'barraAlta' : antes === 2 ? 'falhou' : 'barraBaixa' })
        }
      }
      const [p] = doTipo(l, 'ponto')
      if (p && p.idade >= p.dado) {
        tirar(l, p)
        l.seguidos = 0
      }
      if (l.fase || p || l.relogio < 1.3) return
      // sempre a perna em que a mão não está: acertou uma, vai pra outra
      novoAlvo(l, 'ponto', PERNAS[Number(l.mao[0] < LUGAR.chefe)], 149, PONTO.raio, 1, 1.3).idade = -0.4
    },
    clique: (l, a) => (l.fase === 1 ? 3 : noFerro(l, TEIMA, a)),
    alvo: noPonto,
  },

  // 6. Jurados: só vale o da luz acesa. Torcido: quando ela muda, dois deles trocam de cadeira.
  jurados: {
    comecar(l) {
      for (let i = 0; i < 3; i++) novoAlvo(l, 'jurado', LUGAR.chefe - 4 + (i - 1) * CADEIRA.passo, CADEIRA.y, 15, 1, i)
      l.fase = 1
      l.relogio = 2.6
    },
    passo(l, dt, a) {
      for (const j of doTipo(l, 'jurado')) if (j.pulou !== undefined) j.y = arco(CADEIRA.y, CADEIRA.y, CADEIRA.pulo, (j.x - j.pulou) / (j.para![0] - j.pulou))
      l.relogio -= dt
      if (l.relogio > 0) return
      l.fase = (l.fase + 1 + Math.floor(a.r() * 2)) % 3
      l.relogio = l.furia ? 1.8 : 2.5
      l.semClicar = -0.5 // respiro: o dedo que já estava descendo quando a luz mudou não tem culpa
      if (torce(l)) {
        const quieto = Math.floor(a.r() * 3)
        const [um, dois] = doTipo(l, 'jurado').filter((j) => j.dado !== quieto)
        ;[um.para, dois.para] = [dois.para ?? [dois.x, dois.y], um.para ?? [um.x, um.y]]
        // o da luz vai pelo chão, que é nele que a pessoa está de olho
        const [chao, alto] = dois.dado === l.fase ? [dois, um] : [um, dois]
        chao.pulou = undefined
        alto.pulou = alto.x
      }
      a.emitir({ tipo: 'luzMudou' })
    },
    clique(_l, a) {
      a.emitir({ tipo: 'nada' })
      return 0
    },
    alvo(l, j, a) {
      if (j.dado === l.fase) {
        const v = a.clique * 1.6
        ferir(l, v)
        a.emitir({ tipo: 'golpe', valor: v, critico: false, x: j.x, y: j.y - 16 })
      } else if (l.semClicar >= 0) {
        curar(l, 0.01, a)
        a.emitir({ tipo: 'reprovado', x: j.x, y: j.y - 14 })
      }
    },
  },

  // 7. Rei do Agro: avião pulverizador, que muda de altura a cada pancada. Se passar, a fazenda para e ela tosse junto. Torcido: vêm dois, um de cada lado.
  aviao: {
    comecar: (l) => { l.relogio = 4; posar(l, 'normal') },
    passo(l, dt, a) {
      const voando = doTipo(l, 'aviao')
      for (const v of voando) {
        const t = v.idade / v.dado
        v.x = v.lado! * (172 * t - 86)
        if (v.para) v.para[0] = v.x
        if (t >= 1) {
          tirar(l, v)
          l.fazendaParada = a.cascaGrossa ? 2 : 4
          atordoar(l, 1.4, a)
          a.emitir({ tipo: 'veneno' })
        }
      }
      if (voando.length) return
      l.relogio -= dt
      if (l.relogio > 0) return
      const lado = a.r() < 0.5 ? 1 : -1
      for (let i = 0; i <= Number(torce(l)); i++) {
        const v = novoAlvo(l, 'aviao', 200, FAIXAS[0], 18, torce(l) ? 2 : 3, l.furia ? 3.4 : TEMPO_AVIAO)
        v.lado = i ? (-lado as 1 | -1) : lado
        v.idade = -0.9 * i
        v.y = outraFaixa(l, v, a)
      }
      l.relogio = l.furia ? entre(3.4, 4.8, a.r) : entre(5, 7, a.r)
      a.emitir({ tipo: 'aviaoVem' })
    },
    alvo(l, v, a) {
      v.vida--
      if (v.vida > 0) {
        v.para = [v.x, outraFaixa(l, v, a)]
        return a.emitir({ tipo: 'aviaoHit', x: v.x, y: v.y })
      }
      tirar(l, v)
      a.emitir({ tipo: 'aviaoCaiu', x: v.x, y: v.y })
      doer(l, parte(l, DOI.aviao), a)
    },
  },

  // 8. Deputado Alcatra: imunidade parlamentar. Carimbe na ordem. Torcido: a cada carimbo a papelada que falta muda de lugar.
  formularios: {
    comecar: (l) => { l.relogio = 1.2; l.fase = 0; posar(l, 'normal') },
    passo(l, dt, a) {
      l.relogio -= dt
      if (l.fase === 1) {
        if (l.relogio > 0) return
        l.fase = 0
        l.relogio = 0.6
        a.emitir({ tipo: 'imunidadeVoltou' })
        return
      }
      if (doTipo(l, 'formulario').length || l.relogio > 0) return
      const qtd = l.furia ? 4 : 3
      const lugares = embaralhar([[-22, 96], [10, 88], [42, 96], [-6, 122]].slice(0, qtd), a.r)
      lugares.forEach(([x, y], i) => novoAlvo(l, 'formulario', x, y, 15, 1, i + 1))
    },
    clique(l, a) {
      if (l.fase) return 1.5
      a.emitir({ tipo: 'imune' })
      return 0
    },
    fazenda: (l) => (l.fase ? 1.3 : 0.15),
    alvo(l, f, a) {
      const papeis = doTipo(l, 'formulario')
      const proximo = Math.min(...papeis.filter((p) => p.vida > 0).map((p) => p.dado))
      if (f.vida <= 0) return
      if (f.dado !== proximo) {
        for (const p of papeis) p.vida = 1
        a.emitir({ tipo: 'filaErrada', x: f.x, y: f.y })
        return
      }
      f.vida = 0
      a.emitir({ tipo: 'carimbo', x: f.x, y: f.y })
      const faltam = papeis.filter((p) => p.vida > 0)
      if (!faltam.length) {
        l.alvos = l.alvos.filter((o) => o.tipo !== 'formulario')
        l.fase = 1
        l.relogio = 8
        a.emitir({ tipo: 'imunidadeCaiu' })
      } else if (torce(l)) {
        const lugares = faltam.map((p): [number, number] => p.para ?? [p.x, p.y])
        faltam.forEach((p, i) => { p.para = lugares[(i + 1) % lugares.length] })
      }
    },
  },

  // 9. Tio Combo: pão (clique), salada (fazenda, e a bebida que pula por cima dele), carne (tudo). Torcido: debaixo da salada tem outro pão, com outra salada.
  camadas: {
    comecar: (l) => { l.relogio = 4; posar(l, '0') },
    passo(l, dt, a) {
      const camadas = camadasDe(l)
      const p = l.hp / l.hpMax
      const qual = Math.min(camadas.length - 1, Math.floor((1 - p) * camadas.length + 1e-9))
      if (qual > l.proposta) {
        l.proposta = qual
        l.fase = camadas[qual]
        l.relogio = 2.5
        posar(l, String(l.fase))
        l.alvos = []
        a.emitir({ tipo: 'camada' })
        if (!l.fase) a.emitir({ tipo: 'outroPao' })
      }
      if (l.fase !== 1) return
      const [esq, dir] = BANDEJA.x
      for (const g of doTipo(l, 'refri')) {
        g.y = arco(BANDEJA.y, BANDEJA.y, BANDEJA.pulo, (g.x - esq) / (dir - esq))
        if (g.idade < TEMPO_REFRI) continue
        tirar(l, g)
        // refresca, mas não recupera a camada que já perdeu
        curar(l, Math.min(0.07, 1 - l.proposta / camadas.length - p), a)
        a.emitir({ tipo: 'refrescou', x: g.x, y: g.y })
      }
      if (doTipo(l, 'refri').length) return
      l.relogio -= dt
      if (l.relogio > 0) return
      novoAlvo(l, 'refri', outroLado(l), BANDEJA.y, 17, 4)
      l.relogio = l.jeito === 'bravo' ? entre(1.2, 2, a.r) : entre(2.2, 3.2, a.r)
    },
    clique(l, a) {
      if (l.fase === 0) return 3
      if (l.fase === 2) return 1.3
      a.emitir({ tipo: 'mole' })
      return 0
    },
    fazenda: (l) => [0.1, 2, 1.3][l.fase],
    alvo(l, g, a) {
      g.vida--
      g.para = [outroLado(l), BANDEJA.y]
      a.emitir({ tipo: 'plop', x: g.x, y: g.y })
      if (g.vida > 0) return
      // na salada o dedo não bate nele, mas derrubar a bebida bate: ninguém fica assistindo a fazenda trabalhar
      tirar(l, g)
      doer(l, DOI.refri, a)
    },
  },

  // 10. La Nonna: limpe o prato, que escorrega na toalha, ou ela se orgulha e se cura. Torcido: quem limpa ganha outro na mesma hora.
  mangia: {
    comecar: (l) => { l.relogio = 5; posar(l, 'normal') },
    passo(l, dt, a) {
      for (const p of doTipo(l, 'prato')) {
        if (p.idade < p.dado) return
        tirar(l, p)
        posar(l, 'normal')
        curar(l, torce(l) ? 0.11 : 0.08, a)
        atordoar(l, 1.2, a)
        a.emitir({ tipo: 'mangia', x: p.x, y: p.y })
      }
      l.relogio -= dt
      if (l.relogio > 0) return
      novoAlvo(l, 'prato', ...naToalha(l, a), 20, PORCAO.cliques, PORCAO.segundos)
      posar(l, 'servindo')
      l.relogio = l.furia ? entre(3.6, 4.8, a.r) : entre(5, 6.5, a.r)
      a.emitir({ tipo: 'votacao' })
    },
    alvo(l, p, a) {
      p.vida--
      if (p.vida > 0) {
        if (p.vida % ESCORREGA === 0) p.para = naToalha(l, a)
        return a.emitir({ tipo: 'garfada', x: p.x, y: p.y })
      }
      tirar(l, p)
      doer(l, parte(l, DOI.prato), a)
      if (torce(l) && p.vidaMax === PORCAO.cliques && !l.fim) {
        const [x, y] = naToalha(l, a)
        novoAlvo(l, 'prato', x, y, 20, REPETE.cliques, REPETE.segundos)
        return a.emitir({ tipo: 'repete', x, y })
      }
      posar(l, 'normal')
      a.emitir({ tipo: 'pratoLimpo', x: p.x, y: p.y })
    },
  },

  // 11. Madame Fouet: vete as propostas ruins, deixe passar as boas, e vá atrás do botão, que nunca nasce onde a mão está. Torcido: metade foi escrita ao contrário.
  votos: {
    comecar: (l) => { l.relogio = 4; posar(l, 'normal') },
    passo(l, dt, a) {
      const [v] = doTipo(l, 'veto')
      if (v) {
        if (v.idade < v.dado) return
        tirar(l, v)
        posar(l, 'martelo', 0.6)
        const { boa } = PROPOSTAS[l.proposta]
        contar(l, boa ? VOTO.boa : VOTO.ruim)
        return a.emitir({ tipo: boa ? 'aprovado' : 'sancao', x: v.x, y: v.y })
      }
      l.relogio -= dt
      if (l.relogio > 0) return
      // nenhuma volta antes de todas passarem, que ganhar não pode ser sorte
      if (!l.pauta.length) {
        l.pauta = embaralhar(PROPOSTAS.flatMap((p, i) => (p.torcida && !torce(l) ? [] : [i])), a.r)
        if (l.pauta.at(-1) === l.proposta) l.pauta.reverse()
      }
      l.proposta = l.pauta.pop()!
      const [x, y] = embaralhar([...PLENARIO], a.r).find((p) => Math.hypot(p[0] - l.mao[0], p[1] - l.mao[1]) > BOTAO + 4)!
      novoAlvo(l, 'veto', x, y, BOTAO, 1, torce(l) ? TEMPO_VOTO.torcido : TEMPO_VOTO.comum)
      l.relogio = l.furia ? entre(1.8, 3, a.r) : entre(3, 4.5, a.r)
      a.emitir({ tipo: 'votacao' })
    },
    alvo(l, v, a) {
      tirar(l, v)
      if (PROPOSTAS[l.proposta].boa) {
        contar(l, VOTO.vetouBoa)
        return a.emitir({ tipo: 'vetouBom', x: v.x, y: v.y })
      }
      a.emitir({ tipo: 'vetado', x: v.x, y: v.y })
      doer(l, DOI.veto, a)
    },
  },

  // 12. Dona Neide, de novo. Na metade ela cansa. No fim, a fazenda para, e só falta você.
  ultima: {
    comecar: (l) => { l.relogio = 4.5; posar(l, 'velha_panela') },
    passo(l, dt, a) {
      if (l.fase < 2 && l.hp <= l.hpMax * 0.5) {
        l.fase = 2
        l.correndo = false
        l.semClicar = 0
        l.aberta = 0
        posar(l, 'velha')
        a.emitir({ tipo: 'baixouPanela' })
      }
      // quem para de bater quando ela cansa não espera a fazenda terminar o serviço
      if (l.fase === 2 && (l.hp <= l.hpMax * 0.0101 || l.semClicar >= 12)) {
        l.hp = Math.min(l.hp, l.hpMax * 0.01)
        l.fase = 3
        l.semClicar = 0
        a.emitir({ tipo: 'ultimoGolpe' })
      }
      if (l.fase >= 2) {
        if (l.fase === 3 && l.semClicar >= 60) acabar(l, 'paz')
        return
      }
      panela(l, dt, a, 'velha_panela', 'velha_defesa')
    },
    clique: (l, a) => (l.fase === 3 ? Infinity : naPanela(l, Infinity, a)),
    fazenda: (l) => (l.fase === 3 ? 0 : 1),
  },
}
const truqueDe = (l: Luta): Truque => (l.truque ? TRUQUES[l.truque] : ESCARAMUCA)

/** Quanto do ataque da fazenda entra agora. Zero: ela está parada. */
export const forcaDaFazenda = (l: Luta): number => (l.fazendaParada > 0 ? 0 : (truqueDe(l).fazenda?.(l) ?? 1))

/** Avança a luta. */
export function passoLuta(l: Luta, dt: number, a: Ajuda): void {
  if (l.fim) return
  l.decorrido += dt
  l.semClicar += dt
  l.atordoado = Math.max(0, l.atordoado - dt)
  l.fazendaParada = Math.max(0, l.fazendaParada - dt)
  if (Number.isFinite(l.poseDura)) {
    l.poseDura -= dt
    if (l.poseDura <= 0) posar(l, 'normal')
  }
  for (const o of l.alvos) {
    o.idade += dt
    andar(o, dt)
  }
  if (l.chefe && !l.furia && l.hp <= l.hpMax / 2) {
    l.furia = true
    if (REGIOES[l.regiao].chefe.furia) a.emitir({ tipo: 'furia' })
  }
  truqueDe(l).passo?.(l, dt, a)
  if (l.fim) return

  const entra = forcaDaFazenda(l)
  if (entra > 0) {
    let dano = a.ataque * entra * dt
    if (l.truque === 'ultima') dano = Math.min(dano, Math.max(0, l.hp - l.hpMax * 0.01)) // o último golpe não é dela
    ferir(l, dano)
  }
  if (l.fim) return
  if (l.correndo) {
    l.tempo -= dt
    if (l.tempo <= 0) {
      l.tempo = 0
      acabar(l, 'derrota')
    }
  }
}

/** Alvo debaixo do dedo, com folga pra dedo gordo. Entre dois encostados, o mais perto. */
export function alvoEm(l: Luta, x: number, y: number): Alvo | null {
  let perto = Infinity
  let alvo: Alvo | null = null
  for (const o of l.alvos) {
    const d = Math.hypot(o.x - x, o.y - y)
    if (o.idade < 0 || d > o.raio + 3 || d >= perto) continue
    perto = d
    alvo = o
  }
  return alvo
}

/** O alvo mais urgente, pra quem joga no teclado. */
export function alvoUrgente(l: Luta): Alvo | null {
  if (l.truque === 'jurados') return l.alvos.find((o) => o.dado === l.fase) ?? null
  if (l.truque === 'formularios') return l.alvos.filter((o) => o.vida > 0).sort((p, q) => p.dado - q.dado)[0] ?? null
  return l.alvos.find((o) => o.idade >= 0) ?? null
}

/** Quantos toques no mesmo lugar, um atrás do outro, até onde a mão treme, e quanto espera sem deixar de ser o mesmo embalo. */
const PLANTADA = { toques: 3, treme: 8, espera: 0.5 }
const mesmoLugar = ({ parada: p, decorrido }: Luta, x: number, y: number): boolean => decorrido - p.quando < PLANTADA.espera && Math.hypot(p.x - x, p.y - y) <= PLANTADA.treme
/** O que a pessoa acertou. Quem só martela não está mirando em nada: a fruta que passa debaixo da mão dela segue viagem. */
function debaixoDaMao(l: Luta, x: number, y: number): Alvo | null {
  const o = alvoEm(l, x, y)
  return o?.tipo === 'fruta' && l.parada.toques >= PLANTADA.toques && mesmoLugar(l, x, y) ? null : o
}

/** No teclado o X já sai no alvo, e o que se acerta é a hora. Quem martela ele no vazio só volta a acertar depois de uma pausa. */
export const noEscuro = ({ vazio: v, decorrido }: Luta): boolean => v.toques >= PLANTADA.toques && decorrido - v.quando < PLANTADA.espera

/** O que o X acertou, ou nada. */
export function alvoDoX(l: Luta): Alvo | null {
  const { vazio: v, decorrido } = l
  const alvo = noEscuro(l) ? null : alvoUrgente(l)
  if (alvo) v.toques = 0
  else {
    v.toques = decorrido - v.quando < PLANTADA.espera ? v.toques + 1 : 1
    v.quando = decorrido
  }
  return alvo
}

/** Um clique na batalha. Devolve true se valeu como golpe ou acertou um alvo. */
export function cliqueLuta(l: Luta, x: number, y: number, a: Ajuda, alvo = debaixoDaMao(l, x, y)): boolean {
  if (l.fim) return false
  l.cliques++
  l.mao = [x, y]
  if (!mesmoLugar(l, x, y)) Object.assign(l.parada, { x, y, toques: 0 })
  l.parada.toques++
  l.parada.quando = l.decorrido
  if (l.atordoado > 0) return false
  const t = truqueDe(l)
  if (alvo && t.alvo) {
    t.alvo(l, alvo, a)
    if (l.semClicar > 0) l.semClicar = 0
    return true
  }
  const vezes = t.clique?.(l, a) ?? 1
  if (l.semClicar > 0) l.semClicar = 0
  if (vezes <= 0) return false
  const critico = a.r() < a.critico
  let valor = vezes === Infinity ? l.hp : a.clique * vezes * (critico ? CRITICO_VEZES : 1)
  if (l.truque === 'ultima' && l.fase < 3) valor = Math.min(valor, Math.max(0, l.hp - l.hpMax * 0.01)) // ninguém pula o fim
  ferir(l, valor)
  a.emitir({ tipo: 'golpe', valor, critico })
  return true
}
