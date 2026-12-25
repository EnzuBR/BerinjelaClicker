// O jogo em si: junta estado, relógio, batalha, dourada, missões e a fila de cenas.
// Não sabe desenhar nem tocar nada: avisa quem estiver ouvindo.
import type { Visitante } from '../dados/acontecimentos'
import { CONQUISTA, CONQUISTAS } from '../dados/conquistas'
import { quantas } from '../dados/construcoes'
import { diaDe, ehAnoNovo, ehNatal, FATIAS } from '../dados/datas'
import { GENES } from '../dados/genetica'
import { MELHORIA } from '../dados/melhorias'
import { chaveDaPlaca, chaveDaProsa, dialogo, ENTRE_AS_DUAS, ondeParou, revolucao, placaMudou, quemNarra, recadoDaVez, ULTIMA } from '../dados/historia'
import { andarFila, LEU_NA_MISSAO, missaoAtual, MISSAO_GUERRA, pedeAPlaca, PORTAS, type MissaoAtual } from '../dados/missoes'
import { REFORMA, reformaPraLevar, type Obra } from '../dados/reformas'
import { atoDaRegiao, QTD_REGIOES, REGIOES, type Fala } from '../dados/regioes'
import { ehSegunda } from '../dados/segunda'
import { daPraLevar, SKIN, SKIN_DA_PAZ } from '../dados/skins'
import * as campanha from './campanha'
import { BICHO, caminho, ESPERA_CASO, LIMPOU, naFrente, novaPraga, novoCaso, precoDe, proximoTipo, rende, resolver, temProsa, type Bicho, type Caso, type Praga, type Saldo, type TipoCaso } from './casos'
import * as eco from './economia'
import { BONUS_MAXIMO, CASO_VEM, DOURADA_VEM, marcarVisto, viu, type Desafio, type Estado, type TipoBonus } from './estado'
import { alvoDoX, cliqueLuta, LUGAR, novaLuta, passoLuta, type Ajuda, type EventoLuta, type Luta } from './luta'
import { entre, limitar, type Sorteio } from './numeros'
import { armas, palpite, vidaBrava, type Palpite } from './palpite'

export type EfeitoDourado = TipoBonus | 'achado' | 'chuva'

/** Berinjela dourada boiando na fazenda. x vai de -1 (borda esquerda) a 1; y em pixels do palco. */
export interface Dourada {
  x: number
  y: number
  idade: number
  resta: number
}
export interface Pingo {
  id: number
  x: number
  y: number
  vy: number
}
/** O próximo inimigo veio até a fazenda chamar pra briga (historia.ts, `visitante`). */
export interface Visita {
  regiao: number
  etapa: number
  idade: number
}

export type Cena =
  | { tipo: 'abertura' }
  | { tipo: 'ato'; ato: 1 | 2 | 3 }
  /** `viraNa`: quem relê vê a conversa de antes e a de depois da briga, uma atrás da outra. É a primeira fala da segunda */
  | { tipo: 'dialogo'; falas: Fala[]; regiao: number; viraNa?: number; depois?: () => void }
  /** alguém veio até a horta conversar */
  | { tipo: 'prosa'; regiao: number; quem: Visitante; falas: Fala[] }
  /** `antes`: o recorde que acabou de cair. `tempo`: quanto o chefe durou. `desafio`: o tempo que veio no link. Tudo em segundos */
  | { tipo: 'conquista'; regiao: number; skin: string | null; berinjelas: number; gemas: number; antes: number | null; tempo: number | null; desafio: number | null }
  /** `arquivo`: saiu do álbum, pra reler */
  | { tipo: 'jornal'; regiao: number; tempo: number | null; desafio: number | null; arquivo?: boolean }
  | { tipo: 'placa' }
  /** `segundos`: quanto a raposa vigiou. `dormiu`: a pessoa demorou mais do que isso. `mel`: quantas douradas as abelhas guardaram. `onde`: pra quem já pode ter esquecido onde parou */
  | { tipo: 'ausencia'; segundos: number; dormiu: boolean; ganho: number; mel: number; onde: string }
  | { tipo: 'semVigia' }
  | { tipo: 'final'; paz: boolean }
  | { tipo: 'replantio' }
  | { tipo: 'banco'; comecando: boolean }

/** Como acabou uma escaramuça, ou uma derrota. Fica na própria cena da briga: a vitória sai sozinha depois de um tempo, a derrota espera a pessoa resolver o que faz. */
export interface ResultadoLuta {
  venceu: boolean
  regiao: number
  etapa: number
  berinjelas: number
  gemas: number
  /** quanto da vida ainda faltava, de 0 a 1 */
  faltou: number
  /** se foi revanche: quantos segundos durou, o recorde que a pessoa já tinha contra ele e o tempo que veio no link de alguém */
  revanche: { tempo: number; antes: number | null; desafio: number | null } | null
  /** há quantos segundos está na tela, e com quantos volta sozinho pra fazenda. `Infinity`: só quando a pessoa mandar */
  idade: number
  dura: number
}

