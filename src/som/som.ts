// Sintetizador do jogo: nada de arquivo de áudio, tudo sai de onda quadrada, triangular e ruído.
import type { SomClique } from '../dados/skins'
import { lerBateria, lerPartitura } from './mml'
import { DA_HORTA, MUSICAS, VINHETAS, type Musica, type NomeMusica, type NomeVinheta, type Voz } from './musicas'

interface Toque {
  quando: number
  /** o canal, pelo número, ou a linha da bateria, pela letra */
  quem: string
  tocar: (t: number) => void
}
interface Faixa {
  toques: Toque[]
  total: number
  inicio: number
  proximo: number
  volta: number
  saida: GainNode
  nome: NomeMusica
}

/** toca em toda volta */
const SEMPRE = '*'
const FAZENDA = new Set(Object.values(DA_HORTA).flat())

const hz = (midi: number): number => 440 * 2 ** ((midi - 69) / 12)
const ac = (a: number, b: number): number => a + Math.random() * (b - a)

type Onda = 'p12' | 'p25' | 'p50' | OscillatorType

interface Tom {
  onda?: Onda
  f: number
  /** pra onde a nota escorrega */
  ate?: number
  dura: number
  volume: number
  ataque?: number
  /** 1 = segura até o fim; perto de 0 = morre logo */
  corpo?: number
  quando?: number
  vibrato?: number
}
interface Ruido {
  dura: number
  volume: number
  tipo?: BiquadFilterType
  f?: number
  ate?: number
  q?: number
  quando?: number
  ataque?: number
}

export type Efeito =
  | 'comprar' | 'melhoria' | 'skin' | 'gene' | 'semSaldo' | 'aba' | 'pagina' | 'abrir' | 'fechar' | 'critico' | 'missao' | 'pingo' | 'bonusFim' | 'placa' | 'raposa'
  | 'golpe' | 'golpeCritico' | 'especial' | 'toin' | 'frigideira' | 'arremesso' | 'splat' | 'estouro' | 'plop' | 'contaChegou' | 'contaPaga' | 'espuma' | 'barraAlta' | 'barraBaixa'
  | 'luz' | 'reprovado' | 'aviaoVem' | 'aviaoHit' | 'explosao' | 'veneno' | 'carimbo' | 'erro' | 'imune' | 'livre' | 'camada' | 'mole' | 'refresco' | 'garfada' | 'limpo' | 'mangia'
  | 'martelo' | 'aprovado' | 'tempoAcabando' | 'silencio' | 'inicioLuta' | 'visita' | 'psiu' | 'apito' | 'praga' | 'ponto' | 'agora' | 'furia' | 'fogo'
  | 'finta' | 'riso' | 'esforco' | 'abelhas'

export class Som {
  private ctx: AudioContext | null = null
  private busMusica!: GainNode
  private busEfeitos!: GainNode
  private ondas = new Map<string, PeriodicWave>()
  private chiado!: AudioBuffer
  private faixa: Faixa | null = null
  private pedida: NomeMusica | null = null
  private relogio = 0
  private vMusica = 0.5
  private vEfeitos = 0.7
  private ultimos = new Map<string, number>()
  /** a volta em que cada música da fazenda vai continuar: quem sai pra brigar não ouve sempre a primeira */
  private paradas = new Map<NomeMusica, number>()
  /** no Natal a fazenda toca de guizo */
  guizos = false

  get ligado(): boolean {
    return this.ctx !== null
  }

  /** O navegador só libera som depois de um toque: chamado no primeiro clique. */
  ligar(): void {
    if (this.ctx) {
      this.acordar()
      return
    }
    try {
      this.ctx = new AudioContext({ latencyHint: 'interactive' })
    } catch {
      return
    }
    const c = this.ctx
    const mestre = c.createDynamicsCompressor()
    mestre.threshold.value = -14
    mestre.ratio.value = 5
    mestre.connect(c.destination)
    this.busMusica = c.createGain()
    this.busEfeitos = c.createGain()
    this.busMusica.connect(mestre)
    this.busEfeitos.connect(mestre)
    for (const [nome, d] of [['p12', 0.125], ['p25', 0.25], ['p50', 0.5]] as const) {
      const n = 40
      const real = new Float32Array(n)
      for (let i = 1; i < n; i++) real[i] = (2 / (i * Math.PI)) * Math.sin(i * Math.PI * d)
      this.ondas.set(nome, c.createPeriodicWave(real, new Float32Array(n)))
    }
    this.chiado = c.createBuffer(1, c.sampleRate, c.sampleRate)
    const dados = this.chiado.getChannelData(0)
    for (let i = 0; i < dados.length; i++) dados[i] = Math.random() * 2 - 1
    this.volumes(this.vMusica, this.vEfeitos)
    this.relogio = window.setInterval(() => this.agendar(), 60)
    document.addEventListener('visibilitychange', () => this.acordar())
    if (this.pedida) this.musica(this.pedida)
  }

