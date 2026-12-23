// O cartão da revolução: uma imagem de 1080x1350 pra mandar no grupo e provocar os outros.
import { falar } from '../dados/legumes'
import { patente } from '../dados/nomes'
import { atoDaRegiao, NOME_ATO, REGIOES } from '../dados/regioes'
import { producaoBase, temRaposa } from '../jogo/economia'
import type { Estado } from '../jogo/estado'
import { curto, de, duracao } from '../jogo/numeros'
import { cenario, noChao, novaTela, type Pincel, type Tela } from './atlas'
import { filtrar, heroi, MEIO, PE, skinAtual } from './heroi'

export const ENDERECO = 'https://enzubr.github.io/BerinjelaClicker/'
/** tamanho em pixels do jogo, e quanto cada um mede na imagem */
const W = 108
const H = 135
const P = 10
/** linha da cena que vai no topo do cartão */
const TOPO = 76
/** onde começa o cartaz com os números */
const CARTAZ = 84
const TINTA = '#231c35'
const VERMELHO = '#c81e3a'

const letra = (tamanho: number): string => `${tamanho}px "Jersey 10"`

/** Escreve direto na imagem grande: a letra já é feita de quadradinhos e não perde nenhum. O y é o pé da letra. */
function escrever(g: Pincel, s: string, x: number, y: number, tamanho: number, cor: string, alinha: CanvasTextAlign = 'center', contorno = 0): void {
  g.font = letra(tamanho)
  g.textAlign = alinha
  if (contorno) {
    g.strokeStyle = TINTA
    g.lineJoin = 'miter'
    // a folga fecha o risquinho de céu que sobraria no miolo do C e entre as letras
    g.lineWidth = contorno * 2 + 4
    g.strokeText(s, x, y)
    g.strokeText(s, x, y + contorno)
  }
  g.fillStyle = cor
  g.fillText(s, x, y)
}

/** O maior tamanho que cabe na largura. */
function caber(g: Pincel, s: string, largura: number, tamanhos: number[]): number {
  return tamanhos.find((t) => { g.font = letra(t); return g.measureText(s).width <= largura }) ?? tamanhos[tamanhos.length - 1]
}

/** A fazenda do ato, com a protagonista do jeito que ela está vestida. Skin que pinta o mundo pinta aqui também. */
function cenaDoCartao(e: Estado, ato: number): Tela {
  const [t, g] = novaTela(W, H)
  const fundo = cenario(`fazenda_${ato}`)
  const x = 160 - W / 2
  g.drawImage(fundo, x, TOPO, W, 180 - TOPO, 0, 0, W, 180 - TOPO)
  for (let y = 180 - TOPO; y < H; y += 15) g.drawImage(fundo, x, 165, W, 15, 0, y, W, 15)
  g.translate(W / 2, -TOPO)
  noChao(g, `celeiro_${ato}`, 35, 122)
  for (const [i, px] of [[0, -46], [1, -32], [2, 26], [0, 45]]) noChao(g, `pe_${i}`, px, 138)
  const chao = TOPO + CARTAZ - 1
  if (temRaposa(e)) noChao(g, 'raposa_dorme', 38, chao)
  g.drawImage(heroi({ skin: e.skin, ciclo: e.ciclo }), -MEIO, chao - PE)
  const { filtro } = skinAtual(e.skin)
  if (filtro) {
    const im = g.getImageData(0, 0, W, H)
    filtrar(im.data, filtro)
    g.putImageData(im, 0, 0)
  }
  return t
}

export function montarCartao(e: Estado, grafia: string): Tela {
  const ato = atoDaRegiao(e.regioes)
  const [t, g] = novaTela(W * P, H * P)
  g.drawImage(cenaDoCartao(e, ato), 0, 0, W * P, H * P)
  const caixa = (cor: string, x: number, y: number, w: number, h: number): void => {
    g.fillStyle = cor
    g.fillRect(x * P, y * P, w * P, h * P)
  }

  const nome = `${grafia} Clicker`
  escrever(g, nome, (W * P) / 2, 170, caber(g, nome, 960, [200, 150, 100]), '#ffffff', 'center', P)

  // cartaz de promoção, com os números de quem joga
  const alto = H - 9 - CARTAZ
  caixa(TINTA, 3, CARTAZ - 1, W - 6, alto + 2)
  caixa(TINTA, 2, CARTAZ, W - 4, alto)
  caixa('#ffe14d', 3, CARTAZ, W - 6, alto)
  caixa(VERMELHO, 3, CARTAZ, W - 6, 10)
  const titulo = falar(patente(e.regioes), e.ciclo)
  escrever(g, titulo, (W * P) / 2, (CARTAZ + 8) * P, caber(g, titulo, 960, [100, 80, 60]), '#ffffff')

  const tomou = e.regioes >= REGIOES.length ? 'tudo tomado' : `${e.regioes} de ${REGIOES.length} regiões`
  const linhas: [string, string][] = [
    [NOME_ATO[ato], tomou],
    ['Produção', `${curto(producaoBase(e))}/s`],
    e.ciclo > 1 ? [`Ciclo ${e.ciclo}`, `${curto(e.contadores.cliques)} ${de(e.contadores.cliques)}cliques`] : ['Cliques', curto(e.contadores.cliques)],
  ]
  linhas.forEach(([a, b], i) => {
    const y = (CARTAZ + 19 + i * 8) * P
    escrever(g, a, 6 * P, y, 80, TINTA, 'left')
    escrever(g, b, (W - 6) * P, y, 80, VERMELHO, 'right')
  })
  escrever(g, `${duracao(e.contadores.tempo)} de revolução`, (W * P) / 2, (CARTAZ + 41) * P, 60, '#6b4a1e')
  caixa(TINTA, 0, H - 7, W, 7)
  escrever(g, 'enzubr.github.io/BerinjelaClicker', (W * P) / 2, (H - 2) * P, 50, '#ffe14d')
  return t
}

export function textoDoCartao(e: Estado, grafia: string): string {
  const quanto = e.regioes >= REGIOES.length ? 'O mundo já é meu' : `${e.regioes} de ${REGIOES.length} regiões tomadas`
  return `${falar(patente(e.regioes), e.ciclo)} no ${grafia} Clicker. ${quanto}. Duvido você chegar aqui.`
}

/** `baixado`: a imagem foi, mas o navegador não deixou copiar o texto */
export type ResultadoEnvio = 'enviado' | 'copiado' | 'baixado' | 'cancelado'

/** No celular abre o "compartilhar". No computador baixa a imagem e copia o texto, porque a janela do Windows não ajuda ninguém. */
export async function mandarNoGrupo(e: Estado, grafia: string): Promise<ResultadoEnvio> {
  const tela = montarCartao(e, grafia)
  const texto = `${textoDoCartao(e, grafia)} ${ENDERECO}`
  const blob = await new Promise<Blob | null>((ok) => tela.toBlob(ok, 'image/png'))
  if (!blob) return 'cancelado'
  const arquivo = new File([blob], 'revolucao.png', { type: 'image/png' })
  if (matchMedia('(pointer: coarse)').matches && navigator.canShare?.({ files: [arquivo] })) {
    try {
      await navigator.share({ files: [arquivo], text: texto })
      return 'enviado'
    } catch (erro) {
      if (erro instanceof DOMException && erro.name === 'AbortError') return 'cancelado'
    }
  }
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = arquivo.name
  a.click()
  window.setTimeout(() => URL.revokeObjectURL(url), 10_000)
  try {
    await navigator.clipboard.writeText(texto)
    return 'copiado'
  } catch {
    return 'baixado'
  }
}