export type EventoJogo =
  | { tipo: 'colheu'; valor: number; critico: boolean; x?: number; y?: number }
  /** mexeram com ela na capa, onde clique nenhum colhe */
  | { tipo: 'cutucou' }
  | { tipo: 'comprou'; oque: 'construcao' | 'melhoria' | 'gene' | 'skin' | 'reforma'; id: string; qtd: number }
  /** a pessoa levou a última peça que estava à venda, e já está olhando pra horta */
  | { tipo: 'zerouLoja'; loja: 'skins' | 'reformas' }
  | { tipo: 'semSaldo' }
  /** `quantas` já estavam feitas e saíram juntas; o nome, o número e o texto são da primeira. A que fura a fila não tem número */
  | { tipo: 'missao'; nome: string; numero: number | null; texto: string; premio: number; quantas: number }
  | { tipo: 'conquista'; id: string }
  | { tipo: 'douradaVeio' }
  /** `guardou`: foi parar na Colmeia */
  | { tipo: 'douradaFoi'; guardou: boolean }
  /** `mel`: saiu da Colmeia */
  | { tipo: 'douradaPegou'; efeito: EfeitoDourado; valor: number; segundos: number; mel: boolean }
  /** o Espantalho arrumou mais uma da construção `qual`. `primeiro`: nunca tinha dado nada */
  | { tipo: 'presente'; qual: number; primeiro: boolean }
  /** as Mãozinhas clicam todas juntas, uma vez por segundo */
  | { tipo: 'maozinha'; valor: number; critico: boolean }
  | { tipo: 'pingo'; valor: number; x: number; y: number }
  | { tipo: 'bonusFim'; bonus: TipoBonus }
  | { tipo: 'visita'; regiao: number; etapa: number }
  /** `apresentado`: o inimigo já disse a que veio lá na fazenda */
  | { tipo: 'lutaComecou'; regiao: number; etapa: number; apresentado: boolean }
  | { tipo: 'luta'; ev: EventoLuta }
  | { tipo: 'lutaDecidida'; resultado: 'vitoria' | 'derrota' | 'paz'; chefe: boolean }
  | { tipo: 'lutaFechou' }
  /** a pessoa fechou o jogo no meio da briga, e só agora voltou */
  | { tipo: 'largou'; regiao: number; etapa: number }
  | { tipo: 'regiaoCaiu'; regiao: number }
  /** ganhou uma skin sem ninguém ter prometido */
  | { tipo: 'achou'; skin: string }
  /** `novoNarrador`: quem fala já não é o de sempre */
  | { tipo: 'recado'; quem: string; texto: string; novoNarrador: boolean; letreiro: boolean }
  | { tipo: 'skin'; id: string }
  /** o pintor passou por lá */
  | { tipo: 'pintou'; obra: Obra }
  /** `vez`: quantas vezes já mexeram com ela. `ganhou`: foi agora que a skin dela saiu */
  | { tipo: 'raposa'; vez: number; acordou: boolean; ganhou: boolean }
  /** `fatias`: quantas já foram hoje. `valor` 0: só tinha o papel */
  | { tipo: 'panetone'; fatias: number; valor: number; ganhou: boolean }
  | { tipo: 'anoNovo'; ano: number }
  /** `primeira`: ninguém tinha visto essa ainda */
  | { tipo: 'praga'; ato: 1 | 2 | 3; primeira: boolean }
  | { tipo: 'bicho'; bicho: Bicho; praga: Praga; valor: number }
  | { tipo: 'pragaFim'; ato: 1 | 2 | 3; fugiram: number; valor: number }
  /** chegou alguém; a pessoa foi ver; respondeu; e foi embora */
  | { tipo: 'caso'; caso: Caso }
  | { tipo: 'casoAbriu' }
  | { tipo: 'casoFim'; caso: Caso; saldo: Saldo }
  | { tipo: 'casoFoi' }
  | { tipo: 'cena' }
  | { tipo: 'replantou'; ciclo: number }

/** as cenas que contam uma região tomada, na ordem em que aparecem */
const DA_HISTORIA: ReadonlySet<Cena['tipo']> = new Set(['dialogo', 'conquista', 'jornal', 'ato', 'final'])
const VIDA_DOURADA = 12
/** segundos fora a partir dos quais voltar merece um bilhete da raposa */
export const AUSENCIA = 300
/** e a partir dos quais ele também diz onde a gente parou */
const MUITO_FORA = 6 * 3600
const FECHAMENTO = 1.5
/** o primeiro presente sai logo, pra pessoa ver pra que ele serve: quanto do minuto já vem andado */
const ESTREIA_DO_ESPANTALHO = 0.9
/** quanto tempo uma vitória em que ninguém tocou fica na tela */
const ESPERA_VITORIA = 10
/** o toque que passou a última fala não vale como golpe */
const SEM_QUERER = 0.4
/** segundos pra quem volta no meio da briga se achar */
const RESPIRO = 3
/** segundos de sossego na fazenda até alguém bater na porteira */
const SOSSEGO = { chegou: 4, caso: 6, venceu: 15, perdeu: 40 }
/** e até quem tem o que contar sobre a região aparecer, depois que ela chega no meio */
const PROSA_VEM = 25

export class Jogo {
  e: Estado
  resultado: ResultadoLuta | null = null
  dourada: Dourada | null = null
  pingos: Pingo[] = []
  visita: Visita | null = null
  /** quem apareceu na horta, e os bichos que estão levando a colheita. Nunca os dois juntos */
  caso: Caso | null = null
  praga: Praga | null = null
  fila: Cena[] = []
  /** enquanto a tela de título está aberta a fazenda rende, mas nada acontece */
  noTitulo = true
  /** a fazenda está à vista? Com outra página por cima dela a dourada e a visita esperam */
  olhando = true
  /** segundos até a briga voltar a andar, pra quem estava fora */
  respiro = 0
  private ouvintes = new Set<(ev: EventoJogo) => void>()
  private naTela: Luta | null = null
  private fechando = 0
  private esperaMissao = 0
  /** a missão que furou a fila, enquanto a pessoa não resolve */
  private extra: MissaoAtual | null = null
  private esperaConquista = 0
  /** a loja que acabou de esvaziar, até a pessoa voltar pra horta e ver a festa */
  private zerada: 'skins' | 'reformas' | null = null
  private sossego = SOSSEGO.chegou
  private ultimoCaso: TipoCaso | null = null
  /** a região que já chamou alguém pra prosa */
  private chamou = -1
  private contaAgora = 0
  /** segundos desde o último clique que ninguém deu, e quanto falta pro próximo presente do Espantalho, de 0 a 1 */
  private sozinho = 0
  private presente = 0
  /** segundos que a fazenda já rendeu atrás do título: a raposa não cobra de novo por eles */
  private naCapa = 0
  private proximoPingo = 1
  private feito: { chave: string; ate: number; d: Palpite } | null = null
  readonly r: Sorteio
  readonly agora: () => number

  constructor(e: Estado, { r = Math.random, agora = Date.now }: { r?: Sorteio; agora?: () => number } = {}) {
    this.e = e
    this.r = r
    this.agora = agora
  }

  ouvir(f: (ev: EventoJogo) => void): () => void {
    this.ouvintes.add(f)
    return () => this.ouvintes.delete(f)
  }
  private avisar(ev: EventoJogo): void {
    for (const f of this.ouvintes) f(ev)
  }

  get luta(): Luta | null {
    return this.naTela
  }
  set luta(l: Luta | null) {
    this.naTela = l
    this.e.briga = l && (l.jeito === 'bravo' ? 'revanche' : 'valendo')
  }