  /** Toca se a pessoa está vendo o jogo com o som ligado. No mudo ele dorme de vez, pra não parar a música de quem ouve outra coisa. */
  private acordar(): void {
    const mudo = this.vMusica <= 0 && this.vEfeitos <= 0
    // no iPhone, 'playback' é o som dos vídeos: toca mesmo com a chavinha no silencioso (Safari 16.4 em diante)
    const { audioSession } = navigator as Navigator & { audioSession?: { type: string } }
    if (audioSession) audioSession.type = mudo ? 'ambient' : 'playback'
    const c = this.ctx
    if (!c) return
    // depois de uma ligação o Safari para em 'interrupted', e não em 'suspended'
    if (mudo || document.hidden) void c.suspend()
    else if (c.state !== 'running') void c.resume()
  }

  volumes(musica: number, efeitos: number): void {
    this.vMusica = musica
    this.vEfeitos = efeitos
    this.acordar()
    if (!this.ctx) return
    const t = this.ctx.currentTime
    this.busMusica.gain.setTargetAtTime(musica ** 1.5 * 0.746, t, 0.04)
    this.busEfeitos.gain.setTargetAtTime(efeitos ** 1.35 * 1.05, t, 0.02)
  }

  desligar(): void {
    window.clearInterval(this.relogio)
    void this.ctx?.close()
    this.ctx = null
  }

  // ---------------------------------------------------------------- blocos de som
  private tom({ onda = 'p25', f, ate, dura, volume, ataque = 0.004, corpo = 0.6, quando = 0, vibrato = 0 }: Tom, saida: AudioNode = this.busEfeitos, t0?: number): void {
    const c = this.ctx
    if (!c || volume <= 0) return
    const t = (t0 ?? c.currentTime) + quando
    const o = c.createOscillator()
    const w = this.ondas.get(onda)
    if (w) o.setPeriodicWave(w)
    else o.type = onda as OscillatorType
    o.frequency.setValueAtTime(Math.max(20, f), t)
    if (ate) o.frequency.exponentialRampToValueAtTime(Math.max(20, ate), t + dura)
    if (vibrato) {
      const lfo = c.createOscillator()
      const g = c.createGain()
      lfo.frequency.value = 5.6
      g.gain.setValueAtTime(0, t)
      g.gain.linearRampToValueAtTime(f * vibrato, t + Math.min(0.35, dura * 0.6))
      lfo.connect(g).connect(o.frequency)
      lfo.start(t)
      lfo.stop(t + dura + 0.06)
    }
    const g = new GainNode(c, { gain: 0 })
    g.gain.setValueAtTime(0.0001, t)
    g.gain.linearRampToValueAtTime(volume, t + ataque)
    g.gain.exponentialRampToValueAtTime(Math.max(0.0002, volume * corpo), t + Math.max(ataque + 0.005, dura * 0.8))
    g.gain.exponentialRampToValueAtTime(0.0001, t + dura + 0.03)
    o.connect(g).connect(saida)
    o.start(t)
    o.stop(t + dura + 0.05)
  }

  private ruido({ dura, volume, tipo = 'highpass', f = 1000, ate, q = 0.8, quando = 0, ataque = 0.002 }: Ruido, saida: AudioNode = this.busEfeitos, t0?: number): void {
    const c = this.ctx
    if (!c || volume <= 0) return
    const t = (t0 ?? c.currentTime) + quando
    const n = c.createBufferSource()
    n.buffer = this.chiado
    n.loop = true
    const filtro = c.createBiquadFilter()
    filtro.type = tipo
    filtro.Q.value = q
    filtro.frequency.setValueAtTime(f, t)
    if (ate) filtro.frequency.exponentialRampToValueAtTime(ate, t + dura)
    // nasce mudo: com o ganho em 1 a primeira amostra do chiado passa inteira, e vira um estalo
    const g = new GainNode(c, { gain: 0 })
    g.gain.setValueAtTime(0.0001, t)
    g.gain.linearRampToValueAtTime(volume, t + ataque)
    g.gain.exponentialRampToValueAtTime(0.0001, t + dura)
    n.connect(filtro).connect(g).connect(saida)
    n.start(t, Math.random() * 0.8)
    n.stop(t + dura + 0.02)
  }

