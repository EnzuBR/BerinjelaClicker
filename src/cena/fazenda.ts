// A fazenda: a protagonista no meio e tudo que foi comprado em volta, trabalhando.
import type { Visitante } from '../dados/acontecimentos'
import { CONSTRUCOES, indiceDa, quantas } from '../dados/construcoes'
import { ehNatal, FATIAS } from '../dados/datas'
import { FIGURANTES, nomeNaProsa, placaMudou, visitante } from '../dados/historia'
import { falar } from '../dados/legumes'
import { pedeAPlaca } from '../dados/missoes'
import { comTinta, desenhoDa, type Obra } from '../dados/reformas'
import { atoDaRegiao, type Fala, type Rosto } from '../dados/regioes'
import { ehSegunda } from '../dados/segunda'
import { caminho, naFrente, type Bicho, type Caso, type Praga } from '../jogo/casos'
import { temBonus, temGene, temRaposa } from '../jogo/economia'
import { viu, type Estado } from '../jogo/estado'
import type { Dourada, Jogo, Visita } from '../jogo/motor'
import { NIVEL, type Dificuldade } from '../jogo/palpite'
import { chapado, desenhar, marca, novaTela, noChao, noMeio, quadroSolto, QUADROS, quandoPintar, rampaDoPoder, type Pincel, type Tela } from './atlas'
import { balao } from './balao'
import { Fogos } from './fogos'
import { heroi, LADO, MEIO, PE, skinAtual } from './heroi'
import { tecla } from './tecla'
import { letreiro } from './texto'
import { BAYER, type Visao } from './visao'

const CHAO = 156

/** Número repetível entre 0 e 1 a partir de um índice: dá posição fixa pra cada enfeite. */
const acaso = (n: number): number => {
  const s = Math.sin(n * 127.1 + 11.7) * 43758.5453
  return s - Math.floor(s)
}

/** o que ela acha de ser cutucada na capa, conforme a insistência, e por quantos segundos a cara fica */
const CARETAS: Rosto[] = ['assustada', 'contente', 'contente', 'neutra', 'brava', 'brava', 'malvada']
const CARETA_DURA = 1.6
/** quem aparece na horta: segundos até parar no lugar, até quando fica falando, e quanto leva pra sair */
const CHEGOU = 1.2
const FALOU = 5
const SAIU = 1
/** o gafanhoto: quanto chão ele cobre num pulo, e até que altura */
const PULO = 46
const SALTO = 22
/** as cores do veredito na aba Batalha (banca.css) */
const COR_DO_NIVEL: Record<Dificuldade, string> = { moleza: '#7fe89a', parelho: '#ffe14d', apertado: '#ffc64d', dificil: '#ff9f5a', suicidio: '#ff8d9a' }
/** altura do pé dentro do quadro, pela altura do quadro: capanga ou visita, jurado e chefe */
const PE_NO_QUADRO: Record<number, number> = { 42: 39, 44: 43, 60: 57 }
const peDe = (sprite: string): number => PE_NO_QUADRO[QUADROS[sprite][7]]
/** De quem está com o pé em `y`, onde o balão encosta: logo acima da cabeça. */
const boca = (sprite: string, y: number): number => y - peDe(sprite) + QUADROS[sprite][5] - 3
/** até onde vai o céu */
const HORIZONTE = 88
/** quanto tempo o figurante fica com o balão, e de quanto em quanto tempo ele tem assunto */
const PAPO = { dura: 2.6, espera: 7 }

/** o que ela tem do lado: o melhor lanche que já levou pro turno */
const LANCHE = [['turno_1', 'i_marmita'], ['turno_2', 'i_garrafa'], ['turno_3', 'i_lanterna'], ['turno_4', 'i_radinho']]

/** as lâmpadas do pisca-pisca, acesas e apagadas, e onde elas ficam no telhado do celeiro (do meio da base) */
const ACESAS = ['#ff5a6e', '#ffe36b', '#7ee06a', '#6fc3ff']
const APAGADAS = ['#7c2a44', '#8a6c2c', '#38703e', '#34588a']
const TELHADO = [[-19, -26], [-16, -32], [-13, -37], [-7, -41], [0, -44], [7, -41], [13, -37], [16, -32], [19, -26]]
/** de um mourão da cerca ao outro */
const VAO = 14
/** as linhas em que as Kombis passam: lá atrás e no meio da horta */
const ESTRADA = 121
const CORREDOR = 152
/** pixels por segundo, e o tanto que elas ficam fora da tela entre uma volta e outra */
const KOMBI = { anda: 24, some: 150 }
/** em cima de quem está plantado; dali pra frente, o que passa voando ou carregando alguma coisa */
const NA_FRENTE = 181
const PRAGA_NA_FRENTE = 990
/** quanto as abelhas levam pra trazer a dourada que ia se perder */
const CARGA = 0.9
/** e de quanto em quanto tempo se conta o que o Espantalho deu: com muitos deles é um atrás do outro */
const PRESENTES = 4

export type Toque = 'heroi' | 'placa' | 'raposa' | 'dourada' | 'visita' | 'caso' | 'panetone' | 'colmeia' | { pingo: number } | { bicho: number }

/** A conversa que acontece na horta: as falas até a de agora, e quantas letras dela já saíram. */
export interface Prosa {
  quem: Visitante
  falas: Fala[]
  letras: number
}

export class Fazenda {
  readonly fogos = new Fogos()
  private batida = 9
  private batidas = 0
  /** quantas vezes seguidas mexeram com ela na capa */
  private cocegas = 0
  private semClicar = 0
  private piscar = 2
  private fala = ''
  private falaResta = 0
  /** o que ela só diz quando todo mundo terminar, e por quantos segundos */
  private depois: [string, number] | null = null
  private proximoFruto = 0
  private raposaAcordada = 0
  private halo: Tela | null = null
  private nuvens = new Map<string, Tela>()
  /** onde a dourada da vez aparece nesta tela */
  private vaga: { de: Dourada; x: number; y: number } | null = null
  /** último toque nos cantos que abrem alguma coisa */
  private toques = { visita: -9, caso: -9, placa: -9, colmeia: -9 }
  /** quem apareceu, do jeito que se vê: chegando, parado ou já de saída, depois que o jogo dispensou */
  private ator: { sprite: string; entrou: number; saiu: number } | null = null
  /** este não saiu andando */
  private fumaca: Caso | null = null
  private prosa: Prosa | null = null
  /** última mordida no panetone */
  private mordida = -9
  /** qual dos três amigos está na turma agora, e onde ele está pisando */
  private amigo: { quem: number; x: number; y: number } | null = null
  private papo = { resta: 0, espera: 0, vez: 0, fala: '' }
  /** a dourada que as abelhas estão trazendo: de onde ela saiu, e há quanto tempo */
  private carga: { x: number; y: number; desde: number } | null = null
  /** há quantos segundos as Mãozinhas clicaram, e quantas são */
  private maos = { desde: 9, quantas: 1 }
  /** há quanto tempo o Espantalho deu alguma coisa */
  private deu = PRESENTES
  /** quando a primeira Kombi começou a volta pelo meio da horta */
  private partida = 0

  constructor() {
    quandoPintar(() => this.nuvens.clear())
  }