  // ---------------------------------------------------------------- cenas
  get cena(): Cena | undefined {
    return this.fila[0]
  }
  mostrar(...cenas: Cena[]): void {
    this.fila.push(...cenas)
    this.avisar({ tipo: 'cena' })
  }
  avancarCena(): void {
    const c = this.fila.shift()
    if (c?.tipo === 'dialogo') c.depois?.()
    if (c?.tipo === 'prosa') {
      marcarVisto(this.e, chaveDaProsa(c.regiao, this.e.ciclo))
      if (this.caso?.tipo === 'prosa' && this.caso.regiao === c.regiao) this.fecharCaso()
    }
    const h = this.e.historia
    if (h && c && DA_HISTORIA.has(c.tipo)) {
      h.vistas++
      if (!this.fila.some((o) => DA_HISTORIA.has(o.tipo))) this.e.historia = null
    }
    if (c?.tipo === 'final') this.fila.unshift({ tipo: 'replantio' })
    if (c?.tipo === 'ausencia' || c?.tipo === 'semVigia') this.retomarLuta()
    this.avisar({ tipo: 'cena' })
  }

  // ---------------------------------------------------------------- relógio
  tick(dt: number, visivel = true): void {
    if (!(dt > 0)) return
    const e = this.e
    e.contadores.tempo += dt
    e.tempoCiclo += dt
    const f = eco.forca(e)
    eco.colher(e, eco.producao(e, f) * dt)
    e.contadores.melhorProducao = Math.max(e.contadores.melhorProducao, eco.producaoBase(e, f))

    if (!e.briga) {
      for (const b of e.bonus) {
        b.resta -= dt
        if (b.resta <= 0) this.avisar({ tipo: 'bonusFim', bonus: b.tipo })
      }
      if (e.bonus.some((b) => b.resta <= 0)) e.bonus = e.bonus.filter((b) => b.resta > 0)
    }

    if (this.noTitulo) {
      this.naCapa += dt
      return
    }
    this.naCapa = 0
    e.cerco += dt
    this.presentear(dt, f)
    if (this.luta) {
      if (visivel && !this.cena) this.passarLuta(Math.min(dt, 0.1), f)
    } else if (!this.cena) {
      this.clicarSozinho(dt, f)
      if (visivel && this.olhando) {
        const passo = Math.min(dt, 1)
        this.sossego -= passo
        this.passarDourada(passo, f)
        this.passarCaso(passo)
        this.passarVisita(passo)
      }
    }
    this.conferir(dt)
  }

  /** O galho do Rizoma e as Mãozinhas clicam uma vez por segundo, tudo de uma vez. Não conta como clique da pessoa. */
  private clicarSozinho(dt: number, f: eco.Forca): void {
    const { e } = this
    const cliques = eco.cliquesSozinhos(e)
    if (!cliques) return
    this.sozinho += dt
    const vezes = Math.floor(this.sozinho)
    if (vezes < 1) return
    this.sozinho -= vezes
    const maos = quantas(e, 'maozinha') * vezes
    let criticos = 0
    if (f.luva) for (let i = 0; i < maos; i++) if (this.r() < f.critico) criticos++
    const um = eco.valorClique(e, f)
    eco.colher(e, um * (cliques * vezes + criticos * (eco.CRITICO_VEZES - 1)))
    if (maos) this.avisar({ tipo: 'maozinha', valor: um * (maos + criticos * (eco.CRITICO_VEZES - 1)), critico: criticos > 0 })
  }

  private presentear(dt: number, f: eco.Forca): void {
    this.presente += (dt * quantas(this.e, 'espantalho') * f.presentes) / 60
    while (this.presente >= 1) {
      this.presente--
      this.avisar({ tipo: 'presente', qual: eco.darDeGraca(this.e, this.r), primeiro: marcarVisto(this.e, 'presente') })
    }
  }

  /** Missões, conquistas e recados do narrador. */
  private conferir(dt: number): void {
    const e = this.e
    // na briga e na conversa o cartão da missão está escondido: ela espera a pessoa voltar pra ver
    this.esperaMissao -= dt
    if (this.esperaMissao <= 0 && !this.cena && !this.luta) {
      this.esperaMissao = 0.2
      this.pagarMissoes()
    }
    const hoje = new Date(this.agora())
    // festa tem fogos, e eles são na horta: ela espera a pessoa olhar pra lá
    if (this.olhando && !this.cena && !this.luta) {
      if (ehAnoNovo(hoje) && marcarVisto(e, `ano:${hoje.getFullYear()}`)) this.avisar({ tipo: 'anoNovo', ano: hoje.getFullYear() })
      else if (this.zerada) {
        this.avisar({ tipo: 'zerouLoja', loja: this.zerada })
        this.zerada = null
      }
    }
    this.esperaConquista -= dt
    if (this.esperaConquista > 0) return
    this.esperaConquista = 1
    this.darTrofeus()
    const hora = hoje.getHours()
    if (hora === 3 || hora === 4) this.conceder('madrugada')
    if (this.luta || this.cena) return
    const recado = recadoDaVez(e)
    if (recado) {
      const { chave, texto, letreiro } = recado
      marcarVisto(e, chave)
      this.avisar({ tipo: 'recado', quem: quemNarra(e), texto, novoNarrador: atoDaRegiao(e.regioes) === 3, letreiro })
    }
  }

  /** Paga de uma vez tudo que já está feito: três cartões seguidos pedindo o que a pessoa já fez só fazem ela esperar. */
  private pagarMissoes(): void {
    const e = this.e
    const feitas: MissaoAtual[] = []
    let m = missaoAtual(e)
    // a que furou a fila só sai da frente cumprida
    if (this.extra && m.numero !== null) feitas.push(this.extra)
    this.extra = m.numero === null ? m : null
    while (m.feito >= m.alvo) {
      feitas.push(m)
      andarFila(e)
      m = missaoAtual(e)
    }
    if (!feitas.length) return
    const [{ nome, numero, texto }] = feitas
    const quantas = feitas.length
    const premio = feitas.reduce((soma, f) => soma + f.premio, 0)
    e.gemas += premio
    this.esperaMissao = quantas > 1 ? 2.6 : 1.6
    // uma coisa de cada vez: a visita espera o cartão da missão comemorar
    this.sossego = Math.max(this.sossego, this.esperaMissao + 0.2)
    this.avisar({ tipo: 'missao', nome, numero, texto, premio, quantas })
  }

  /** Os que saem sozinhos, só de a partida estar como está. O cachecol também: quem fez as pazes antes de ele existir não fica sem. */
  private darTrofeus(): void {
    const e = this.e
    for (const c of CONQUISTAS) if (c.quando && !e.conquistas.includes(c.id) && c.quando(e)) this.conceder(c.id)
    if (!e.contadores.pazes || e.skins.includes(SKIN_DA_PAZ)) return
    e.skins.push(SKIN_DA_PAZ)
    this.avisar({ tipo: 'achou', skin: SKIN_DA_PAZ })
  }

