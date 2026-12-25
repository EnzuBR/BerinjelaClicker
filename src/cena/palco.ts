// O canvas do jogo: escala em pixel inteiro, câmera, toque, tremor, troca de cena e filtros.
import { PRAGAS } from '../dados/acontecimentos'
import { CONSTRUCOES, PRIMEIRO_PRESENTE, quantas } from '../dados/construcoes'
import { faltaPraVirar, falaDoPanetone, noiteDaVirada, VOTOS } from '../dados/datas'
import { falar } from '../dados/legumes'
import { SEM_PAREDE, TINTA_FRESCA } from '../dados/reformas'
import { REGIOES } from '../dados/regioes'
import { SEM_CABIDE, type Skin } from '../dados/skins'
import { DEDO_VEZES, SAFRA_VEZES } from '../jogo/economia'
import type { EfeitoDourado, EventoJogo, Jogo } from '../jogo/motor'
import { curto } from '../jogo/numeros'
import { quandoPintar, type Pincel, type Tela } from './atlas'
import { Batalha } from './batalha'
import { Fazenda, type Toque } from './fazenda'
import { filtrar, skinAtual } from './heroi'
import { ALTURA_CENA, emPe, fundoDaHorta, medirTela, mirar, montarFundo } from './janela'
import { Particulas } from './particulas'
import { Placas, type Caixa } from './placas'
import type { Visao } from './visao'

/** em pixels de CSS, numa tela pequena (palco.css) */
const ALTURA_PLACAR = 98
/** dos pés até a ponta do chapéu mais alto, com o pedaço de chão que fica embaixo dela */
const ALTURA_DELA = 80
/** o tanto de chão que dá pra tapar sem encostar nos pés de ninguém */
const CHAO = 20

/** O que a dourada deu, em letra grande no meio do palco, e o que isso muda. */
export const DOURADA: Record<EfeitoDourado, [string, string]> = {
  safra: ['Safra Boa', `produção ${SAFRA_VEZES}x`],
  dedo: ['Dedo de Ouro', `clique ${DEDO_VEZES}x`],
  xepa: ['Hora da Xepa', 'tudo 25% mais barato'],
  achado: ['Achado', ''],
  chuva: ['Chuva', 'pegue antes que caia'],
}

/** O que ela fala pra quem mexe com a raposa, conforme a insistência. */
const DEIXA_DORMIR: Record<number, string> = {
  1: 'Shhh! Ela trabalha quando você sai.',
  4: 'Turno da noite. Deixa ela dormir.',
  7: 'Se ela acordar, a culpa é sua.',
  10: 'Eu avisei.',
  12: 'Acordou. Agora conta uma história.',
  20: 'Ela vai cobrar hora extra.',
}

export class Palco {
  readonly fazenda = new Fazenda()
  readonly batalha = new Batalha()
  readonly part = new Particulas()
  private placas = new Placas()
  /** qual fala do diálogo está na tela, e quantas letras dela já saíram (a interface avança) */
  passoFala = 0
  letras = 0
  /** na capa, em pixels de CSS: até onde desce o nome do jogo, e a altura que os botões ocupam embaixo */
  capa = 0
  rodape = 0
  /** até onde descem as barras da briga e o cartão da missão, em pixels de CSS */
  barras = 0
  cartao = 0
  /** a largura das barras, e quanto o "Pular" da conversa toma do canto de cima: pro lado e pra baixo */
  larguraBarras = 0
  canto: [number, number] = [0, 0]
  /** quanto do palco a faixa do fim da briga tapa, em pixels de CSS */
  faixa = 0
  private g: Pincel
  private w = 200
  private h = 160
  /** pixels de CSS em um pixel do jogo */
  private px = 3
  /** altura do placar e da missão quando eles tomam a largura toda */
  private placar = 0
  /** chão a mais embaixo dela, pro botão do título não tapar ninguém */
  private folga = 0
  /** no fim da briga a cena sobe, e a faixa fica embaixo dos pés: o quanto já subiu, e as linhas de chão que o fundo tem de reserva pra isso */
  private sobe = 0
  private reserva = 0
  private t = 0
  private tremor = 0
  private fundo: Tela | null = null
  private fundoDe = ''
  private escuro = false
  /** último número da contagem regressiva do ano */
  private contado = 0
  private iris = 9
  /** quem está relendo já passou pra conversa de depois da briga */
  private virou = false
  /** cliques até ela puxar assunto de novo, e o instante antes do qual ela fica quieta: quem clica depressa ouviria uma fala atrás da outra */
  private proximaFala = 60
  private quieta = 0
  /** as falas que esta skin ainda não disse nesta rodada, e a última que saiu */
  private saco: { de: string; falas: string[]; ultima: string } = { de: '', falas: [], ultima: '' }
  /** o bilhete de quem voltou está na tela, e a raposa ainda não foi deitar */
  private rendendo = false
  private calmo = matchMedia('(prefers-reduced-motion: reduce)')
  private observador: ResizeObserver