  /** A protagonista levou um clique. `aToa`: foi na capa, e não colheu nada. */
  cutucar(aToa = false): void {
    this.cocegas = aToa ? this.cocegas + 1 : 0
    this.batida = 0
    this.batidas++
    this.semClicar = 0
  }
  /** Sem tempo marcado, a fala fica o que leva pra ler. */
  dizer(s: string, segundos = Math.max(2.8, 1 + s.length * 0.055)): void {
    this.fala = s
    this.falaResta = segundos
  }
  /** Isto a pessoa precisa ler, e não é urgente: espera a vez. */
  dizerDepois(s: string, segundos: number): void {
    this.depois = [s, segundos]
  }
  /** Vem manchete aí, e ela toma o lugar do balão. Quem estava no fim da frase nem volta a ela. */
  calar(): void {
    if (this.falaResta < 1.5) this.falaResta = 0
  }
  acordarRaposa(segundos: number): void {
    this.raposaAcordada = segundos
  }
  /** Uma voz por vez: a Beri não puxa assunto enquanto a visita diz a que veio. */
  falando({ visita, caso }: Jogo): boolean {
    return this.falaResta > 0 || this.papo.resta > 0 || (visita !== null && visita.idade < FALOU) || (caso !== null && !caso.aberto && caso.idade < FALOU)
  }
  /** Quem acabou de chegar espera quem já estava falando, e a manchete. Enquanto isso o tempo de ler o balão não corre. */
  private espera(q: Visita | Caso, { part, dt }: Visao): boolean {
    if (this.falaResta <= 0 && this.papo.resta <= 0 && !part.gritando) return false
    if (q.idade - dt > CHEGOU) q.idade -= dt
    return true
  }
  /** O negócio não era nada daquilo, e quem vendeu não está mais aqui. */
  sumir(caso: Caso): void {
    this.fumaca = caso
    this.ator = null
  }
  /** Começou uma briga: quem estava na horta não fica pra se despedir, nem termina a frase. */
  esvaziar(): void {
    this.ator = this.carga = null
    this.falaResta = this.papo.resta = 0
  }
  /** Ela não se perdeu: vai pra Colmeia no colo das abelhas. */
  guardar(): void {
    if (this.vaga) this.carga = { x: this.vaga.x, y: this.vaga.y, desde: 0 }
  }
  clicaram(maos: number): void {
    this.maos = { desde: 0, quantas: maos }
  }
  /** O Espantalho deu mais uma. Devolve se dá tempo de ler o que foi. */
  ganhar(): boolean {
    if (this.deu < PRESENTES) return false
    this.deu = 0
    return true
  }
  /** Tocaram nela antes de ela terminar de falar: o toque só apressa a fala, e aí aparece a plaquinha. Devolve se foi esse o caso. */
  apressar(q: Visita): boolean {
    if (q.idade >= FALOU) return false
    q.idade = FALOU
    return true
  }
  /** segundos desde o último clique */
  get parada(): number {
    return this.semClicar
  }

  // ---------------------------------------------------------------- onde fica cada coisa
  lugar(id: string, hw: number): [number, number] {
    // o que é da segunda horta e quem vem de fora fica do lado dela, sem encostar e sem ir parar longe
    const perto = (fx: number, de: number, ate: number): number => Math.max(de, Math.min(ate, fx * hw)) / hw
    const f: Record<string, [number, number]> = {
      predio: [-0.82, 114], ministerio: [-0.42, 114], tv: [0.02, 114], celeiro: [0.68, 114], boteco: [-0.68, 131], robo: [0.82, 147], barraca: [-0.77, 163], estufa: [0.66, 171],
      espantalho: [-perto(0.5, 34, 80), 149], composteira: [-perto(0.42, 34, 54), 176], colmeia: [perto(0.48, 40, 80), 149], maozinha: [perto(0.36, 36, 46), 163],
      planeta: [0.42, 0], raposa: [0.3, 178], panetone: [-0.2, 179],
      // quem vem de fora para na beira do palco, onde nada passa na frente: um de cada lado dela
      visita: [-perto(0.46, 44, 60), 177], caso: [perto(0.64, 46, 72), 177],
    }
    const [fx, y] = f[id]
    return [Math.round(fx * hw), y]
  }

  /** Em pé, o cartão da missão tapa o telhado: o celeiro chega mais perto. */
  private celeiro({ hw, topo, livre }: Visao): [number, number] {
    const [x, y] = this.lugar('celeiro', hw)
    return [x, livre > topo ? y + 8 : y]
  }

  /**
   * O jogo sorteia o lugar da dourada sem saber o tamanho da tela. Aqui ela é encaixada no que sobra
   * livre: abaixo do placar e, na tela grande, à direita dos bônus acesos.
   */
  private ondeDourada(d: Dourada, v: Visao): { x: number; y: number } {
    if (this.vaga?.de === d) return this.vaga
    const estreita = v.livre > v.topo
    const teto = estreita ? v.livre + 10 : v.topo + 42
    // com visita na porta ela fica do outro lado, pra ninguém abrir a briga querendo pegar o prêmio
    const esquerda = v.jogo.visita ? 0.35 : v.jogo.e.bonus.length && !estreita ? -0.42 : -0.8
    this.vaga = {
      de: d,
      x: (esquerda + ((d.x + 0.8) / 1.6) * (0.8 - esquerda)) * v.hw,
      y: teto + ((d.y - 52) / 52) * Math.min(52, 138 - teto),
    }
    return this.vaga
  }

  /** De onde saiu a que a pessoa acabou de pegar: do céu ou da Colmeia. */
  ondeAbriu(mel: boolean, hw: number): [number, number] {
    if (!mel && this.vaga) return [this.vaga.x, this.vaga.y]
    const [x, y] = this.lugar('colmeia', hw)
    return [x, y - 38]
  }

  /** O dedo caiu em cima dela mesmo? */
  nela(x: number, y: number): boolean {
    return Math.abs(x) < 17 && y > CHAO - 46 && y < CHAO + 5
  }

