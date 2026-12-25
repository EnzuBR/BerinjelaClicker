// Partículas e números que voam. Tudo em pixels lógicos do palco.
import type { Voo } from '../dados/skins'
import { noMeio, type Pincel } from './atlas'
import { escrever, GRANDE, letreiro } from './texto'

interface Particula {
  nome: string | null
  cor: string
  x: number
  y: number
  vx: number
  vy: number
  g: number
  vida: number
  total: number
  voo: Voo
  fase: number
  frente: boolean
}

interface Numero {
  s: string
  x: number
  y: number
  vida: number
  total: number
  cor: string
  /** pixels por segundo */
  sobe: number
  /** palavra que vale a tela inteira, na letra do título */
  grande: boolean
  /** o que vem embaixo dela, em letra miúda */
  sub?: string
}

const LIMITE = 180
/** número de dano sobe rápido; o que sobe mais devagar do que isto é palavra, pra ler */
const SOBE = 36
/** altura de um número com o contorno */
const LINHA = 9
/** sobe sem frear: freando, a fila de um clique rápido se amontoa lá em cima */
const alturaDe = (n: Numero): number => n.y - n.sobe * n.vida
const ac = (a: number, b: number): number => a + Math.random() * (b - a)

export class Particulas {
  private lista: Particula[] = []
  private numeros: Numero[] = []
  /** quem pediu menos movimento ganha menos partícula */
  reduzido = false
  /** meia largura do palco: número nenhum sai pela beirada */
  hw = 160
  /** a skin pinta o mundo de uma cor só: número e palavra vão numa tarja, branco no preto */
  placa = false

  soltar(nome: string | null, x: number, y: number, n = 1, voo: Voo = 'salto', extra: Partial<Particula> = {}): void {
    if (this.reduzido) n = Math.min(n, 1)
    for (let i = 0; i < n; i++) {
      if (this.lista.length >= LIMITE) this.lista.shift()
      const p: Particula = { nome, cor: '#fff', x, y, vx: 0, vy: 0, g: 0, vida: 0, total: 1, voo, fase: Math.random() * 6.28, frente: true }
      switch (voo) {
        case 'salto': p.vx = ac(-46, 46); p.vy = ac(-92, -46); p.g = 190; p.total = ac(0.7, 1); break
        case 'queda': p.vx = ac(-20, 20); p.vy = ac(-40, -10); p.g = 90; p.total = ac(0.8, 1.2); p.x += ac(-16, 16); break
        case 'sobe': p.vx = ac(-14, 14); p.vy = ac(-52, -26); p.g = -8; p.total = ac(0.8, 1.2); p.x += ac(-14, 14); break
        case 'gira': p.vx = ac(-80, 80); p.vy = ac(-60, 10); p.g = 60; p.total = ac(0.5, 0.8); break
        case 'flutua': p.vx = ac(-30, 30); p.vy = ac(-56, -24); p.g = 44; p.total = ac(1.1, 1.7); break
      }
      Object.assign(p, extra)
      this.lista.push(p)
    }
  }

  /** Quadradinhos de cor: estouro, poeira, respingo. */
  estilhaco(cores: string[], x: number, y: number, n: number, forca = 1): void {
    for (let i = 0; i < (this.reduzido ? 2 : n); i++) {
      this.soltar(null, x, y, 1, 'salto', {
        cor: cores[Math.floor(Math.random() * cores.length)], vx: ac(-70, 70) * forca, vy: ac(-90, 10) * forca, g: 210, total: ac(0.35, 0.7),
      })
    }
  }

  /** Tem manchete na tela? */
  get gritando(): boolean {
    return this.numeros.some((n) => n.grande)
  }

  /** Manchete no meio do palco: nocaute, Safra Boa. Só uma por vez, por cima de tudo. A que demora sobe mais devagar, pra não entrar atrás do cartão da missão. */
  manchete(s: string, y: number, { cor = '#ffe36b', total = 1.5, sub }: { cor?: string; total?: number; sub?: string } = {}): void {
    this.numeros = this.numeros.filter((n) => !n.grande)
    this.numeros.push({ s, x: 0, y, vida: 0, total, cor, sobe: Math.min(6, 8 / total), grande: true, sub })
  }

  numero(s: string, x: number, y: number, cor = '#ffffff', total = 0.9, sobe = SOBE): void {
    if (this.numeros.length > 14) this.numeros.shift()
    // clique rápido faz um número nascer em cima do outro: o novo procura vaga no meio, na direita, na esquerda e em cima
    const w = letreiro(s, { cor }).width
    const beira = Math.max(0, this.hw - w / 2)
    const cabe = (v: number): number => Math.max(-beira, Math.min(beira, v))
    const vagas = [0, -LINHA].flatMap((dy) => [0, w, -w].map((dx) => [cabe(x + dx), y + dy]))
    const livre = vagas.find(([a, b]) => !this.numeros.some((n) => Math.abs(n.x - a) < w && Math.abs(alturaDe(n) - b) < LINHA))
    const [vx, vy] = livre ?? [cabe(x + ac(-w, w)), y - LINHA]
    this.numeros.push({ s, x: vx, y: vy, vida: 0, total, cor, sobe, grande: false })
  }

  passar(dt: number): void {
    for (const p of this.lista) {
      p.vida += dt
      p.vy += p.g * dt
      p.x += p.vx * dt + (p.voo === 'flutua' ? Math.sin(p.vida * 6 + p.fase) * 14 * dt : 0)
      p.y += p.vy * dt
      if (p.voo === 'flutua') p.vx *= 1 - 1.4 * dt
    }
    for (const n of this.numeros) n.vida += dt
    if (this.lista.some((p) => p.vida >= p.total)) this.lista = this.lista.filter((p) => p.vida < p.total)
    if (this.numeros.some((n) => n.vida >= n.total)) this.numeros = this.numeros.filter((n) => n.vida < n.total)
  }

  desenhar(g: Pincel): void {
    for (const p of this.lista) {
      const resta = 1 - p.vida / p.total
      if (resta < 0.25 && Math.floor(p.vida * 24) % 2) continue // some piscando: em pixel art não existe meia transparência
      if (p.nome) noMeio(g, p.nome, p.x, p.y, p.voo === 'gira' && Math.floor(p.vida * 12) % 2 === 1)
      else {
        g.fillStyle = p.cor
        const t = resta > 0.5 ? 2 : 1
        g.fillRect(Math.round(p.x), Math.round(p.y), t, t)
      }
    }
    this.escreverNumeros(g, false)
  }

  /** As palavras vão por último, por cima do balão e dos alvos. */
  palavras(g: Pincel): void {
    this.escreverNumeros(g, true)
  }

  private escreverNumeros(g: Pincel, palavras: boolean): void {
    for (const n of this.numeros) {
      if ((n.sobe < SOBE) !== palavras) continue
      if (n.vida / n.total > 0.75 && Math.floor(n.vida * 24) % 2) continue
      const { placa } = this
      const cor = placa ? '#ffffff' : n.cor
      escrever(g, n.s, n.x, alturaDe(n), n.grande ? { cor, placa, ...GRANDE } : { cor, placa })
      if (n.sub) escrever(g, n.sub, n.x, alturaDe(n) + GRANDE.altura + 2, { placa })
    }
  }

  limpar(): void {
    this.lista = []
    this.calar()
  }

  /** Só os números e as palavras: a manchete que vem aí não divide a tela com eles. */
  calar(): void {
    this.numeros = []
  }
}