  private nota(voz: Voz, midi: number, dura: number, volume: number, t: number, saida: AudioNode): void {
    const f = hz(midi)
    switch (voz) {
      case 'sanfona':
        this.tom({ onda: 'p25', f, dura: dura * 0.92, volume: volume * 0.45, ataque: 0.012, corpo: 0.62, vibrato: dura > 0.5 ? 0.004 : 0 }, saida, t)
        this.tom({ onda: 'p25', f: f * 1.006, dura: dura * 0.9, volume: volume * 0.19, ataque: 0.016, corpo: 0.6 }, saida, t)
        break
      case 'flauta': this.tom({ onda: 'p12', f, dura: dura * 0.94, volume: volume * 0.8, ataque: 0.018, corpo: 0.66, vibrato: dura > 0.6 ? 0.005 : 0 }, saida, t); break
      case 'corneta': this.tom({ onda: 'p50', f, dura: dura * 0.86, volume: volume * 0.4, ataque: 0.008, corpo: 0.55, vibrato: dura > 0.45 ? 0.006 : 0 }, saida, t); break
      case 'baixo':
        this.tom({ onda: 'triangle', f, dura: dura * 0.9, volume: volume * 0.29, ataque: 0.004, corpo: 0.6 }, saida, t)
        // celular não toca grave: a oitava de cima, anasalada, deixa a linha aparecer
        this.tom({ onda: 'p12', f: f * 2, dura: dura * 0.7, volume: volume * 0.32, corpo: 0.3 }, saida, t)
        break
      case 'caixinha':
        this.tom({ onda: 'sine', f, dura: Math.max(0.9, dura * 1.4), volume: volume * 0.54, ataque: 0.002, corpo: 0.02 }, saida, t)
        this.tom({ onda: 'sine', f: f * 4.02, dura: 0.22, volume: volume * 0.11, ataque: 0.001, corpo: 0.03 }, saida, t)
        break
      case 'fundo': this.tom({ onda: 'p12', f, dura: Math.min(dura, 0.22), volume: volume * 0.75, corpo: 0.35 }, saida, t); break
      case 'dedilhado': this.tom({ onda: 'p12', f, dura: Math.min(0.26, dura * 1.5), volume, corpo: 0.12 }, saida, t); break
      case 'assobio':
        this.tom({ onda: 'sine', f, dura: dura * 0.94, volume: volume * 0.5, ataque: 0.03, corpo: 0.75, vibrato: dura > 0.4 ? 0.01 : 0 }, saida, t)
        this.ruido({ dura: Math.min(0.1, dura), volume: volume * 0.5, tipo: 'bandpass', f, q: 4 }, saida, t)
        break
      case 'ukulele':
        this.tom({ onda: 'triangle', f, dura: 0.24, volume: volume * 0.6, corpo: 0.08 }, saida, t)
        this.tom({ onda: 'p25', f, dura: 0.07, volume: volume * 0.2, corpo: 0.1 }, saida, t)
        break
    }
  }

  private peca(p: string, t: number, saida: AudioNode): void {
    switch (p) {
      case 'K':
        this.tom({ onda: 'sine', f: 150, ate: 44, dura: 0.13, volume: 0.42, corpo: 0.2 }, saida, t)
        this.ruido({ dura: 0.016, volume: 0.3, f: 2000 }, saida, t)
        break
      case 'T':
        this.tom({ onda: 'sine', f: 104, ate: 58, dura: 0.17, volume: 0.35, corpo: 0.25 }, saida, t)
        this.ruido({ dura: 0.025, volume: 0.9, tipo: 'bandpass', f: 950 }, saida, t)
        break
      case 't':
        this.ruido({ dura: 0.05, volume: 0.75, tipo: 'bandpass', f: 1900, q: 1.2 }, saida, t)
        this.tom({ onda: 'triangle', f: 230, ate: 180, dura: 0.05, volume: 0.14, corpo: 0.1 }, saida, t)
        break
      case 'S':
        this.ruido({ dura: 0.12, volume: 0.28, f: 1100 }, saida, t)
        this.tom({ onda: 'triangle', f: 210, ate: 150, dura: 0.07, volume: 0.17, corpo: 0.1 }, saida, t)
        break
      case 's': this.ruido({ dura: 0.055, volume: 0.13, f: 1500 }, saida, t); break
      case 'h': this.ruido({ dura: 0.028, volume: 0.2, f: 8500 }, saida, t); break
      case 'H': this.ruido({ dura: 0.1, volume: 0.24, f: 7200 }, saida, t); break
      // palma são várias mãos, e nenhuma chega junto
      case 'P': for (const quando of [0, 0.012, 0.025]) this.ruido({ dura: quando === 0.025 ? 0.09 : 0.02, volume: 0.8, tipo: 'bandpass', f: 1400, q: 1.1, quando }, saida, t); break
      case 'z': case 'Z': {
        const v = p === 'Z' ? 1 : 0.5
        this.ruido({ dura: 0.09, volume: 0.24 * v, f: 6000 }, saida, t)
        for (const f of [3520, 4435, 5274]) this.tom({ onda: 'sine', f, dura: 0.08, volume: 0.03 * v, corpo: 0.1 }, saida, t)
        break
      }
    }
  }

