// Números do jeito que se fala aqui: 1.234, 12,3 mil, 1,5 milhão, 2 milhões.

const CURTOS = ['', ' mil', ' mi', ' bi', ' tri', ' qua', ' qui', ' sex', ' set', ' oct', ' non', ' dec', ' und', ' duo', ' tre']
const LONGOS: [string, string][] = [
  ['', ''], ['mil', 'mil'], ['milhão', 'milhões'], ['bilhão', 'bilhões'], ['trilhão', 'trilhões'], ['quatrilhão', 'quatrilhões'],
  ['quintilhão', 'quintilhões'], ['sextilhão', 'sextilhões'], ['septilhão', 'septilhões'], ['octilhão', 'octilhões'], ['nonilhão', 'nonilhões'],
  ['decilhão', 'decilhões'], ['undecilhão', 'undecilhões'], ['duodecilhão', 'duodecilhões'], ['tredecilhão', 'tredecilhões'],
]

/** Corta (não arredonda) pra nunca mostrar que dá pra comprar o que ainda não dá. */
function cortar(n: number, casas: number, fixas = 0): string {
  const f = 10 ** casas
  const v = Math.floor(n * f + 1e-9) / f
  return v.toLocaleString('pt-BR', { minimumFractionDigits: fixas, maximumFractionDigits: casas })
}

function faixa(n: number): [number, number] {
  let e = 0
  while (n >= 1000 && e < CURTOS.length - 1) {
    n /= 1000
    e++
  }
  return [n, e]
}

/** Forma curta, pra etiqueta e botão: 950, 9.999, 12,3 mil, 4,56 bi. */
export function curto(n: number): string {
  if (!Number.isFinite(n)) return 'infinitas'
  if (n < 0) return '-' + curto(-n)
  if (n < 10 && n % 1 > 0.001) return cortar(n, 1)
  if (n < 10_000) return cortar(n, 0)
  const [v, e] = faixa(n)
  return cortar(v, v < 10 ? 2 : v < 100 ? 1 : 0) + CURTOS[e]
}

/** Forma longa, pro contador principal: 123.456, 1,234 milhão, 2,500 bilhões. As casas são fixas pra ele não sambar. */
export function longo(n: number): string {
  if (!Number.isFinite(n)) return 'infinitas'
  if (n < 1e6) return cortar(n, 0)
  const [v, e] = faixa(n)
  const nome = LONGOS[e]
  return `${v < 100 ? cortar(v, 3, 3) : cortar(v, 2, 2)} ${v < 2 ? nome[0] : nome[1]}`
}

/** De um milhão em diante a gente fala "de": 2 milhões de berinjelas. */
export const de = (n: number): string => (n >= 1e6 ? 'de ' : '')

/** 75 -> "1min 15s"; 3700 -> "1h 01min". A hora e o minuto não se separam na quebra de linha. */
export function duracao(s: number): string {
  s = Math.max(0, Math.floor(s))
  if (s < 60) return `${s}s`
  const m = Math.floor(s / 60)
  if (m < 60) return s % 60 ? `${m}min\u00a0${String(s % 60).padStart(2, '0')}s` : `${m}min`
  const h = Math.floor(m / 60)
  if (h < 48) return m % 60 ? `${h}h\u00a0${String(m % 60).padStart(2, '0')}min` : `${h}h`
  return `${Math.floor(h / 24)} dias`
}

export type Sorteio = () => number

/** Gerador com semente: mesma semente, mesma partida. Usado nos testes e no simulador. */
export function sorteador(semente: number): Sorteio {
  let a = semente >>> 0
  return () => {
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

export const escolher = <T>(lista: readonly T[], r: Sorteio): T => lista[Math.min(lista.length - 1, Math.floor(r() * lista.length))]
export const entre = (a: number, b: number, r: Sorteio): number => a + (b - a) * r()
export const limitar = (v: number, a: number, b: number): number => Math.max(a, Math.min(b, v))

/** Arredonda pra um número bonito de vitrine (2 algarismos). */
export function bonito(n: number): number {
  if (n < 10) return Math.max(1, Math.round(n))
  const p = 10 ** (Math.floor(Math.log10(n)) - 1)
  return Math.round(n / p) * p
}
