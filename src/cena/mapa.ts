// Os três mapas da conquista: a rua, o Brasil e o globo girando. O que caiu fica da cor do legume no poder.
import dados from '../arte/mapas/mapas.json'
import { cenario, noChao, novaTela, quandoPintar, rampaDoPoder, type Pincel, type Tela } from './atlas'
import { BAYER } from './visao'

export const LARGURA_MAPA = 176
export const ALTURA_MAPA = 120
export const RAIO_GLOBO = 50

/** "05j9,415" = 0 repetido 0x5j9(36) vezes, 4 repetido 0x15(36) vezes... */
function abrir(texto: string, n: number): Uint8Array {
  const m = new Uint8Array(n)
  let i = 0
  for (const parte of texto.split(',')) {
    const quantos = parseInt(parte.slice(1), 36)
    m.fill(Number(parte[0]), i, i + quantos)
    i += quantos
  }
  return m
}

const mascaras = {
  rua: abrir(dados.rua.regioes, dados.rua.w * dados.rua.h),
  brasil: abrir(dados.brasil.regioes, dados.brasil.w * dados.brasil.h),
  globo: abrir(dados.globo.regioes, dados.globo.w * dados.globo.h),
}
type Plano = 'rua' | 'brasil'

/** Mancha se espalhando na região que acabou de cair: dígito da região e quanto já andou, de 0 a 1. */
export interface Mancha {
  regiao: number
  k: number
}

const centros = new Map<string, [number, number]>()
function centro(nome: Plano, digito: number): [number, number] {
  const chave = `${nome}${digito}`
  let c = centros.get(chave)
  if (c) return c
  let x = 0
  let y = 0
  let n = 0
  const m = mascaras[nome]
  for (let i = 0; i < m.length; i++) {
    if (m[i] !== digito) continue
    x += i % LARGURA_MAPA
    y += Math.floor(i / LARGURA_MAPA)
    n++
  }
  c = [Math.round(x / n), Math.round(y / n)]
  centros.set(chave, c)
  return c
}

interface Pintado {
  chave: string
  tela: Tela
}
const prontos = new Map<Plano, Pintado>()
quandoPintar(() => { prontos.clear(); globoPronto = '' })

/** Mapa plano com as regiões 1..`ate` tomadas e, se tiver, uma mancha crescendo. */
function plano(nome: Plano, ate: number, mancha?: Mancha): Tela {
  const chave = mancha ? '' : String(ate)
  const p = prontos.get(nome)
  if (p && chave && p.chave === chave) return p.tela
  const base = cenario(nome)
  const [t, g] = p ? [p.tela, p.tela.getContext('2d')!] : novaTela(LARGURA_MAPA, ALTURA_MAPA)
  g.drawImage(base, 0, 0)
  const im = g.getImageData(0, 0, t.width, t.height)
  const d = im.data
  const m = mascaras[nome]
  const rampa = rampaDoPoder()
  const [cx, cy] = mancha ? centro(nome, mancha.regiao) : [0, 0]
  const alcance = mancha ? mancha.k * 90 : 0
  for (let i = 0; i < m.length; i++) {
    const r = m[i]
    if (!r) continue
    if (r > ate) {
      if (!mancha || r !== mancha.regiao) continue
      const x = i % LARGURA_MAPA
      const y = Math.floor(i / LARGURA_MAPA)
      if (Math.hypot(x - cx, y - cy) + BAYER[(y % 4) * 4 + (x % 4)] * 14 > alcance) continue
    }
    const k = i * 4
    const l = (d[k] * 0.3 + d[k + 1] * 0.55 + d[k + 2] * 0.15) / 255
    if (l < 0.17) continue // contorno continua contorno
    const [a, b, c] = rampa[l < 0.38 ? 0 : l < 0.58 ? 1 : l < 0.8 ? 2 : 3]
    d[k] = a
    d[k + 1] = b
    d[k + 2] = c
  }
  g.putImageData(im, 0, 0)
  prontos.set(nome, { chave, tela: t })
  return t
}

// ------------------------------------------------------------------ globo
const LADO_GLOBO = RAIO_GLOBO * 2 + 6
const MEIO_GLOBO = RAIO_GLOBO + 3
const INCLINA = (-12 * Math.PI) / 180
const GW = dados.globo.w
const GH = dados.globo.h

