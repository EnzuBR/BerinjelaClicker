// Monta a protagonista em camadas: costas da fantasia, corpo, rosto, frente da fantasia.
import { legumeDoCiclo } from '../dados/legumes'
import type { Rosto } from '../dados/regioes'
import { SKIN, type Skin } from '../dados/skins'
import { desenhar, novaTela, QUADROS, quandoPintar, type Tela } from './atlas'

export const LADO = 47
/** onde os pés e o meio do corpo caem dentro do quadro de 47x47 */
export const PE = 45
export const MEIO = 24

const prontas = new Map<string, Tela>()
quandoPintar(() => prontas.clear())

export const skinAtual = (id: string): Skin => SKIN.get(id) ?? SKIN.get('beri')!

/** Quatro tons de verde, como nos portáteis de pilha. */
const VERDES = [[15, 56, 15], [48, 98, 48], [139, 172, 15], [155, 188, 15]]
export function filtrar(d: Uint8ClampedArray, filtro: 'portatil' | 'cinema'): void {
  for (let i = 0; i < d.length; i += 4) {
    if (!d[i + 3]) continue
    const l = (d[i] * 0.3 + d[i + 1] * 0.55 + d[i + 2] * 0.15) / 255
    if (filtro === 'portatil') {
      const [r, g, b] = VERDES[l < 0.2 ? 0 : l < 0.42 ? 1 : l < 0.68 ? 2 : 3]
      d[i] = r
      d[i + 1] = g
      d[i + 2] = b
    } else {
      const v = Math.min(255, Math.max(0, (l - 0.5) * 1.15 + 0.5) * 255)
      d[i] = v * 1.0
      d[i + 1] = v * 0.97
      d[i + 2] = v * 0.88
    }
  }
}

export interface Pose {
  skin: string
  ciclo: number
  rosto?: Rosto
  parado?: boolean
  /** olhando pra direita, que é onde fica o inimigo e quem chega pra conversar */
  virado?: boolean
  /** virada, com o corpo jogado pra frente e a cara mais de lado: é briga. A folha sai mais larga, com a sobra na direita */
  briga?: boolean
  /** aplica o filtro da skin no próprio sprite (pra loja e cartão; no palco o filtro é na tela toda) */
  comFiltro?: boolean
}

/** A camada da fantasia nesta pose, ou a mais parecida que tiver: o que não muda de uma pra outra não vai repetido no atlas. */
function camada(fantasia: string, qual: 'tras' | 'frente', parado: boolean, virado: boolean): string {
  const nome = `skin_${fantasia}_${qual}`
  const pose = parado ? `${nome}_parado` : nome
  return [...(virado ? [`${pose}_virado`] : []), pose].find((n) => QUADROS[n]) ?? nome
}

/** Quanto cada linha do desenho anda pra frente quando ela vai pra cima de alguém: a cabeça mais, o pé nada. */
const INCLINA = 3
const inclinar = (y: number): number => Math.max(0, Math.min(INCLINA, Math.round((37 - y) / 8)))

export function heroi({ skin: id, ciclo, rosto, parado = false, briga = false, virado = briga, comFiltro = false }: Pose): Tela {
  const s = skinAtual(id)
  const corpo = s.corpo ?? legumeDoCiclo(ciclo).corpo
  const cara = rosto ?? s.rosto ?? 'feliz'
  const chave = `${id}|${corpo}|${cara}|${parado}|${virado}|${briga}|${comFiltro}`
  let t = prontas.get(chave)
  if (t) return t
  const [c, g] = novaTela(LADO, LADO)
  if (virado) {
    // espelhada em volta do próprio meio: quem desenha não precisa saber pra que lado ela olha
    g.translate(MEIO * 2, 0)
    g.scale(-1, 1)
  }
  const f = s.fantasia
  const vestir = (qual: 'tras' | 'frente'): void => { if (f) desenhar(g, camada(f, qual, parado, virado), 0, 0) }
  const cobreRosto = f === 'mecha' || f === 'sombria'
  vestir('tras')
  desenhar(g, `corpo_${corpo}_${parado ? 'parado' : 'alegre'}`, 0, 0)
  if (cobreRosto) vestir('frente')
  if (f !== 'mecha') desenhar(g, `rosto_${cara}`, briga ? -1 : 0, 0)
  if (s.banguela) {
    // o famoso pixel de 5.000 gemas
    g.fillStyle = '#000000'
    g.fillRect(25, 25, 1, 1)
  }
  if (!cobreRosto) vestir('frente')
  if (comFiltro && s.filtro) {
    const im = g.getImageData(0, 0, LADO, LADO)
    filtrar(im.data, s.filtro)
    g.putImageData(im, 0, 0)
  }
  t = c
  if (briga) {
    const [torta, gt] = novaTela(LADO + INCLINA, LADO)
    for (let y = 0; y < LADO; y++) gt.drawImage(c, 0, y, LADO, 1, inclinar(y), y, LADO, 1)
    t = torta
  }
  prontas.set(chave, t)
  return t
}