  constructor(readonly tela: HTMLCanvasElement, readonly jogo: Jogo) {
    this.g = tela.getContext('2d')!
    quandoPintar(() => { this.fundo = null })
    tela.addEventListener('pointerdown', (ev) => this.apontar(ev))
    tela.addEventListener('contextmenu', (ev) => ev.preventDefault())
    this.observador = new ResizeObserver(() => {
      // mudou de tamanho: o navegador apagou o canvas, então pinta de novo no mesmo quadro
      if (this.medir()) this.quadro(0)
    })
    this.observador.observe(tela.parentElement!)
    jogo.ouvir((ev) => this.ouvir(ev))
    this.medir()
  }

  /**
   * No celular aproxima; na tela grande mostra mais fazenda. A escala sai da altura do palco com o rodapé junto:
   * o rodapé muda entre a horta, a conversa e a briga, e ninguém pode mudar de tamanho por causa disso.
   */
  medir(): boolean {
    const pai = this.tela.parentElement!
    const largo = pai.clientWidth >= 640
    const alto = pai.parentElement!.clientHeight
    const { jogo } = this
    // no celular em pé o placar e a missão cobrem o alto do palco: a horta mostra mais céu pra sobrar algum
    const horta = emPe.matches && !jogo.luta && jogo.cena?.tipo !== 'dialogo'
    // larga e baixa ao mesmo tempo, a de 156 deixaria todo mundo em miniatura
    const cena = largo && !(horta && alto < 312) ? 156 : horta ? 140 : 124
    // na capa ela tem que caber no vão entre o nome do jogo e o botão
    const vao = jogo.noTitulo ? alto - this.capa - this.rodape - 8 : 0
    const m = medirTela(this.tela, 124, vao > 0 ? Math.max(cena, (alto * ALTURA_DELA) / vao) : cena, alto)
    const folga = jogo.noTitulo ? Math.max(0, Math.ceil((this.rodape + 8) / m.px) - 2) : 0
    const mudou = m.mudou || folga !== this.folga
    this.w = m.w
    this.h = m.h
    this.px = m.px
    this.placar = largo ? 0 : Math.ceil(ALTURA_PLACAR / m.px)
    this.folga = folga
    if (mudou) {
      this.fundo = null
      this.placas.soltar()
    }
    this.g.imageSmoothingEnabled = false
    return mudou
  }

  private visao(dt = 0): Visao {
    const calmo = this.calmo.matches
    const hw = Math.floor(this.w / 2)
    this.part.reduzido = calmo
    this.part.hw = hw
    this.part.placa = skinAtual(this.jogo.e.skin).filtro !== undefined
    const topo = ALTURA_CENA - this.h + this.erguida
    const tecla = document.documentElement.dataset.entrada === 'tecla'
    const cartao = topo + Math.ceil(this.cartao / this.px)
    // missão de três linhas desce mais do que o placar
    const livre = this.jogo.luta ? topo + Math.ceil(this.barras / this.px) : this.placar ? Math.max(topo + this.placar, cartao) : topo
    return { g: this.g, hw, topo, livre, cartao, placas: this.placas.caixas, t: this.t, dt, jogo: this.jogo, part: this.part, calmo, tecla, hoje: new Date(this.jogo.agora()), escuro: this.escuro }
  }