  /** O que tem debaixo do dedo, do que está na frente pro que está no fundo. */
  tocar(x: number, y: number, v: Visao): Toque {
    const { jogo, hw } = v
    const pingo = jogo.pingos.find((p) => Math.hypot(p.x * hw - x, p.y - y) < 15)
    if (pingo) return { pingo: pingo.id }
    const { praga } = jogo
    if (praga) {
      // quem corre atrás de bicho não quer saber de briga nem de placa: errou, colheu
      this.toques = { visita: v.t, caso: v.t, placa: v.t, colmeia: v.t }
      const perto = praga.bichos.filter((b) => caminho(praga, b) > 0).map((b) => {
        const o = this.ondeBicho(praga, b, v)
        return [Math.hypot(o.x - x, o.y - y), b.id]
      }).sort((a, b) => a[0] - b[0])[0]
      return perto?.[0] < 18 ? { bicho: perto[1] } : 'heroi'
    }
    const d = jogo.dourada
    if (d) {
      const o = this.ondeDourada(d, v)
      if (Math.hypot(o.x - x, o.y - y) < 20) {
        this.toques = { visita: v.t, caso: v.t, placa: v.t, colmeia: v.t }
        return 'dourada'
      }
    }
    const [vx, vy] = this.lugar('visita', hw)
    if (Math.abs(x - vx) < 23 && y > vy - 64 && this.deProposito('visita', v.t) && jogo.visita && jogo.visita.idade > CHEGOU) return 'visita'
    const { caso } = jogo
    const [kx, ky] = caso ? this.ondeCaso(caso.sprite, hw) : this.lugar('caso', hw)
    if (Math.abs(x - kx) < 22 && y > ky - 13 - (caso ? peDe(caso.sprite) : 39) && this.deProposito('caso', v.t) && caso && !caso.aberto && caso.idade > CHEGOU) return 'caso'
    const [px, py] = this.lugar('panetone', hw)
    if (jogo.panetone !== null && Math.abs(x - px) < 12 && y > py - 20) {
      // quem está martelando ali não engole tudo de uma vez, e no papel vazio continua colhendo
      if (v.t - this.mordida < (jogo.panetone < FATIAS ? 0.6 : 4)) return 'heroi'
      this.mordida = v.t
      return 'panetone'
    }
    const [rx, ry] = this.lugar('raposa', hw)
    if (temRaposa(jogo.e) && Math.abs(x - rx) < 14 && y > ry - 17) return 'raposa'
    const [mx, my] = this.lugar('colmeia', hw)
    if (jogo.e.mel && Math.abs(x) > 17 && Math.abs(x - mx) < 20 && y > Math.max(v.cartao, my - 48) && y < my + 3 && this.deProposito('colmeia', v.t)) return 'colmeia'
    const { amigo, papo } = this
    if (amigo && Math.abs(x - amigo.x) < 11 && y > amigo.y - 32 && y < amigo.y + 3) {
      // ele responde, e o toque continua valendo a colheita
      const falas = FIGURANTES[amigo.quem]
      if (papo.espera <= 0 && !this.falando(jogo)) this.papo = { resta: PAPO.dura, espera: PAPO.espera, vez: papo.vez + 1, fala: falas[papo.vez % falas.length] }
      return 'heroi'
    }
    const [cx, cy] = this.celeiro(v)
    // no celular o cartão da missão cobre o celeiro: aí é no aviso que se toca
    const pe = this.placaChama(jogo) ? Math.max(cy + 3, v.cartao + 20) : cy + 3
    if (Math.abs(x - cx) < 21 && y > cy - 44 && y < pe && Math.abs(x) > 17 && this.deProposito('placa', v.t)) return 'placa'
    return 'heroi'
  }

  /** Quem já martelava naquele canto continua colhendo: só vale o toque que foi até lá querendo. */
  private deProposito(canto: keyof Fazenda['toques'], t: number): boolean {
    const vale = t - this.toques[canto] >= 0.5
    this.toques[canto] = t
    return vale
  }

  /** A placa mudou e a pessoa ainda não releu, ou é a missão que manda ler. Com alguém esperando resposta, ela espera também. */
  private placaChama({ e, caso, noTitulo }: Jogo): boolean {
    return !noTitulo && !caso && (pedeAPlaca(e) || placaMudou(e))
  }

  /** Cada praga vai do seu jeito: a formiga pelo chão, o gafanhoto aos pulos, o boato pelo ar. x e y são do meio do quadro. */
  ondeBicho(p: Praga, b: Bicho, { hw, t, calmo }: Visao): { nome: string; x: number; y: number; chao: number } {
    const chao = 161 + Math.round(b.faixa * 16)
    let anda = caminho(p, b) * (2 * hw + 36)
    let y = chao - 9
    let pose = calmo ? 0 : Math.floor(t * 7 + b.id) % 2
    if (p.ato === 2) {
      const pulos = anda / PULO + b.faixa
      // toma fôlego, e aí vai
      const voo = Math.max(0, (pulos % 1) - 0.3) / 0.7
      anda = (Math.floor(pulos) + voo - b.faixa) * PULO
      y -= 2 + Math.sin(Math.PI * voo) * SALTO
      pose = voo > 0 ? 1 : 0
    } else if (p.ato === 3) {
      y = 100 + b.faixa * 34
      if (!calmo) {
        anda += Math.sin(t * 1.3 + b.id * 2) * 7
        y += Math.sin(t * 2.1 + b.id) * 6
        pose = Math.floor(t * 2.5 + b.id) % 2
      }
    }
    return { nome: `praga_${p.ato - 1}_${pose}`, x: Math.round(p.lado * (anda - hw - 18)), y: Math.round(y), chao }
  }

