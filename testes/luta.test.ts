import { describe, expect, it } from 'vitest'
import { PROPOSTAS, REGIOES } from '../src/dados/regioes'
import { alvoEm, alvoUrgente, cliqueLuta, LUGAR, novaLuta, passoLuta, type Ajuda, type EventoLuta, type Luta } from '../src/jogo/luta'
import { sorteador } from '../src/jogo/numeros'
import { COMUM, palpite, robozada } from '../src/jogo/palpite'

const CHEFE = 3
const regiao = (truque: string): number => REGIOES.findIndex((g) => g.chefe.truque === truque)

function montar(truque: string, hp = 1e6): { l: Luta; a: Ajuda; ev: EventoLuta[]; ate: (f: () => boolean, max?: number) => void } {
  const ev: EventoLuta[] = []
  const l = novaLuta(regiao(truque), CHEFE, hp)
  const a: Ajuda = { clique: 10, ataque: 0, critico: 0, cascaGrossa: false, r: sorteador(3), emitir: (x) => ev.push(x) }
  const ate = (f: () => boolean, max = 30): void => {
    for (let t = 0; t < max && !f(); t += 0.05) passoLuta(l, 0.05, a)
    expect(f()).toBe(true)
  }
  return { l, a, ev, ate }
}
const noCorpo = (l: Luta, a: Ajuda): boolean => cliqueLuta(l, LUGAR.chefe, 200, a, null)

