// O palco das batalhas. A regra toda está em jogo/luta.ts; aqui só se mostra (e se exagera).
import { ULTIMA } from '../dados/historia'
import { falar, legumeDoCiclo } from '../dados/legumes'
import { naCasaDela, PROPOSTAS, REGIOES, type Fala, type Rosto, type TipoTruque } from '../dados/regioes'
import { danoFazenda, forca } from '../jogo/economia'
import { alvoUrgente, APRESENTA, FIADO, forcaDaFazenda, LUGAR, noEscuro, TEMPO_REFRI, valorDoPonto, VOTO, type Alvo, type EventoLuta, type Luta } from '../jogo/luta'
import { curto } from '../jogo/numeros'
import { chapado, desenhar, noChao, noMeio, pratoDe, quadroSolto, QUADROS, type Pincel } from './atlas'
import { balao } from './balao'
import { sombra } from './fazenda'
import { heroi, LADO, MEIO, PE, skinAtual } from './heroi'
import { MANCHETE } from './particulas'
import { vao } from './placas'
import { tecla } from './tecla'
import { escrever, letreiro } from './texto'
import type { Visao } from './visao'

const PREFIXO: Record<TipoTruque, string> = {
  frigideira: 'neide', tomates: 'osvaldo', conta: 'jair', espuma: 'gaston', halter: 'kleber', jurados: 'jurado', aviao: 'agro', formularios: 'deputado', camadas: 'combo', mangia: 'nonna',
  votos: 'fouet', ultima: 'neide',
}
const JURADOS = ['jurado_lagrima', 'jurado_berro', 'jurado_jejum']
const FRUTAS = ['tomate', 'mamao', 'banana']
/** o que ele grita quando uma delas chega na cara de quem está comprando */
const VENDEU = ['VENDIDO!', 'VENDIDO!', 'VENDIDA!']
/** o que ele grita a cada papel que põe na mesa */
const COBRANCA = ['A CONTA!', 'OS 10%!', 'O COUVERT!']
/** e o que ele pendura nela a cada tantos golpes que leva */
const ITENS = ['CAFÉ', 'PALITO', 'GELO', 'SORRISO', 'CADEIRA']
const SUCO = [['#d8394a', '#f46a5c', '#ffa58a'], ['#ea8a2c', '#ffb84a', '#ffe08a'], ['#f2bd36', '#ffe36b', '#fff6b8']]
/** até onde desce o balão do chefe, e o do capanga */
const BALAO = [116, 98]
/** golpe que quase não entra */
const FRACO = '#9fb0cc'
/** o tanto que o número de cada golpe abre pro lado, pra não subir na frente da cara dele */
const DO_LADO = 25
const ENTRE_OS_DOIS = -9

interface Tiro {
  nome: string
  x0: number
  y0: number
  x1: number
  y1: number
  arco: number
  k: number
  dura: number
  /** do que ele se desfaz */
  cores: string[]
}
const ondeVai = ({ x0, y0, x1, y1, arco, k }: Tiro): [number, number] => [x0 + (x1 - x0) * k, y0 + (y1 - y0) * k - 4 * arco * k * (1 - k)]

export class Batalha {
  /** região e etapa de quem está na cena */
  private quem = ''
  private heroiEntra = true
  private inimigoEntra = true
  private entrou = 0
  private clarao = 0
  /** o clarão nunca passa de três por segundo, por mais rápido que a pessoa clique */
  private descansoClarao = 0
  private tranco = 0
  private bote = 9
  private toin = 0
  /** de que lado dela está a frigideira: ela apara onde a pessoa bate. Direita é 1 */
  private apara = -1
  private susto = 0
  private tiros: Tiro[] = []
  private proximoTiro = 0
  private fala = ''
  private falaResta = 0
  /** as provocações que já saíram nesta briga */
  private disse = new Set<string>()
  private queda = 0
  /** já acertou um ponto fraco desde que abriu o jogo */
  private acertou = false
  /** de que lado dele sai o próximo número: um de cada vez */
  private lado = 1
  private carimbos: { x: number; y: number; vida: number }[] = []
  /** último número da contagem de quem voltou no meio da briga */
  private contado = 0

  /** `naCena`: a tela já mostrava este lugar, então só entra andando quem ainda não estava nele. `apresentado`: já falou na fazenda. */
  comecar(l: Luta, ciclo: number, naCena: boolean, apresentado: boolean): void {
    const quem = `${l.regiao}|${l.etapa}`
    this.heroiEntra = !naCena
    this.inimigoEntra = !naCena || quem !== this.quem
    this.quem = quem
    this.entrou = 0
    this.clarao = 0
    this.tranco = 0
    this.bote = 9
    this.tiros = []
    this.queda = 0
    this.susto = 0
    this.carimbos = []
    this.contado = 0
    this.disse.clear()
    const { chefe, inimigos } = REGIOES[l.regiao]
    // a escaramuça e a revanche não têm conversa antes: quem entra se apresenta num balão
    const diz = l.jeito === 'bravo' ? chefe.volta!.entrada : l.chefe || apresentado ? '' : inimigos[l.etapa].fala
    this.dizer(falar(diz, ciclo), APRESENTA)
  }

