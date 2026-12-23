// O que as imagens de mandar no grupo têm em comum: a letra do jogo escrita grande, e o jeito de despachar.
import type { Pincel, Tela } from './atlas'

const TINTA = '#231c35'
export const letra = (tamanho: number): string => `${tamanho}px "Jersey 10"`

/** Escreve direto na imagem grande: a letra já é feita de quadradinhos e não perde nenhum. O y é o pé da letra. */
export function escrever(g: Pincel, s: string, x: number, y: number, tamanho: number, cor: string, alinha: CanvasTextAlign = 'center', contorno = 0): void {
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
export function caber(g: Pincel, s: string, largura: number, tamanhos: number[]): number {
  return tamanhos.find((t) => { g.font = letra(t); return g.measureText(s).width <= largura }) ?? tamanhos[tamanhos.length - 1]
}

/** Quebra em linhas parelhas: vê em quantas cabe e depois aperta a largura, enquanto não precisar de mais uma. */
export function quebrar(g: Pincel, s: string, tamanho: number, largura: number): string[] {
  g.font = letra(tamanho)
  const cabe = (l: string, w: number): boolean => g.measureText(l).width <= w
  const em = (w: number): string[] => {
    const linhas: string[] = []
    for (const p of s.split(' ')) {
      const junta = `${linhas.at(-1)} ${p}`
      if (linhas.length && cabe(junta, w)) linhas[linhas.length - 1] = junta
      else linhas.push(p)
    }
    return linhas
  }
  let linhas = em(largura)
  for (let w = largura - 10; w > 0; w -= 10) {
    const outra = em(w)
    if (outra.length > linhas.length || !outra.every((l) => cabe(l, w))) break
    linhas = outra
  }
  return linhas
}

/** `copiado`: baixou a imagem e copiou o texto. `baixado`: a imagem foi, mas o navegador não deixou copiar */
export type ResultadoEnvio = 'enviado' | 'copiado' | 'baixado' | 'cancelado'

/** No celular abre o "compartilhar". No computador baixa a imagem e copia o texto, porque a janela do Windows não ajuda ninguém. */
export async function mandar(tela: Tela, texto: string, nome: string): Promise<ResultadoEnvio> {
  const blob = await new Promise<Blob | null>((ok) => tela.toBlob(ok, 'image/png'))
  if (!blob) return 'cancelado'
  const arquivo = new File([blob], `${nome}.png`, { type: 'image/png' })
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
