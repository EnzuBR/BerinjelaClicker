import { describe, expect, it } from 'vitest'
import { lerBateria, lerPartitura } from '../src/som/mml'
import { MUSICAS, VINHETAS } from '../src/som/musicas'

describe('partituras', () => {
  it('entende nota, oitava, ponto, ligadura, acorde e repetição', () => {
    const p = lerPartitura('o4 l8 c d+4. ^8 | [>c<]2 (ce>g)2 r4 a')
    expect(p.notas.map((n) => n.tons)).toEqual([[60], [63], [72], [72], [60, 64, 79], [69]])
    expect(p.notas[1].dura).toBe(2)
    expect(p.total).toBe(0.5 + 1.5 + 0.5 + 0.5 + 0.5 + 2 + 1 + 0.5)
    expect(() => lerPartitura('o4 x')).toThrow()
  })

  it.each(Object.entries(MUSICAS))('%s fecha o compasso em todos os canais', (_, m) => {
    const totais = m.canais.map((c) => lerPartitura(c.notas).total)
    const bateria = (m.bateria ?? []).map((b) => lerBateria(b).total)
    expect(new Set([...totais, ...bateria]).size, `canais ${totais} bateria ${bateria}`).toBe(1)
    expect(totais[0] % 4).toBe(0)
  })

  it.each([...Object.entries(MUSICAS), ...Object.entries(VINHETAS)])('%s não sai da tessitura', (_, m) => {
    for (const c of m.canais) {
      const tons = lerPartitura(c.notas).notas.flatMap((n) => n.tons)
      const [min, max] = c.voz === 'baixo' ? [28, 62] : [48, 100]
      expect(Math.min(...tons), c.voz).toBeGreaterThanOrEqual(min)
      expect(Math.max(...tons), c.voz).toBeLessThanOrEqual(max)
    }
  })

  /** No tempo forte, melodia e baixo não podem brigar por semitom: foi assim que achei nota errada. */
  it.each(Object.entries(MUSICAS))('%s não tem choque de semitom no tempo forte', (_, m) => {
    const [melodia] = m.canais
    const baixo = m.canais.find((c) => c.voz === 'baixo')
    if (!baixo) return
    const linha = lerPartitura(baixo.notas).notas
    const choques: string[] = []
    for (const n of lerPartitura(melodia.notas).notas) {
      if (n.inicio % 2 !== 0 || n.dura < 1) continue
      const b = linha.find((x) => x.inicio <= n.inicio && x.inicio + x.dura > n.inicio)
      if (!b) continue
      const d = (((n.tons[0] - b.tons[0]) % 12) + 12) % 12
      if (d === 1) choques.push(`tempo ${n.inicio}: ${n.tons[0]} contra ${b.tons[0]}`)
    }
    expect(choques).toEqual([])
  })
})