/** Por pixel: coluna da textura com o globo parado (-1 = fora), linha da textura e tom da luz. */
const coluna = new Float32Array(LADO_GLOBO * LADO_GLOBO).fill(-1)
const linha = new Uint8Array(LADO_GLOBO * LADO_GLOBO)
const tom = new Uint8Array(LADO_GLOBO * LADO_GLOBO)
const borda = new Uint8Array(LADO_GLOBO * LADO_GLOBO)
for (let py = 0; py < LADO_GLOBO; py++) {
  for (let px = 0; px < LADO_GLOBO; px++) {
    const i = py * LADO_GLOBO + px
    const x = (px + 0.5 - MEIO_GLOBO) / RAIO_GLOBO
    const y = (py + 0.5 - MEIO_GLOBO) / RAIO_GLOBO
    const d2 = x * x + y * y
    if (d2 >= 1) {
      if (d2 < (1 + 1.3 / RAIO_GLOBO) ** 2) borda[i] = 1
      continue
    }
    const z = Math.sqrt(1 - d2)
    const y2 = y * Math.cos(INCLINA) - z * Math.sin(INCLINA)
    const z2 = y * Math.sin(INCLINA) + z * Math.cos(INCLINA)
    const lat = (Math.asin(Math.max(-1, Math.min(1, -y2))) * 180) / Math.PI
    coluna[i] = (((Math.atan2(x, z2) * 180) / Math.PI + 180) / 360) * GW
    linha[i] = Math.max(0, Math.min(GH - 1, Math.floor(((90 - lat) / 180) * GH)))
    const luz = -0.45 * x - 0.5 * y + 0.74 * z + (BAYER[(py % 4) * 4 + (px % 4)] - 0.5) * 0.16
    tom[i] = luz < 0.12 ? 0 : luz < 0.45 ? 1 : 2
  }
}

const rgb = (c: string): [number, number, number] => [parseInt(c.slice(1, 3), 16), parseInt(c.slice(3, 5), 16), parseInt(c.slice(5, 7), 16)]
const MAR = ['#1569a8', '#1eb3e0', '#2bd0ff'].map(rgb)
const TERRA = ['#07701a', '#0a8f12', '#12b51c'].map(rgb)
/** mar de quando não sobra mais nada */
const MAR_MORTO = ['#1b1440', '#2a1f63', '#3b2c85'].map(rgb)

let telaGlobo: Tela | null = null
let globoPronto = ''

/** Globo com o meridiano `lon0` de frente. `tomadas` = regiões da textura já conquistadas. */
export function globo(lon0: number, tomadas: number, mancha?: Mancha, marMorto = 0): Tela {
  telaGlobo ??= novaTela(LADO_GLOBO, LADO_GLOBO)[0]
  const passo = Math.floor((((lon0 % 360) + 360) % 360) / 360 * GW)
  const chave = mancha || marMorto ? '' : `${passo}|${tomadas}`
  if (chave && chave === globoPronto) return telaGlobo
  globoPronto = chave
  const g = telaGlobo.getContext('2d')!
  const im = g.createImageData(LADO_GLOBO, LADO_GLOBO)
  const d = im.data
  const m = mascaras.globo
  const poder = rampaDoPoder()
  for (let i = 0; i < coluna.length; i++) {
    const k = i * 4
    if (coluna[i] < 0) {
      if (!borda[i]) continue
      d[k] = 10; d[k + 1] = 10; d[k + 2] = 32; d[k + 3] = 255
      continue
    }
    const u = Math.floor(coluna[i] + passo) % GW
    const r = m[linha[i] * GW + u]
    let cor = r ? TERRA[tom[i]] : MAR[tom[i]]
    const px = i % LADO_GLOBO
    const py = Math.floor(i / LADO_GLOBO)
    const ruido = BAYER[(py % 4) * 4 + (px % 4)]
    if (r) {
      const nova = mancha?.regiao === r && ruido * 0.25 + (((u * 7 + linha[i] * 13) % 32) / 32) * 0.75 < mancha.k
      if (r <= tomadas || nova) cor = poder[tom[i]]
    } else if (marMorto > ruido) cor = MAR_MORTO[tom[i]]
    d[k] = cor[0]
    d[k + 1] = cor[1]
    d[k + 2] = cor[2]
    d[k + 3] = 255
  }
  g.putImageData(im, 0, 0)
  return telaGlobo
}

/** Onde cai um ponto (lon, lat) no globo, a partir do centro. `frente` diz se dá pra ver. */
export function noGlobo(lon: number, lat: number, lon0: number): { x: number; y: number; frente: boolean } {
  const a = ((lon - lon0) * Math.PI) / 180
  const b = (lat * Math.PI) / 180
  const x = Math.cos(b) * Math.sin(a)
  const y2 = -Math.sin(b)
  const z2 = Math.cos(b) * Math.cos(a)
  const y = y2 * Math.cos(INCLINA) + z2 * Math.sin(INCLINA)
  const z = -y2 * Math.sin(INCLINA) + z2 * Math.cos(INCLINA)
  return { x: Math.round(x * RAIO_GLOBO), y: Math.round(y * RAIO_GLOBO), frente: z > 0.12 }
}