  private piscar({ calmo }: Visao, segundos: number): void {
    if (calmo || this.descansoClarao > 0) return
    this.clarao = segundos
    this.descansoClarao = 0.36
  }

  dizer(s: string, segundos: number): void {
    this.fala = s
    this.falaResta = segundos
  }

  /** Ele tira sarro de quem caiu na pegadinha: a primeira vez sempre, e depois de vez em quando. */
  private provocar(s: string): void {
    if (this.falaResta > 0 || (this.disse.has(s) && Math.random() > 0.3)) return
    this.disse.add(s)
    this.dizer(s, 1.6)
  }

  /** Palavra que a pessoa precisa ler: sobe devagar e não passa por baixo das barras. */
  private gritar(v: Visao, s: string, x: number, y: number, cor: string, total = 1): void {
    v.part.numero(s, x, Math.max(y, v.livre + 2 + 12 * total), cor, { total, sobe: 12 })
  }

  /** De que lado dele sai o próximo número: um de cada vez, menos o que está tapado por alguma coisa pra acertar. */
  private trocarDeLado(l: Luta): number {
    const tapado = (lado: number): boolean => l.alvos.some((a) => a.tipo !== 'jurado' && a.idade >= 0 && Math.abs(a.x - LUGAR.chefe - lado * DO_LADO) < a.raio + 14 && a.y - a.raio < 112)
    if (!tapado(-this.lado) || tapado(this.lado)) this.lado = -this.lado
    return this.lado
  }

