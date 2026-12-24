import { describe, expect, it } from 'vitest'
import { lerBateria, lerPartitura } from '../src/som/mml'
import { DA_HORTA, MUSICAS, VINHETAS } from '../src/som/musicas'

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

  it.each(Object.entries(MUSICAS))('%s: toda volta tem gente, e todo mundo toca em alguma', (_, m) => {
    const elenco = [...m.canais.map((_, i) => String(i)), ...(m.bateria ?? []).map((_, i) => 'abc'[i])]
    const voltas = m.voltas ?? [elenco.join('')]
    for (const v of voltas) expect([...v].filter((x) => !elenco.includes(x) || v.indexOf(x) !== v.lastIndexOf(x)), v).toEqual([])
    expect(elenco.filter((x) => !voltas.some((v) => v.includes(x)))).toEqual([])
  })

  /** Quem toca na mesma volta não pode ficar a um semitom de distância, nem a uma oitava e um semitom. */
  it.each(Object.entries(MUSICAS))('%s: ninguém esbarra em ninguém', (_, m) => {
    const canais = m.canais.map((c) => lerPartitura(c.notas))
    const batidas: string[] = []
    for (const v of m.voltas ?? [m.canais.map((_, i) => i).join('')]) {
      const quem = canais.filter((_, i) => v.includes(String(i)))
      for (let t = 0; t < canais[0].total; t++) {
        const soando = quem.map((c) => c.notas.filter((n) => n.dura >= 0.5 && n.inicio <= t && n.inicio + n.dura > t).flatMap((n) => n.tons))
        soando.forEach((a, i) => soando.slice(i + 1).forEach((b) => {
          for (const x of a) for (const y of b) if ([1, 13].includes(Math.abs(x - y))) batidas.push(`volta ${v}, compasso ${Math.floor(t / 4) + 1}, tempo ${(t % 4) + 1}: ${x} e ${y}`)
        }))
      }
    }
    expect(batidas).toEqual([])
  })

  it('cada ato tem a música da revolução de sempre e a da segunda', () => {
    expect(new Set(Object.values(DA_HORTA).flat()).size).toBe(6)
    // é de ouvir por horas: nenhuma repete igual antes de dois minutos (a de espera pode, que é a graça dela)
    for (const nome of Object.values(DA_HORTA).flat().filter((x) => x !== 'mundo2')) {
      const m = MUSICAS[nome]
      expect((new Set(m.voltas).size * lerPartitura(m.canais[0].notas).total * 60) / m.bpm, nome).toBeGreaterThan(120)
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
