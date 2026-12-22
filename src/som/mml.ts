// Partitura em texto, no estilo MML dos computadores de 8 bits.
//   o4       oitava        l8   duração padrão       > <   sobe e desce oitava
//   c d+ e-  notas         r    pausa                ^     estica a nota anterior
//   4 8. 16  duração       v9   volume (0 a 15)      (ceg)4  acorde
//   [ ... ]3 repete        |    só enfeite, marca o compasso
export interface Nota {
  /** em semínimas, a partir do começo */
  inicio: number
  dura: number
  /** semitons MIDI; vazio = pausa */
  tons: number[]
  volume: number
}

const TOM: Record<string, number> = { c: 0, d: 2, e: 4, f: 5, g: 7, a: 9, b: 11 }

function desenrolar(s: string): string {
  // repetições não se aninham: uma passada resolve
  return s.replace(/\[([^\]]*)\](\d+)/g, (_, miolo: string, n: string) => miolo.repeat(Number(n)))
}

export function lerPartitura(texto: string): { notas: Nota[]; total: number } {
  const s = desenrolar(texto.toLowerCase()).replace(/[\s|]+/g, '')
  let i = 0
  let oitava = 4
  let padrao = 1 // em semínimas
  let volume = 12
  let agora = 0
  const notas: Nota[] = []

  const numero = (): number | null => {
    const m = /^\d+/.exec(s.slice(i))
    if (!m) return null
    i += m[0].length
    return Number(m[0])
  }
  const duracao = (): number => {
    const n = numero()
    let d = n ? 4 / n : padrao
    let soma = d
    while (s[i] === '.') {
      d /= 2
      soma += d
      i++
    }
    return soma
  }
  const tom = (): number => {
    let t = TOM[s[i]] + (oitava + 1) * 12
    i++
    while (s[i] === '+' || s[i] === '-') t += s[i++] === '+' ? 1 : -1
    return t
  }

  while (i < s.length) {
    const c = s[i]
    if (c === 'o') { i++; oitava = numero() ?? oitava } else if (c === 'l') {
      i++
      const n = numero() ?? 4
      padrao = 4 / n
      while (s[i] === '.') { padrao *= 1.5; i++ }
    } else if (c === 'v') { i++; volume = numero() ?? volume } else if (c === '>') { oitava++; i++ } else if (c === '<') { oitava--; i++ } else if (c === 'r') {
      i++
      agora += duracao()
    } else if (c === '^') {
      i++
      const d = duracao()
      const ultima = notas[notas.length - 1]
      if (ultima) ultima.dura += d
      agora += d
    } else if (c === '(') {
      i++
      const antes = oitava
      const tons: number[] = []
      while (s[i] !== ')') {
        if (s[i] === '>') { oitava++; i++ } else if (s[i] === '<') { oitava--; i++ } else if (s[i] in TOM) tons.push(tom())
        else throw new Error(`acorde torto em ${s.slice(i, i + 12)}`)
      }
      i++
      oitava = antes
      const d = duracao()
      notas.push({ inicio: agora, dura: d, tons, volume })
      agora += d
    } else if (c in TOM) {
      const t = tom()
      const d = duracao()
      notas.push({ inicio: agora, dura: d, tons: [t], volume })
      agora += d
    } else throw new Error(`não entendi "${c}" em ${s.slice(i, i + 12)}`)
  }
  return { notas, total: agora }
}

/** Bateria em grade de semicolcheias: um caractere por passo, ponto = silêncio. */
export interface Batida {
  inicio: number
  peca: string
}
export function lerBateria(texto: string): { batidas: Batida[]; total: number } {
  const s = desenrolar(texto).replace(/[\s|]+/g, '')
  const batidas: Batida[] = []
  for (let i = 0; i < s.length; i++) if (s[i] !== '.') batidas.push({ inicio: i / 4, peca: s[i] })
  return { batidas, total: s.length / 4 }
}