  // ---------------------------------------------------------------- música
  private montar(m: Musica, saida: AudioNode, guizos = false): { toques: Toque[]; total: number } {
    const batida = 60 / m.bpm
    const toques: Toque[] = []
    let total = 0
    m.canais.forEach((canal, i) => {
      const p = lerPartitura(canal.notas)
      total = Math.max(total, p.total * batida)
      for (const n of p.notas) {
        const dura = n.dura * batida
        const volume = (canal.volume * n.volume) / 12
        // no ukulele os dedos passam corda por corda
        n.tons.forEach((tom, corda) => toques.push({ quando: n.inicio * batida + (canal.voz === 'ukulele' ? corda * 0.013 : 0), quem: String(i), tocar: (t) => this.nota(canal.voz, tom + (m.transpor ?? 0), dura, volume, t, saida) }))
      }
    })
    const bateria = (linha: string, quem: string): void => {
      const b = lerBateria(linha)
      total = Math.max(total, b.total * batida)
      for (const x of b.batidas) toques.push({ quando: x.inicio * batida, quem, tocar: (t) => this.peca(x.peca, t, saida) })
    }
    m.bateria?.forEach((linha, i) => bateria(linha, 'abc'[i]))
    if (guizos) bateria(`[Z.z.]${Math.round(total / batida)}`, SEMPRE)
    toques.sort((a, b) => a.quando - b.quando)
    return { toques, total }
  }

  /** Troca a música de fundo. null = silêncio. */
  musica(nome: NomeMusica | null, corte = 0.35): void {
    this.pedida = nome
    const c = this.ctx
    if (!c || this.faixa?.nome === nome) return
    if (this.faixa) {
      const s = this.faixa.saida
      s.gain.cancelScheduledValues(c.currentTime)
      s.gain.setValueAtTime(s.gain.value, c.currentTime)
      s.gain.linearRampToValueAtTime(0, c.currentTime + corte)
      window.setTimeout(() => s.disconnect(), corte * 1000 + 400)
      if (FAZENDA.has(this.faixa.nome)) this.paradas.set(this.faixa.nome, this.faixa.volta + 1)
      this.faixa = null
    }
    if (!nome) return
    const saida = c.createGain()
    saida.connect(this.busMusica)
    this.faixa = { ...this.montar(MUSICAS[nome], saida, this.guizos && FAZENDA.has(nome)), inicio: c.currentTime + (corte ? 0.12 : 0.02), proximo: 0, volta: this.paradas.get(nome) ?? 0, saida, nome }
    this.agendar()
  }

  private agendar(): void {
    const c = this.ctx
    const f = this.faixa
    if (!c || !f || c.state !== 'running') return
    const virar = (): void => {
      f.proximo = 0
      f.inicio += f.total
      f.volta++
    }
    if (this.vMusica <= 0) {
      // mudo: não gasta processador, mas continua no compasso
      while (f.inicio + f.total < c.currentTime) virar()
      f.proximo = f.toques.findIndex((x) => f.inicio + x.quando > c.currentTime)
      if (f.proximo < 0) virar()
      return
    }
    const { voltas } = MUSICAS[f.nome]
    const limite = c.currentTime + 0.22
    for (;;) {
      if (f.proximo >= f.toques.length) virar()
      const x = f.toques[f.proximo]
      const t = f.inicio + x.quando
      if (t > limite) break
      const entra = !voltas || x.quem === SEMPRE || voltas[f.volta % voltas.length].includes(x.quem)
      if (entra && t > c.currentTime - 0.05) x.tocar(Math.max(t, c.currentTime))
      f.proximo++
    }
  }

  /** Toca uma vinheta por cima, com a música de fundo abaixando a cabeça. */
  vinheta(nome: NomeVinheta): void {
    const c = this.ctx
    // sem ninguém ouvindo o relógio do som está parado: elas ficariam na fila e tocariam todas juntas na volta
    if (!c || this.vEfeitos <= 0 || document.hidden) return
    const { toques, total } = this.montar(VINHETAS[nome], this.busEfeitos)
    const t = c.currentTime + 0.02
    for (const x of toques) x.tocar(t + x.quando)
    if (!this.faixa || nome === 'conquista' || nome === 'dourada') return
    const g = this.faixa.saida.gain
    g.cancelScheduledValues(t)
    g.setValueAtTime(g.value, t)
    g.linearRampToValueAtTime(0.16, t + 0.06)
    g.setValueAtTime(0.16, t + total)
    g.linearRampToValueAtTime(1, t + total + 0.5)
  }