  /** Reage a tudo que a luta conta. Devolve quanto a tela deve tremer. */
  ouvir(ev: EventoLuta, v: Visao): number {
    const { part } = v
    const l = v.jogo.luta
    const cores = ['#fff6b8', '#ffe36b', '#ffffff']
    switch (ev.tipo) {
      case 'golpe': {
        const x = ev.x ?? LUGAR.chefe + (Math.random() - 0.5) * 24
        const y = ev.y ?? 118 + (Math.random() - 0.5) * 14
        this.piscar(v, 0.06)
        this.tranco = ev.critico ? 1 : 0.5
        this.bote = 0
        const forte = ev.critico || (l !== null && guardaAberta(l))
        const fraco = !forte && l !== null && amortecido(l)
        // todos saem da mesma altura: assim um segue o outro, sem encostar
        part.numero(forte ? `${curto(ev.valor)}!` : curto(ev.valor), (l?.truque === 'jurados' ? x : LUGAR.chefe) + (l ? this.trocarDeLado(l) : 1) * DO_LADO, 104, forte ? '#ffe36b' : fraco ? FRACO : '#ffffff', { total: forte ? 1.1 : 0.8, coluna: true })
        part.estilhaco(cores, x, y, ev.critico ? 9 : 4)
        const s = skinAtual(v.jogo.e.skin)
        if (Math.random() < 0.6) part.soltar(s.particulas[Math.floor(Math.random() * s.particulas.length)], x, y, 1, s.voo)
        return ev.critico ? 0.7 : 0.18
      }
      case 'golpeEspecial':
        this.piscar(v, 0.1)
        this.tranco = 1
        if (ev.seguidos) this.acertou = true
        part.numero(`${curto(ev.valor)}!`, ev.x, ev.y - 12, '#7dffb0', { total: 1.2 })
        part.estilhaco(['#7dffb0', '#ffffff'], ev.x, ev.y + 6, 10)
        return 0.6
      case 'toin': {
        this.toin = 0.4
        this.bote = 0
        this.apara = l && l.mao[0] > LUGAR.chefe ? 1 : -1
        // na frigideira, ou na ponta da barra
        const [dx, y] = l?.truque === 'halter' ? [19, 130] : [12, 112]
        part.estilhaco(['#ffffff', '#c4d3e2'], LUGAR.chefe + this.apara * dx, y, 6, 1.2)
        this.gritar(v, 'TÓIN!', LUGAR.chefe + this.apara * 21, 119, '#ffffff', 0.7)
        return 0.35
      }
      case 'imune':
        this.bote = 0
        this.gritar(v, 'IMUNE', LUGAR.chefe, 108, '#dfe5ee', 0.6)
        return 0
      case 'mole':
        this.bote = 0
        part.numero('ploc', LUGAR.chefe, 112, FRACO, { total: 0.6 })
        return 0
      case 'nada':
        this.bote = 0
        return 0
      case 'cura':
        part.numero(`+${curto(ev.valor)}`, LUGAR.chefe + 8, 96, '#ff7a8a', { total: 1.1 })
        part.soltar('p_coracao', LUGAR.chefe, 112, 4, 'sobe')
        return 0
      case 'splat':
        this.susto = 1
        part.estilhaco(SUCO[ev.fruta], ev.x, ev.y, 16, 1.2)
        this.gritar(v, VENDEU[ev.fruta], ev.x, ev.y - 20, '#ff7a8a')
        return 1
      case 'estouro':
        part.estilhaco(SUCO[ev.fruta], ev.x, ev.y, 14)
        this.tiros.push({ nome: FRUTAS[ev.fruta], x0: ev.x, y0: ev.y, x1: LUGAR.chefe, y1: 118, arco: 12, k: 0, dura: 0.22, cores: SUCO[ev.fruta] })
        return 0.2
      case 'plop':
      case 'garfada':
        part.estilhaco(['#ffffff', '#dfe5ee', '#ffd4e6'], ev.x!, ev.y!, 5, 0.7)
        return 0.05
      case 'contaChegou':
        this.gritar(v, COBRANCA[ev.parte ?? 0], LUGAR.chefe + 14, 88, '#ff7a8a')
        return 0.3
      case 'contaPaga':
        this.gritar(v, ev.parte ? `PAGO +${ev.parte}s` : 'PAGO', ev.x!, ev.y! - 16, '#7dffb0')
        part.soltar('p_moeda', ev.x!, ev.y!, 6)
        return 0
      case 'fiado':
        this.gritar(v, `${ITENS[(ev.parte! - 1) % ITENS.length]} -${FIADO.segundos}s`, ev.x!, ev.y! - 28, '#ff7a8a')
        return 0.3
      case 'aviaoVem':
        return 0
      case 'aviaoHit':
        part.estilhaco(['#dfe5ee', '#ffb84a'], ev.x!, ev.y!, 6)
        return 0.15
      case 'aviaoCaiu':
        part.estilhaco(['#ffb84a', '#f46a5c', '#4c4d66', '#fff6b8'], ev.x!, ev.y!, 22, 1.4)
        part.soltar('p_fumaca', ev.x!, ev.y!, 5, 'sobe')
        return 0.9
      case 'veneno':
        this.susto = 1.2
        // o que a fazenda já tinha jogado cai no meio do caminho
        for (const t of this.tiros) part.soltar(t.nome, ...ondeVai(t), 1, 'queda', { vx: 0, vy: 0, total: 0.8 })
        this.tiros = []
        for (let i = 0; i < 14; i++) part.soltar('p_fumaca', (Math.random() * 2 - 1) * v.hw, 96, 1, 'queda', { vy: 30 + Math.random() * 20, total: 1.6 })
        return 0.4
      case 'carimbo':
        this.carimbos.push({ x: ev.x!, y: ev.y!, vida: 0.3 })
        return 0.3
      case 'filaErrada':
        this.gritar(v, 'VOLTE PRO FIM DA FILA', 0, 76, '#ff7a8a', 1.4)
        return 0.4
      case 'imunidadeCaiu':
        this.gritar(v, 'SEM IMUNIDADE!', LUGAR.chefe - 10, 84, '#7dffb0', 1.4)
        part.estilhaco(['#ffe36b', '#ffffff'], LUGAR.chefe, 124, 18, 1.3)
        return 0.7
      case 'reprovado':
        this.susto = 0.4
        this.gritar(v, falar('REPROVAD{A}!', v.jogo.e.ciclo), ev.x!, ev.y! - 18, '#ff7a8a')
        return 0.4
      case 'camada':
        part.estilhaco(['#dca772', '#7cc25a', '#ffe36b'], LUGAR.chefe, 126, 24, 1.5)
        return 0.9
      case 'outroPao':
        this.dizer('Por mais um real, vem outro pão!', 2.4)
        return 0
      case 'refrescou':
        this.gritar(v, 'AHHH!', ev.x!, ev.y! - 18, '#8fd4ff')
        return 0
      case 'mangia':
        this.susto = 1
        this.gritar(v, 'MANGIA!', LUGAR.chefe - 10, 92, '#ffb84a', 1.2)
        return 0.6
      case 'repete':
        this.gritar(v, 'REPETE!', ev.x!, ev.y! - 18, '#ffb84a', 1.2)
        return 0.3
      case 'pratoLimpo':
        this.gritar(v, 'PRATO LIMPO', ev.x!, ev.y! - 18, '#7dffb0')
        return 0
      case 'vetado':
        this.gritar(v, 'VETADO', ev.x!, ev.y! - 4, '#7dffb0')
        part.estilhaco(['#d8394a', '#ffffff'], ev.x!, ev.y!, 10)
        return 0.4
      case 'sancao':
        this.susto = 0.6
        this.gritar(v, `${VOTO.ruim}s`, ev.x!, ev.y! - 2, '#ff7a8a', 1.4)
        return 0.6
      case 'aprovado':
        this.gritar(v, `+${VOTO.boa}s`, ev.x!, ev.y! - 2, '#7dffb0', 1.4)
        return 0
      case 'vetouBom':
        this.susto = 0.6
        this.gritar(v, `Essa era boa... ${VOTO.vetouBoa}s`, ev.x!, ev.y! - 4, '#ff7a8a', 1.6)
        return 0.4
      case 'frigideira':
        if (l?.truque !== 'ultima' && this.falaResta <= 0 && Math.random() < 0.3) this.dizer('Vem que tem!', 1.2)
        return 0
      case 'caiuNaFinta':
        this.provocar('Parou por quê?')
        return 0
      case 'barraMeio':
        part.soltar('p_gota', LUGAR.chefe, 106, 4, 'salto')
        return 0
      case 'falhou':
        this.provocar('Era só aquecimento.')
        return 0
      case 'guardaAberta':
      case 'barraAlta':
        this.gritar(v, 'AGORA!', LUGAR.chefe, 92, '#ffe36b', 0.9)
        return 0.2
      case 'furia':
        this.dizer(falar(REGIOES[l!.regiao].chefe.furia ?? '', v.jogo.e.ciclo), 2.6)
        part.soltar('p_fumaca', LUGAR.chefe, 106, 6, 'sobe')
        return 0.8
      case 'baixouPanela':
        this.dizer(ULTIMA.metade, 6)
        return 0
      case 'ultimoGolpe':
        this.dizer(ULTIMA.fim, 60)
        return 0
      default:
        return 0
    }
  }