  /** O que vai por cima da cena: as barras da briga, a manchete de quem venceu ou o "Pular" da conversa. */
  private tapado({ hw, topo, livre }: Visao): Caixa[] {
    const { jogo, px } = this
    if (!jogo.luta) return [{ x0: hw - Math.ceil(this.canto[0] / px), x1: hw + 1, y0: topo, y1: topo + Math.ceil(this.canto[1] / px) }]
    const meia = Math.ceil(this.larguraBarras / 2 / px)
    // venceu: as barras somem, e a placa que estava atrás delas espera o "Nocaute!" sair da frente
    return jogo.luta.fim === 'vitoria' ? this.part.grito : [{ x0: -meia, x1: meia, y0: topo, y1: livre }]
  }

  /** Quantas linhas a cena está acima do pé da tela. */
  private get erguida(): number {
    return this.folga + Math.round(this.sobe)
  }

  // ---------------------------------------------------------------- toque
  private apontar(ev: PointerEvent): void {
    if (ev.pointerType === 'mouse' && ev.button !== 0) return
    ev.preventDefault()
    const r = this.tela.getBoundingClientRect()
    const x = ((ev.clientX - r.left) / r.width) * this.w - Math.floor(this.w / 2)
    const y = ((ev.clientY - r.top) / r.height) * this.h + ALTURA_CENA - this.h + this.erguida
    this.tocar(x, y)
  }

  private tocar(x: number, y: number): void {
    const { jogo } = this
    if (jogo.noTitulo) {
      if (this.fazenda.nela(x, y)) jogo.cutucar()
      return
    }
    if (jogo.cena) return
    if (jogo.luta) {
      jogo.clicar(x, y)
      return
    }
    const o: Toque = this.fazenda.tocar(x, y, this.visao())
    if (o === 'dourada') jogo.pegarDourada()
    else if (o === 'visita') { if (!this.fazenda.apressar(jogo.visita!)) jogo.lutar() }
    else if (o === 'placa') jogo.lerPlaca()
    else if (o === 'raposa') jogo.cutucarRaposa()
    else if (o === 'panetone') jogo.comerPanetone()
    else if (o === 'caso') jogo.abrirCaso()
    else if (o === 'colmeia') jogo.usarMel()
    else if (o === 'heroi') jogo.clicar(x, y)
    else if ('bicho' in o) jogo.espantar(o.bicho)
    else jogo.pegarPingo(o.pingo)
  }

  // ---------------------------------------------------------------- reação
  /** Uma fala da skin sem repetir: a primeira só volta depois que a última saiu. */
  private sortearFala(s: Skin): string {
    const { saco } = this
    if (saco.de !== s.id || !saco.falas.length) {
      saco.falas = s.falas.map((f) => [Math.random(), f] as const).sort((a, b) => a[0] - b[0]).map(([, f]) => f)
      if (saco.falas.at(-1) === saco.ultima) saco.falas.reverse()
      saco.de = s.id
    }
    return (saco.ultima = saco.falas.pop()!)
  }

  private tremer(f: number): void {
    if (!this.calmo.matches && this.jogo.e.opcoes.tremer) this.tremor = Math.max(this.tremor, f)
  }