  conceder(id: string): void {
    const e = this.e
    if (e.conquistas.includes(id) || !CONQUISTA.has(id)) return
    e.conquistas.push(id)
    this.avisar({ tipo: 'conquista', id })
  }

  // ---------------------------------------------------------------- cliques
  /** Um clique no palco. Sem coordenadas, veio do teclado. */
  clicar(x?: number, y?: number): void {
    if (this.cena || this.noTitulo) return
    const e = this.e
    if (this.luta) {
      if (!this.valendo) return
      e.contadores.cliques++
      e.cliquesCiclo++
      if (x === undefined || y === undefined) cliqueLuta(this.luta, LUGAR.chefe, 130, this.ajuda(eco.forca(e)), null)
      else cliqueLuta(this.luta, x, y, this.ajuda(eco.forca(e)))
      return
    }
    e.contadores.cliques++
    e.cliquesCiclo++
    const f = eco.forca(e)
    const critico = this.r() < f.critico
    if (critico) e.contadores.criticos++
    const valor = eco.valorClique(e, f) * (critico ? eco.CRITICO_VEZES : 1)
    eco.colher(e, valor)
    this.avisar({ tipo: 'colheu', valor, critico, x, y })
  }

  cutucar(): void {
    if (this.noTitulo) this.avisar({ tipo: 'cutucou' })
  }

  /** Atalho de teclado: acerta o alvo mais urgente da briga e, na fazenda, o que só o dedo alcançaria. */
  clicarAlvo(): void {
    if (this.cena || this.noTitulo) return
    if (!this.luta) {
      const pingo = this.pingos.filter((p) => p.y > 40).sort((a, b) => b.y - a.y)[0]
      const bicho = naFrente(this.praga)
      if (this.dourada) this.pegarDourada()
      else if (pingo) this.pegarPingo(pingo.id)
      else if (bicho) this.espantar(bicho.id)
      // na correria o X é do que cai e do que foge: quem está martelando ele não come o panetone sem ver
      else if (this.pingos.length || this.praga) return
      else if (this.caso && !this.caso.aberto) this.abrirCaso()
      else if (pedeAPlaca(this.e) || placaMudou(this.e)) this.lerPlaca()
      else if (this.e.mel) this.usarMel()
      else if ((this.panetone ?? FATIAS) < FATIAS) this.comerPanetone()
      return
    }
    if (!this.valendo) return
    const alvo = alvoDoX(this.luta)
    if (!alvo) return
    this.e.contadores.cliques++
    this.e.cliquesCiclo++
    cliqueLuta(this.luta, alvo.x, alvo.y, this.ajuda(eco.forca(this.e)), alvo)
  }

  // ---------------------------------------------------------------- compras
  comprarConstrucao(i: number, qtd: number): boolean {
    const n = eco.lote(this.e, i, qtd)
    const espantalhos = quantas(this.e, 'espantalho')
    if (!eco.comprarConstrucao(this.e, i, n)) {
      this.avisar({ tipo: 'semSaldo' })
      return false
    }
    if (!espantalhos && quantas(this.e, 'espantalho')) this.presente = ESTREIA_DO_ESPANTALHO
    this.avisar({ tipo: 'comprou', oque: 'construcao', id: String(i), qtd: n })
    return true
  }

  comprarMelhoria(id: string): boolean {
    if (!eco.comprarMelhoria(this.e, id)) {
      this.avisar({ tipo: 'semSaldo' })
      return false
    }
    this.avisar({ tipo: 'comprou', oque: 'melhoria', id, qtd: 1 })
    return true
  }

  /** Gema paga aparência: a dela e a da horta. */
  private pagar(gemas: number): boolean {
    if (this.e.gemas < gemas) {
      this.avisar({ tipo: 'semSaldo' })
      return false
    }
    this.e.gemas -= gemas
    return true
  }

  comprarSkin(id: string): boolean {
    const s = SKIN.get(id)
    const { skins } = this.e
    if (!s?.preco || skins.includes(id) || !this.pagar(s.preco)) return false
    skins.push(id)
    this.avisar({ tipo: 'comprou', oque: 'skin', id, qtd: 1 })
    this.usarSkin(id)
    if (!daPraLevar(Infinity, skins)) this.zerada = 'skins'
    return true
  }

  usarSkin(id: string): void {
    if (!this.e.skins.includes(id)) return
    this.e.skin = id
    this.avisar({ tipo: 'skin', id })
  }

  comprarReforma(id: string): boolean {
    const r = REFORMA.get(id)
    const { reformas } = this.e
    if (!r || reformas.includes(id) || !this.pagar(r.preco)) return false
    reformas.push(id)
    this.pintar(r.obra, id)
    this.avisar({ tipo: 'comprou', oque: 'reforma', id, qtd: 1 })
    if (!reformaPraLevar({ gemas: Infinity, reformas })) this.zerada = 'reformas'
    return true
  }

  /** Sem `id`, volta a ser como sempre foi. */
  pintar(obra: Obra, id: string | null): void {
    const { reformas, tinta } = this.e
    if (id !== null && (!reformas.includes(id) || REFORMA.get(id)?.obra !== obra)) return
    tinta[obra] = id
    this.avisar({ tipo: 'pintou', obra })
  }

  comprarGene(id: string): boolean {
    const g = GENES.find((o) => o.id === id)
    const e = this.e
    if (!g || e.genes.includes(id)) return false
    if (e.sementes < g.custo) {
      this.avisar({ tipo: 'semSaldo' })
      return false
    }
    e.sementes -= g.custo
    campanha.plantarGene(e, id)
    this.avisar({ tipo: 'comprou', oque: 'gene', id, qtd: 1 })
    return true
  }

  // ---------------------------------------------------------------- batalha
  /** Clique na briga conta agora? */
  private get valendo(): boolean {
    const l = this.luta
    return l !== null && !l.fim && l.decorrido >= SEM_QUERER && this.respiro <= 0
  }

  /** A pessoa voltou e a briga estava no meio: ela conta até três antes de continuar. */
  retomarLuta(): void {
    if (this.luta && !this.luta.fim) this.respiro = RESPIRO
  }