  decidir(fim: NonNullable<Luta['fim']>, v: Visao): void {
    const { jogo, part } = v
    const l = jogo.luta!
    const r = jogo.resultado
    this.queda = 0.001
    if (fim === 'derrota' && l.chefe) this.dizer(falar(REGIOES[l.regiao].chefe.vence, jogo.e.ciclo), 12)
    if (fim !== 'vitoria' || l.truque === 'ultima') return
    this.dizer('', 0)
    part.calar()
    if (!naCasaDela(l.regiao)) {
      // as barras já saíram da tela: ele vai pra um pedaço da parede sem placa, acima da cabeça de quem caiu. No aperto, fica parado
      const quer = Math.max(v.topo, 46)
      const cabeca = LUGAR.chao - (!l.chefe ? 39 : l.truque === 'jurados' ? 43 : 57)
      const cabe = (sobe: number): number | null => vao(v.placas, 33, MANCHETE.alto + sobe, quer, v.topo, cabeca - MANCHETE.alto - sobe)
      const solto = cabe(MANCHETE.sobe)
      if (solto !== null) part.manchete('Nocaute!', solto + MANCHETE.sobe)
      else part.manchete('Nocaute!', cabe(0) ?? quer, { sobe: 0 })
      part.estilhaco(['#ffe36b', '#ffffff', '#ff9cc4', '#8fd4ff'], LUGAR.chefe, 120, 26, 1.6)
      part.soltar('p_estrela', LUGAR.chefe, 116, 8)
    }
    if (!r) return
    // o que ele guardava cai no chão da cozinha. Na revanche ele já não tem mais nada, só a tampinha
    if (r.revanche?.antes === null) part.soltar('i_tampinha', LUGAR.chefe, 112, 3, 'salto')
    if (r.berinjelas) {
      for (let i = 0; i < 9; i++) part.soltar(`projetil_${i % 4}`, LUGAR.chefe, 122, 1, 'salto')
      part.numero(`+${curto(r.berinjelas)}`, ENTRE_OS_DOIS, 118, '#e3c8ff', { total: 2, sobe: 14 })
    }
    if (r.gemas) {
      part.soltar('i_gema', LUGAR.chefe, 118, 4, 'salto')
      part.numero(`+${curto(r.gemas)}`, ENTRE_OS_DOIS, 130, '#ff9cf0', { total: 2, sobe: 14 })
    }
  }

  // ---------------------------------------------------------------- desenho
  pintar(v: Visao): void {
    const l = v.jogo.luta
    if (!l) return
    const { g, dt } = v
    this.entrou += dt
    this.clarao -= dt
    this.descansoClarao -= dt
    this.toin -= dt
    this.susto -= dt
    this.bote += dt
    this.tranco = Math.max(0, this.tranco - dt * 5)
    this.falaResta -= dt
    if (this.queda > 0) this.queda += dt
    // quem voltou no meio da briga ganha uns segundos pra se achar
    const conta = Math.ceil(v.jogo.respiro)
    if (conta !== this.contado && conta > 0) v.part.manchete(String(conta), Math.max(v.livre + 5, 72), { total: 0.95 })
    this.contado = conta

    const entra = v.calmo ? 1 : Math.min(1, this.entrou / 0.45)
    const longe = Math.round((1 - entra) ** 3 * (v.hw + 8))
    const vindo = this.inimigoEntra ? longe : 0
    if (l.truque === 'jurados') this.jurados(v, l, vindo)
    else this.inimigo(v, l, vindo)
    for (const a of l.alvos) {
      if (a.tipo === 'refri') sombra(g, a.x, LUGAR.chao + 1, 22)
      if (a.tipo !== 'fruta' || !a.lado) continue
      sombra(g, a.x, LUGAR.chao + 1, 10)
      if (a.lado < 0) fruta(v, a)
    }
    this.protagonista(v, l, this.heroiEntra ? -longe : 0)
    this.fazendaAtaca(v, l)
    v.part.desenhar(g)
    // nada tapa o que é pra acertar, nem o balão
    v.part.baloes = this.falaResta > 0 && this.fala ? [balao(g, this.fala, LUGAR.chefe, BALAO[Number(l.chefe)], v.hw, v.livre, 104, { abre: true })] : []
    for (const a of l.alvos) {
      // ainda na mão dele, ou saindo dela: dá pra ver qual vem
      if (a.tipo === 'fruta' && a.lado !== -1) fruta(v, a)
      if (a.idade >= 0) this.alvo(v, l, a)
    }
    // no chão dela, que o céu é dos aviões
    if (l.fazendaParada > 0 && !l.fim) {
      const estilo = { cor: '#ff7a8a' }
      const meia = Math.ceil(letreiro('Horta parada', estilo).width / 2)
      escrever(g, 'Horta parada', Math.max(meia + 1 - v.hw, LUGAR.heroi), LUGAR.chao + 7, estilo)
    }
    const vez = v.tecla && !l.fim && !noEscuro(l) ? alvoUrgente(l) : null
    if (vez) tecla(g, 'X', vez.x + (vez.tipo === 'jurado' ? 0 : vez.raio + 9), vez.tipo === 'jurado' ? LUGAR.chao + 10 : vez.y)
    for (const c of this.carimbos) {
      c.vida -= dt
      const k = 1 + c.vida * 2
      const q = quadroSolto('carimbado')
      g.drawImage(q, Math.round(c.x - (q.width * k) / 2), Math.round(c.y - (q.height * k) / 2), Math.round(q.width * k), Math.round(q.height * k))
    }
    this.carimbos = this.carimbos.filter((c) => c.vida > 0)
    v.part.palavras(g)
  }