  // ---------------------------------------------------------------- desenho
  /** `semDouradas`: quem chama desenha a dourada depois, por cima do filtro da skin. */
  pintar(v: Visao, semDouradas = false, prosa: Prosa | null = null): void {
    const { g, hw, t, dt, jogo, part } = v
    const e = jogo.e
    const ato = atoDaRegiao(e.regioes)
    const tem = (id: string): number => quantas(e, id)
    this.batida += dt
    this.semClicar += dt
    if (!part.gritando) this.falaResta -= dt
    this.raposaAcordada -= dt
    this.papo.resta -= dt
    this.papo.espera -= dt
    this.maos.desde += dt
    this.deu += dt
    this.prosa = prosa
    if (prosa) this.semClicar = this.falaResta = 0
    if (this.depois && !prosa && !part.gritando && !this.falando(jogo)) {
      this.dizer(...this.depois)
      this.depois = null
    }
    this.entrarEmCena(v)
    const natal = ehNatal(v.hoje)
    const { panetone } = jogo

    this.fogos.passar(v)
    this.fogos.desenhar(g)
    this.ceu(v, ato, tem)
    if (natal) this.varal(v, ato)

    // fundo pra frente, por ordem de profundidade
    const fila: [number, () => void][] = []
    const por = (y: number, f: () => void): void => { fila.push([y, f]) }
    for (const id of ['predio', 'ministerio', 'tv', 'boteco', 'robo', 'barraca', 'estufa', 'espantalho', 'composteira', 'colmeia']) {
      if (!tem(id)) continue
      const sprite = comTinta(`c_${id}`, e.tinta)
      const [x, y] = this.lugar(id, hw)
      const pulo = v.calmo ? 0 : id === 'robo' ? Math.floor(t * 3) % 2 : id === 'espantalho' && this.deu < 0.25 ? 2 : 0
      por(y, () => {
        sombra(g, x, y, id === 'espantalho' ? 14 : QUADROS[sprite][2] - 4)
        noChao(g, sprite, x, y - pulo)
        if (id === 'tv' && Math.floor(t * 5) % 7 === 0) { g.fillStyle = 'rgba(255,255,255,.28)'; g.fillRect(x - 11, y - 28, 22, 13) }
        if (id === 'predio' && !v.calmo) { g.fillStyle = '#ffe36b'; const k = Math.floor(t * 0.7); g.fillRect(x - 6 + (k % 3) * 5, y - 14 - (Math.floor(k * 1.7) % 6) * 5, 2, 2) }
        if (id === 'composteira' && !v.calmo && Math.random() < dt * 0.7) part.soltar('p_fumaca', x + Math.random() * 6, y - 28, 1, 'sobe', { vx: 0, vy: -10, total: 0.9 })
        if (id === 'colmeia') this.abelhas(v, x, y - 20, Math.min(5, 1 + tem(id)))
      })
    }
    if (tem('maozinha')) por(this.lugar('maozinha', hw)[1], () => this.maozinha(v))
    const [cx, cy] = this.celeiro(v)
    por(this.lugar('celeiro', hw)[1], () => {
      sombra(g, cx, cy, 40)
      noChao(g, comTinta(`celeiro_${ato}`, e.tinta), cx, cy)
      if (natal) TELHADO.forEach(([dx, dy], i) => this.lampada(v, ato, i, cx + dx, cy + dy))
    })

    // pés de berinjela na terra: a horta enche conforme o império cresce
    const total = e.construcoes.reduce((a, b) => a + b, 0)
    // nascem de três em três pra cima: um pé sozinho parece prêmio pra colher
    const pes = total ? Math.min(Math.round(hw / 5), Math.max(3, Math.floor(Math.sqrt(total) * 1.3))) : 0
    for (let i = 0; i < pes; i++) {
      const x = Math.round((acaso(i) * 2 - 1) * (hw - 6))
      const y = 124 + Math.floor(acaso(i + 50) * 5) * 6
      // na frente da porta do celeiro ninguém planta, senão some a placa
      if (Math.abs(x - cx) < 26 && y < cy + 14) continue
      por(y, () => noChao(g, `pe_${i % 3}`, x + (!v.calmo && Math.sin(t * 1.3 + i) > 0.92 ? 1 : 0), y))
    }
    this.gente(v, tem('fazendeiro'), por)
    this.frota(v, por)

    const [rx, ry] = this.lugar('raposa', hw)
    const [px, py] = this.lugar('panetone', hw)
    const lanche = temRaposa(e) ? LANCHE.findLast(([id]) => e.melhorias.includes(id))?.[1] : undefined
    const mudinhas = tem('mudinha')
    const mudinha = desenhoDa(CONSTRUCOES[indiceDa('mudinha')], e)
    const vasos = Math.min(Math.floor(hw / 10), Math.max(Math.min(3, mudinhas), mudinhas ? 1 + Math.floor(mudinhas / 7) : 0))
    const ocupado: [number, number][] = []
    if (lanche) ocupado.push([rx + 22, 14])
    if (panetone !== null) ocupado.push([px, 15])
    if (tem('composteira')) ocupado.push([this.lugar('composteira', hw)[0], 22])
    for (let i = 0; i < vasos; i++) {
      const lado = i % 2 ? 1 : -1
      const x = lado * (18 + Math.floor(i / 2) * 15) + (lado > 0 ? 24 : 0)
      if (Math.abs(x) > hw + 6 || ocupado.some(([meio, vao]) => Math.abs(x - meio) < vao)) continue
      const y = 178 + (i % 3 === 2 ? 1 : 0)
      por(y, () => noChao(g, mudinha, x, y - (!v.calmo && Math.floor(t * 1.6 + i * 0.37) % 9 === 0 ? 1 : 0)))
    }
    if (lanche) por(ry, () => noChao(g, lanche, rx + 22, ry))
    if (panetone !== null) {
      por(py, () => noChao(g, `panetone_${panetone}`, px, py))
      if (panetone < FATIAS && !v.calmo && Math.random() < dt * 0.9) part.soltar('p_brilho', px + (Math.random() - 0.5) * 22, py - 6 - Math.random() * 14, 1, 'sobe', { total: 0.6 })
    }
    if (temRaposa(e)) por(ry + 1, () => {
      const pose = this.raposaAcordada > 0 ? 'raposa_acorda' : 'raposa_dorme'
      noChao(g, pose, rx, ry)
      if (natal) desenhar(g, 'i_gorro', rx - QUADROS[pose][6] / 2 + 2, ry - QUADROS[pose][7] - (this.raposaAcordada > 0 ? 5 : 0))
      if (this.raposaAcordada <= 0 && !v.calmo) {
        const k = (t * 0.4) % 1
        if (k < 0.7) noMeio(g, 'p_z', rx + 12 + k * 6, ry - 18 - k * 14)
      }
    })
    por(CHAO, () => this.protagonista(v, ato))
    const { visita, praga, caso } = jogo
    if (visita) por(NA_FRENTE, () => this.quemVeio(v, visita))
    if (this.ator) por(NA_FRENTE, () => this.quemApareceu(v))
    if (praga) this.praga(v, praga, por)

    fila.sort((a, b) => a[0] - b[0])
    for (const [, f] of fila) f()

    this.frutos(v, tem)
    part.desenhar(g)
    if (!semDouradas) this.douradas(v)
    // quem acabou de chegar precisa saber onde clicar; no terceiro clique já entendeu
    if (e.contadores.cliques < 3 && !jogo.noTitulo) {
      const bate = (v.calmo ? 0 : Math.floor(t * 3) % 2) * 2
      if (v.tecla) tecla(g, 'ESPAÇO', 0, CHAO + 12 + bate)
      else noMeio(g, 'i_clique', 13, CHAO - 12 + bate)
    }
    part.baloes = []
    if (prosa) this.conversa(v, prosa)
    else {
      // com bicho solto ninguém toca na plaquinha dele
      if (visita && !praga) this.convite(v, visita)
      if (caso) this.chamada(v, caso)
      if (this.placaChama(jogo)) this.avisoDaPlaca(v)
    }
    // uma voz por vez, e a manchete fala mais alto que todo mundo
    if (!part.gritando) {
      if (this.falaResta > 0) part.baloes.push(balao(g, this.fala, 0, CHAO - 45, hw, v.livre))
      else if (this.papo.resta > 0 && this.amigo) part.baloes.push(balao(g, falar(this.papo.fala, e.ciclo), this.amigo.x, this.amigo.y - 32, hw, v.livre, 84))
    }
    part.palavras(g)
  }

  /** Uma lâmpada do pisca-pisca. No terceiro ato todas são da cor de quem manda. */
  private lampada({ g, t, calmo }: Visao, ato: number, i: number, x: number, y: number): void {
    const apagada = !calmo && (i + Math.floor(t * 2)) % 3 === 0
    if (ato === 3) g.fillStyle = `rgb(${rampaDoPoder()[apagada ? 0 : 3]})`
    else g.fillStyle = (apagada ? APAGADAS : ACESAS)[i % 4]
    g.fillRect(x, y, 2, 2)
  }

  /** O fio vai de mourão em mourão, com a barriga de sempre. */
  private varal(v: Visao, ato: number): void {
    const { g, hw } = v
    const fio = (k: number): number => 99 + Math.round(4 * (1 - ((k - VAO / 2) / (VAO / 2)) ** 2))
    g.fillStyle = '#2f2740'
    const de = Math.floor(-hw / VAO) - 1
    for (let x = de * VAO; x < hw; x++) g.fillRect(x, fio((((x - 9) % VAO) + VAO) % VAO), 1, 1)
    for (let m = de; m * VAO < hw; m++) for (let j = 0; j < 3; j++) this.lampada(v, ato, (m - de) * 3 + j, m * VAO + 12 + j * 4, fio(3 + j * 4) + 1)
  }

  private quadroDaVisita(e: Estado, q: Visita): string {
    return `inimigo_${visitante(q.regiao, q.etapa, temGene(e, 'pular_novela')).id}`
  }

  /** O próximo inimigo entra pela esquerda e para do lado dela. */
  private quemVeio(v: Visao, q: Visita): void {
    const { g, hw, t } = v
    const [x0, y] = this.lugar('visita', hw)
    const k = v.calmo ? 1 : Math.min(1, q.idade / CHEGOU)
    const x = Math.round(x0 - (1 - k) * (hw + x0 + 24))
    const pulo = v.calmo ? 0 : k < 1 ? (Math.floor(q.idade * 9) % 2) * 2 : Math.floor(t * 2) % 2
    sombra(g, x, y + 1, 28)
    const nome = this.quadroDaVisita(v.jogo.e, q)
    desenhar(g, nome, x - QUADROS[nome][6] / 2, y - peDe(nome) - pulo, true)
  }