  /** Quanto a próxima briga está ao alcance. A conta joga a batalha seis vezes, então só é refeita a cada segundo e meio. */
  veredito(): Palpite {
    const e = this.e
    const chave = `${e.ciclo}|${e.regioes}|${e.etapa}`
    const agora = e.contadores.tempo
    if (this.feito?.chave === chave && agora < this.feito.ate) return this.feito.d
    const d = palpite(e.regioes, e.etapa, campanha.vidaInimigo(e, e.regioes, e.etapa), armas(e), e.ritmo, e.apanhou)
    this.feito = { chave, ate: agora + 1.5, d }
    return d
  }

  /** Vai pra próxima batalha da campanha, passando pelo diálogo se for a primeira vez com o chefe. Emenda numa que já acabou. */
  lutar(): void {
    const e = this.e
    if ((this.luta && !this.resultado) || this.cena || e.regioes >= QTD_REGIOES) return
    this.fecharResultado()
    const comecar = (): void => this.comecarLuta(novaLuta(e.regioes, e.etapa, campanha.vidaInimigo(e, e.regioes, e.etapa), eco.forca(e).tempoLuta, campanha.jeitoDoChefe(e)))
    const chave = `ciclo:antes:${e.regioes}`
    if (e.etapa >= 3 && !viu(e, chave)) {
      const depois = (): void => {
        marcarVisto(e, chave)
        comecar()
      }
      this.mostrar({ tipo: 'dialogo', falas: dialogo(e.regioes, 'antes', e.ciclo), regiao: e.regioes, depois })
    } else comecar()
  }

  /** De novo com um chefe que já caiu: ele vem com pressa e com o truque torcido, e não vale região. */
  revanche(regiao: number): void {
    const e = this.e
    if ((this.luta && !this.resultado) || this.cena || !campanha.revancheAberta(e) || !campanha.caidos(e).includes(regiao)) return
    this.fecharResultado()
    this.comecarLuta(novaLuta(regiao, 3, vidaBrava(e, regiao), eco.forca(e).tempoLuta, 'bravo'))
  }

  private comecarLuta(l: Luta): void {
    const e = this.e
    const apresentado = this.visita !== null
    this.visita = null
    this.dourada = null
    this.pingos = []
    // quem tinha o que contar espera a briga acabar; o resto perdeu a viagem
    if (this.caso?.tipo === 'prosa') e.proximoCaso = CASO_VEM.primeiro
    this.caso = null
    this.praga = null
    this.fechando = 0
    this.contaAgora = 0
    this.respiro = 0
    e.contadores.batalhas++
    this.luta = l
    this.avisar({ tipo: 'lutaComecou', regiao: l.regiao, etapa: l.etapa, apresentado })
  }

  /** O próximo inimigo não espera a pessoa descobrir a aba: se a briga está ao alcance, ele vem até a fazenda. */
  private passarVisita(dt: number): void {
    const e = this.e
    if (this.visita) {
      this.visita.idade += dt
      return
    }
    // uma coisa de cada vez: quem está correndo atrás da dourada não quer briga
    if (this.sossego > 0 || this.dourada || this.caso || this.praga || !PORTAS.batalha.aberta(e) || !REGIOES[e.regioes]?.chefe.recado) return
    if (!this.veredito().chama && e.missao !== MISSAO_GUERRA) return
    this.visita = { regiao: e.regioes, etapa: e.etapa, idade: 0 }
    this.avisar({ tipo: 'visita', regiao: e.regioes, etapa: e.etapa })
  }

  fugir(): void {
    if (!this.luta || this.luta.fim) return
    // quem largou uma revanche não tem que crescer pra nada: o próximo da fila já pode vir
    this.sossego = this.luta.jeito === 'bravo' ? SOSSEGO.venceu : SOSSEGO.perdeu
    this.luta = null
    this.avisar({ tipo: 'lutaFechou' })
  }

  /** Sai da cena da briga e volta pra fazenda. */
  fecharResultado(): void {
    if (!this.resultado) return
    this.sossego = this.resultado.venceu || this.resultado.revanche ? SOSSEGO.venceu : SOSSEGO.perdeu
    this.resultado = null
    this.luta = null
    // a missão que a vitória cumpriu espera a fazenda aparecer
    this.esperaMissao = Math.max(this.esperaMissao, 0.4)
    this.avisar({ tipo: 'lutaFechou' })
  }

  private ajuda(f: eco.Forca): Ajuda {
    const e = this.e
    return {
      clique: eco.danoClique(e, f), ataque: eco.danoFazenda(e, f), critico: f.critico, cascaGrossa: f.cascaGrossa, r: this.r,
      emitir: (ev) => {
        const c = e.contadores
        if (ev.tipo === 'golpe' && ev.critico) c.criticos++
        else if (ev.tipo === 'toin' && this.luta?.truque !== 'halter') c.toins++ // a conta é da frigideira
        else if (ev.tipo === 'estouro') c.tomates++
        else if (ev.tipo === 'aviaoCaiu') c.avioes++
        this.avisar({ tipo: 'luta', ev })
      },
    }
  }

  private passarLuta(dt: number, f: eco.Forca): void {
    const l = this.luta!
    if (this.respiro > 0) {
      this.respiro -= dt
      return
    }
    if (!l.fim) {
      passoLuta(l, dt, this.ajuda(f))
      if (l.alvos.some((a) => a.tipo === 'conta')) {
        this.contaAgora += dt
        this.e.contadores.contaPendurada = Math.max(this.e.contadores.contaPendurada, this.contaAgora)
      } else this.contaAgora = 0
    }
    if (!l.fim) return
    const r = this.resultado
    if (r) {
      r.idade += dt
      if (r.idade >= r.dura) this.fecharResultado()
      return
    }
    if (l.fim === 'derrota' || !l.chefe || l.jeito === 'bravo') return this.apurar(l)
    if (this.fechando === 0) {
      this.fechando = l.truque === 'ultima' ? 2.4 : FECHAMENTO
      this.avisar({ tipo: 'lutaDecidida', resultado: l.fim, chefe: true })
    }
    this.fechando -= dt
    if (this.fechando <= 0) this.tomarRegiao(l)
  }

