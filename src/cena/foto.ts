// A foto da capa do jornal: a cena da vitória reduzida a tinta e papel.
import { revolucao } from '../dados/historia'
import type { Rosto } from '../dados/regioes'
import { atoDaRegiao, REGIOES } from '../dados/regioes'
import { cenario, desenhar, novaTela, QUADROS, type Pincel, type Tela } from './atlas'
import { heroi, MEIO, PE } from './heroi'
import { Placas } from './placas'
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

/** Desenha com um contorno em volta, de um pixel ou de dois. */
function contornar(g: Pincel, o: Tela, cor: string, grosso = 1): void {
  const [t, p] = novaTela(o.width, o.height)
  p.drawImage(o, 0, 0)
  p.globalCompositeOperation = 'source-in'
  p.fillStyle = cor
  p.fillRect(0, 0, o.width, o.height)
  for (let dx = -grosso; dx <= grosso; dx++) for (let dy = -grosso; dy <= grosso; dy++) if (Math.abs(dx) + Math.abs(dy) <= grosso) g.drawImage(t, dx, dy)
  g.drawImage(o, 0, 0)
}

/** O corte é sempre no céu: o chão fica no pé da foto. `skin`: a roupa do dia em que a região caiu. */
export function fotoDoJornal(regiao: number, { skin, ciclo }: { skin: string; ciclo: number }, largura = LARGURA_FOTO, altura = ALTURA_FOTO): Tela {
  const [t, g] = novaTela(largura, altura)
  const { cenario: nome, chefe } = REGIOES[regiao]
  const topo = 168 - altura
  g.drawImage(cenario(nome), 160 - largura / 2, topo, largura, altura, 0, 0, largura, altura)
  const chao = 158 - topo
  const cx = largura / 2
  // na foto estreita eles chegam mais perto um do outro, pra ninguém sair pela metade
  const [dela, dele, juri] = [Math.max(1, cx - 36 - MEIO), Math.min(largura - 58, cx + 2), Math.min(largura - 81, cx - 12)]
  const { moderna } = revolucao(ciclo).jornal[atoDaRegiao(regiao)]
  const [placas, q] = novaTela(largura, altura)
  q.translate(cx, -topo)
  new Placas().pintar(q, nome, { x0: -cx, x1: cx, y0: topo, y1: topo + altura }, [])
  const [letras, l] = novaTela(largura, altura)
  if (moderna) l.drawImage(placas, 0, 0)
  else contornar(l, placas, '#231c35')
  const [gente, p] = novaTela(largura, altura)
  if (chefe.truque === 'jurados') ['jurado_lagrima', 'jurado_berro', 'jurado_jejum'].forEach((s, i) => desenhar(p, s, juri + i * 24, chao - 43))
  else {
    const s = FERIDA[chefe.truque] ?? chefe.sprite
    if (QUADROS[s]) desenhar(p, s, dele, chao - 57)
  }
  p.drawImage(heroi({ skin, ciclo, rosto: pose(regiao), virado: true }), dela, chao - PE)
  // recorte de jornal: sem o contorno de papel os dois sumiriam no fundo. A placa passa por cima dele, e por trás da gente
  contornar(g, gente, '#ffffff', 2)
  g.drawImage(letras, 0, 0)
  g.drawImage(gente, 0, 0)
  // quando o jornal vira aplicativo não tem mais tinta, e o recorte de papel vira figurinha
  if (moderna) return t

  const im = g.getImageData(0, 0, t.width, t.height)
  const d = im.data
  const escrito = l.getImageData(0, 0, t.width, t.height).data
  const naFrente = p.getImageData(0, 0, t.width, t.height).data
  const [papel, meio, tinta] = TONS[atoDaRegiao(regiao) === 3 ? 1 : 0]
  /**
   * Três tons: tinta, meio-tom e papel, com pontilhado entre eles. A tinta é de quem está na frente, e o fundo fica sem.
   * Placa sai lisa, que o pontilhado come a letra, e em negativo, que as letras claras sumiriam num fundo claro.
   */
  const tom = (i: number, luz: number, ponto: number): number => {
    if (naFrente[i + 3]) return (luz - 0.24) * 4.6 + 0.5 + ponto * 0.45
    if (escrito[i + 3]) return 2.3 - luz * 2.5
    return Math.max(0.5, 0.6 + luz * 1.65 + ponto)
  }
  for (let i = 0; i < d.length; i += 4) {
    const x = (i / 4) % t.width
    const y = Math.floor(i / 4 / t.width)
    const luz = (d[i] * 0.3 + d[i + 1] * 0.55 + d[i + 2] * 0.15) / 255
    const k = tom(i, luz, BAYER[(y % 4) * 4 + (x % 4)] - 0.5)
    const [m, v, b] = k < 0.5 ? tinta : k < 1.5 ? meio : papel
    d[i] = m
    d[i + 1] = v
    d[i + 2] = b
    d[i + 3] = 255
  }
  g.putImageData(im, 0, 0)
  return t
}
