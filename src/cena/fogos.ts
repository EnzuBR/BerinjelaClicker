// Os fogos da virada do ano: sobem de trás da cerca e estouram redondos, ou no formato de quem manda na horta.
import { desdeAVirada, faltaPraVirar, noiteDaVirada, vesperaDaVirada } from '../dados/datas'
import { atoDaRegiao } from '../dados/regioes'
import { rampaDoPoder, type Pincel } from './atlas'
import type { Visao } from './visao'

interface Foguete {
  x: number
  y: number
  /** altura em que estoura */
  alvo: number
  rastro: number
}
interface Faisca {
  x: number
  y: number
  vx: number
  vy: number
  vida: number
  total: number
  cor: string
}

const CERCA = 108
const SOBE = 96
/** o ar segura: cada faísca para a `velocidade / AR` pixels do estouro */
const AR = 2.4
const CORES = [['#ffe36b', '#fff6b8'], ['#ff5a6e', '#ffc0c8'], ['#7ee06a', '#d8ffb0'], ['#6fc3ff', '#d2f0ff'], ['#ff9a3c', '#ffe0a0']]
/** a berinjela vista de longe. C é o cabinho */
const DESENHO = ['......C.', '....CCC.', '...BBCC.', '..BBBBC.', '.BBBBBB.', 'BBBBBB..', 'BBBBB...', '.BBB....']
/** pixels entre uma faísca e outra no desenho aberto */
const PASSO = 4
const ac = (a: number, b: number): number => a + Math.random() * (b - a)

/** Segundos entre um foguete e outro: esquenta até a meia-noite, prende a respiração no último minuto e desaba na virada. */
function espera(hoje: Date): number {
  if (!noiteDaVirada(hoje)) return Infinity
  if (vesperaDaVirada(hoje)) {
    const falta = faltaPraVirar(hoje)
    return falta > 600 ? 7 : falta > 60 ? 2.5 : Infinity
  }
  const s = desdeAVirada(hoje)
  return s < 180 ? 0.28 : s < 600 ? 0.6 : s < 1800 ? 1.5 : 5
}

export class Fogos {
  private foguetes: Foguete[] = []
  private faiscas: Faisca[] = []
  private falta = 0
  private salva = 0

  /** Uma dúzia de uma vez, a qualquer hora do dia. */
  festa(): void {
    this.salva = 12
    this.falta = 0
  }

  lancar(x: number, alvo: number): void {
    if (this.foguetes.length < 12) this.foguetes.push({ x, y: Math.max(CERCA, alvo + 24), alvo, rastro: 0 })
  }

  passar(v: Visao): void {
    const { dt, hoje, hw, topo, livre, calmo } = v
    this.falta -= dt
    if (this.falta <= 0) {
      const s = this.salva > 0 ? 0.3 : espera(hoje)
      if (this.salva > 0) this.salva--
      if (s === Infinity) this.falta = 1
      else {
        // no celular o placar e a missão tapam o céu: uns estouram no vão entre os dois, e os outros logo embaixo
        const tapado = livre > topo
        if (tapado && Math.random() < 0.6) this.lancar(ac(-0.86, 0.86) * hw, Math.min(livre + ac(4, 12), CERCA - 6))
        else this.lancar((tapado ? ac(-0.3, 0) : ac(-0.86, 0.86)) * hw, ac(Math.min(livre + 14, 60), 82))
        this.falta = s * ac(0.6, 1.4) * (calmo ? 4 : 1)
      }
    }
    for (const f of this.foguetes) {
      f.y -= SOBE * dt
      f.rastro -= dt
      if (f.rastro > 0 || calmo) continue
      f.rastro = 0.05
      this.faiscas.push({ x: f.x + ac(-0.6, 0.6), y: f.y + 2, vx: ac(-3, 3), vy: 12, vida: 0, total: 0.35, cor: '#ffd890' })
    }
    for (const f of this.foguetes) if (f.y <= f.alvo) this.estourar(f.x, f.y, v)
    this.foguetes = this.foguetes.filter((f) => f.y > f.alvo)
    const freio = Math.max(0, 1 - AR * dt)
    for (const p of this.faiscas) {
      p.vida += dt
      p.vx *= freio
      p.vy = p.vy * freio + 16 * dt
      p.x += p.vx * dt
      p.y += p.vy * dt
    }
    this.faiscas = this.faiscas.filter((p) => p.vida < p.total)
  }

  private estourar(x: number, y: number, { calmo, jogo }: Visao): void {
    const poder = rampaDoPoder().map((c) => `rgb(${c})`)
    const faisca = (vx: number, vy: number, cor: string, total: number): void => { this.faiscas.push({ x, y, vx, vy, vida: 0, total, cor }) }
    if (Math.random() < 0.3) {
      DESENHO.forEach((linha, j) => [...linha].forEach((c, i) => {
        if (c !== '.') faisca((i - 3.5) * PASSO * AR, (j - 3.5) * PASSO * AR, c === 'C' ? '#7ee06a' : poder[(i + j) % 2 ? 3 : 2], ac(1.5, 1.8))
      }))
      return
    }
    // quando o mundo é de uma cor só, os fogos também são
    const [forte, claro] = atoDaRegiao(jogo.e.regioes) === 3 ? [poder[2], poder[3]] : CORES[Math.floor(Math.random() * CORES.length)]
    const raio = ac(15, 25) * AR
    const n = calmo ? 12 : 22
    for (let i = 0; i < n; i++) {
      const a = (i / n) * 6.283 + ac(-0.06, 0.06)
      faisca(Math.cos(a) * raio, Math.sin(a) * raio, forte, ac(0.9, 1.3))
      if (i % 2) faisca(Math.cos(a) * raio * 0.55, Math.sin(a) * raio * 0.55, claro, ac(0.7, 1.1))
    }
  }

  desenhar(g: Pincel): void {
    g.fillStyle = '#fff6b8'
    for (const f of this.foguetes) g.fillRect(Math.round(f.x), Math.round(f.y), 1, 2)
    for (const p of this.faiscas) {
      const resta = 1 - p.vida / p.total
      if (resta < 0.3 && Math.floor(p.vida * 20) % 2) continue // some piscando, como toda partícula daqui
      g.fillStyle = p.cor
      const t = resta > 0.55 ? 2 : 1
      g.fillRect(Math.round(p.x), Math.round(p.y), t, t)
    }
  }
}