  /** Escaramuça vencida, revanche ou qualquer derrota: o prêmio cai na hora e a cena da briga conta como foi. */
  private apurar(l: Luta): void {
    const e = this.e
    const venceu = l.fim === 'vitoria'
    const revanche = l.jeito === 'bravo' ? this.apurarRevanche(l, venceu) : null
    const premio = revanche ? { berinjelas: 0, gemas: revanche.gemas } : venceu ? campanha.vencerBatalha(e).premio : { berinjelas: 0, gemas: 0 }
    if (!venceu) {
      e.contadores.derrotas++
      if (!revanche) {
        e.apanhou++
        this.feito = null // o que era hora de chamar deixou de ser
      }
    }
    if (!l.chefe && l.decorrido > 5) {
      // cada um clica no seu ritmo. Quem brigou com preguiça porque era moleza não ficou mais lento: descer pesa menos
      const medido = limitar(l.cliques / l.decorrido, 3, 12)
      e.ritmo += (medido - e.ritmo) * (medido > e.ritmo ? 0.5 : 0.2)
    }
    this.resultado = { venceu, regiao: l.regiao, etapa: l.etapa, ...premio, faltou: l.hp / l.hpMax, revanche, idade: 0, dura: venceu ? ESPERA_VITORIA : Infinity }
    e.briga = 'decidida'
    this.avisar({ tipo: 'lutaDecidida', resultado: l.fim!, chefe: l.chefe })
  }

  /** Vale o relógio, o de quem mandou o link também. O resto do jogo nem fica sabendo que ela aconteceu. */
  private apurarRevanche(l: Luta, venceu: boolean): NonNullable<ResultadoLuta['revanche']> & { gemas: number } {
    const e = this.e
    if (!venceu) return { tempo: Math.round(l.decorrido), antes: e.bravas[l.regiao], desafio: null, gemas: 0 }
    const { tempo, desafio } = campanha.cronometrar(e, l.regiao, l.decorrido)
    const { gemas, antes, skin } = campanha.vencerRevanche(e, l.regiao, tempo)
    if (l.tempo > l.tempoMax / 2) this.conceder('sem_suar')
    if (skin) this.avisar({ tipo: 'achou', skin })
    return { tempo, antes, desafio, gemas }
  }

  /** Quem fecha o jogo com o chefe já no chão venceu: a região é dela, sem esperar a comemoração acabar. */
  encerrarChefe(): void {
    const l = this.luta
    if (!l?.chefe || !l.fim || l.fim === 'derrota' || this.resultado) return
    if (l.jeito === 'bravo') this.apurar(l)
    else this.tomarRegiao(l)
  }

  /** O chefe caiu, ou a pessoa parou de clicar no último: daqui em diante é história. */
  private tomarRegiao(l: Luta): void {
    const e = this.e
    this.luta = null
    this.fechando = 0
    this.sossego = SOSSEGO.venceu
    const paz = l.fim === 'paz'
    const a = campanha.vencerBatalha(e)
    if (a.fim) {
      e.contadores.finais++
      if (paz) e.contadores.pazes++
    }
    if (a.regiao !== null) {
      const relogio = campanha.cronometrar(e, a.regiao, l.decorrido)
      e.capas[a.regiao] = { skin: e.skin, tempo: relogio.tempo }
      e.historia = { regiao: a.regiao, skin: a.skin, ...a.premio, antes: a.antes, ...relogio, paz, vistas: 0 }
    }
    this.avisar({ tipo: 'lutaFechou' })
    if (a.regiao === null) return
    if (l.correndo && l.tempo > l.tempoMax / 2) this.conceder('sem_suar')
    this.avisar({ tipo: 'regiaoCaiu', regiao: a.regiao })
    this.contarHistoria()
  }

  /** Conta a região tomada, do começo ou de onde a pessoa parou. */
  private contarHistoria(): void {
    const e = this.e
    const h = e.historia
    if (!h) return
    const { regiao, paz, tempo, desafio } = h
    const falas: Fala[] = paz ? ULTIMA.paz.map((texto) => ({ quem: 'chefe', texto })) : dialogo(regiao, 'depois', e.ciclo)
    const cenas: Cena[] = [{ tipo: 'dialogo', falas, regiao }]
    if (regiao >= QTD_REGIOES - 1) cenas.push({ tipo: 'final', paz })
    else {
      cenas.push({ tipo: 'conquista', regiao, skin: h.skin, berinjelas: h.berinjelas, gemas: h.gemas, antes: h.antes, tempo, desafio }, { tipo: 'jornal', regiao, tempo, desafio })
      const ato = atoDaRegiao(regiao + 1)
      if (ato !== atoDaRegiao(regiao)) cenas.push({ tipo: 'ato', ato })
    }
    const falta = cenas.slice(h.vistas)
    if (falta.length) this.mostrar(...falta)
    else e.historia = null
  }

  // ---------------------------------------------------------------- quem aparece na horta
  /** Praga, gente com proposta, gente com assunto: um de cada vez, e nunca junto com a dourada. */
  private passarCaso(dt: number): void {
    const { e, praga, caso } = this
    if (praga) {
      praga.idade += dt
      const ficaram = praga.bichos.filter((b) => caminho(praga, b) < 1)
      praga.fugiram += praga.bichos.length - ficaram.length
      praga.bichos = ficaram
      if (!ficaram.length) this.acabarPraga(praga)
      return
    }
    if (caso) {
      caso.idade += dt
      if (!caso.parado) caso.resta -= dt
      if (caso.resta <= 0) this.fecharCaso()
      return
    }
    const prosa = temProsa(e)
    // quem ainda nem tomou a primeira cozinha já tem bastante coisa nova pra olhar
    if (!prosa && e.regioes === 0 && e.ciclo === 1) return
    if (prosa && this.chamou !== e.regioes) {
      this.chamou = e.regioes
      e.proximoCaso = Math.min(e.proximoCaso, PROSA_VEM)
    }
    e.proximoCaso -= dt
    if (e.proximoCaso > 0 || this.sossego > 0 || this.dourada || this.pingos.length || (this.visita && this.visita.idade < 8)) return
    e.proximoCaso = entre(CASO_VEM.de, CASO_VEM.ate, this.r)
    const tipo = prosa ? 'prosa' : proximoTipo(e, this.ultimoCaso, this.r)
    this.ultimoCaso = tipo
    marcarVisto(e, `caso:${tipo}`)
    if (tipo === 'praga') {
      this.praga = novaPraga(e, this.r)
      const { ato } = this.praga
      this.avisar({ tipo: 'praga', ato, primeira: marcarVisto(e, `praga:${ato}`) })
      return
    }
    this.caso = novoCaso(e, tipo, this.r)
    this.avisar({ tipo: 'caso', caso: this.caso })
  }