  /** Primeiro ele diz a que veio. Depois fica a plaquinha, até a pessoa topar. */
  private convite(v: Visao, q: Visita): void {
    if (q.idade < CHEGOU) return
    const { g, hw, t, jogo, part } = v
    const e = jogo.e
    const [x, y] = this.lugar('visita', hw)
    const topo = boca(this.quadroDaVisita(e, q), y)
    if (q.idade < FALOU) {
      if (!this.espera(q, v)) part.baloes.push(balao(g, falar(visitante(q.regiao, q.etapa).fala, e.ciclo), x, topo, hw, v.livre, hw < 100 ? 84 : 104))
      return
    }
    const { nivel } = jogo.veredito()
    const texto = letreiro(q.etapa >= 3 ? 'CHEFE' : 'LUTAR', { cor: '#ffffff', contorno: null })
    const como = letreiro(NIVEL[nivel].toLowerCase(), { cor: COR_DO_NIVEL[nivel], contorno: null })
    const w = Math.max(texto.width, como.width) + 9
    const h = 23
    const px = Math.round(x - w / 2)
    const py = topo - h - (v.calmo || q.idade > 20 ? 0 : Math.floor(t * 3) % 2)
    if (part.tapado({ x0: px, x1: px + w, y0: py, y1: py + h })) return
    const [escuro, forte, claro] = marca()
    const faixa = (cor: string, dx: number, dy: number, fw: number, fh: number): void => { g.fillStyle = cor; g.fillRect(px + dx, py + dy, fw, fh) }
    faixa('#231c35', 1, 0, w - 2, h)
    faixa('#231c35', 0, 1, w, h - 2)
    faixa('#231c35', Math.floor(w / 2) - 2, h, 4, 1)
    faixa('#231c35', Math.floor(w / 2) - 1, h + 1, 2, 1)
    faixa(forte, 1, 1, w - 2, 11)
    faixa(claro, 1, 1, w - 2, 1)
    faixa(escuro, 1, 11, w - 2, 1)
    g.drawImage(texto, px + Math.floor((w - texto.width) / 2) + 1, py + 2)
    g.drawImage(como, px + Math.floor((w - como.width) / 2) + 1, py + 12)
    // na primeira briga da vida, a mesma mãozinha que ensinou a clicar
    if (e.contadores.batalhas === 0) noMeio(g, 'i_clique', px + w + 2, py + h + 1 + (v.calmo ? 0 : (Math.floor(t * 3) % 2) * 2))
  }

  /** Põe na horta quem o jogo mandou, e leva embora quem ele dispensou. */
  private entrarEmCena({ jogo: { cena, caso }, dt, calmo }: Visao): void {
    const sprite = cena?.tipo === 'prosa' ? `visita_${cena.quem}` : caso && caso !== this.fumaca ? caso.sprite : null
    const a = this.ator
    // quem está sendo relembrado já estava aqui quando a cortina abriu
    if (sprite && (a?.sprite !== sprite || a.saiu)) this.ator = { sprite, entrou: caso ? 0 : CHEGOU, saiu: 0 }
    else if (a) {
      a.entrou += dt
      if (!sprite) a.saiu += dt
      if (a.saiu > (calmo ? 0 : SAIU)) this.ator = null
    }
  }

  /** Chefe é largo: na tela estreita ele encosta na beirada, em vez de passar dela. */
  private ondeCaso(sprite: string, hw: number): [number, number] {
    const [x, y] = this.lugar('caso', hw)
    const [, , w, , ox, , fw] = QUADROS[sprite]
    return [Math.min(x, hw - 1 - Math.ceil(ox + w - fw / 2)), y]
  }

  /** Entra e sai pela direita, e para do outro lado dela: o da esquerda é de quem veio brigar. */
  private quemApareceu(v: Visao): void {
    const { g, hw, t, dt, calmo, part } = v
    const { sprite, entrou, saiu } = this.ator!
    const [x0, y] = this.ondeCaso(sprite, hw)
    const longe = calmo ? 0 : saiu ? saiu / SAIU : Math.max(0, 1 - entrou / CHEGOU)
    const x = Math.round(x0 + longe * (hw - x0 + 24))
    const pulo = calmo ? 0 : longe ? (Math.floor(entrou * 9) % 2) * 2 : this.vez === 'chefe' ? saltinho(t) : Math.floor(t * 2) % 2
    const { caso } = v.jogo
    const topo = y - peDe(sprite) - pulo
    // quem veio cobrar revanche já chega soltando fumaça
    if (caso?.tipo === 'revanche' && !caso.saldo && !calmo && Math.random() < dt * 5) part.soltar('p_fumaca', x, topo + 6, 1, 'sobe', { total: 0.7 })
    sombra(g, x, y + 1, QUADROS[sprite][7] === 60 ? 42 : 28)
    desenhar(g, sprite, x - QUADROS[sprite][6] / 2, topo, saiu > 0)
    if (longe || caso?.tipo !== 'vendedor' || !caso.suando || caso.saldo) return
    noMeio(g, 'p_gota', x + 8, topo + 8 + (calmo ? 0 : ((t * 0.8) % 1) * 10))
  }

  /** De longe ele diz a que veio. Depois só espera, até a pessoa ir ver. */
  private chamada(v: Visao, c: Caso): void {
    if (c.idade < CHEGOU || c.aberto) return
    const { g, hw, t, jogo } = v
    const [x, y] = this.ondeCaso(c.sprite, hw)
    const topo = boca(c.sprite, y)
    const bate = v.calmo ? 0 : Math.floor(t * 3) % 2
    if (c.idade >= FALOU) v.part.baloes.push(balao(g, '!', x, topo - bate, hw, v.livre))
    else if (!this.espera(c, v)) v.part.baloes.push(balao(g, c.chamada, x, topo, hw, v.livre, 84))
    if (v.tecla) tecla(g, 'X', Math.min(x + 24, hw - 9), y - 16)
    else if (!viu(jogo.e, 'atendeu')) noMeio(g, 'i_clique', x + 15, y - 12 + bate * 2)
  }

  /** Sai de cima da placa, e desce até onde o cartão da missão deixa ver. */
  private avisoDaPlaca(v: Visao): void {
    const [cx, cy] = this.celeiro(v)
    const { g, hw, t, cartao, calmo, tecla: teclado } = v
    const pulo = calmo ? 0 : Math.floor(t * 3) % 2
    v.part.baloes.push(balao(g, '!', cx + 9, cy - 22 - pulo, hw, cartao + 1 - pulo, 104, { aviso: true }))
    if (teclado) tecla(g, 'X', Math.min(cx + 23, hw - 7), Math.max(cartao + 9, cy - 33))
  }

  /** De quem é a vez na conversa. */
  private get vez(): Fala['quem'] | undefined {
    return this.prosa?.falas.at(-1)?.quem
  }