  /** Antes e depois da briga os dois conversam no mesmo lugar em que lutam. */
  conversar(v: Visao, regiao: number, falas: Fala[], passo: number, depois: boolean): void {
    this.quem = `${regiao}|3`
    const { g, t } = v
    const chefe = REGIOES[regiao].chefe
    const atual = falas[Math.min(passo, falas.length - 1)]
    const ate = falas.slice(0, passo + 1).reverse()
    const pulo = (fala: boolean): number => (fala && !v.calmo ? Math.round(Math.abs(Math.sin(t * 9)) * 2) : 0)

    if (chefe.truque === 'jurados') {
      for (let i = 0; i < 3; i++) {
        const x = LUGAR.chefe - 4 + (i - 1) * 28
        const eu = atual.quem === 'chefe' && atual.sprite === JURADOS[i]
        sombra(g, x, LUGAR.chao + 1, 20)
        desenhar(g, JURADOS[i], x - 16, LUGAR.chao - 43 - pulo(eu))
      }
    } else {
      const ferida = `${PREFIXO[chefe.truque]}_ferida`
      const sprite = ate.find((f) => f.quem === 'chefe' && f.sprite)?.sprite ?? (depois && QUADROS[ferida] && chefe.truque !== 'ultima' ? ferida : chefe.sprite)
      sombra(g, LUGAR.chefe, LUGAR.chao + 1, 42)
      desenhar(g, sprite, LUGAR.chefe - 29, LUGAR.chao - 57 - pulo(atual.quem === 'chefe'))
    }

    const e = v.jogo.e
    const rosto = ate.find((f) => f.quem === 'beri')?.rosto ?? (depois && chefe.truque !== 'ultima' ? 'contente' : 'neutra')
    sombra(g, LUGAR.heroi, LUGAR.chao + 1, 24)
    g.drawImage(heroi({ skin: e.skin, ciclo: e.ciclo, rosto, virado: true }), LUGAR.heroi - MEIO, LUGAR.chao - PE - pulo(atual.quem === 'beri'))
    v.part.desenhar(g)
  }

  private fazendaAtaca(v: Visao, l: Luta): void {
    const { g, dt, hw, part } = v
    const { e, respiro } = v.jogo
    const entra = l.fim || respiro > 0 ? 0 : forcaDaFazenda(l)
    /** no pão e na imunidade quase nada entra: o que ela joga bate e volta */
    const quica = entra > 0 && entra < 0.5
    const cadencia = v.calmo ? 1.2 : 0.34
    this.proximoTiro -= dt
    if (entra > 0 && this.proximoTiro <= 0 && e.construcoes.some((n) => n > 0)) {
      this.proximoTiro = cadencia
      const x1 = LUGAR.chefe + (quica ? (l.truque === 'formularios' ? -33 : -16) : -8 + Math.random() * 14)
      this.tiros.push({ nome: `projetil_${Math.floor(Math.random() * 4)}`, x0: -hw - 8, y0: 84 + Math.random() * 40, x1, y1: 116 + Math.random() * 22, arco: 16 + Math.random() * 14, k: 0, dura: 0.55, cores: ['#a689f2', '#6352ad'] })
    }
    for (const t of this.tiros) {
      t.k = Math.min(1, t.k + dt / t.dura)
      const [x, y] = ondeVai(t)
      noMeio(g, t.nome, x, y, Math.floor(t.k * 8) % 2 === 1)
      if (t.k < 1) continue
      if (quica) part.soltar(t.nome, x, y, 1, 'salto', { vx: -25 - Math.random() * 35, vy: -40 - Math.random() * 30, total: 0.7 })
      else part.estilhaco(t.cores, x, y, 2, 0.6)
      // na salada o dedo não vale nada: quem mostra número é ela
      if (l.truque === 'camadas' && l.fase === 1 && entra > 0) part.numero(curto(danoFazenda(e, forca(e)) * entra * cadencia), x, y - 12, '#e3c8ff', { total: 0.8 })
    }
    this.tiros = this.tiros.filter((t) => t.k < 1)
  }

  private quadroDoChefe(l: Luta): string {
    const p = PREFIXO[l.truque!]
    if (l.fim === 'vitoria' && l.truque !== 'ultima') return `${p}_ferida`
    const nome = `${p}_${l.pose || 'normal'}`
    return QUADROS[nome] ? nome : `${p}_normal`
  }