  private ouvir(ev: EventoJogo): void {
    const { jogo, part, fazenda } = this
    const e = jogo.e
    const v = this.visao()
    const falarAqui = (s: string): string => falar(s, e.ciclo)
    // a manchete ocupa o lugar do balão da Beri: ela fica quieta uns segundos
    const gritar = (s: string, sub: string, total = 1.9): void => {
      fazenda.calar()
      this.proximaFala = Math.max(this.proximaFala, e.contadores.cliques + 40)
      part.manchete(s, Math.max(v.livre + 5, 78), { total, sub })
    }
    switch (ev.tipo) {
      case 'colheu': {
        const s = skinAtual(e.skin)
        const x = ev.x ?? (Math.random() - 0.5) * 30
        const y = ev.y ?? 118
        fazenda.cutucar()
        // na noite da virada, quem clica no céu solta um rojão
        if (y < 100 && noiteDaVirada(v.hoje)) fazenda.fogos.lancar(x, y)
        const n = ev.critico ? 6 : Math.random() < 0.5 ? 2 : 1
        for (let i = 0; i < n; i++) part.soltar(s.particulas[Math.floor(Math.random() * s.particulas.length)], (Math.random() - 0.5) * 22, 128, 1, s.voo)
        if (e.opcoes.numeros) part.numero(`+${curto(ev.valor)}`, x, y - 16, ev.critico ? '#ffe36b' : '#ffffff', { total: ev.critico ? 1.2 : 0.85 })
        if (ev.critico) this.tremer(0.5)
        if (e.contadores.cliques >= this.proximaFala && this.t >= this.quieta && !fazenda.falando(jogo)) {
          this.proximaFala = e.contadores.cliques + 130 + Math.floor(Math.random() * 110)
          this.quieta = this.t + 20
          fazenda.dizer(falarAqui(this.sortearFala(s)))
        }
        break
      }
      case 'cutucou': {
        const s = skinAtual(e.skin)
        fazenda.cutucar(true)
        part.soltar(s.particulas[0], (Math.random() - 0.5) * 22, 128, 1, s.voo)
        break
      }
      case 'pingo':
        part.numero(`+${curto(ev.valor)}`, ev.x * v.hw, ev.y - 8, '#e3c8ff')
        part.estilhaco(['#a689f2', '#6352ad', '#b9e06b'], ev.x * v.hw, ev.y, 7)
        break
      case 'douradaFoi':
        if (ev.guardou) fazenda.guardar()
        break
      case 'maozinha':
        fazenda.clicaram(quantas(e, 'maozinha'))
        if (e.opcoes.numeros) part.numero(`+${curto(ev.valor)}`, 26, 124, ev.critico ? '#ffe36b' : '#ffffff', { total: ev.critico ? 1.2 : 0.85 })
        if (ev.critico) part.soltar('p_estrela', 15, 138, 3)
        break
      case 'presente': {
        if (ev.primeiro) fazenda.dizerDepois(falarAqui(PRIMEIRO_PRESENTE), 4)
        // na briga e na conversa ele trabalha sem plateia
        if (jogo.luta || jogo.cena || !fazenda.ganhar()) break
        const [x, y] = fazenda.lugar('espantalho', v.hw)
        // quem para na frente dele tapa o que ele deu
        if (e.opcoes.numeros && !fazenda.falando(jogo)) part.numero(`+1 ${falarAqui(CONSTRUCOES[ev.qual].nome)}`, x, y - 16, '#b9e06b', { total: 1.6, sobe: 14 })
        break
      }
      case 'douradaPegou': {
        const [titulo, efeito] = DOURADA[ev.efeito]
        if (ev.mel) {
          const [x, y] = fazenda.lugar('colmeia', v.hw)
          part.soltar('p_brilho', x, y - 38, 8, 'sobe', { total: 0.7 })
        }
        part.soltar('p_estrela', 0, 110, 14)
        part.estilhaco(['#ffe36b', '#fff6b8', '#ffffff'], 0, 110, 22, 1.6)
        gritar(`${titulo}!`, ev.efeito === 'achado' ? `+${curto(ev.valor)}` : efeito)
        this.tremer(0.6)
        break
      }
      case 'comprou':
        if (ev.oque === 'melhoria' && ev.id === 'raposa') {
          part.soltar('p_poeira', v.hw * 0.3, 172, 6, 'sobe')
          fazenda.acordarRaposa(2)
          fazenda.dizer('Ela dorme enquanto você joga e vigia quando você sai.', 5)
        } else if (ev.oque === 'reforma') { if (!fazenda.falando(jogo)) fazenda.dizer(TINTA_FRESCA) } else if (ev.oque !== 'construcao') part.soltar('p_brilho', 0, 124, 8, 'sobe')
        else {
          for (let i = 0; i < 5; i++) part.soltar('p_poeira', (Math.random() * 2 - 1) * v.hw * 0.8, 150, 1, 'sobe', { total: 0.5 })
          // a primeira entra na hora: senão a pessoa compra e fica esperando a volta dela
          if (CONSTRUCOES[Number(ev.id)].id === 'kombi' && quantas(e, 'kombi') === ev.qtd) fazenda.chamarKombi(v.t, -20)
        }
        break
      case 'skin': {
        const s = skinAtual(ev.id)
        part.soltar('p_fumaca', 0, 130, 10, 'sobe')
        part.soltar(s.particulas[0], 0, 124, 8, s.voo)
        fazenda.cutucar()
        fazenda.dizer(falarAqui(s.falas[0]))
        break
      }
      case 'pintou':
        // ela já sai da fumaça pintada, no meio da horta, onde dá pra ver a tinta
        if (ev.obra === 'kombi') fazenda.chamarKombi(v.t, v.hw * 0.4)
        for (const [x, y] of fazenda.ondeObra(ev.obra, v)) {
          part.soltar('p_fumaca', x, y - 14, 10, 'sobe')
          part.soltar('p_brilho', x, y - 22, 8, 'sobe', { total: 0.7 })
        }
        break
      case 'zerouLoja':
        fazenda.fogos.festa()
        gritar('Fechou a loja!', ev.loja === 'skins' ? SEM_CABIDE : SEM_PAREDE, 4)
        break
      case 'missao':
        part.soltar('p_estrela', 0, 112, 6)
        break
      case 'raposa': {
        const fala = DEIXA_DORMIR[ev.vez]
        if (fala) fazenda.dizer(fala)
        if (ev.acordou) fazenda.acordarRaposa(3)
        else part.soltar('p_z', v.hw * 0.3 + 8, 158, 2, 'sobe')
        break
      }
      case 'panetone': {
        const [x, y] = fazenda.lugar('panetone', v.hw)
        fazenda.dizer(falarAqui(falaDoPanetone(ev.fatias, ev.valor > 0, ev.ganhou, e.skins.includes('noel'), v.hoje)))
        if (!ev.valor) break
        part.numero(`+${curto(ev.valor)}`, x, y - 26, '#ffe36b', { total: 1.1 })
        part.soltar('p_farelo', x, y - 12, 7)
        if (ev.ganhou) for (const p of ['p_presente_0', 'p_presente_1', 'p_estrela']) part.soltar(p, x, y - 10, 4)
        break
      }
      case 'anoNovo':
        fazenda.fogos.festa()
        gritar(`Feliz ${ev.ano}!`, falarAqui(VOTOS), 5)
        break
      case 'praga':
        if (ev.primeira) fazenda.dizer(PRAGAS[ev.ato].fala, 4)
        break
      case 'bicho': {
        const { x, y } = fazenda.ondeBicho(ev.praga, ev.bicho, v)
        part.numero(`+${curto(ev.valor)}`, x, y - 14, '#e3c8ff')
        if (ev.praga.ato === 3) part.estilhaco(['#ffffff', '#a9b0c2', '#d8394a'], x, y, 10)
        else {
          part.soltar('p_poeira', x, y + 4, 4)
          part.soltar(`projetil_${ev.bicho.id % 4}`, x, y - 4)
        }
        break
      }
      case 'pragaFim': {
        const { limpo, levaram: [levaram, quanto] } = PRAGAS[ev.ato]
        if (ev.fugiram) gritar(`${levaram} ${ev.fugiram}`, quanto)
        else gritar(limpo, `+${curto(ev.valor)}`)
        break
      }
      case 'casoFim': {
        const [x, y] = fazenda.lugar('caso', v.hw)
        const { valor, bom, safra } = ev.saldo
        if (valor > 0) {
          part.numero(`+${curto(valor)}`, x, y - 46, '#ffe36b', { total: 1.2 })
          part.soltar('p_estrela', x, y - 24, 6)
        }
        if (safra) gritar(`${DOURADA.safra[0]}!`, DOURADA.safra[1])
        if (bom === false && ev.caso.tipo === 'vendedor') {
          part.soltar('p_fumaca', x, y - 18, 12)
          fazenda.sumir(ev.caso)
        }
        break
      }
      case 'cena':
        // quem vai conversar não leva junto o que ainda voava na horta
        if (jogo.cena?.tipo === 'dialogo' || jogo.cena?.tipo === 'prosa') part.limpar()
        // quem chega antes de o turno acabar ainda pega ela de pé
        if (this.rendendo && !jogo.cena) fazenda.acordarRaposa(4)
        this.rendendo = jogo.cena?.tipo === 'ausencia' && !jogo.cena.dormiu
        break
      case 'lutaComecou':
        part.limpar()
        fazenda.esvaziar()
        // quem já estava na cena (veio da conversa ou da briga anterior) não entra de novo
        this.batalha.comecar(jogo.luta!, e.ciclo, this.fundoDe === this.lugar(), ev.apresentado)
        break
      case 'luta':
        this.tremer(this.batalha.ouvir(ev.ev, v))
        break
      case 'lutaDecidida':
        this.batalha.decidir(ev.resultado, v)
        this.tremer(ev.resultado === 'vitoria' ? 1 : 0.4)
        break
      case 'lutaFechou':
        part.limpar()
        break
    }
  }