  /** O balão sai da boca de quem fala. O placar está fora da tela, então ele tem o céu inteiro. */
  private conversa(v: Visao, { quem, falas, letras }: Prosa): void {
    const { g, hw, t } = v
    const f = falas[falas.length - 1]
    const { ciclo } = v.jogo.e
    const texto = falar(f.texto, ciclo)
    const seta = letras < texto.length ? undefined : v.calmo ? 0 : Math.floor(t * 2.5) % 2
    const [cx, cy] = this.lugar('caso', hw)
    const [x, y] = f.quem === 'beri' ? [0, CHAO - 45] : f.quem === 'voz' ? [hw + 30, cy - 34] : [cx, boca(`visita_${quem}`, cy)]
    v.part.baloes.push(balao(g, texto, x, y, hw, v.topo, 124, { letras, seta, nome: f.quem === 'beri' ? '' : nomeNaProsa(quem, ciclo, f) }))
  }

  private praga(v: Visao, p: Praga, por: (y: number, f: () => void) => void): void {
    const primeiro = naFrente(p)
    for (const b of p.bichos) {
      if (caminho(p, b) <= 0) continue
      const { nome, x, y, chao } = this.ondeBicho(p, b, v)
      por(PRAGA_NA_FRENTE + b.faixa, () => {
        if (p.ato < 3) sombra(v.g, x, chao, 16)
        comBorda(v.g, nome, x, y, p.ato < 3 && p.lado < 0) // o boato tem letra
        if (b !== primeiro) return
        if (v.tecla) tecla(v.g, 'X', x, y - 18)
        else if (!v.jogo.e.contadores.bichos) noMeio(v.g, 'i_clique', x + 6, y + 9 + (v.calmo ? 0 : (Math.floor(v.t * 3) % 2) * 2))
      })
    }
  }

  private ceu(v: Visao, ato: number, tem: (id: string) => number): void {
    const { g, hw, t, topo } = v
    // na tela estreita o céu livre é o vão entre o placar e o cartão da missão
    const estreita = v.livre > topo
    if (tem('planeta')) {
      const x = estreita ? -4 : this.lugar('planeta', hw)[0]
      noMeio(g, 'c_planeta', x, Math.min(topo + 34, HORIZONTE - 16) + Math.round(Math.sin(t * 0.4)))
    }
    // no Brasil da segunda revolução é de manhã: nuvem branca
    const luz = v.escuro ? 0 : ato === 2 && ehSegunda(v.jogo.e.ciclo) ? 1 : ato
    for (let i = 0; i < 3; i++) {
      const largura = hw * 2 + 60
      const x = ((acaso(i + 7) * largura + t * (2 + i * 1.3)) % largura) - hw - 30
      const nuvem = this.nuvem(i, luz)
      // nuvem nenhuma passa na frente do morro
      const y = Math.min(topo + 12 + i * 11 + (ato === 3 ? 4 : 0), HORIZONTE - nuvem.height / 2)
      g.drawImage(nuvem, Math.round(x - nuvem.width / 2), Math.round(y - nuvem.height / 2))
    }
    const orbita = Math.min(3, tem('satelite') ? 1 + Math.floor(tem('satelite') / 12) : 0)
    for (let i = 0; i < orbita; i++) {
      const largura = hw * 2 + 80
      const x = ((acaso(i + 31) * largura + t * (9 + i * 4)) % largura) - hw - 40
      noMeio(g, 'c_satelite', x, topo + 22 + i * 9 + Math.round(Math.sin(t * 0.8 + i) * 2))
      if (Math.floor(t * 2 + i) % 3 === 0) { g.fillStyle = '#ff2f57'; g.fillRect(Math.round(x), topo + 9 + i * 9, 1, 1) }
    }
  }

  /** As nuvens pegam a luz do ato: brancas de dia, rosadas no fim da tarde, na cor de quem manda de noite. 0 é a noite da virada. */
  private nuvem(i: number, ato: number): Tela {
    const chave = `${i}|${ato}`
    let t = this.nuvens.get(chave)
    if (t) return t
    const q = quadroSolto(`nuvem_${i}`)
    const [c, g] = novaTela(q.width, q.height)
    g.drawImage(q, 0, 0)
    if (ato !== 1) {
      g.globalCompositeOperation = 'source-atop'
      const [r, v, b] = rampaDoPoder()[0]
      g.fillStyle = ato === 2 ? 'rgba(255,168,136,.55)' : ato === 3 ? `rgba(${r},${v},${b},.78)` : 'rgba(44,48,112,.82)'
      g.fillRect(0, 0, c.width, c.height)
    }
    t = c
    this.nuvens.set(chave, t)
    return t
  }

  private gente(v: Visao, n: number, por: (y: number, f: () => void) => void): void {
    this.amigo = null
    if (!n) return
    const { g, hw, t } = v
    const quantos = Math.min(6, 1 + Math.floor(n / 10), Math.floor(hw / 14))
    for (let i = 0; i < quantos; i++) {
      const lado = i % 2 ? 1 : -1
      const meio = lado * (20 + (hw * 0.5 - 14) * (0.4 + 0.6 * acaso(i + 3)))
      const vai = Math.min(14, hw * 0.16)
      const ritmo = 0.32 + acaso(i + 9) * 0.2
      const f = t * ritmo + i * 1.7
      const x = Math.round(meio + Math.sin(f) * vai)
      const y = 138 + (i % 3) * 5
      const passo = !v.calmo && Math.abs(Math.cos(f)) > 0.25 && Math.floor(t * 5 + i) % 2 ? 1 : 0
      // de vez em quando um dos três amigos aparece no meio da turma. O primeiro contratado é sempre o de chapéu
      const visita = Math.floor(t / 47 + i * 13) % 11
      const amigo = i > 0 && i === quantos - 1 && visita < 3
      if (amigo) this.amigo = { quem: visita, x, y }
      const sprite = amigo ? ['fazendeiro_zeba', 'fazendeiro_kike', 'fazendeiro_sid'][visita] : 'c_fazendeiro'
      por(y, () => {
        sombra(g, x, y, 14)
        noChao(g, sprite, x, y - passo, Math.cos(f) < 0)
      })
    }
  }

  /** Por onde as Kombis estão passando agora. Só a primeira corta pelo meio da horta, uma volta sim, outra não: na estrada quase tudo fica na frente delas. */
  private kombis({ hw, t, jogo: { e } }: Visao): [number, number][] {
    const n = quantas(e, 'kombi')
    const quantos = n ? Math.min(3, 1 + Math.floor(n / 18)) : 0
    const volta = hw * 2 + KOMBI.some
    return Array.from({ length: quantos }, (_, i) => {
      const andou = (t - this.partida) * KOMBI.anda + (i * volta) / quantos
      return [Math.round((andou % volta) - hw - KOMBI.some / 2), !i && Math.floor(andou / volta) % 2 === 0 ? CORREDOR : ESTRADA]
    })
  }
  /** Comprou ou pintou: ela já aparece no meio da horta, a `dentro` da beirada esquerda. */
  chamarKombi(t: number, dentro: number): void {
    this.partida = t - (KOMBI.some / 2 + dentro) / KOMBI.anda
  }

  private frota(v: Visao, por: (y: number, f: () => void) => void): void {
    const { g, hw, t, calmo, part, jogo: { e: { tinta } } } = v
    const nome = comTinta('c_kombi', tinta)
    const rebaixada = tinta.kombi === 'rebaixada'
    this.kombis(v).forEach(([x, y], i) => por(y, () => {
      sombra(g, x, y, 36)
      noChao(g, nome, x, y - (calmo ? 0 : rebaixada ? suspensao(t + i * 0.7) : Math.floor(t * 8 + i) % 5 === 0 ? 1 : 0))
      if (!calmo && Math.random() < 0.08 && Math.abs(x) < hw) part.soltar(rebaixada ? 'p_nota' : 'p_fumaca', x - 20, y - 5, 1, 'sobe', { vx: -8, vy: -10, total: rebaixada ? 0.9 : 0.6 })
    }))
  }

