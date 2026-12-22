// A foto da capa do jornal: a cena da vitória reduzida a tinta e papel.
import type { Rosto } from '../dados/regioes'
import { REGIOES } from '../dados/regioes'
import type { Estado } from '../jogo/estado'
import { cenario, desenhar, novaTela, QUADROS, type Tela } from './atlas'
import { heroi, MEIO, PE } from './heroi'
import { BAYER } from './visao'

export const LARGURA_FOTO = 150
export const ALTURA_FOTO = 92

const FERIDA: Record<string, string> = {
  frigideira: 'neide_ferida', tomates: 'osvaldo_ferida', conta: 'jair_ferida', espuma: 'gaston_ferida', halter: 'kleber_ferida', aviao: 'agro_ferida', formularios: 'deputado_ferida',
  camadas: 'combo_ferida', mangia: 'nonna_ferida', votos: 'fouet_ferida',
}
/** Quanto mais tomada, mais séria ela sai na foto. */
const pose = (regiao: number): Rosto => (regiao < 4 ? 'contente' : regiao < 8 ? 'malvada' : 'vazia')

export function fotoDoJornal(regiao: number, e: Estado): Tela {
  const [t, g] = novaTela(LARGURA_FOTO, ALTURA_FOTO)
  const { cenario: nome, chefe } = REGIOES[regiao]
  g.drawImage(cenario(nome), 160 - LARGURA_FOTO / 2, 76, LARGURA_FOTO, ALTURA_FOTO, 0, 0, LARGURA_FOTO, ALTURA_FOTO)
  const chao = 156 - 76
  const cx = LARGURA_FOTO / 2
  if (chefe.truque === 'jurados') ['jurado_lagrima', 'jurado_berro', 'jurado_jejum'].forEach((s, i) => desenhar(g, s, cx - 12 + i * 24, chao - 43))
  else {
    const s = FERIDA[chefe.truque] ?? chefe.sprite
    if (QUADROS[s]) desenhar(g, s, cx + 2, chao - 57)
  }
  g.drawImage(heroi({ skin: e.skin, ciclo: e.ciclo, rosto: pose(regiao) }), cx - 36 - MEIO, chao - PE)

  const im = g.getImageData(0, 0, t.width, t.height)
  const d = im.data
  for (let i = 0; i < d.length; i += 4) {
    const x = (i / 4) % t.width
    const y = Math.floor(i / 4 / t.width)
    const l = (d[i] * 0.3 + d[i + 1] * 0.55 + d[i + 2] * 0.15) / 255
    // três tons: tinta, meio-tom e papel, com pontilhado entre eles
    const k = (l - 0.12) * 2.5 + BAYER[(y % 4) * 4 + (x % 4)] - 0.5
    const [r, v, b] = k < 0.5 ? [35, 28, 40] : k < 1.5 ? [138, 126, 118] : [240, 232, 214]
    d[i] = r
    d[i + 1] = v
    d[i + 2] = b
    d[i + 3] = 255
  }
  g.putImageData(im, 0, 0)
  return t
}