/** Longitude e latitude dos pinos do ato 3: Fritópolis, vilarejo, cúpula e a última cozinha. */
export const PINOS_GLOBO: [number, number][] = [[-98, 40], [14, 42], [104, 34], [-46.8, -23.5]]

// ------------------------------------------------------------------ mapa completo, com pinos
export interface VistaMapa {
  regioes: number
  t: number
  mancha?: Mancha
  calmo?: boolean
  /** mostra o ato desta região (padrão: o da próxima batalha) */
  ato?: 1 | 2 | 3
}

/** Desenha o mapa do ato no canto (0, 0), ocupando 176x120. */
export function pintarMapa(g: Pincel, { regioes, t, mancha, calmo = false, ato }: VistaMapa): void {
  const qual = ato ?? (regioes < 4 ? 1 : regioes < 8 ? 2 : 3)
  const feitas = Math.max(0, Math.min(4, regioes - (qual - 1) * 4))
  const pula = calmo ? 0 : Math.floor(t * 3) % 2
  if (qual < 3) {
    const nome: Plano = qual === 1 ? 'rua' : 'brasil'
    g.drawImage(plano(nome, feitas, mancha), 0, 0)
    for (let i = 0; i < 4; i++) {
      if (mancha && i + 1 === mancha.regiao && mancha.k < 1) continue
      const [x, y] = centro(nome, i + 1)
      const base = qual === 1 ? [44, 58, 51, 38][i] : y + 4
      const pino = i < feitas || (mancha && i + 1 === mancha.regiao) ? 'pino_conquistada' : i === feitas && !mancha ? 'pino_alvo' : 'pino_trancada'
      noChao(g, pino, x, base - (pino === 'pino_alvo' ? pula : 0))
    }
    return
  }
  // céu
  g.fillStyle = '#0d0b26'
  g.fillRect(0, 0, LARGURA_MAPA, ALTURA_MAPA)
  for (let i = 0; i < 46; i++) {
    const s = Math.sin(i * 91.7) * 43758.5453
    const f = s - Math.floor(s)
    g.fillStyle = !calmo && Math.floor(t * 1.5 + i) % 9 === 0 ? '#ffffff' : i % 3 ? '#6a5fa8' : '#b9b0ea'
    g.fillRect(Math.floor(f * LARGURA_MAPA), Math.floor(((i * 37) % 120)), 1, 1)
  }
  const alvo = PINOS_GLOBO[Math.min(3, mancha ? mancha.regiao - 2 : feitas)]
  const lon0 = regioes >= 12 && !mancha ? t * 14 - 50 : alvo[0] + (calmo ? 0 : Math.sin(t * 0.35) * 16)
  // a América do Sul (1 na textura) já é dela quando o ato começa
  const im = globo(lon0, 1 + feitas, mancha)
  const cx = LARGURA_MAPA / 2
  const cy = ALTURA_MAPA / 2
  g.drawImage(im, cx - MEIO_GLOBO, cy - MEIO_GLOBO)
  for (let i = 0; i < 4; i++) {
    const p = noGlobo(PINOS_GLOBO[i][0], PINOS_GLOBO[i][1], lon0)
    if (!p.frente) continue
    if (i === 3) {
      // o último ponto aceso
      if (feitas >= 4) continue
      const aceso = feitas === 3 || Math.floor(t * 1.2) % 3 === 0
      g.fillStyle = aceso ? '#ffe36b' : '#8a7a3a'
      g.fillRect(cx + p.x - 1, cy + p.y - 1, 2, 2)
      if (feitas < 3 || mancha) continue
    }
    if (mancha && i === mancha.regiao - 2 && mancha.k < 1) continue
    const pino = i < feitas || (mancha && i === mancha.regiao - 2) ? 'pino_conquistada' : i === feitas && !mancha ? 'pino_alvo' : 'pino_trancada'
    noChao(g, pino, cx + p.x, cy + p.y + 1 - (pino === 'pino_alvo' ? pula : 0))
  }
}

/** Região da campanha (0..11) para o dígito usado na mancha do mapa do ato dela. */
export const digitoDaRegiao = (regiao: number): number => (regiao < 8 ? (regiao % 4) + 1 : regiao - 6)