  /** A pessoa foi ver o que ele quer. */
  abrirCaso(): void {
    const c = this.caso
    if (!c || c.aberto || this.cena || this.luta) return
    marcarVisto(this.e, 'atendeu') // dali em diante a mãozinha não precisa mais apontar
    if (c.tipo === 'prosa') return this.mostrar({ tipo: 'prosa', regiao: c.regiao, ...revolucao(this.e.ciclo).prosas[c.regiao] })
    c.aberto = true
    c.preco = precoDe(this.e, c)
    c.resta = c.total = ESPERA_CASO.cartao
    this.avisar({ tipo: 'casoAbriu' })
  }

  /** E fechou negócio, ou não. */
  responder(aceitou: boolean): void {
    const c = this.caso
    if (!c || c.tipo === 'prosa' || !c.aberto || c.saldo) return
    if (c.tipo === 'revanche' && aceitou) return this.revanche(c.regiao)
    if (aceitou && this.e.berinjelas < c.preco) return this.avisar({ tipo: 'semSaldo' })
    const saldo = resolver(this.e, c, aceitou, this.r)
    c.saldo = saldo
    c.resta = c.total = ESPERA_CASO.resposta
    if (saldo.safra) this.darBonus('safra', saldo.safra)
    this.avisar({ tipo: 'casoFim', caso: c, saldo })
    if (c.tipo === 'vendedor' && c.suando && !aceitou) this.conceder('suou')
  }

  /** Cansou de esperar, terminou a conversa ou a pessoa fechou o cartão. */
  fecharCaso(): void {
    if (!this.caso) return
    this.caso = null
    this.sossego = Math.max(this.sossego, SOSSEGO.caso)
    this.avisar({ tipo: 'casoFoi' })
  }

  espantar(id: number): void {
    const { e, praga } = this
    const bicho = praga?.bichos.find((b) => b.id === id)
    if (!praga || !bicho || caminho(praga, bicho) <= 0) return
    const valor = rende(e, BICHO)
    eco.colher(e, valor)
    e.contadores.bichos++
    praga.bichos = praga.bichos.filter((b) => b !== bicho)
    this.avisar({ tipo: 'bicho', bicho, praga, valor })
    if (!praga.bichos.length) this.acabarPraga(praga)
  }

  private acabarPraga({ ato, fugiram }: Praga): void {
    const valor = fugiram ? 0 : rende(this.e, LIMPOU)
    if (!fugiram) {
      eco.colher(this.e, valor)
      this.e.contadores.pragas++
    }
    this.praga = null
    this.sossego = Math.max(this.sossego, SOSSEGO.caso)
    this.avisar({ tipo: 'pragaFim', ato, fugiram, valor })
  }

  // ---------------------------------------------------------------- berinjela dourada
  private passarDourada(dt: number, f: eco.Forca): void {
    const e = this.e
    for (const p of this.pingos) p.y += p.vy * dt
    if (this.pingos.some((p) => p.y > 190)) this.pingos = this.pingos.filter((p) => p.y <= 190)
    const d = this.dourada
    if (d) {
      d.idade += dt
      d.resta -= dt
      if (d.resta > 0) return
      this.dourada = null
      const guardou = e.mel < quantas(e, 'colmeia')
      if (guardou) e.mel++
      else e.contadores.douradasPerdidas++
      e.proximaDourada = entre(DOURADA_VEM.de, DOURADA_VEM.ate, this.r)
      this.avisar({ tipo: 'douradaFoi', guardou })
      return
    }
    e.proximaDourada -= dt * f.douradaFrequencia
    if (e.proximaDourada > 0 || this.caso || this.praga) return
    this.dourada = { x: entre(-0.8, 0.8, this.r), y: entre(52, 104, this.r), idade: 0, resta: VIDA_DOURADA }
    this.avisar({ tipo: 'douradaVeio' })
  }

  pegarDourada(): void {
    if (!this.dourada) return
    this.dourada = null
    this.e.proximaDourada = entre(DOURADA_VEM.de, DOURADA_VEM.ate, this.r)
    this.sortearDourada(false)
  }

  /** Abre uma das que a Colmeia guardou, na hora em que a pessoa quiser. */
  usarMel(): void {
    const e = this.e
    if (!e.mel || this.cena || this.luta || this.noTitulo) return
    e.mel--
    e.contadores.mel++
    this.sortearDourada(true)
  }

  private sortearDourada(mel: boolean): void {
    const e = this.e
    const f = eco.forca(e)
    e.contadores.douradas++
    const s = this.r()
    let efeito: EfeitoDourado = s < 0.36 ? 'safra' : s < 0.56 ? 'dedo' : s < 0.84 ? 'achado' : s < 0.94 ? 'xepa' : 'chuva'
    if (e.regioes === 0 && (efeito === 'xepa' || efeito === 'chuva')) efeito = 'achado'
    let valor = 0
    let segundos = 0
    if (efeito === 'achado') {
      const p = eco.producaoBase(e, f)
      valor = Math.ceil(13 + Math.min(e.berinjelas * 0.15 + p * 60, p * 600))
      eco.colher(e, valor)
    } else if (efeito === 'chuva') {
      this.pingos = Array.from({ length: 16 }, () => ({ id: this.proximoPingo++, x: entre(-0.85, 0.85, this.r), y: entre(-120, 20, this.r), vy: entre(26, 42, this.r) }))
    } else {
      segundos = { safra: 30, dedo: 10, xepa: 20 }[efeito] * f.douradaDuracao * (mel ? f.propolis : 1)
      this.darBonus(efeito, segundos)
    }
    this.avisar({ tipo: 'douradaPegou', efeito, valor, segundos, mel })
  }

  /** Pegou outro igual antes de o primeiro acabar: soma. */
  private darBonus(tipo: TipoBonus, segundos: number): void {
    const ja = this.e.bonus.find((b) => b.tipo === tipo)
    const resta = Math.min(BONUS_MAXIMO, (ja?.resta ?? 0) + segundos)
    if (ja) ja.resta = ja.total = resta
    else this.e.bonus.push({ tipo, resta, total: resta })
  }

  pegarPingo(id: number): void {
    const p = this.pingos.find((o) => o.id === id)
    if (!p) return
    this.pingos = this.pingos.filter((o) => o !== p)
    const f = eco.forca(this.e)
    const valor = Math.ceil(eco.producaoBase(this.e, f) * 12 + eco.valorClique(this.e, f) * 5)
    eco.colher(this.e, valor)
    this.avisar({ tipo: 'pingo', valor, x: p.x, y: p.y })
  }