  // ---------------------------------------------------------------- cliques: cada skin tem o seu
  clique(som: SomClique): void {
    if (!this.passou('clique', 0.035)) return
    const v = ac(0.94, 1.06)
    const t = this.tom.bind(this)
    const r = this.ruido.bind(this)
    switch (som) {
      case 'pop': t({ onda: 'p25', f: 300 * v, ate: 640 * v, dura: 0.055, volume: 0.13, corpo: 0.3 }); break
      case 'dente': t({ onda: 'p25', f: 300 * v, ate: 640 * v, dura: 0.05, volume: 0.12, corpo: 0.3 }); r({ dura: 0.09, volume: 0.05, tipo: 'bandpass', f: 5200, ate: 3600, quando: 0.03 }); break
      case 'manga': t({ onda: 'triangle', f: 210 * v, ate: 520 * v, dura: 0.08, volume: 0.14, corpo: 0.3 }); t({ onda: 'p12', f: 780 * v, dura: 0.03, volume: 0.12, quando: 0.06 }); break
      case 'zabumba': t({ onda: 'sine', f: 128 * v, ate: 62, dura: 0.13, volume: 0.13, corpo: 0.2 }); r({ dura: 0.05, volume: 0.4, tipo: 'bandpass', f: 1800 }); break
      case 'sanfona': for (const f of [392, 494, 587]) t({ onda: 'p25', f: f * (Math.random() < 0.5 ? 1 : 1.122), dura: 0.09, volume: 0.045, ataque: 0.012 }); break
      case 'apito': t({ onda: 'sine', f: 2350 * v, dura: 0.1, volume: 0.042, vibrato: 0.05 }); r({ dura: 0.09, volume: 0.04, tipo: 'bandpass', f: 2500, q: 6 }); break
      case 'corneta': t({ onda: 'sawtooth', f: 466 * v, dura: 0.11, volume: 0.06, ataque: 0.01 }); t({ onda: 'sawtooth', f: 472 * v, dura: 0.11, volume: 0.05, ataque: 0.01 }); break
      case 'onda': r({ dura: 0.2, volume: 0.38, tipo: 'lowpass', f: 700, ate: 2400, ataque: 0.07 }); break
      case 'caixa': r({ dura: 0.08, volume: 0.13, f: 1300 }); t({ onda: 'triangle', f: 220 * v, ate: 160, dura: 0.05, volume: 0.12, corpo: 0.1 }); break
      case 'clarim': t({ onda: 'p50', f: 523 * v, dura: 0.04, volume: 0.05 }); t({ onda: 'p50', f: 784 * v, dura: 0.07, volume: 0.05, quando: 0.045 }); break
      case 'radio': r({ dura: 0.05, volume: 0.06, tipo: 'bandpass', f: 1700, q: 3 }); t({ onda: 'sine', f: 1450, dura: 0.05, volume: 0.09, quando: 0.04 }); break
      case 'metal': t({ onda: 'square', f: 870 * v, dura: 0.07, volume: 0.065, corpo: 0.1 }); t({ onda: 'square', f: 1391 * v, dura: 0.1, volume: 0.05, corpo: 0.08 }); break
      case 'grave': t({ onda: 'sawtooth', f: 92 * v, ate: 58, dura: 0.16, volume: 0.12, corpo: 0.3 }); t({ onda: 'p12', f: 184 * v, ate: 116, dura: 0.14, volume: 0.1, corpo: 0.3 }); break
      case 'vento': r({ dura: 0.09, volume: 0.8, tipo: 'bandpass', f: 1100, ate: 5200, q: 1.6 }); break
      case 'sino': t({ onda: 'sine', f: 1318 * v, dura: 0.4, volume: 0.06, corpo: 0.02 }); t({ onda: 'sine', f: 2637 * v * 1.01, dura: 0.2, volume: 0.024, corpo: 0.02 }); break
      case 'tecla': r({ dura: 0.03, volume: 0.75, tipo: 'bandpass', f: 2600 * v, q: 2 }); r({ dura: 0.03, volume: 0.45, tipo: 'bandpass', f: 1500 * v, q: 2, quando: 0.045 }); break
      case 'portatil': t({ onda: 'p50', f: 988, dura: 0.035, volume: 0.056 }); t({ onda: 'p50', f: 1319, dura: 0.08, volume: 0.056, quando: 0.035, corpo: 0.2 }); break
      case 'piano': { const f = [262, 294, 330, 392, 440, 523][Math.floor(Math.random() * 6)]; t({ onda: 'triangle', f, dura: 0.3, volume: 0.07, corpo: 0.04 }); t({ onda: 'p12', f: f * 2.01, dura: 0.2, volume: 0.075, corpo: 0.04 }); break }
      // o tique-tique de duas agulhas
      case 'agulha': for (const [q, f] of [[0, 1760], [0.055, 2350]]) { t({ onda: 'triangle', f: f * v, dura: 0.025, volume: 0.12, corpo: 0.1, quando: q }); r({ dura: 0.012, volume: 0.09, tipo: 'bandpass', f: 4200, q: 3, quando: q }) } break
      case 'ganido': t({ onda: 'triangle', f: 620 * v, ate: 980 * v, dura: 0.06, volume: 0.08 }); t({ onda: 'triangle', f: 940 * v, ate: 560, dura: 0.07, volume: 0.07, quando: 0.06 }); break
    }
  }