  /** Onde o pintor mexeu. Sem barraca na horta, o que mudou foi só o toldo da loja. */
  ondeObra(obra: Obra, v: Visao): [number, number][] {
    if (obra === 'kombi') return this.kombis(v)
    if (obra === 'banca') return quantas(v.jogo.e, 'barraca') ? [this.lugar('barraca', v.hw)] : []
    return [this.celeiro(v)]
  }

  /** Em volta da Colmeia, cada uma no seu caminho. */
  private abelhas({ g, t, calmo }: Visao, x: number, y: number, n: number): void {
    for (let i = 0; i < n; i++) {
      const a = calmo ? i * 2.4 : t * (1.3 + (i % 3) * 0.4) + i * 2.4
      noMeio(g, `abelha_${calmo ? 0 : Math.floor(t * 14 + i) % 2}`, x + Math.cos(a) * 19, y + Math.sin(a * 1.6 + i) * 11, Math.sin(a) > 0)
    }
  }

  /** Quanto a mão já recolheu, de 0 (encostada nela) a 1. No segundo de cada rodada, cada Mãozinha encosta uma vez. */
  private get recuo(): number {
    const { desde, quantas } = this.maos
    const k = desde < 1 ? (desde * quantas) % 1 : 1
    return k < 0.35 ? k / 0.35 : k > 0.7 ? (1 - k) / 0.3 : 1
  }

  /** O braço dobra no cotovelo enquanto recolhe. */
  private maozinha({ g, hw, calmo, jogo: { e } }: Visao): void {
    const [x, y] = this.lugar('maozinha', hw)
    const luva = e.melhorias.includes('luva')
    // o ombro é a bola que está desenhada em mao_pe
    const [ox, oy] = [x + 0.5, y - 25]
    const ponta = 13 + (calmo ? 0 : Math.round(this.recuo * (luva ? 9 : 6)))
    const punho = ponta + 18
    const meio = (ox - punho) / 2
    const [cx, cy] = [punho + meio, oy - Math.sqrt(Math.max(9, 81 - meio * meio))]
    sombra(g, x, y, 18)
    for (const [cor, grossura] of [['#231c35', 4], ['#8ba0bd', 2]] as const) {
      risco(g, ox, oy, cx, cy, cor, grossura)
      risco(g, cx, cy, punho, oy + 1, cor, grossura)
    }
    noChao(g, 'mao_pe', x, y)
    desenhar(g, luva ? 'mao_luva' : 'mao_dedo', ponta, oy - 7)
  }

  /** A `i`-ésima de `n`, em leque por cima da Colmeia e embaixo do cartão da missão. */
  private ondeMel(i: number, n: number, v: Visao): { x: number; y: number } {
    const [x, y] = this.lugar('colmeia', v.hw)
    const dx = (i - (n - 1) / 2) * 9
    return { x: x + dx, y: Math.max(v.cartao + 9, y - 41) + Math.abs(dx) * 0.2 + (v.calmo ? 0 : Math.sin(v.t * 3 + i * 1.4) * 1.5) }
  }

  /** As que a Colmeia guardou, com a borda clara de tudo que é pra pegar. A que ia se perder chega no colo das abelhas. */
  private guardadas(v: Visao): void {
    const { g, hw, t, dt, jogo, calmo, part } = v
    const { mel, contadores } = jogo.e
    if (this.carga && (calmo || !mel || (this.carga.desde += dt) > CARGA)) {
      this.carga = null
      if (mel) {
        const o = this.ondeMel(mel - 1, mel, v)
        part.soltar('p_brilho', o.x, o.y, 5, 'sobe', { total: 0.6 })
      }
    }
    if (!mel) return
    const { carga } = this
    for (let i = 0; i < mel - (carga ? 1 : 0); i++) {
      const o = this.ondeMel(i, mel, v)
      comBorda(g, 'douradinha', o.x, o.y)
    }
    if (carga) {
      const k = carga.desde / CARGA
      const o = this.ondeMel(mel - 1, mel, v)
      const x = carga.x + (o.x - carga.x) * k
      const y = carga.y + (o.y - carga.y) * k - Math.sin(Math.PI * k) * 12
      const q = QUADROS.dourada
      const [w, h] = [Math.round(q[6] * (1 - 0.55 * k)), Math.round(q[7] * (1 - 0.55 * k))]
      g.drawImage(quadroSolto('dourada'), Math.round(x - w / 2), Math.round(y - h / 2), w, h)
      for (const lado of [0, 1]) noMeio(g, `abelha_${Math.floor(t * 14 + lado) % 2}`, x + (lado - 0.5) * (w + 2), y - h / 2 + 1, o.x < x)
      return
    }
    if (this.prosa || jogo.noTitulo) return
    const { x, y } = this.ondeMel(mel - 1, mel, v)
    // no teclado, o X vai primeiro no que está mais perto de se perder
    if (v.tecla) { if (!jogo.dourada && !jogo.pingos.length && !jogo.praga && !jogo.caso && !this.placaChama(jogo)) tecla(g, 'X', Math.min(x + 13, hw - 7), y) }
    else if (!contadores.mel) noMeio(g, 'i_clique', x + 8, y + 10 + (calmo ? 0 : (Math.floor(t * 3) % 2) * 2))
  }

  /** De tempos em tempos uma berinjelinha salta de quem está produzindo. */
  private frutos(v: Visao, tem: (id: string) => number): void {
    if (v.calmo) return
    this.proximoFruto -= v.dt
    if (this.proximoFruto > 0) return
    const donos = ['predio', 'ministerio', 'tv', 'boteco', 'robo', 'barraca', 'estufa'].filter((id) => tem(id))
    this.proximoFruto = donos.length ? 1.4 / Math.sqrt(donos.length) : 1
    if (!donos.length) return
    const id = donos[Math.floor(Math.random() * donos.length)]
    const [x, y] = this.lugar(id, v.hw)
    v.part.soltar(`projetil_${Math.floor(Math.random() * 4)}`, x, y - QUADROS[`c_${id}`][3] + 4, 1, 'salto', { vx: (Math.random() - 0.5) * 22, vy: -50, g: 130, total: 0.7 })
  }

  private rosto(v: Visao, ato: number): Rosto | undefined {
    const e = v.jogo.e
    const s = skinAtual(e.skin)
    this.piscar -= v.dt
    if (this.piscar < -0.12) this.piscar = 2.5 + Math.random() * 3
    if (this.semClicar > 45) return 'dormindo'
    if (this.batida > CARETA_DURA) this.cocegas = 0
    if (this.cocegas) return CARETAS[Math.min(this.cocegas, CARETAS.length) - 1]
    if (this.batida < 0.28) return s.rosto === 'malvada' ? 'malvada' : 'contente'
    if (temBonus(e, 'dedo') || temBonus(e, 'safra')) return 'contente'
    if (this.piscar < 0) return 'pisca'
    if (s.rosto) return s.rosto
    if (ato === 3) return this.semClicar > 12 ? 'vazia' : 'malvada'
    return 'feliz'
  }