  private inimigo(v: Visao, l: Luta, vindo: number): void {
    const { g, t } = v
    const nome = l.chefe ? this.quadroDoChefe(l) : `inimigo_${REGIOES[l.regiao].inimigos[l.etapa].id}`
    const q = QUADROS[nome]
    const pe = l.chefe ? 57 : 39
    let x = LUGAR.chefe + vindo - q[6] / 2 + Math.round(this.tranco * 3)
    let y = LUGAR.chao - pe
    if (!v.calmo && !l.fim) y += Math.sin(t * 2.4) > 0 ? 1 : 0
    if (this.toin > 0) x += Math.floor(this.toin * 40) % 2 ? 2 : -2
    if (l.pose === 'meio' && !v.calmo) x += Math.floor(t * 24) % 2
    if (l.jeito === 'bravo') this.bufar(v, l, x + q[6] / 2, y + 6)
    if (l.fim === 'vitoria') {
      const some = Math.floor(this.queda * 14) % 2 === 1
      if (!l.chefe && naCasaDela(l.regiao)) {
        if (some || this.queda > 0.5) return
      } else if (!l.chefe) {
        // escaramuça vai embora rodopiando
        const k = this.queda
        x += k * 70
        y += -60 * k + 130 * k * k
        if (k > 1.1) return
      } else if (l.truque !== 'ultima' && some && this.queda < 0.5) return
    }
    if (l.fim === 'derrota' && !v.calmo) y -= Math.abs(Math.sin(t * 9)) * 4 // comemora
    if (l.fim !== 'vitoria' || l.chefe) sombra(g, LUGAR.chefe + vindo, LUGAR.chao + 1, l.chefe ? 42 : 28)
    if (l.truque === 'formularios' && l.fase === 0 && !l.fim) this.escudo(g, x + q[6] / 2, y + q[7] / 2, t)
    if (guardaAberta(l) && !l.fim) for (const [dx, dy] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) chapado(g, nome, '#ffe36b', Math.round(x) + dx, Math.round(y) + dy)
    const guarda = l.pose.endsWith('defesa')
    if (!guarda) this.apara = -1
    // o corpo dela não fica bem no meio do quadro: espelhado, volta o que faltava pra não andar
    if (guarda && this.apara > 0) desenhar(g, nome, x - 3, y, true)
    else desenhar(g, nome, x, y)
    if (this.clarao > 0) clarear(g, nome, x, y)
  }

  /** Quem quer revanche passa a briga inteira soltando fumaça. */
  private bufar({ calmo, dt, part }: Visao, l: Luta, x: number, y: number): void {
    if (!calmo && !l.fim && Math.random() < dt * 5) part.soltar('p_fumaca', x, y, 1, 'sobe', { total: 0.7 })
  }

  /** A imunidade parlamentar, visível a olho nu. */
  private escudo(g: Pincel, x: number, y: number, t: number): void {
    g.fillStyle = Math.floor(t * 6) % 2 ? '#ffe36b' : '#ffb84a'
    for (let i = 0; i < 40; i++) {
      const a = (i / 40) * Math.PI * 2 + t * 0.6
      if (i % 5 === 4) continue
      g.fillRect(Math.round(x + Math.cos(a) * 33), Math.round(y + Math.sin(a) * 34), 2, 2)
    }
  }

  private jurados(v: Visao, l: Luta, vindo: number): void {
    const { g, t } = v
    const eAceso = (a: Alvo): boolean => a.dado === l.fase && !l.fim
    // o da luz por último, na frente de quem estiver passando por ele
    const eles = l.alvos.filter((a) => a.tipo === 'jurado').sort((p, q) => Number(eAceso(p)) - Number(eAceso(q)))
    for (const a of eles.filter(eAceso)) {
      // cone de luz pontilhado
      const x = a.x + vindo
      g.fillStyle = 'rgba(255,240,150,.34)'
      for (let y = v.topo; y < LUGAR.chao; y += 1) {
        const m = 5 + ((y - v.topo) / (LUGAR.chao - v.topo)) * 11
        g.fillRect(Math.round(x - m), y, Math.round(m * 2), 1)
      }
      g.fillStyle = 'rgba(255,240,150,.5)'
      g.fillRect(Math.round(x - 17), LUGAR.chao - 2, 34, 4)
    }
    for (const a of eles) {
      const aceso = eAceso(a)
      const x = a.x + vindo
      const nome = JURADOS[a.dado]
      const q = QUADROS[nome]
      // trocando de cadeira, um vai aos pulinhos e o outro passa por cima
      const corre = !v.calmo && a.pulou === undefined && a.para !== undefined && Math.abs(a.para[0] - a.x) > 1
      const pulo = l.fim === 'vitoria' ? Math.round(Math.abs(Math.sin(t * 12 + a.dado)) * 5) : corre ? Math.round(Math.abs(Math.sin(t * 16)) * 5) : aceso && !v.calmo && Math.floor(t * 5) % 2 ? 1 : 0
      const px = Math.round(x - q[6] / 2 + (aceso ? this.tranco * 3 : 0))
      const py = Math.round(a.y) + LUGAR.chao - 130 - 43 - pulo
      if (l.jeito === 'bravo' && aceso) this.bufar(v, l, x, py + 4)
      sombra(g, x, LUGAR.chao + 1, 20)
      desenhar(g, nome, px, py)
      if (aceso && this.clarao > 0) clarear(g, nome, px, py)
      else if (!aceso && !l.fim) {
        g.globalAlpha = 0.55
        chapado(g, nome, '#1a1230', px, py)
        g.globalAlpha = 1
      }
    }
  }