  /** Blip de fala, um por letra (ou quase). */
  voz(altura: number): void {
    if (!this.passou('voz', 0.045)) return
    this.tom({ onda: 'p25', f: altura * ac(0.92, 1.1), dura: 0.035, volume: 0.07, corpo: 0.4 })
  }

  /** Evita o mesmo som empilhado dez vezes no mesmo instante. */
  private passou(chave: string, minimo: number): boolean {
    const c = this.ctx
    if (!c || this.vEfeitos <= 0 || c.state !== 'running') return false
    const t = c.currentTime
    if (t - (this.ultimos.get(chave) ?? -1) < minimo) return false
    this.ultimos.set(chave, t)
    return true
  }

  /** `grau`: quantos acertos seguidos. Cada um soa um degrau acima do outro. */
  efeito(nome: Efeito, grau = 1): void {
    if (!this.passou(nome, 0.04)) return
    const t = this.tom.bind(this)
    const r = this.ruido.bind(this)
    /** sequência rápida de notas */
    const seq = (onda: Onda, notas: number[], passo: number, dura: number, volume: number): void => notas.forEach((n, i) => t({ onda, f: hz(n), dura, volume, quando: i * passo, corpo: 0.3 }))
    switch (nome) {
      case 'comprar': seq('p25', [83, 88], 0.055, 0.1, 0.1); r({ dura: 0.03, volume: 0.05, f: 5000 }); break
      case 'melhoria': seq('p25', [72, 76, 79, 84], 0.045, 0.1, 0.1); break
      case 'skin': seq('p12', [67, 74, 79, 86, 91], 0.04, 0.12, 0.1); r({ dura: 0.25, volume: 0.06, tipo: 'bandpass', f: 1200, ate: 6000 }); break
      case 'gene': seq('sine', [60, 67, 72, 76, 79, 84], 0.06, 0.4, 0.07); break
      case 'semSaldo': t({ onda: 'p12', f: 150, dura: 0.07, volume: 0.16 }); t({ onda: 'p12', f: 118, dura: 0.1, volume: 0.16, quando: 0.08 }); break
      case 'aba': t({ onda: 'p25', f: 620, dura: 0.025, volume: 0.14 }); break
      case 'pagina': r({ dura: 0.14, volume: 0.5, tipo: 'bandpass', f: 900, ate: 3800 }); break
      case 'abrir': t({ onda: 'p25', f: 440, ate: 880, dura: 0.08, volume: 0.08 }); break
      case 'fechar': t({ onda: 'p25', f: 780, ate: 390, dura: 0.08, volume: 0.07 }); break
      case 'critico': seq('p25', [79, 86, 91], 0.03, 0.08, 0.11); r({ dura: 0.09, volume: 0.09, f: 2500 }); break
      case 'missao': seq('p25', [76, 81, 85, 88], 0.075, 0.14, 0.11); break
      case 'pingo': seq('p12', [84 + Math.floor(ac(0, 5)) * 2], 0, 0.09, 0.18); break
      case 'bonusFim': t({ onda: 'p25', f: 660, ate: 330, dura: 0.22, volume: 0.07 }); break
      case 'placa': t({ onda: 'triangle', f: 180, ate: 120, dura: 0.12, volume: 0.18 }); r({ dura: 0.06, volume: 0.6, tipo: 'bandpass', f: 1100 }); break
      case 'raposa': t({ onda: 'triangle', f: 240, ate: 170, dura: 0.35, volume: 0.09, ataque: 0.1 }); t({ onda: 'p12', f: 480, ate: 340, dura: 0.35, volume: 0.07, ataque: 0.1 }); break
      // toc, toc, toc: tem alguém na porteira
      case 'visita': for (const q of [0, 0.15, 0.3]) { t({ onda: 'triangle', f: 230, ate: 130, dura: 0.07, volume: 0.22, quando: q, corpo: 0.15 }); r({ dura: 0.04, volume: 0.6, tipo: 'bandpass', f: 1200, quando: q }) } break
      case 'psiu': r({ dura: 0.05, volume: 0.3, tipo: 'bandpass', f: 4800, q: 2 }); r({ dura: 0.26, volume: 0.32, tipo: 'bandpass', f: 6400, ate: 3600, q: 2, quando: 0.09, ataque: 0.04 }); break
      case 'apito': for (const q of [0, 0.17]) { t({ onda: 'sine', f: 2350, dura: q ? 0.3 : 0.1, volume: 0.055, corpo: 0.8, vibrato: 0.05, quando: q }); r({ dura: q ? 0.28 : 0.09, volume: 0.06, tipo: 'bandpass', f: 2500, q: 6, quando: q }) } break
      // muitas patinhas
      case 'praga': for (let i = 0; i < 9; i++) r({ dura: 0.018, volume: 1.1, tipo: 'bandpass', f: 1900 + (i % 3) * 700, q: 5, quando: i * 0.052 }); break
      case 'inicioLuta': seq('p50', [57, 57, 57, 64], 0.09, 0.12, 0.1); r({ dura: 0.3, volume: 0.1, f: 3000 }); break
      case 'golpe': r({ dura: 0.055, volume: 0.6, tipo: 'lowpass', f: 4200, ate: 800 }); t({ onda: 'triangle', f: ac(190, 240), ate: 80, dura: 0.07, volume: 0.17, corpo: 0.2 }); break
      case 'golpeCritico': r({ dura: 0.13, volume: 0.4, tipo: 'lowpass', f: 5000, ate: 400 }); t({ onda: 'p25', f: 420, ate: 90, dura: 0.15, volume: 0.17 }); break
      case 'ponto': { const n = [0, 2, 4, 5, 7][Math.min(4, grau - 1)]; seq('p25', [74 + n, 81 + n, 86 + n], 0.035, 0.1, 0.13); r({ dura: 0.09, volume: 0.24, tipo: 'lowpass', f: 3000, ate: 500 }); break }
      case 'agora': seq('p25', [79, 86], 0.055, 0.1, 0.13); break
      case 'furia': t({ onda: 'sawtooth', f: 98, ate: 208, dura: 0.3, volume: 0.13, corpo: 0.8 }); r({ dura: 0.28, volume: 0.14, tipo: 'bandpass', f: 500, ate: 1900 }); break
      case 'especial': seq('p25', [74, 81, 86], 0.035, 0.09, 0.13); r({ dura: 0.1, volume: 0.24, tipo: 'lowpass', f: 3000, ate: 500 }); break
      case 'toin': for (const [f, v] of [[1230, 0.1], [1745, 0.07], [2610, 0.045], [3390, 0.03]]) t({ onda: 'square', f, dura: 0.5, volume: v * 0.7, corpo: 0.02 }); r({ dura: 0.02, volume: 0.2, f: 3000 }); break
      case 'frigideira': r({ dura: 0.12, volume: 0.6, tipo: 'bandpass', f: 700, ate: 2200 }); t({ onda: 'square', f: 900, dura: 0.09, volume: 0.13, quando: 0.08, corpo: 0.1 }); break
      // o vento da frigideira sem o ferro no fim: de ouvido também dá pra saber
      case 'finta': r({ dura: 0.2, volume: 1.9, tipo: 'bandpass', f: 500, ate: 2900, q: 1.6 }); break
      case 'riso': seq('p25', [79, 76, 79, 74], 0.075, 0.06, 0.12); break
      // o zumbido vem chegando, e no fim ela cai no mel
      case 'abelhas':
        for (const [f, v] of [[196, 0.065], [203, 0.05]]) t({ onda: 'sawtooth', f, ate: f * 1.22, dura: 0.85, volume: v, ataque: 0.25, corpo: 0.7, vibrato: 0.05 })
        t({ onda: 'sine', f: 420, ate: 760, dura: 0.07, volume: 0.17, corpo: 0.3, quando: 0.9 })
        break
      case 'esforco': t({ onda: 'sawtooth', f: 118, ate: 166, dura: 0.7, volume: 0.115, ataque: 0.06, corpo: 0.9, vibrato: 0.07 }); break
      case 'arremesso': r({ dura: 0.18, volume: 1.6, tipo: 'bandpass', f: 700, ate: 2600, q: 1.6 }); break
      case 'splat': r({ dura: 0.18, volume: 0.28, tipo: 'lowpass', f: 1400, ate: 260 }); r({ dura: 0.09, volume: 0.7, tipo: 'bandpass', f: 2200, ate: 900 }); t({ onda: 'sine', f: 170, ate: 60, dura: 0.16, volume: 0.13 }); break
      case 'estouro': r({ dura: 0.08, volume: 0.4, tipo: 'lowpass', f: 3200, ate: 600 }); t({ onda: 'p25', f: 520, ate: 1040, dura: 0.06, volume: 0.15 }); break
      case 'plop': t({ onda: 'sine', f: ac(380, 460), ate: 820, dura: 0.06, volume: 0.2, corpo: 0.3 }); break
      case 'contaChegou': seq('p25', [88, 88, 88], 0.09, 0.05, 0.14); break
      case 'contaPaga': seq('p25', [83, 88, 95], 0.05, 0.16, 0.1); r({ dura: 0.07, volume: 0.06, f: 6000 }); break
      case 'espuma': r({ dura: 0.35, volume: 0.1, tipo: 'highpass', f: 5200, ate: 2400, ataque: 0.08 }); break
      case 'barraAlta': t({ onda: 'p25', f: 240, ate: 620, dura: 0.16, volume: 0.14 }); break
      case 'barraBaixa': t({ onda: 'p25', f: 170, ate: 110, dura: 0.1, volume: 0.13 }); r({ dura: 0.06, volume: 0.7, tipo: 'bandpass', f: 1400 }); break
      case 'luz': r({ dura: 0.035, volume: 1.8, tipo: 'bandpass', f: 1800, q: 2 }); t({ onda: 'square', f: 110, dura: 0.05, volume: 0.06 }); break
      case 'reprovado': t({ onda: 'sawtooth', f: 116, dura: 0.28, volume: 0.13, corpo: 0.8 }); t({ onda: 'sawtooth', f: 123, dura: 0.28, volume: 0.1, corpo: 0.8 }); break
      case 'aviaoVem': t({ onda: 'sawtooth', f: 84, ate: 128, dura: 1.1, volume: 0.13, ataque: 0.3, corpo: 0.8, vibrato: 0.05 }); break
      case 'aviaoHit': r({ dura: 0.06, volume: 0.7, tipo: 'bandpass', f: 1500 }); t({ onda: 'square', f: 640, ate: 420, dura: 0.05, volume: 0.1 }); break
      case 'explosao': r({ dura: 0.55, volume: 0.36, tipo: 'lowpass', f: 2600, ate: 130 }); t({ onda: 'sine', f: 120, ate: 34, dura: 0.42, volume: 0.16 }); break
      case 'veneno': r({ dura: 0.8, volume: 0.08, tipo: 'highpass', f: 3600, ate: 1500, ataque: 0.15 }); break
      case 'carimbo': r({ dura: 0.05, volume: 0.9, tipo: 'bandpass', f: 1500 }); t({ onda: 'sine', f: 140, ate: 70, dura: 0.09, volume: 0.2 }); break
      case 'erro': seq('p12', [55, 51], 0.1, 0.13, 0.17); break
      case 'imune': t({ onda: 'p12', f: 320, dura: 0.05, volume: 0.2 }); break
      case 'livre': seq('p25', [67, 72, 76, 79, 84], 0.05, 0.14, 0.11); break
      case 'camada': r({ dura: 0.3, volume: 0.26, tipo: 'lowpass', f: 2000, ate: 200 }); seq('p25', [60, 67, 72], 0.06, 0.12, 0.09); break
      case 'mole': t({ onda: 'sine', f: 200, ate: 150, dura: 0.06, volume: 0.09 }); t({ onda: 'p12', f: 400, ate: 300, dura: 0.05, volume: 0.18 }); break
      case 'refresco': r({ dura: 0.4, volume: 1, tipo: 'bandpass', f: 1200, ate: 2600, q: 3 }); break
      case 'garfada': r({ dura: 0.045, volume: 1.4, tipo: 'bandpass', f: 3600, q: 3 }); break
      case 'limpo': seq('p25', [79, 83, 86, 91], 0.045, 0.12, 0.1); break
      case 'mangia': t({ onda: 'sawtooth', f: 196, ate: 294, dura: 0.24, volume: 0.13 }); t({ onda: 'sawtooth', f: 294, ate: 220, dura: 0.3, volume: 0.13, quando: 0.22 }); break
      case 'martelo': for (const q of [0, 0.12]) { r({ dura: 0.04, volume: 0.7, tipo: 'bandpass', f: 1300, quando: q }); t({ onda: 'triangle', f: 260, ate: 150, dura: 0.06, volume: 0.2, quando: q }) } break
      case 'aprovado': seq('p25', [72, 79, 84], 0.06, 0.14, 0.09); break
      case 'tempoAcabando': t({ onda: 'square', f: 1040, dura: 0.035, volume: 0.1 }); break
      case 'silencio': t({ onda: 'triangle', f: 392, ate: 196, dura: 1.2, volume: 0.1, corpo: 0.1 }); t({ onda: 'p12', f: 784, ate: 392, dura: 1.2, volume: 0.05, corpo: 0.1 }); break
      // de longe: o estouro abafado e o chiado de quem cai
      case 'fogo': { const v = ac(0.5, 1); t({ onda: 'sine', f: ac(90, 130), ate: 40, dura: 0.22, volume: 0.2 * v }); r({ dura: 0.16, volume: 0.36 * v, tipo: 'lowpass', f: 1700, ate: 220 }); r({ dura: 0.5, volume: 0.05 * v, f: 5200, quando: 0.18, ataque: 0.12 }); break }
    }
  }
}
