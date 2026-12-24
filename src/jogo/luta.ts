// As batalhas. Lógica pura: posições em pixels lógicos do palco (x a partir do meio, y de 0 a 180,
// chão dos personagens em 156). Quem desenha e quem faz barulho só escuta os eventos.
import { PROPOSTAS, REGIOES, TEMPO_ESCARAMUCA, type TipoTruque } from '../dados/regioes'
import { CRITICO_VEZES } from './economia'
import { entre, type Sorteio } from './numeros'

export type TipoAlvo = 'fruta' | 'conta' | 'espuma' | 'jurado' | 'aviao' | 'formulario' | 'refri' | 'prato' | 'veto' | 'ponto'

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
        | 'refrescou' | 'garfada' | 'pratoLimpo' | 'mangia' | 'votacao' | 'vetado' | 'sancao' | 'aprovado' | 'vetouBom' | 'baixouPanela' | 'ultimoGolpe' | 'nada'
      x?: number
      y?: number
    }

export interface Luta {
  regiao: number
  etapa: number
  chefe: boolean
  truque: TipoTruque | null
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
  /** texto da proposta em votação, ou qual perna está à mostra */
  proposta: number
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
const DOI = { fruta: 0.022, aviao: 0.055, refri: 0.03, prato: 0.045, veto: 0.035 }
const PASSO_JURADO = 28

export function novaLuta(regiao: number, etapa: number, hp: number, tempoExtra = 0): Luta {
  const g = REGIOES[regiao]
  const chefe = etapa >= 3
  const tempo = (chefe ? g.tempo : TEMPO_ESCARAMUCA) + tempoExtra
  const l: Luta = {
    regiao, etapa: Math.min(etapa, 3), chefe, truque: chefe ? g.chefe.truque : null,
    hp, hpMax: hp, tempo, tempoMax: tempo, correndo: true,
    alvos: [], proximoId: 1, fase: 0, relogio: 0, pose: '', poseDura: 0, atordoado: 0, fazendaParada: 0, semClicar: 0, aberta: 0, teimou: 0, furia: false, seguidos: 0, mao: [LUGAR.chefe, 130], cliques: 0,
    proposta: 0, decorrido: 0, fim: null,
  }
  truqueDe(l).comecar?.(l)
  return l
}

function novoAlvo(l: Luta, tipo: TipoAlvo, x: number, y: number, raio: number, vida: number, dado = 0): Alvo {
  const a: Alvo = { id: l.proximoId++, tipo, x, y, raio, vida, vidaMax: vida, idade: 0, dado }
  l.alvos.push(a)
  return a
}

const tirar = (l: Luta, a: Alvo): void => { l.alvos = l.alvos.filter((o) => o !== a) }
const doTipo = (l: Luta, tipo: TipoAlvo): Alvo[] => l.alvos.filter((a) => a.tipo === tipo)
const posar = (l: Luta, pose: string, dura = Infinity): void => { l.pose = pose; l.poseDura = dura }

/** A cena continua uns segundos na tela: o que era pra acertar some, senão a pessoa segue batendo. Os jurados ficam, que eles são o chefe. */
function acabar(l: Luta, fim: NonNullable<Luta['fim']>): void {
  l.fim = fim
  l.alvos = doTipo(l, 'jurado')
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

interface Truque {
  comecar?(l: Luta): void
  passo?(l: Luta, dt: number, a: Ajuda): void
  /** multiplicador do clique no corpo do chefe; 0 = não entrou */
  clique?(l: Luta, a: Ajuda): number
  /** multiplicador do ataque da fazenda */
  fazenda?(l: Luta): number
  alvo?(l: Luta, alvo: Alvo, a: Ajuda): void
}

/** Ponto fraco: quanto vale o primeiro, e até onde chega quem não erra. */
const PONTO = { primeiro: 4, teto: 8 }
/** no celular o próprio dedo tapa o que nasce perto dele */
const LONGE_DA_MAO = 20
export const valorDoPonto = (l: Luta): number => Math.min(PONTO.teto, PONTO.primeiro + l.seguidos)

function noPonto(l: Luta, p: Alvo, a: Ajuda): void {
  tirar(l, p)
  const v = a.clique * valorDoPonto(l)
  l.seguidos++
  ferir(l, v)
  a.emitir({ tipo: 'golpeEspecial', valor: v, x: p.x, y: p.y, seguidos: l.seguidos })
}

/** segundos até o primeiro ponto fraco: dá tempo de ler o que o inimigo tem a dizer */
export const APRESENTA = 2.8

/** Escaramuça: um ponto fraco aparece no corpo do inimigo, longe de onde a mão está. Acertar um atrás do outro vale cada vez mais. */
const ESCARAMUCA: Truque = {
  comecar: (l) => { l.relogio = APRESENTA },
  passo(l, dt, a) {
    const { ato } = REGIOES[l.regiao]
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
    let [x, y, longe] = [0, 0, -1]
    for (let i = 0; i < 12 && longe < LONGE_DA_MAO; i++) {
      const [px, py] = [entre(5, 43, a.r), entre(118, 149, a.r)]
      const d = Math.hypot(px - l.mao[0], py - l.mao[1])
      if (d > longe) [x, y, longe] = [px, py, d]
    }
    novoAlvo(l, 'ponto', x, y, 10, 1, 1.9 - l.regiao * 0.05)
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
/** Bateu em ferro: não machuca ninguém, e quem insiste fica com a mão formigando. `teima`: até quantos segundos a mais ele segura a guarda por causa disso. */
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

/** A frigideira sobe e desce, nas duas vezes em que a Dona Neide aparece. */
function panela(l: Luta, dt: number, a: Ajuda, baixa: string, alta: string): void {
  l.aberta = Math.max(0, l.aberta - dt)
  l.relogio -= dt
  if (l.relogio > 0) return
  l.fase = l.fase ? 0 : 1
  if (l.fase) {
    l.relogio = l.furia ? entre(1, 2, a.r) : entre(1.7, 2.3, a.r)
    l.aberta = 0
    fechar(l)
  } else {
    l.relogio = l.furia ? entre(2.2, 3.4, a.r) : entre(3.4, 4.8, a.r)
    l.aberta = GUARDA_ABERTA
  }
  posar(l, l.fase ? alta : baixa)
  a.emitir({ tipo: l.fase ? 'frigideira' : 'guardaAberta' })
}

/** Na primeira vez ela perdoa quem insiste. Na última, espera a pessoa parar. */
const naPanela = (l: Luta, teima: number, a: Ajuda): number => (l.fase === 1 ? noFerro(l, teima, a) : l.aberta > 0 ? 2 : 1)

export const DURACAO_FRUTA = 1.9
/** segundos com a fruta erguida, pra dar tempo de ver qual vem. A segunda sai logo atrás */
const ERGUE = 0.7
const ATRAS = 0.45
/** de onde ela sai, e onde a outra espera a vez */
export const MAO_DO_FEIRANTE = { alta: [6, 108], baixa: [42, 116] }
/** pagar a conta dá troco, em segundos */
export const TROCO = 3
/** onde o Kléber apoia o que sobrou do treino */
const PERNAS = [16, 31]
export const TEMPO_VOTO = 3
export const TEMPO_PRATO = 3.8
export const TEMPO_AVIAO = 3.8
export const TEMPO_REFRI = 3.2

const TRUQUES: Record<TipoTruque, Truque> = {
  // 1. Dona Neide: panela pra cima, para de clicar. Panela pra baixo, o primeiro segundo vale o dobro.
  frigideira: {
    comecar: (l) => { l.relogio = 4; posar(l, 'normal') },
    passo: (l, dt, a) => panela(l, dt, a, 'normal', 'defesa'),
    clique: (l, a) => naPanela(l, 0, a),
  },

  // 2. Seu Osvaldo: fruta voando. Acerte no ar ou leve na cara.
  tomates: {
    comecar: (l) => { l.relogio = 1.5; posar(l, 'normal') },
    passo(l, dt, a) {
      l.relogio -= dt
      if (l.relogio <= 0) {
        // idade negativa: ainda está na mão dele
        const qtd = l.furia && a.r() < 0.7 ? 2 : 1
        for (let i = 0; i < qtd; i++) novoAlvo(l, 'fruta', 0, 0, 13, 1, Math.floor(a.r() * 3)).idade = -ERGUE - i * ATRAS
        l.relogio = entre(2.3, 3.2, a.r)
        posar(l, 'ataque', ERGUE + (qtd - 1) * ATRAS + 0.3)
      }
      const [x0, y0] = MAO_DO_FEIRANTE.alta
      const naMao = doTipo(l, 'fruta').filter((f) => f.idade < 0)
      for (const f of doTipo(l, 'fruta')) {
        if (f.idade < 0) {
          ;[f.x, f.y] = f === naMao[0] ? MAO_DO_FEIRANTE.alta : MAO_DO_FEIRANTE.baixa
          continue
        }
        // o primeiro quadro no ar
        if (f.idade - dt < 0) a.emitir({ tipo: 'arremesso' })
        const t = f.idade / DURACAO_FRUTA
        f.x = x0 + (LUGAR.heroi - x0) * t
        f.y = y0 + 26 * t - 4 * 28 * t * (1 - t)
        if (t < 1) continue
        tirar(l, f)
        atordoar(l, 1.3, a)
        a.emitir({ tipo: 'splat', x: f.x, y: f.y, fruta: f.dado })
      }
    },
    alvo(l, f, a) {
      tirar(l, f)
      a.emitir({ tipo: 'estouro', x: f.x, y: f.y, fruta: f.dado })
      doer(l, DOI.fruta, a)
    },
  },

  // 3. Garçom Jair: com a conta na mesa, o tempo corre 3x mais rápido. Quem paga recebe troco.
  conta: {
    comecar: (l) => { l.relogio = 5; posar(l, 'normal') },
    passo(l, dt, a) {
      if (doTipo(l, 'conta').length) {
        l.tempo -= dt * 2
        return
      }
      l.relogio -= dt
      if (l.relogio > 0) return
      novoAlvo(l, 'conta', entre(-22, 4, a.r), entre(98, 116, a.r), 17, 3)
      l.relogio = l.furia ? entre(3.2, 4.6, a.r) : entre(5, 7, a.r)
      a.emitir({ tipo: 'contaChegou' })
    },
    alvo(l, c, a) {
      c.vida--
      if (c.vida > 0) return a.emitir({ tipo: 'plop', x: c.x, y: c.y })
      tirar(l, c)
      l.tempo = Math.min(l.tempoMax, l.tempo + TROCO)
      a.emitir({ tipo: 'contaPaga', x: c.x, y: c.y })
    },
  },

  // 4. Chef Gaston: espuma amortece tudo até ser estourada.
  espuma: {
    comecar: (l) => { l.relogio = 3; posar(l, 'normal') },
    passo(l, dt, a) {
      l.relogio -= dt
      if (l.relogio > 0) return
      const lugares = [[12, 112], [38, 116], [26, 136], [4, 134], [46, 138]]
      const qtd = l.furia ? 3 : 2
      for (let i = 0; i < qtd && doTipo(l, 'espuma').length < 5; i++) {
        const livres = lugares.filter(([x, y]) => !l.alvos.some((o) => Math.hypot(o.x - x, o.y - y) < 8))
        if (!livres.length) break
        const [x, y] = livres[Math.floor(a.r() * livres.length)]
        novoAlvo(l, 'espuma', x, y, 14, 2, Math.floor(a.r() * 2))
      }
      l.relogio = entre(4.4, 5.6, a.r)
      a.emitir({ tipo: 'espumou' })
    },
    clique: (l) => Math.max(0.15, 1 - 0.3 * doTipo(l, 'espuma').length),
    fazenda: (l) => Math.max(0.4, 1 - 0.14 * doTipo(l, 'espuma').length),
    alvo(l, e, a) {
      e.vida--
      a.emitir({ tipo: 'plop', x: e.x, y: e.y })
      if (e.vida <= 0) tirar(l, e)
    },
  },

  // 5. Kléber Fit: o contrário da Dona Neide. Barra no alto, peito aberto. Barra embaixo é ferro, e sobram as pernas, que ele nunca treina.
  halter: {
    comecar: (l) => { l.relogio = 2.6; l.fase = 1; posar(l, 'alto') },
    passo(l, dt, a) {
      l.relogio -= dt
      if (l.relogio <= 0) {
        l.fase = l.fase ? 0 : 1
        l.relogio = l.furia ? (l.fase ? 1.7 : entre(1.8, 2.8, a.r)) : l.fase ? 2.4 : entre(2.8, 3.8, a.r)
        l.alvos = []
        if (!l.fase) fechar(l)
        posar(l, l.fase ? 'alto' : 'baixo')
        a.emitir({ tipo: l.fase ? 'barraAlta' : 'barraBaixa' })
      }
      const [p] = doTipo(l, 'ponto')
      if (p && p.idade >= p.dado) {
        tirar(l, p)
        l.seguidos = 0
      }
      if (l.fase || p || l.relogio < 1.3) return
      // uma perna, depois a outra
      l.proposta = 1 - l.proposta
      novoAlvo(l, 'ponto', PERNAS[l.proposta], 149, 10, 1, 1.5).idade = -0.4
    },
    clique: (l, a) => (l.fase ? 3 : noFerro(l, 12, a)),
    alvo: noPonto,
  },

  // 6. Jurados: só vale o da luz acesa.
  jurados: {
    comecar(l) {
      for (let i = 0; i < 3; i++) novoAlvo(l, 'jurado', LUGAR.chefe - 4 + (i - 1) * PASSO_JURADO, 130, 15, 1, i)
      l.fase = 1
      l.relogio = 2.6
    },
    passo(l, dt, a) {
      l.relogio -= dt
      if (l.relogio > 0) return
      l.fase = (l.fase + 1 + Math.floor(a.r() * 2)) % 3
      l.relogio = l.furia ? 1.8 : 2.5
      l.semClicar = -0.5 // respiro: o dedo que já estava descendo quando a luz mudou não tem culpa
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

  // 7. Rei do Agro: avião pulverizador. Se passar, a fazenda para e ela tosse junto.
  aviao: {
    comecar: (l) => { l.relogio = 4; posar(l, 'normal') },
    passo(l, dt, a) {
      const voando = doTipo(l, 'aviao')
      for (const v of voando) {
        const t = v.idade / v.dado
        v.x = 86 - 172 * t
        v.y = 86 + 4 * Math.sin(v.idade * 4)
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
      novoAlvo(l, 'aviao', 86, 86, 21, 4, l.furia ? 3 : TEMPO_AVIAO)
      l.relogio = l.furia ? entre(3.4, 4.8, a.r) : entre(5, 7, a.r)
      a.emitir({ tipo: 'aviaoVem' })
    },
    alvo(l, v, a) {
      v.vida--
      if (v.vida > 0) return a.emitir({ tipo: 'aviaoHit', x: v.x, y: v.y })
      tirar(l, v)
      a.emitir({ tipo: 'aviaoCaiu', x: v.x, y: v.y })
      doer(l, DOI.aviao, a)
    },
  },

  // 8. Deputado Alcatra: imunidade parlamentar. Carimbe na ordem.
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
      const lugares = [[-22, 96], [10, 88], [42, 96], [-6, 122]].slice(0, qtd)
      for (let i = lugares.length - 1; i > 0; i--) {
        const k = Math.floor(a.r() * (i + 1))
        ;[lugares[i], lugares[k]] = [lugares[k], lugares[i]]
      }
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
      if (papeis.every((p) => p.vida <= 0)) {
        l.alvos = l.alvos.filter((o) => o.tipo !== 'formulario')
        l.fase = 1
        l.relogio = 8
        a.emitir({ tipo: 'imunidadeCaiu' })
      }
    },
  },

  // 9. Tio Combo: pão (clique), salada (fazenda), carne (tudo).
  camadas: {
    comecar: (l) => { l.relogio = 4; posar(l, '0') },
    passo(l, dt, a) {
      const p = l.hp / l.hpMax
      const camada = p > 2 / 3 ? 0 : p > 1 / 3 ? 1 : 2
      if (camada > l.fase) {
        l.fase = camada
        l.relogio = 2.5
        posar(l, String(camada))
        l.alvos = []
        a.emitir({ tipo: 'camada' })
      }
      if (l.fase !== 1) return
      for (const g of doTipo(l, 'refri')) {
        if (g.idade < TEMPO_REFRI) continue
        tirar(l, g)
        curar(l, Math.min(0.07, 2 / 3 - p), a)
        a.emitir({ tipo: 'refrescou', x: g.x, y: g.y })
      }
      if (doTipo(l, 'refri').length) return
      l.relogio -= dt
      if (l.relogio > 0) return
      novoAlvo(l, 'refri', entre(-10, 0, a.r), entre(104, 122, a.r), 17, 5)
      l.relogio = entre(2.2, 3.2, a.r)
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
      a.emitir({ tipo: 'plop', x: g.x, y: g.y })
      if (g.vida > 0) return
      // na salada o dedo não bate nele, mas derrubar a bebida bate: ninguém fica assistindo a fazenda trabalhar
      tirar(l, g)
      doer(l, DOI.refri, a)
    },
  },

  // 10. La Nonna: limpe o prato ou ela se orgulha e se cura.
  mangia: {
    comecar: (l) => { l.relogio = 5; posar(l, 'normal') },
    passo(l, dt, a) {
      for (const p of doTipo(l, 'prato')) {
        if (p.idade < TEMPO_PRATO) return
        tirar(l, p)
        posar(l, 'normal')
        curar(l, 0.08, a)
        atordoar(l, 1.2, a)
        a.emitir({ tipo: 'mangia', x: p.x, y: p.y })
      }
      l.relogio -= dt
      if (l.relogio > 0) return
      novoAlvo(l, 'prato', -8, 116, 20, 10)
      posar(l, 'servindo')
      l.relogio = l.furia ? entre(3.6, 4.8, a.r) : entre(5, 6.5, a.r)
      a.emitir({ tipo: 'votacao' })
    },
    alvo(l, p, a) {
      p.vida--
      if (p.vida > 0) return a.emitir({ tipo: 'garfada', x: p.x, y: p.y })
      tirar(l, p)
      posar(l, 'normal')
      a.emitir({ tipo: 'pratoLimpo', x: p.x, y: p.y })
      doer(l, DOI.prato, a)
    },
  },

  // 11. Madame Fouet: vete as propostas ruins, deixe passar as boas.
  votos: {
    comecar: (l) => { l.relogio = 4; posar(l, 'normal') },
    passo(l, dt, a) {
      const [v] = doTipo(l, 'veto')
      if (v) {
        if (v.idade < TEMPO_VOTO) return
        tirar(l, v)
        posar(l, 'martelo', 0.6)
        if (PROPOSTAS[l.proposta].boa) {
          l.tempo = Math.min(l.tempoMax, l.tempo + 4)
          a.emitir({ tipo: 'aprovado' })
        } else {
          l.tempo -= 5
          a.emitir({ tipo: 'sancao' })
        }
        return
      }
      l.relogio -= dt
      if (l.relogio > 0) return
      const antes = l.proposta
      while (l.proposta === antes) l.proposta = Math.floor(a.r() * PROPOSTAS.length)
      novoAlvo(l, 'veto', -12, 108, 21, 1)
      l.relogio = l.furia ? entre(1.8, 3, a.r) : entre(3, 4.5, a.r)
      a.emitir({ tipo: 'votacao' })
    },
    alvo(l, v, a) {
      tirar(l, v)
      if (PROPOSTAS[l.proposta].boa) return a.emitir({ tipo: 'vetouBom', x: v.x, y: v.y })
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
  for (const o of l.alvos) o.idade += dt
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

/** Um clique na batalha. Devolve true se valeu como golpe ou acertou um alvo. */
export function cliqueLuta(l: Luta, x: number, y: number, a: Ajuda, alvo = alvoEm(l, x, y)): boolean {
  if (l.fim) return false
  l.cliques++
  l.mao = [x, y]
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
