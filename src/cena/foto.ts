// A foto da capa do jornal: a cena da vitória reduzida a tinta e papel.
import { revolucao } from '../dados/historia'
import type { Rosto } from '../dados/regioes'
import { atoDaRegiao, REGIOES } from '../dados/regioes'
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

/** Papel, meio-tom e tinta. No terceiro ato o jornal inteiro é de uma cor só, e a foto também. */
const TONS = [[[240, 232, 214], [138, 126, 118], [35, 28, 40]], [[220, 205, 240], [128, 108, 160], [29, 16, 51]]]

/** O corte é sempre no céu: o chão fica no pé da foto. */
export function fotoDoJornal(regiao: number, e: Estado, largura = LARGURA_FOTO, altura = ALTURA_FOTO): Tela {
  const [t, g] = novaTela(largura, altura)
  const { cenario: nome, chefe } = REGIOES[regiao]
  const topo = 168 - altura
  g.drawImage(cenario(nome), 160 - largura / 2, topo, largura, altura, 0, 0, largura, altura)
  const chao = 156 - topo
  const cx = largura / 2
  const [gente, p] = novaTela(largura, altura)
  if (chefe.truque === 'jurados') ['jurado_lagrima', 'jurado_berro', 'jurado_jejum'].forEach((s, i) => desenhar(p, s, cx - 12 + i * 24, chao - 43))
  else {
    const s = FERIDA[chefe.truque] ?? chefe.sprite
    if (QUADROS[s]) desenhar(p, s, cx + 2, chao - 57)
  }
  p.drawImage(heroi({ skin: e.skin, ciclo: e.ciclo, rosto: pose(regiao), virado: true }), cx - 36 - MEIO, chao - PE)
  // recorte de jornal: em três tons, sem o contorno de papel os dois sumiriam no fundo escuro
  const [papelzinho, r] = novaTela(largura, altura)
  r.drawImage(gente, 0, 0)
  r.globalCompositeOperation = 'source-in'
  r.fillStyle = '#ffffff'
  r.fillRect(0, 0, largura, altura)
  for (const [dx, dy] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) g.drawImage(papelzinho, dx, dy)
  g.drawImage(gente, 0, 0)
  // quando o jornal vira aplicativo não tem mais tinta, e o recorte de papel vira figurinha
  if (revolucao(e.ciclo).jornal[atoDaRegiao(regiao)].moderna) return t

  const im = g.getImageData(0, 0, t.width, t.height)
  const d = im.data
  const [papel, meio, tinta] = TONS[atoDaRegiao(regiao) === 3 ? 1 : 0]
  for (let i = 0; i < d.length; i += 4) {
    const x = (i / 4) % t.width
    const y = Math.floor(i / 4 / t.width)
    const l = (d[i] * 0.3 + d[i + 1] * 0.55 + d[i + 2] * 0.15) / 255
    // três tons: tinta, meio-tom e papel, com pontilhado entre eles
    const k = (l - 0.12) * 2.5 + BAYER[(y % 4) * 4 + (x % 4)] - 0.5
    const [m, v, b] = k < 0.5 ? tinta : k < 1.5 ? meio : papel
    d[i] = m
    d[i + 1] = v
    d[i + 2] = b
    d[i + 3] = 255
  }
  g.putImageData(im, 0, 0)
  return t
}