  // ---------------------------------------------------------------- desenho
  /** O que está em cartaz: a fazenda do ato, uma batalha ou uma conversa. */
  private lugar(): string {
    const { jogo } = this
    const c = jogo.cena
    if (c?.tipo === 'dialogo') return REGIOES[c.regiao].cenario
    if (jogo.luta) return REGIOES[jogo.luta.regiao].cenario
    return fundoDaHorta(jogo.e)
  }

  /** Os últimos dez segundos do ano, em letra grande, pra quem está na fazenda. */
  private contar(v: Visao): void {
    const s = Math.ceil(faltaPraVirar(v.hoje))
    if (s > 10 || s === this.contado || v.jogo.noTitulo) return
    this.contado = s
    v.part.manchete(String(s), Math.max(v.livre + 5, 78), { total: 0.95 })
  }

  quadro(dt: number): void {
    this.t += dt
    if (this.folga && !this.jogo.noTitulo) {
      this.medir()
      this.iris = 0
    }
    const { g, jogo, w, h } = this
    const nome = this.lugar()
    if (nome !== this.fundoDe) {
      if (this.fundoDe) this.iris = 0
      this.fundoDe = nome
      this.fundo = null
    }
    // no terceiro ato já é sempre noite
    const escuro = /^fazenda_[12]/.test(nome) && noiteDaVirada(new Date(jogo.agora()))
    if (escuro !== this.escuro) {
      this.escuro = escuro
      this.fundo = null
    }
    const falta = jogo.resultado ? Math.max(0, Math.ceil(this.faixa / this.px) - CHAO) : 0
    if (falta > this.reserva) {
      this.reserva = falta
      this.fundo = null
    }
    const passo = this.calmo.matches ? Infinity : dt * 60
    this.sobe = falta > this.sobe ? Math.min(falta, this.sobe + passo) : Math.max(falta, this.sobe - passo)
    const sobe = Math.round(this.sobe)
    this.fundo ??= montarFundo(nome, w, h + this.reserva, this.folga + this.reserva, escuro)
    this.tremor = Math.max(0, this.tremor - dt * 4)
    const f = this.tremor
    const dx = f ? Math.round((Math.random() * 2 - 1) * 2.4 * f) : 0
    const dy = f ? Math.round((Math.random() * 2 - 1) * 2 * f) : 0
    g.setTransform(1, 0, 0, 1, 0, 0)
    g.drawImage(this.fundo, 0, -sobe)
    if (dx || dy) g.drawImage(this.fundo, dx, dy - sobe)
    mirar(g, w, h, dx, dy - this.erguida)
    const v = this.visao(dt)
    // enquanto a cortina abre, a interface ainda está se arrumando: vale a primeira escolha feita depois dela
    if (this.iris < 0.45) this.placas.soltar()
    this.placas.pintar(g, nome, { x0: -v.hw, x1: w - v.hw, y0: v.topo, y1: ALTURA_CENA }, this.tapado(v))
    this.part.passar(dt)
    const c = jogo.cena
    const filtro = skinAtual(jogo.e.skin).filtro
    const naHorta = c?.tipo !== 'dialogo' && !jogo.luta
    if (c?.tipo === 'dialogo') {
      const { falas, regiao, viraNa } = c
      const virou = viraNa === undefined ? jogo.e.regioes > regiao : this.passoFala >= viraNa
      const de = virou && viraNa ? viraNa : 0
      if (viraNa !== undefined && virou !== this.virou) {
        this.virou = virou
        if (virou) this.iris = 0
      }
      this.batalha.conversar(v, regiao, falas.slice(de), this.passoFala - de, virou)
    }
    else if (jogo.luta) this.batalha.pintar(v)
    else {
      this.contar(v)
      this.fazenda.pintar(v, filtro !== undefined, c?.tipo === 'prosa' ? { quem: c.quem, falas: c.falas.slice(0, this.passoFala + 1), letras: this.letras } : null)
    }
    g.setTransform(1, 0, 0, 1, 0, 0)
    if (filtro) {
      this.filtro(filtro)
      if (naHorta) {
        // num mundo de uma cor só, a dourada continua dourada: é pra achar
        mirar(g, w, h, dx, dy - this.erguida)
        this.fazenda.douradas(v)
        g.setTransform(1, 0, 0, 1, 0, 0)
      }
    }
    this.iris += dt
    if (this.iris < 0.45 && !v.calmo) this.pintarIris(this.iris / 0.45)
  }