describe('batalha', () => {
  it('vence quando a vida zera e perde quando o tempo acaba', () => {
    const { l, a } = montar('frigideira', 25)
    noCorpo(l, a)
    noCorpo(l, a)
    expect(l.fim).toBeNull()
    noCorpo(l, a)
    expect(l.fim).toBe('vitoria')

    const outra = montar('frigideira')
    outra.ate(() => outra.l.fim !== null, 60)
    expect(outra.l.fim).toBe('derrota')
  })

  it('1. frigideira levantada faz TÓIN e não dói', () => {
    const { l, a, ev, ate } = montar('frigideira')
    ate(() => l.pose === 'defesa')
    expect(noCorpo(l, a)).toBe(false)
    expect(l.hp).toBe(l.hpMax)
    expect(ev.some((x) => x.tipo === 'toin')).toBe(true)
  })

  it('2. fruta no ar volta pro dono; fruta na cara atordoa', () => {
    const { l, a, ev, ate } = montar('tomates')
    ate(() => l.alvos.some((o) => o.idade > 0.5))
    const f = l.alvos[0]
    cliqueLuta(l, f.x, f.y, a)
    expect(l.hp).toBeLessThan(l.hpMax)
    ate(() => ev.some((x) => x.tipo === 'splat'))
    expect(l.atordoado).toBeGreaterThan(0)
    const hp = l.hp
    noCorpo(l, a)
    expect(l.hp).toBe(hp)
  })

  it('3. com a conta na mesa o tempo corre triplicado', () => {
    const { l, a, ate } = montar('conta')
    ate(() => l.alvos.length > 0)
    const t = l.tempo
    passoLuta(l, 1, a)
    expect(t - l.tempo).toBeCloseTo(3)
    const c = l.alvos[0]
    for (let i = 0; i < 3; i++) cliqueLuta(l, c.x, c.y, a)
    expect(l.alvos).toHaveLength(0)
  })

  it('4. espuma amortece o golpe', () => {
    const { l, a, ate } = montar('espuma')
    ate(() => l.alvos.length >= 2)
    noCorpo(l, a)
    expect(l.hpMax - l.hp).toBeLessThan(10)
  })

  it('5. barra no alto vale o triplo', () => {
    const { l, a, ate } = montar('halter')
    noCorpo(l, a)
    expect(l.hpMax - l.hp).toBe(5)
    ate(() => l.pose === 'alto')
    const hp = l.hp
    noCorpo(l, a)
    expect(hp - l.hp).toBe(30)
  })

  it('6. jurado errado aprova a vida dele', () => {
    const { l, a, ev } = montar('jurados')
    l.hp = l.hpMax / 2
    const certo = l.alvos.find((o) => o.dado === l.fase)!
    const errado = l.alvos.find((o) => o.dado !== l.fase)!
    cliqueLuta(l, certo.x, certo.y, a, certo)
    expect(l.hp).toBeLessThan(l.hpMax / 2)
    const hp = l.hp
    cliqueLuta(l, errado.x, errado.y, a, errado)
    expect(l.hp).toBeGreaterThan(hp)
    expect(ev.at(-1)?.tipo).toBe('reprovado')
  })

  it('7. avião que passa para a fazenda; avião que cai dói', () => {
    const { l, a, ev, ate } = montar('aviao')
    ate(() => ev.some((x) => x.tipo === 'veneno'))
    expect(l.fazendaParada).toBeGreaterThan(0)
    ate(() => l.alvos.length > 0)
    const hp = l.hp
    const v = l.alvos[0]
    for (let i = 0; i < 4; i++) cliqueLuta(l, v.x, v.y, a, v)
    expect(hp - l.hp).toBeCloseTo(l.hpMax * 0.04)
  })

  it('8. imunidade só cai com a papelada na ordem', () => {
    const { l, a, ev, ate } = montar('formularios')
    ate(() => l.alvos.length > 0)
    expect(noCorpo(l, a)).toBe(false)
    const [um, dois] = [...l.alvos].sort((p, q) => p.dado - q.dado)
    cliqueLuta(l, um.x, um.y, a, um)
    const ultimo = l.alvos.find((o) => o.dado === l.alvos.length)!
    cliqueLuta(l, ultimo.x, ultimo.y, a, ultimo)
    expect(ev.at(-1)?.tipo).toBe('filaErrada')
    expect(um.vida).toBe(1)
    expect(dois.vida).toBe(1)
    for (let i = 0; i < 3; i++) {
      const p = alvoUrgente(l)!
      cliqueLuta(l, p.x, p.y, a, p)
    }
    expect(ev.at(-1)?.tipo).toBe('imunidadeCaiu')
    expect(noCorpo(l, a)).toBe(true)
  })

  it('9. pão é no clique, salada é na fazenda', () => {
    const { l, a, ate } = montar('camadas')
    noCorpo(l, a)
    expect(l.hpMax - l.hp).toBe(30)
    l.hp = l.hpMax * 0.5
    ate(() => l.fase === 1)
    expect(noCorpo(l, a)).toBe(false)
    a.ataque = 100
    const hp = l.hp
    passoLuta(l, 1, a)
    expect(hp - l.hp).toBeCloseTo(200)
  })

  it('10. prato que esfria deixa a Nonna orgulhosa', () => {
    const { l, a, ev, ate } = montar('mangia')
    l.hp = l.hpMax / 2
    ate(() => ev.some((x) => x.tipo === 'mangia'))
    expect(l.hp).toBeGreaterThan(l.hpMax / 2)
    ate(() => l.alvos.length > 0)
    const p = l.alvos[0]
    const hp = l.hp
    l.atordoado = 0
    for (let i = 0; i < 10; i++) cliqueLuta(l, p.x, p.y, a, p)
    expect(ev.some((x) => x.tipo === 'pratoLimpo')).toBe(true)
    expect(l.hp).toBeLessThan(hp)
  })

  it('11. vete a ruim, deixe passar a boa', () => {
    const { l, a, ev, ate } = montar('votos')
    let vetadas = 0
    let aprovadas = 0
    for (let k = 0; k < 8 && !l.fim; k++) {
      l.tempo = 40
      ate(() => l.alvos.length > 0)
      if (PROPOSTAS[l.proposta].boa) {
        ate(() => l.alvos.length === 0)
        aprovadas++
        expect(ev.at(-1)?.tipo).toBe('aprovado')
      } else {
        const v = l.alvos[0]
        cliqueLuta(l, v.x, v.y, a, v)
        vetadas++
        expect(ev.some((x) => x.tipo === 'vetado')).toBe(true)
      }
    }
    expect(vetadas).toBeGreaterThan(0)
    expect(aprovadas).toBeGreaterThan(0)
  })

  it('12. o último golpe é seu: nem a fazenda nem um clique gigante terminam sozinhos', () => {
    const { l, a, ev } = montar('ultima')
    a.clique = 1e9
    noCorpo(l, a)
    expect(l.fim).toBeNull()
    passoLuta(l, 0.05, a)
    passoLuta(l, 0.05, a)
    expect(ev.map((x) => x.tipo)).toContain('ultimoGolpe')
    a.ataque = 1e12
    for (let i = 0; i < 200; i++) passoLuta(l, 0.05, a)
    expect(l.fim).toBeNull()
    a.clique = 0.001
    noCorpo(l, a)
    expect(l.fim).toBe('vitoria')
  })

  it('12. sessenta segundos sem clicar terminam em paz', () => {
    const { l, a } = montar('ultima')
    l.hp = l.hpMax * 0.01
    for (let t = 0; t < 59; t += 0.05) passoLuta(l, 0.05, a)
    expect(l.fim).toBeNull()
    for (let t = 0; t < 2; t += 0.05) passoLuta(l, 0.05, a)
    expect(l.fim).toBe('paz')
  })

  it('todo alvo cabe na tela do celular e aceita dedo', () => {
    for (const g of REGIOES) {
      const { l, a, ate } = montar(g.chefe.truque)
      if (!['tomates', 'conta', 'espuma', 'jurados', 'aviao', 'formularios', 'mangia', 'votos'].includes(g.chefe.truque)) continue
      ate(() => l.alvos.some((o) => o.idade > 0.6))
      for (const o of l.alvos.filter((x) => x.idade > 0.6 && x.tipo !== 'aviao')) {
        expect(Math.abs(o.x)).toBeLessThanOrEqual(60)
        expect(o.raio).toBeGreaterThanOrEqual(13)
        expect(alvoEm(l, o.x, o.y)).not.toBeNull()
      }
      passoLuta(l, 0.05, a)
    }
  })
})

describe('palpite', () => {
  const armas = (clique: number, ataque = 0) => ({ clique, ataque, critico: 0, tempo: 0, casca: false })
  it('vai de suicídio a moleza conforme a força', () => {
    expect(palpite(0, CHEFE, 1e6, armas(1))).toBe('suicidio')
    expect(palpite(0, CHEFE, 100, armas(50))).toBe('moleza')
  })
  it('todo chefe é vencível por quem tem força e reflexo comuns', () => {
    REGIOES.forEach((g, i) => {
      const forca = (g.hp[3] / g.tempo) * 1.2
      const t = robozada(i, CHEFE, g.hp[3], armas(forca / COMUM.cps, forca), sorteador(1))
      expect(t, g.chefe.nome).not.toBeNull()
    })
  })
})