  private rosto(l: Luta): Rosto {
    if (l.fim === 'vitoria') return l.truque === 'ultima' ? 'vazia' : naCasaDela(l.regiao) ? 'neutra' : 'contente'
    if (l.fim === 'derrota' || l.atordoado > 0) return 'ferida'
    if (this.susto > 0) return 'assustada'
    if (l.truque === 'ultima' && l.fase >= 2) return l.fase === 3 ? 'vazia' : 'neutra'
    return 'brava'
  }

  private protagonista(v: Visao, l: Luta, vindo: number): void {
    const { g, t } = v
    const e = v.jogo.e
    const k = Math.min(1, this.bote / 0.16)
    const avanco = l.atordoado > 0 ? 0 : Math.round(Math.sin(Math.PI * k) * 9)
    const im = heroi({ skin: e.skin, ciclo: e.ciclo, rosto: this.rosto(l), virado: true, briga: !l.fim && l.atordoado <= 0 && !(l.truque === 'ultima' && l.fase >= 2) })
    let x = LUGAR.heroi + vindo + avanco - MEIO
    let y = LUGAR.chao - PE
    if (l.atordoado > 0) x += Math.floor(t * 20) % 2 ? 1 : -1
    if (l.fim === 'vitoria' && !v.calmo && !naCasaDela(l.regiao)) y -= Math.round(Math.abs(Math.sin(t * 7)) * 8 * Math.max(0, 1 - this.queda / 2.4))
    sombra(g, LUGAR.heroi + vindo, LUGAR.chao + 1, 24)
    const baixo = !v.calmo && !l.fim && Math.sin(t * 3 + 1) > 0 ? 1 : 0
    g.drawImage(im, x, y + baixo, im.width, LADO - baixo)
    if (l.atordoado > 0) for (let i = 0; i < 3; i++) noMeio(g, 'p_estrela', LUGAR.heroi - 2 + Math.cos(t * 5 + i * 2.1) * 13, 108 + Math.sin(t * 5 + i * 2.1) * 3)
  }

  private alvo(v: Visao, l: Luta, a: Alvo): void {
    const { g, t } = v
    const chega = Math.min(1, a.idade / 0.18)
    const quica = v.calmo ? 0 : Math.round(Math.sin(t * 6 + a.id) * 1.5)
    switch (a.tipo) {
      case 'fruta':
        mira(g, a, v.calmo ? 0 : t)
        break
      case 'conta':
        noMeio(g, a.dado ? `conta_${a.dado}` : 'conta', a.x, a.y + quica - Math.round((1 - chega) * 40))
        pontinhos(g, a)
        break
      case 'espuma':
        noMeio(g, a.vidaMax > 1 ? `espuma_${a.dado}` : 'espuminha', a.x, a.y + quica)
        pontinhos(g, a)
        break
      case 'aviao': {
        const lado = a.lado ?? -1
        noMeio(g, 'aviao', a.x, a.y, lado > 0)
        if (!v.calmo && Math.random() < 0.3) v.part.soltar('p_fumaca', a.x - lado * 22, a.y + 2, 1, 'sobe', { vx: -lado * 12, vy: -4, total: 0.5 })
        pontinhos(g, a)
        break
      }
      case 'formulario': {
        const y = a.y - Math.round((1 - chega) * 30)
        noMeio(g, a.vida > 0 ? 'formulario' : 'carimbado', a.x, y)
        if (a.vida > 0) escrever(g, String(a.dado), a.x + 1, y - 6, { cor: '#d8394a', contorno: '#ffffff', familia: 'Jersey 10', corpo: 20, altura: 14 })
        break
      }
      case 'refri':
        noChao(g, 'inimigo_refri', a.x, a.y + 21 + quica)
        relogio(g, a, TEMPO_REFRI)
        pontinhos(g, a)
        break
      case 'prato': {
        const p = pratoDe('prato_pasta', legumeDoCiclo(v.jogo.e.ciclo))
        g.drawImage(p, Math.round(a.x - p.width / 2), Math.round(a.y + quica - p.height / 2))
        relogio(g, a, a.dado)
        pontinhos(g, a)
        break
      }
      case 'veto': {
        // o tempo que falta está no papel da votação, lá em cima
        const aperta = PROPOSTAS[l.proposta] ? Math.floor(t * 4) % 2 : 0
        noMeio(g, 'veto', a.x, a.y + aperta)
        break
      }
      case 'ponto':
        pontoFraco(g, a, valorDoPonto(l))
        // na primeira briga da vida, a mesma mãozinha que ensinou a colher
        if (v.jogo.e.contadores.vitorias === 0 && !this.acertou && !v.tecla) noMeio(g, 'i_clique', a.x + 13, a.y + 13 + (v.calmo ? 0 : Math.floor(t * 3) % 2) * 2)
        break
      case 'jurado':
        break
    }
  }
}

