// As placas dos cenários de briga: em nenhuma tela medida elas saem pela metade, atrás das barras ou uma por cima da outra.
import { describe, expect, it } from 'vitest'
import atlas from '../src/arte/atlas.json'
import { escolher, PLACAS, vao, type Caixa } from '../src/cena/placas'
import { REGIOES } from '../src/dados/regioes'

/**
 * O que cada tela mostra da cena, medido no navegador e contado com o meio em 160. Na briga: de que x a que x, a primeira linha
 * à vista e as barras (até onde descem, de que x a que x). Na conversa: a primeira linha à vista e o canto do "Pular".
 */
const TELAS: Record<string, [number, number, number, number, number, number, number, number, number]> = {
  'iPhone em pé': [95, 226, -8, 28, 99, 222, 29, 201, 48],
  'iPhone SE': [98, 223, 27, 63, 102, 219, 65, 198, 84],
  'iPhone SE antigo': [96, 224, 34, 64, 101, 219, 79, 195, 101],
  'Android em pé': [93, 228, -33, 8, 97, 223, 9, 200, 30],
  'Android baixo': [95, 226, -1, 38, 99, 221, 40, 199, 60],
  'Android deitado': [-74, 394, 38, 62, -67, 387, 79, 351, 113],
  'iPhone deitado': [-23, 344, 40, 60, -17, 338, 74, 307, 102],
  'iPad em pé': [97, 224, 24, 41, 98, 221, 41, 212, 50],
  'iPad deitado': [68, 253, 11, 39, 90, 230, 37, 233, 51],
  'notebook baixo': [47, 273, 37, 65, 90, 230, 63, 253, 77],
  'Full HD': [47, 274, 34, 53, 113, 207, 51, 260, 60],
  'Quad HD': [45, 275, 29, 51, 105, 215, 46, 261, 55],
  'meia tela': [83, 237, -30, 7, 90, 230, 5, 211, 24],
  'janela de mil': [85, 235, 8, 36, 90, 230, 34, 216, 48],
}
type Momento = 'briga' | 'conversa'
function tela(nome: string, m: Momento): [Caixa, Caixa] {
  const [x0, x1, topo, barra, b0, b1, topoPapo, pularX, pularY] = TELAS[nome].map((v, i) => ([0, 1, 4, 5, 7].includes(i) ? v - 160 : v))
  return m === 'briga'
    ? [{ x0, x1, y0: topo, y1: 180 }, { x0: b0, x1: b1, y0: topo, y1: barra }]
    : [{ x0, x1, y0: topoPapo, y1: 180 }, { x0: pularX, x1, y0: topoPapo, y1: pularY }]
}
const quadro = (nome: string): number[] => (atlas as unknown as Record<string, number[]>)[nome]
const cruza = (a: Caixa, b: Caixa): boolean => a.x0 < b.x1 && a.x1 > b.x0 && a.y0 < b.y1 && a.y1 > b.y0

/** as caixas do que aparece, na ordem da tabela */
function noLugar(cenario: string, nome: string, m: Momento): (Caixa & { desenho: string })[] {
  const [ve, tapado] = tela(nome, m)
  return escolher(PLACAS[cenario], ve, [tapado], []).flatMap((l) => {
    if (!l) return []
    const [, , , , , , w, h] = quadro(l.placa.desenho)
    return [{ desenho: l.placa.desenho, x0: l.x, x1: l.x + w, y0: l.y, y1: l.y + h }]
  })
}

describe('placas dos cenários', () => {
  it('toda placa tem desenho, um cenário de verdade e gosta de um lugar em que pode ficar', () => {
    const cenarios = new Set(REGIOES.map((r) => r.cenario))
    for (const [nome, todas] of Object.entries(PLACAS)) {
      expect(cenarios.has(nome), nome).toBe(true)
      for (const { desenho, x, y } of todas.flat()) {
        expect(quadro(desenho), desenho).toBeDefined()
        for (const [gosta, de, ate] of [x, y]) expect(gosta >= de && gosta <= ate, `${desenho}: ${de} a ${ate}`).toBe(true)
      }
    }
  })

  it('nenhuma aparece pela metade, atrás do que a interface põe por cima ou em cima de outra', () => {
    for (const cenario of Object.keys(PLACAS)) for (const nome of Object.keys(TELAS)) for (const m of ['briga', 'conversa'] as const) {
      const [ve, tapado] = tela(nome, m)
      const la = noLugar(cenario, nome, m)
      la.forEach((c, i) => {
        const onde = `${c.desenho} no ${nome}, na ${m}`
        expect(c.x0 >= ve.x0 && c.x1 <= ve.x1 && c.y0 >= ve.y0 && c.y1 <= ve.y1, onde).toBe(true)
        expect(cruza(c, tapado), onde).toBe(false)
        for (const outra of la.slice(i + 1)) expect(cruza(c, outra), `${onde}, com ${outra.desenho}`).toBe(false)
      })
    }
  })

  it('na briga, toda tela medida mostra pelo menos uma placa de cada cenário', () => {
    for (const cenario of Object.keys(PLACAS)) for (const nome of Object.keys(TELAS)) expect(noLugar(cenario, nome, 'briga').length, `${cenario} no ${nome}`).toBeGreaterThan(0)
  })

  it('o "Nocaute!" acha um pedaço de parede livre em toda tela, em cima de quem caiu', () => {
    const [meia, alto] = [33, 17]
    for (const cenario of Object.keys(PLACAS)) for (const nome of Object.keys(TELAS)) for (const cabeca of [cenario === 'estudio' ? 113 : 99, 117]) {
      const [ve] = tela(nome, 'briga')
      const la = noLugar(cenario, nome, 'briga')
      const y = vao(la, meia, alto, Math.max(ve.y0, 46), ve.y0, cabeca - alto)
      const onde = `${cenario} no ${nome}, até ${cabeca}`
      expect(y, onde).not.toBeNull()
      expect(y! >= ve.y0 && y! + alto <= cabeca, onde).toBe(true)
      for (const c of la) expect(cruza(c, { x0: -meia, x1: meia, y0: y!, y1: y! + alto }), `${onde}, com ${c.desenho}`).toBe(false)
    }
  })

  it('quando as barras somem, a placa fica onde estava', () => {
    const [ve, barras] = tela('iPhone em pé', 'briga')
    const antes = escolher(PLACAS.academia, ve, [barras], [])
    expect(escolher(PLACAS.academia, ve, [], antes)).toEqual(antes)
  })
})