  // ---------------------------------------------------------------- achados
  lerPlaca(): void {
    if (this.cena || this.luta || this.resultado) return
    const mudou = placaMudou(this.e)
    marcarVisto(this.e, chaveDaPlaca(this.e))
    if (pedeAPlaca(this.e)) marcarVisto(this.e, LEU_NA_MISSAO)
    this.mostrar({ tipo: 'placa' })
    if (mudou) this.conceder('placa')
  }

  cutucarRaposa(): void {
    const e = this.e
    if (!eco.temRaposa(e)) return
    const vez = ++e.contadores.raposa
    const acordou = vez >= 10
    const ganhou = acordou && !e.skins.includes('raposa')
    if (ganhou) e.skins.push('raposa')
    this.avisar({ tipo: 'raposa', vez, acordou, ganhou })
  }

  /** Quantas fatias do panetone de hoje já foram, ou nada fora da época. Ele chega junto com a aba das skins, onde mora o brinde. */
  get panetone(): number | null {
    const hoje = new Date(this.agora())
    if (!ehNatal(hoje) || !PORTAS.skins.aberta(this.e)) return null
    const p = this.e.panetone
    return p?.dia === diaDe(hoje) ? p.fatias : 0
  }

  comerPanetone(): void {
    const ja = this.panetone
    if (ja === null || this.cena || this.luta || this.noTitulo) return
    if (ja >= FATIAS) return this.avisar({ tipo: 'panetone', fatias: FATIAS, valor: 0, ganhou: false })
    const e = this.e
    const fatias = ja + 1
    e.panetone = { dia: diaDe(new Date(this.agora())), fatias }
    const f = eco.forca(e)
    const valor = Math.ceil(eco.producaoBase(e, f) * 45 + eco.valorClique(e, f) * 10)
    eco.colher(e, valor)
    const ganhou = fatias === FATIAS && !e.skins.includes('noel')
    if (ganhou) e.skins.push('noel')
    this.avisar({ tipo: 'panetone', fatias, valor, ganhou })
  }

  compartilhou(): void {
    this.e.contadores.compartilhou++
  }

  /** A pessoa chegou pelo link de alguém. Quem já fez melhor não tem o que bater. */
  desafiar(d: Desafio): void {
    if ((this.e.tempos[d.regiao] ?? Infinity) >= d.segundos) this.e.desafio = d
  }

  /** Abre de novo uma edição da Folha, do jeito que ela saiu. */
  abrirEdicao(regiao: number): void {
    this.mostrar({ tipo: 'jornal', regiao, tempo: this.e.capas[regiao].tempo, desafio: null, arquivo: true })
  }

  /** A conversa inteira com um chefe que já caiu, no lugar do que estiver aberto. */
  reverConversa(regiao: number): void {
    const antes = [...dialogo(regiao, 'antes', this.e.ciclo), ENTRE_AS_DUAS]
    this.fila.push({ tipo: 'dialogo', falas: [...antes, ...dialogo(regiao, 'depois', this.e.ciclo)], regiao, viraNa: antes.length })
    this.avancarCena()
  }

  /** E a prosa daquela região, com quem veio até a horta. */
  reverProsa(regiao: number): void {
    this.fila.push({ tipo: 'prosa', regiao, ...revolucao(this.e.ciclo).prosas[regiao] })
    this.avancarCena()
  }

  /** A pessoa abriu o jogo de novo: acerta as contas com a raposa e continua o que ficou pela metade. */
  retomar(): void {
    const e = this.e
    this.voltar()
    if (e.briga === 'valendo') this.avisar({ tipo: 'largou', regiao: e.regioes, etapa: e.etapa })
    e.briga = null
    this.contarHistoria()
    // replantou e saiu antes do primeiro clique: o ciclo ainda não começou
    if (e.ciclo > 1 && e.regioes === 0 && e.cliquesCiclo === 0) this.comecarCiclo()
  }

  /** Segundos de jogo fechado que ainda não entraram na conta. */
  private get fora(): number {
    return this.e.salvoEm ? (this.agora() - this.e.salvoEm) / 1000 - this.naCapa : 0
  }

  /** O que a raposa tem pra entregar quando a pessoa entrar. */
  get guardado(): number {
    return this.fora < AUSENCIA ? 0 : eco.ganhoAusente(this.e, this.fora).ganho
  }

  /** Credita o que a fazenda fez com o jogo fechado. */
  voltar(): void {
    const e = this.e
    const { fora } = this
    this.naCapa = 0
    if (fora < 60) return
    // o troféu de quem voltou aumenta a produção: a conta é de antes dele, a mesma que a capa mostrou
    const { segundos, ganho } = eco.ganhoAusente(e, fora)
    if (fora >= 8 * 3600) this.conceder('voltou')
    eco.colher(e, ganho)
    const mel = eco.forca(e).abelhas ? Math.min(quantas(e, 'colmeia') - e.mel, Math.floor(fora / 3600)) : 0
    e.mel += mel
    if (fora < AUSENCIA) return
    if (ganho >= 1) this.mostrar({ tipo: 'ausencia', segundos, dormiu: segundos < fora, ganho, mel, onde: fora >= MUITO_FORA ? ondeParou(e) : '' })
    // a fazenda ficou parada: uma vez só, conta quem resolve isso
    else if (eco.melhoriaVisivel(e, MELHORIA.get('raposa')!) && marcarVisto(e, 'semVigia')) this.mostrar({ tipo: 'semVigia' })
  }

  // ---------------------------------------------------------------- replantio
  replantar(): void {
    if (this.e.regioes < QTD_REGIOES) return
    // quem replanta direto do convite não parou na horta pra receber pelo que acabou de cumprir
    this.pagarMissoes()
    this.darTrofeus()
    this.e = campanha.replantar(this.e)
    this.luta = null
    this.resultado = null
    this.dourada = null
    this.pingos = []
    this.visita = null
    this.caso = null
    this.praga = null
    this.fila = []
    this.avisar({ tipo: 'replantou', ciclo: this.e.ciclo })
    this.comecarCiclo()
  }

  private comecarCiclo(): void {
    const cenas: Cena[] = [{ tipo: 'banco', comecando: true }, { tipo: 'abertura' }]
    // é outra revolução: ela também começa com o cartão do primeiro ato
    if (ehSegunda(this.e.ciclo)) cenas.push({ tipo: 'ato', ato: 1 })
    this.mostrar(...cenas)
  }
}