/** O golpe de agora vale mais do que o normal: ela baixou a frigideira, ele levantou a barra. */
const guardaAberta = (l: Luta): boolean => l.aberta > 0 || (l.truque === 'halter' && l.fase === 1)
/** O golpe de agora vale menos do que o normal. */
const amortecido = (l: Luta): boolean => l.truque === 'espuma' && l.alvos.length > 0

/** O clarão de quem levou um golpe. Clareia sem apagar o desenho: branco cheio, várias vezes por segundo, cansa a vista. */
function clarear(g: Pincel, nome: string, x: number, y: number): void {
  g.globalAlpha = 0.5
  chapado(g, nome, '#ffffff', x, y)
  g.globalAlpha = 1
}

/** Um quarto de volta de cada vez, que é o que a grade de pixels aguenta sem borrar. */
const QUARTOS = [[1, 0, 0, 1], [0, 1, -1, 0], [-1, 0, 0, -1], [0, -1, 1, 0]] as const
/** A fruta vem rodando desde que sai da mão dele, e a banana roda mais. */
function fruta({ g, calmo }: Visao, a: Alvo): void {
  const [m11, m12, m21, m22] = QUARTOS[calmo || !a.lado ? 0 : Math.floor(a.idade * (a.dado === 2 ? 15 : 8)) & 3]
  g.save()
  g.transform(m11, m12, m21, m22, Math.round(a.x), Math.round(a.y))
  noMeio(g, FRUTAS[a.dado], 0, 0)
  g.restore()
}

/** O ponto fraco: quanto vale no meio, e um aro que fecha enquanto ainda dá tempo. */
function pontoFraco(g: Pincel, a: Alvo, vezes: number): void {
  const x = Math.round(a.x)
  const y = Math.round(a.y)
  const resta = Math.max(0, 1 - a.idade / a.dado)
  const disco = (r: number, cor: string): void => {
    g.fillStyle = cor
    for (let i = -r; i <= r; i++) {
      const m = Math.floor(Math.sqrt((r + 0.4) ** 2 - i * i))
      g.fillRect(x - m, y + i, m * 2 + 1, 1)
    }
  }
  const abre = Math.min(1, a.idade / 0.12)
  disco(Math.round((a.raio - 1) * abre), '#231c35')
  disco(Math.round((a.raio - 2) * abre), '#ffffff')
  disco(Math.round((a.raio - 3) * abre), resta > 0.35 ? '#ffe14d' : '#ff8d8f')
  if (abre === 1) escrever(g, `${vezes}x`, x + 1, y - 5, { cor: '#231c35', contorno: null })
  const r = a.raio + Math.round(resta * 8)
  aro(g, x, y, r + 1, '#231c35')
  aro(g, x, y, r, '#ffffff')
}

/** Circunferência de um pixel (Bresenham). */
function aro(g: Pincel, x: number, y: number, r: number, cor: string): void {
  g.fillStyle = cor
  for (let a = 0, b = r, d = 1 - r; a <= b; a++) {
    for (const [p, q] of [[a, b], [b, a]]) for (const sx of [-1, 1]) for (const sy of [-1, 1]) g.fillRect(x + p * sx, y + q * sy, 1, 1)
    if (d < 0) d += 2 * a + 3
    else d += 2 * (a - b--) + 5
  }
}

/** Quanto tempo falta pro alvo aprontar. */
function relogio(g: Pincel, a: Alvo, total: number): void {
  const k = Math.max(0, 1 - a.idade / total)
  const x = Math.round(a.x - 15)
  const y = Math.round(a.y + a.raio + 3)
  g.fillStyle = '#231c35'
  g.fillRect(x - 1, y - 1, 32, 5)
  g.fillStyle = k > 0.4 ? '#ffe36b' : '#ff5a6e'
  g.fillRect(x, y, Math.round(30 * k), 3)
}

/** Quantos toques ainda faltam, pro que precisa de mais de um. O couvert só pede um, mas sem o quadradinho ninguém diria que é pra tocar nele. */
function pontinhos(g: Pincel, a: Alvo): void {
  const n = a.vidaMax
  if (n < 2 && a.tipo !== 'conta') return
  const x = Math.round(a.x - (n * 4) / 2)
  const y = Math.round(a.y - a.raio - 7)
  g.fillStyle = '#231c35'
  g.fillRect(x - 1, y - 1, n * 4 + 1, 5)
  for (let i = 0; i < n; i++) {
    g.fillStyle = i < a.vida ? '#ffffff' : '#5b4a78'
    g.fillRect(x + i * 4, y, 3, 3)
  }
}

/** Cantinhos piscando em volta do que dá pra clicar. */
function mira(g: Pincel, a: Alvo, t: number): void {
  const r = 11 + (Math.floor(t * 8) % 2)
  g.fillStyle = '#ffffff'
  for (const [sx, sy] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
    const x = Math.round(a.x + sx * r)
    const y = Math.round(a.y + sy * r)
    g.fillRect(sx < 0 ? x : x - 2, y, 3, 1)
    g.fillRect(x, sy < 0 ? y : y - 2, 1, 3)
  }
}
