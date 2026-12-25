// As placas dos cenários de briga. Cada tela mostra um pedaço diferente da cena, e letra pela metade chama mais atenção que o chefe.
// Por isso cada placa escorrega até caber inteira, vira a versão menor dela ou não aparece.
import tabela from '../arte/placas.json'
import { desenhar, QUADROS, type Pincel } from './atlas'

interface Placa {
  desenho: string
  /** do canto de cima: onde ela gosta de ficar, e de onde até onde pode ir. São medidas do cenário, que tem o meio em 160 */
  x: number[]
  y: number[]
  /** a que distância do canto, a cor e até que altura vão. Acima dela é corda, abaixo é poste */
  fios?: [number[], string, number]
}
/** por cenário, cada placa com as versões dela, da maior pra menor */
export const PLACAS = tabela as unknown as Record<string, Placa[][]>

/** Um pedaço da cena, com x = 0 no meio dela. */
export interface Caixa { x0: number; x1: number; y0: number; y1: number }
interface Lugar { placa: Placa; x: number; y: number }

const MEIO = 160
/** o mínimo entre ela e a beira da tela, ou o que estiver por cima */
const FOLGA = 2

const tamanho = ({ desenho }: Placa): [number, number] => [QUADROS[desenho][6], QUADROS[desenho][7]]
const caixaDe = ({ placa, x, y }: Lugar): Caixa => {
  const [w, h] = tamanho(placa)
  return { x0: x, x1: x + w, y0: y, y1: y + h }
}

/** O lugar mais perto de onde ela gosta, ou de onde já estava, em que ela cabe inteira. */
function lugarDa(placa: Placa, ve: Caixa, cheio: Caixa[], antes?: Lugar): Lugar | null {
  const [w, h] = tamanho(placa)
  const [gostaX, deX, ateX] = placa.x.map((x) => x - MEIO)
  const [gostaY, deY, ateY] = placa.y
  const quer = antes ?? { x: gostaX, y: gostaY }
  // encostada na beira ou em alguma coisa: não tem outro lugar que possa ser o mais perto
  const xs = [quer.x, ve.x0 + FOLGA, ve.x1 - FOLGA - w, ...cheio.flatMap((c) => [c.x0 - FOLGA - w, c.x1 + FOLGA])]
  const ys = [quer.y, ve.y0 + FOLGA, ...cheio.map((c) => c.y1 + FOLGA)]
  let melhor: Lugar | null = null
  let perto = Infinity
  for (const x of xs) for (const y of ys) {
    const longe = Math.abs(x - quer.x) + Math.abs(y - quer.y)
    if (longe >= perto || x < deX || x > ateX || y < deY || y > ateY) continue
    if (x < ve.x0 + FOLGA || x + w > ve.x1 - FOLGA || y < ve.y0 + FOLGA || y + h > ve.y1) continue
    if (cheio.some((c) => x < c.x1 + FOLGA && x + w > c.x0 - FOLGA && y < c.y1 + FOLGA && y + h > c.y0 - FOLGA)) continue
    melhor = { placa, x, y }
    perto = longe
  }
  return melhor
}

/** Onde fica cada placa. `ve` é o pedaço da cena que está à vista, `tapado` é o que a interface cobre dele e `antes` é a escolha anterior. */
export function escolher(placas: Placa[][], ve: Caixa, tapado: Caixa[], antes: (Lugar | null)[]): (Lugar | null)[] {
  const cheio = [...tapado]
  return placas.map((versoes, i) => {
    // a que já está na parede só sai dali quando para de caber
    const la = antes[i]
    let l = la ? lugarDa(la.placa, ve, cheio, la) : null
    for (const p of versoes) l ??= lugarDa(p, ve, cheio)
    if (l) cheio.push(caixaDe(l))
    return l
  })
}

/** Onde uma palavra no meio da cena não tapa placa nenhuma: a linha mais perto de `quer`, entre `de` e `ate`. `meia` é metade da largura dela. */
export function vao(placas: Caixa[], meia: number, alto: number, quer: number, de: number, ate: number): number | null {
  const naFrente = placas.filter((c) => c.x0 < meia && c.x1 > -meia)
  const linhas = [quer, ...naFrente.flatMap((c) => [c.y0 - FOLGA - alto, c.y1 + FOLGA])]
    .filter((y) => y >= de && y <= ate && !naFrente.some((c) => c.y0 < y + alto + FOLGA && c.y1 + FOLGA > y))
  return linhas.sort((a, b) => Math.abs(a - quer) - Math.abs(b - quer))[0] ?? null
}

export class Placas {
  private nome = ''
  private onde: (Lugar | null)[] = []

  /** A tela mudou: cada uma volta a procurar o melhor lugar. */
  soltar(): void {
    this.onde = []
  }

  /** As que estão à vista. */
  get caixas(): Caixa[] {
    return this.onde.flatMap((l) => (l ? [caixaDe(l)] : []))
  }

  pintar(g: Pincel, nome: string, ve: Caixa, tapado: Caixa[]): void {
    if (nome !== this.nome) this.soltar()
    this.nome = nome
    this.onde = escolher(PLACAS[nome] ?? [], ve, tapado, this.onde)
    for (const l of this.onde) {
      if (!l) continue
      const { placa, x, y } = l
      if (placa.fios) {
        const [dx, cor, ate] = placa.fios
        const pe = y + tamanho(placa)[1]
        const [de, a] = ate < y ? [Math.max(ate, ve.y0), y] : [pe, ate]
        g.fillStyle = cor
        if (a > de) for (const d of dx) g.fillRect(x + d, de, 1, a - de)
      }
      desenhar(g, placa.desenho, x, y)
    }
  }
}