  /** A troca de cena abre em círculo, como desenho antigo. */
  private pintarIris(k: number): void {
    const { g, w, h } = this
    const r = k ** 1.6 * Math.hypot(w, h) * 0.62
    const cy = h - 34
    g.fillStyle = '#140c22'
    for (let y = 0; y < h; y++) {
      const m = Math.abs(y - cy) < r ? Math.floor(Math.sqrt(r * r - (y - cy) ** 2)) : 0
      const a = Math.floor(w / 2) - m
      g.fillRect(0, y, Math.max(0, a), 1)
      g.fillRect(Math.floor(w / 2) + m, y, w, 1)
    }
  }

  private filtro(qual: 'portatil' | 'cinema'): void {
    const { g, w, h } = this
    const im = g.getImageData(0, 0, w, h)
    filtrar(im.data, qual)
    g.putImageData(im, 0, 0)
    if (qual !== 'cinema' || this.calmo.matches) return
    // risco e poeira de película velha
    g.fillStyle = 'rgba(240,232,210,.35)'
    if (Math.floor(this.t * 9) % 5 === 0) g.fillRect(Math.floor(Math.random() * w), 0, 1, h)
    for (let i = 0; i < 3; i++) g.fillRect(Math.floor(Math.random() * w), Math.floor(Math.random() * h), 1, 1 + Math.floor(Math.random() * 2))
    g.fillStyle = `rgba(20,16,12,${0.04 + Math.random() * 0.06})`
    g.fillRect(0, 0, w, h)
  }
}