  private protagonista(v: Visao, ato: number): void {
    const { g, t } = v
    const e = v.jogo.e
    const s = skinAtual(e.skin)
    if (ato === 3) this.luz(g)
    const dormindo = this.semClicar > 45
    const k = Math.min(1, this.batida / 0.24)
    const onda = Math.sin(Math.PI * k) * (k < 1 ? 1 : 0)
    let sx = 1
    let sy = 1
    let dx = 0
    let dy = 0
    // quem vem conversar para à direita dela
    let virado = this.prosa !== null || v.jogo.caso?.aberto === true
    switch (s.reacao) {
      case 'amassa': sx += 0.15 * onda; sy -= 0.17 * onda; break
      case 'pula': dy = -11 * onda; sy += 0.06 * onda; break
      case 'gira': sx = k < 1 ? Math.max(0.12, Math.abs(Math.cos(Math.PI * k))) : 1; virado ||= k < 0.5; break
      case 'treme': dx = k < 1 ? (Math.floor(k * 8) % 2 ? 2 : -2) : 0; sy -= 0.05 * onda; break
      case 'flutua': dy = -5 * onda - 3 - Math.round(Math.sin(t * 2.2) * 2); break
      case 'danca': dx = Math.round(3 * Math.sin(2 * Math.PI * k) * (k < 1 ? 1 : 0)); virado ||= this.batidas % 2 === 1; dy = -3 * onda; break
    }
    if (this.vez === 'beri' && !v.calmo) dy -= saltinho(t)
    // a Mãozinha empurra, mas não acorda ninguém
    const { desde, quantas: maos } = this.maos
    if (!v.calmo && desde < 1 && (desde * maos) % 1 < 0.3) dx--
    // respiração: um pixel pra cima, um pra baixo
    if (!v.calmo && k >= 1 && s.reacao !== 'flutua') sy -= Math.sin(t * (dormindo ? 1.4 : 2.6)) > 0 ? 0 : 1 / LADO
    sombra(g, 0, CHAO + 1, s.reacao === 'flutua' ? 18 : 24)
    const w = Math.round(LADO * sx)
    const h = Math.round(LADO * sy)
    const x = Math.round(dx - MEIO * sx)
    const y = Math.round(CHAO + dy - PE * sy)
    const rosto = this.prosa ? this.prosa.falas.findLast((f) => f.quem === 'beri')?.rosto ?? 'neutra' : this.rosto(v, ato)
    g.drawImage(heroi({ skin: e.skin, ciclo: e.ciclo, rosto, parado: dormindo, virado }), x, y, w, h)
    if (dormindo && !v.calmo) {
      const z = (t * 0.6) % 1
      noMeio(g, 'p_z', 13 + z * 9, CHAO - 38 - z * 16)
    }
    if (temBonus(e, 'safra') && !v.calmo && Math.random() < v.dt * 14) v.part.soltar('p_brilho', (Math.random() - 0.5) * 40, CHAO - Math.random() * 40, 1, 'sobe')
  }

  /** No ato 3 o fundo é roxo como ela: um clarão pontilhado atrás resolve. */
  private luz(g: Pincel): void {
    if (!this.halo) {
      const L = 78
      const [t, h] = novaTela(L, L)
      h.fillStyle = '#c9a4ef'
      for (let y = 0; y < L; y++) for (let x = 0; x < L; x++) {
        const d = 1 - Math.hypot(x - L / 2, y - L / 2) / (L / 2)
        if (d * 0.95 > BAYER[(y % 4) * 4 + (x % 4)]) h.fillRect(x, y, 1, 1)
      }
      this.halo = t
    }
    g.globalAlpha = 0.5
    g.drawImage(this.halo, -39, CHAO - 60)
    g.globalAlpha = 1
  }

  douradas(v: Visao): void {
    const { g, hw, t, jogo, part } = v
    this.guardadas(v)
    for (const p of jogo.pingos) comBorda(g, `projetil_${p.id % 4}`, p.x * hw, p.y)
    const d = jogo.dourada
    const daVez = v.tecla ? jogo.pingos.filter((p) => p.y > 40).sort((a, b) => b.y - a.y)[0] : undefined
    if (daVez && !d) tecla(g, 'X', daVez.x * hw + 13, daVez.y)
    if (!d) return
    if (d.resta < 3 && Math.floor(t * 10) % 3 === 0) return
    const { x, y: meio } = this.ondeDourada(d, v)
    const cresce = Math.min(1, d.idade / 0.35)
    const y = meio + Math.sin(t * 2.1) * 3
    if (!v.calmo) {
      // raios girando atrás: é pra ver do outro lado da sala
      g.fillStyle = '#ffe36b'
      for (let i = 0; i < 8; i++) {
        const a = t * 0.9 + (i * Math.PI) / 4
        for (let r = 13; r < 13 + 7 * cresce; r += 2) g.fillRect(Math.round(x + Math.cos(a) * r), Math.round(y + Math.sin(a) * r), 1, 1)
      }
      if (Math.random() < v.dt * 7) part.soltar('p_brilho', x + (Math.random() - 0.5) * 22, y + (Math.random() - 0.5) * 24, 1, 'sobe', { total: 0.6 })
    }
    const q = QUADROS.dourada
    if (cresce < 1) {
      g.save()
      g.translate(Math.round(x), Math.round(y))
      g.scale(cresce, cresce)
      chapado(g, 'dourada', '#fff6b8', -q[6] / 2, -q[7] / 2)
      g.restore()
    } else comBorda(g, 'dourada', x, y)
    if (v.tecla) tecla(g, 'X', x + 20, y)
  }
}

/** Dois pulinhos no compasso e uma pausa: é assim que rebaixada anda. */
const suspensao = (t: number): number => (t % 1.6 < 0.8 ? Math.round(Math.abs(Math.sin((t % 1.6) * 2.5 * Math.PI)) * 3) : 0)

/** Quem está falando não para quieto. */
const saltinho = (t: number): number => Math.round(Math.abs(Math.sin(t * 9)) * 2)

/** Uma linha grossa, de ponto em ponto: com a do canvas ela sairia borrada. */
function risco(g: Pincel, x0: number, y0: number, x1: number, y1: number, cor: string, grossura: number): void {
  const n = Math.ceil(Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0), 1))
  g.fillStyle = cor
  for (let i = 0; i <= n; i++) g.fillRect(Math.round(x0 + ((x1 - x0) * i) / n) - grossura / 2, Math.round(y0 + ((y1 - y0) * i) / n) - grossura / 2, grossura, grossura)
}

/** Com a borda clara dá pra ver o que é pra pegar no meio de tanta lavoura. */
function comBorda(g: Pincel, nome: string, x: number, y: number, espelhar = false): void {
  const [mx, my] = [Math.floor(QUADROS[nome][6] / 2), Math.floor(QUADROS[nome][7] / 2)]
  g.save()
  g.translate(Math.round(x), Math.round(y))
  if (espelhar) g.scale(-1, 1)
  for (const [dx, dy] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) chapado(g, nome, '#fff6b8', dx - mx, dy - my)
  desenhar(g, nome, -mx, -my)
  g.restore()
}

export function sombra(g: Pincel, x: number, y: number, w: number): void {
  g.fillStyle = 'rgba(20,12,34,.28)'
  const m = Math.round(w / 2)
  g.fillRect(Math.round(x) - m, y - 1, m * 2, 2)
  g.fillRect(Math.round(x) - m + 2, y - 2, m * 2 - 4, 4)
}
