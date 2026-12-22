// O cartão da revolução: uma imagem de 1080x1350 pra mandar no grupo e provocar os outros.
import { falar } from '../dados/legumes'
import { patente } from '../dados/nomes'
import { atoDaRegiao, NOME_ATO, REGIOES } from '../dados/regioes'
import { producaoBase } from '../jogo/economia'
import type { Estado } from '../jogo/estado'
import { curto, duracao } from '../jogo/numeros'
import { cenario, desenhar, noChao, novaTela, type Pincel, type Tela } from './atlas'
import { heroi, MEIO, PE } from './heroi'
import { letreiro } from './texto'

export const ENDERECO = 'https://enzubr.github.io/BeringelaClicker/'
const W = 216
const H = 270
const ESCALA = 5
const TINTA = '#231c35'

function escrever(g: Pincel, s: string, x: number, y: number, tamanho: number, cor: string, contorno: string | null, alinha: 'meio' | 'esquerda' | 'direita' = 'meio'): number {
  const t = tamanho < 20 ? letreiro(s, { cor, contorno }) : letreiro(s, { cor, contorno, familia: 'Jersey 10', corpo: tamanho, altura: Math.round(tamanho * 0.86) })
  const px = alinha === 'meio' ? x - t.width / 2 : alinha === 'esquerda' ? x - 1 : x - t.width + 2
  g.drawImage(t, Math.round(px), Math.round(y))
  return t.width
}
/** O maior tamanho (múltiplo de 10) que cabe na largura. */
function caber(s: string, largura: number, tamanhos: number[]): number {
  for (const t of tamanhos) if (letreiro(s, { contorno: null, familia: 'Jersey 10', corpo: t, altura: t }).width <= largura) return t
  return tamanhos[tamanhos.length - 1]
}

export function montarCartao(e: Estado, grafia: string): Tela {
  const ato = atoDaRegiao(e.regioes)
  const [t, g] = novaTela(W, H)
  // cena de fundo em pixel dobrado: metade do tamanho, depois ampliada
  const [m, gm] = novaTela(W / 2, 92)
  const fundo = cenario(`fazenda_${ato}`)
  gm.drawImage(fundo, 160 - W / 4, 76, W / 2, 92, 0, 0, W / 2, 92)
  gm.translate(W / 4, -76)
  noChao(gm, `celeiro_${ato}`, 38, 122)
  for (const [i, x] of [[0, -46], [1, -32], [2, 26], [0, 45]]) noChao(gm, `pe_${i}`, x, 138)
  gm.drawImage(heroi({ skin: e.skin, ciclo: e.ciclo, comFiltro: true }), -MEIO, 160 - PE)
  desenhar(gm, 'raposa_dorme', 22, 146)
  g.fillStyle = ato === 1 ? '#5db4f2' : ato === 2 ? '#4a5fb8' : '#1a1238'
  g.fillRect(0, 0, W, H)
  g.drawImage(m, 0, 0, W / 2, 92, 0, 0, W, 184)

  // nome do jogo
  const nome = `${grafia} Clicker`
  const tam = caber(nome, W - 12, [40, 30, 20])
  escrever(g, nome, W / 2, tam === 40 ? 6 : 10, tam, '#ffffff', TINTA)

  // cartaz de promoção, com os números de quem joga
  const y = 168
  g.fillStyle = TINTA
  g.fillRect(6, y - 2, W - 12, H - y - 14)
  g.fillRect(4, y, W - 8, H - y - 18)
  g.fillStyle = '#ffe14d'
  g.fillRect(6, y, W - 12, H - y - 18)
  g.fillStyle = '#c81e3a'
  g.fillRect(6, y, W - 12, 21)
  const titulo = falar(patente(e.regioes), e.ciclo)
  escrever(g, titulo, W / 2, y + 1, caber(titulo, W - 24, [20, 10]), '#ffffff', null)
  const linhas: [string, string][] = [
    [NOME_ATO[ato], e.regioes >= REGIOES.length ? 'tudo tomado' : `${e.regioes} de ${REGIOES.length} regiões`],
    ['Produção', `${curto(producaoBase(e))}/s`],
    ['Cliques', curto(e.contadores.cliques)],
  ]
  if (e.ciclo > 1) linhas[2] = [`Ciclo ${e.ciclo}`, `${curto(e.contadores.cliques)} cliques`]
  linhas.forEach(([a, b], i) => {
    const ly = y + 22 + i * 16
    escrever(g, a, 12, ly, 20, TINTA, null, 'esquerda')
    escrever(g, b, W - 12, ly, 20, '#c81e3a', null, 'direita')
  })
  const tempo = `${duracao(e.contadores.tempo)} de revolução`
  escrever(g, tempo, W / 2, H - 28, 10, '#6b4a1e', null)
  g.fillStyle = TINTA
  g.fillRect(0, H - 14, W, 14)
  escrever(g, 'enzubr.github.io/BeringelaClicker', W / 2, H - 12, 10, '#ffe14d', null)

  const [grande, gg] = novaTela(W * ESCALA, H * ESCALA)
  gg.drawImage(t, 0, 0, W * ESCALA, H * ESCALA)
  return grande
}

export function textoDoCartao(e: Estado, grafia: string): string {
  const quanto = e.regioes >= REGIOES.length ? 'O mundo já é meu' : `${e.regioes} de ${REGIOES.length} regiões tomadas`
  return `${falar(patente(e.regioes), e.ciclo)} no ${grafia} Clicker. ${quanto}. Duvido você chegar aqui.`
}

export type ResultadoEnvio = 'enviado' | 'baixado' | 'cancelado'

/** Abre o "compartilhar" do aparelho. Onde não tem, baixa a imagem e copia o texto. */
export async function mandarNoGrupo(e: Estado, grafia: string): Promise<ResultadoEnvio> {
  const tela = montarCartao(e, grafia)
  const texto = `${textoDoCartao(e, grafia)} ${ENDERECO}`
  const blob = await new Promise<Blob | null>((ok) => tela.toBlob(ok, 'image/png'))
  if (!blob) return 'cancelado'
  const arquivo = new File([blob], 'revolucao.png', { type: 'image/png' })
  if (navigator.canShare?.({ files: [arquivo] })) {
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
  } catch {
    // sem permissão pra área de transferência: a imagem já foi, o texto fica por conta da pessoa
  }
  return 'baixado'
}
