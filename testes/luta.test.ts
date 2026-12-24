import { describe, expect, it } from 'vitest'
import { PROPOSTAS, REGIOES } from '../src/dados/regioes'
import { alvoEm, alvoUrgente, APRESENTA, cliqueLuta, ferir, forcaDaFazenda, LUGAR, novaLuta, passoLuta, TROCO, valorDoPonto, type Ajuda, type Alvo, type EventoLuta, type Luta } from '../src/jogo/luta'
import { sorteador } from '../src/jogo/numeros'
import { armas as armasDe, COMUM, palpite, robozada, type Armas, type Dificuldade } from '../src/jogo/palpite'
import { simularCampanha } from '../src/jogo/robo'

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
const correr = (l: Luta, a: Ajuda, s: number): void => { for (let t = 0; t < s; t += 0.05) passoLuta(l, 0.05, a) }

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

  /** Espera o próximo ponto fraco de uma escaramuça. */
  const ponto = (l: Luta, a: Ajuda): Alvo => {
    for (let t = 0; t < 4 && !l.alvos.length; t += 0.05) passoLuta(l, 0.05, a)
    return l.alvos[0]
  }

  it('escaramuça: o primeiro ponto fraco espera o inimigo dizer a que veio', () => {
    const { a } = montar('frigideira')
    const l = novaLuta(0, 0, 1e6)
    correr(l, a, APRESENTA - 0.2)
    expect(l.alvos).toEqual([])
    correr(l, a, 0.4)
    expect(l.alvos).toHaveLength(1)
  })

  it('escaramuça: acertar um ponto fraco atrás do outro vale cada vez mais, até deixar um passar', () => {
    const { a } = montar('frigideira')
    const l = novaLuta(0, 0, 1e6)
    const valeu: number[] = []
    for (let i = 0; i < 6; i++) {
      const p = ponto(l, a)
      const hp = l.hp
      cliqueLuta(l, p.x, p.y, a)
      valeu.push((hp - l.hp) / a.clique)
    }
    expect(valeu).toEqual([4, 5, 6, 7, 8, 8])
    ponto(l, a)
    correr(l, a, 2)
    expect(l.seguidos).toBe(0)
    expect(valorDoPonto(l)).toBe(4)
  })

  it('escaramuça: bater parado no mesmo lugar não acerta ponto nenhum', () => {
    const { a } = montar('frigideira')
    for (let regiao = 0; regiao < REGIOES.length; regiao++) {
      const l = novaLuta(regiao, 1, 1e6)
      for (const [x, y] of [[24, 130], [10, 146], [40, 120], [0, 100]]) {
        cliqueLuta(l, x, y, a)
        const p = ponto(l, a)
        expect(alvoEm(l, x, y)).toBeNull()
        cliqueLuta(l, p.x, p.y, a, p)
      }
    }
  })

  it('1. frigideira levantada faz TÓIN e não dói', () => {
    const { l, a, ev, ate } = montar('frigideira')
    ate(() => l.pose === 'defesa')
    expect(noCorpo(l, a)).toBe(false)
    expect(l.hp).toBe(l.hpMax)
    expect(ev.some((x) => x.tipo === 'toin')).toBe(true)
    // o clique que já estava a caminho é perdoado; insistir formiga a mão
    expect(l.atordoado).toBe(0)
    correr(l, a, 0.6)
    noCorpo(l, a)
    expect(l.atordoado).toBeCloseTo(0.8)
  })

  it('1. quando a frigideira baixa, o golpe vale o dobro por um instante', () => {
    const { l, a, ev, ate } = montar('frigideira')
    ate(() => ev.some((x) => x.tipo === 'guardaAberta'))
    noCorpo(l, a)
    expect(l.hpMax - l.hp).toBe(20)
    correr(l, a, 1.3)
    noCorpo(l, a)
    expect(l.hpMax - l.hp).toBe(30)
  })

  it('quem não para de bater em ferro não vê a guarda abrir. Só a primeira chefe perdoa', () => {
    /** segundos martelando a guarda fechada, até ela abrir */
    const martelar = (truque: string): { durou: number; l: Luta; a: Ajuda } => {
      const { l, a, ev, ate } = montar(truque)
      const fechada = truque === 'halter' ? 'baixo' : truque === 'ultima' ? 'velha_defesa' : 'defesa'
      ate(() => l.pose === fechada)
      let durou = 0
      for (; durou < 6 && l.pose === fechada; durou += 0.05) {
        passoLuta(l, 0.05, a)
        noCorpo(l, a)
      }
      expect(l.hpMax - l.hp).toBeLessThan(l.hpMax * 0.01)
      expect(ev.some((x) => x.tipo === 'toin')).toBe(true)
      return { durou, l, a }
    }
    expect(martelar('frigideira').durou).toBeLessThan(2.5)
    for (const truque of ['halter', 'ultima']) {
      const { durou, l, a } = martelar(truque)
      expect(durou, truque).toBeGreaterThanOrEqual(5.9)
      // parou de insistir, abriu
      correr(l, a, 1.4)
      expect(l.fase, truque).toBe(truque === 'halter' ? 1 : 0)
    }
  })

  it('2. fruta no ar volta pro dono; fruta na cara atordoa', () => {
    const { l, a, ev, ate } = montar('tomates')
    // na mão dele ainda não dá pra pegar
    ate(() => l.alvos.length > 0)
    expect(alvoEm(l, l.alvos[0].x, l.alvos[0].y)).toBeNull()
    ate(() => l.alvos.some((o) => o.idade > 0.5))
    const f = l.alvos[0]
    cliqueLuta(l, f.x, f.y, a)
    expect(ev.find((x) => x.tipo === 'estouro')).toMatchObject({ fruta: f.dado })
    expect(l.hp).toBeLessThan(l.hpMax)
    ate(() => ev.some((x) => x.tipo === 'splat'))
    expect(l.atordoado).toBeGreaterThan(0)
    const hp = l.hp
    noCorpo(l, a)
    expect(l.hp).toBe(hp)
  })

  it('3. com a conta na mesa o tempo corre triplicado, e quem paga recebe troco', () => {
    const { l, a, ate } = montar('conta')
    ate(() => l.alvos.length > 0)
    const t = l.tempo
    passoLuta(l, 1, a)
    expect(t - l.tempo).toBeCloseTo(3)
    const c = l.alvos[0]
    const antes = l.tempo
    for (let i = 0; i < 3; i++) cliqueLuta(l, c.x, c.y, a)
    expect(l.alvos).toHaveLength(0)
    expect(l.tempo - antes).toBeCloseTo(TROCO)
  })

  it('4. espuma amortece o golpe, e o da fazenda também', () => {
    const { l, a, ate } = montar('espuma')
    expect(forcaDaFazenda(l)).toBe(1)
    ate(() => l.alvos.length >= 2)
    noCorpo(l, a)
    expect(l.hpMax - l.hp).toBeLessThan(10)
    expect(forcaDaFazenda(l)).toBeLessThan(0.8)
  })

  it('5. barra no alto vale o triplo. Embaixo é ferro, e sobram as pernas', () => {
    const { l, a, ev, ate } = montar('halter')
    expect(l.pose).toBe('alto')
    noCorpo(l, a)
    expect(l.hpMax - l.hp).toBe(30)
    ate(() => l.pose === 'baixo')
    const hp = l.hp
    expect(noCorpo(l, a)).toBe(false)
    expect(l.hp).toBe(hp)
    expect(ev.at(-1)?.tipo).toBe('toin')
    ate(() => l.alvos.some((o) => o.idade > 0))
    const [perna] = l.alvos
    cliqueLuta(l, perna.x, perna.y, a)
    expect(hp - l.hp).toBe(40)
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
    expect(forcaDaFazenda(l)).toBe(0)
    expect(l.atordoado).toBeGreaterThan(0)
    ate(() => l.alvos.length > 0 && l.atordoado <= 0)
    const hp = l.hp
    const v = l.alvos[0]
    for (let i = 0; i < 4; i++) cliqueLuta(l, v.x, v.y, a, v)
    expect(hp - l.hp).toBeCloseTo(l.hpMax * 0.055)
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
    a.ataque = 0
    ate(() => l.alvos.length > 0)
    const [antes, refri] = [l.hp, l.alvos[0]]
    for (let i = 0; i < 5; i++) cliqueLuta(l, refri.x, refri.y, a, refri)
    expect(antes - l.hp).toBeCloseTo(l.hpMax * 0.03)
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

  it('12. quem para de bater quando ela cansa não espera a fazenda terminar o serviço', () => {
    const { l, a, ev, ate } = montar('ultima')
    l.hp = l.hpMax * 0.5
    ate(() => l.fase === 2)
    correr(l, a, 8)
    noCorpo(l, a)
    correr(l, a, 11)
    expect(l.fase).toBe(2)
    correr(l, a, 2)
    expect(l.fase).toBe(3)
    expect(ev.at(-1)?.tipo).toBe('ultimoGolpe')
    correr(l, a, 61)
    expect(l.fim).toBe('paz')
  })

  it('na metade da vida o chefe aperta o passo e avisa, uma vez só, mesmo que se cure depois', () => {
    for (const g of REGIOES) {
      const { l, a, ev } = montar(g.chefe.truque)
      passoLuta(l, 0.05, a)
      expect(l.furia).toBe(false)
      for (const parte of [0.49, 1, 0.49]) {
        l.hp = l.hpMax * parte
        passoLuta(l, 0.05, a)
        expect(l.furia).toBe(true)
      }
      expect(ev.filter((x) => x.tipo === 'furia')).toHaveLength(g.chefe.furia ? 1 : 0)
    }
    // o Combo já troca de camada, e a última é justo quem cansa
    expect(REGIOES.filter((g) => !g.chefe.furia).map((g) => g.chefe.truque)).toEqual(['camadas', 'ultima'])
  })

  it('quando a briga acaba, some da tela tudo que era pra acertar. Só os jurados ficam, que eles são o chefe', () => {
    const { a } = montar('frigideira')
    const escaramuca = novaLuta(0, 0, 1e6)
    ponto(escaramuca, a)
    ferir(escaramuca, 1e6)
    expect(escaramuca.fim).toBe('vitoria')
    expect(escaramuca.alvos).toEqual([])
    for (const truque of ['tomates', 'conta', 'espuma', 'jurados', 'aviao', 'formularios', 'mangia', 'votos']) {
      const { l, ate } = montar(truque)
      ate(() => l.alvos.length > 0)
      l.tempo = 0.01
      passoLuta(l, 0.05, a)
      expect(l.fim).toBe('derrota')
      expect(l.alvos).toHaveLength(truque === 'jurados' ? 3 : 0)
    }
  })

  it('entre dois alvos encostados vale o mais perto do dedo', () => {
    const { l } = montar('jurados')
    const [um, dois] = l.alvos
    const meio = (um.x + dois.x) / 2
    expect(alvoEm(l, meio - 1, um.y)).toBe(um)
    expect(alvoEm(l, meio + 1, um.y)).toBe(dois)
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
    // o ponto fraco balança, mas nunca encosta na beirada
    const { a } = montar('frigideira')
    for (let regiao = 0; regiao < REGIOES.length; regiao++) {
      const l = novaLuta(regiao, 0, 1e6)
      for (let t = 0; t < 25; t += 0.05) {
        passoLuta(l, 0.05, a)
        for (const p of l.alvos) expect(Math.abs(p.x)).toBeLessThanOrEqual(56)
      }
    }
  })
})

describe('palpite', () => {
  const ORDEM: Dificuldade[] = ['moleza', 'parelho', 'apertado', 'dificil', 'suicidio']
  const armas = (clique: number, ataque = 0): Armas => ({ clique, ataque, critico: 0, tempo: 0, casca: false })
  it('vai de suicídio a moleza conforme a força', () => {
    expect(palpite(0, CHEFE, 1e6, armas(1))).toEqual({ nivel: 'suicidio', chama: false })
    expect(palpite(0, CHEFE, 100, armas(50))).toEqual({ nivel: 'moleza', chama: true })
    const notas = Array.from({ length: 70 }, (_, i) => ORDEM.indexOf(palpite(10, CHEFE, 800 * 1.04 ** i, armas(5, 20)).nivel))
    expect(notas).toEqual([...notas].sort((p, q) => p - q))
    expect(new Set(notas).size).toBe(5)
  })
  it('o veredito é pra quem está jogando: o mesmo chefe, com a mesma horta, é outro pra quem clica rápido', () => {
    const hp = REGIOES[0].hp[CHEFE]
    const f = armas(hp / REGIOES[0].tempo / 7, 10)
    const nota = (cps: number): number => ORDEM.indexOf(palpite(0, CHEFE, hp, f, cps).nivel)
    expect(nota(11)).toBeLessThan(nota(4))
  })
  it('quem já apanhou só é chamado de novo quando cresceu', () => {
    /** a maior vida com que o inimigo ainda vem chamar */
    const chama = (regiao: number, apanhou: number): number => {
      let maior = 0
      for (let hp = 1000; hp < 1e4; hp *= 1.02) if (palpite(regiao, CHEFE, hp, armas(5, 20), COMUM.cps, apanhou).chama) maior = hp
      return maior
    }
    for (const regiao of [4, 10]) expect(chama(regiao, 8), REGIOES[regiao].chefe.nome).toBeLessThan(chama(regiao, 0))
    // no mundo a primeira surra não muda nada
    expect(chama(10, 1)).toBe(chama(10, 0))
    // e na moleza chama sempre, tenha apanhado o quanto for
    expect(palpite(9, CHEFE, 100, armas(50, 20), COMUM.cps, 50).chama).toBe(true)
  })
  it('todo chefe é vencível por quem tem força e reflexo comuns', () => {
    REGIOES.forEach((g, i) => {
      const forca = (g.hp[3] / g.tempo) * 1.2
      const t = robozada(i, CHEFE, g.hp[3], armas(forca / COMUM.cps, forca), sorteador(1))
      expect(t, g.chefe.nome).not.toBeNull()
    })
  })

  /** Bate no corpo do chefe, no mesmo lugar, sem olhar pra nada. */
  function martelar(regiao: number, hp: number, x: Armas, semente: number): boolean {
    const l = novaLuta(regiao, CHEFE, hp, x.tempo)
    const a: Ajuda = { clique: x.clique, ataque: x.ataque, critico: x.critico, cascaGrossa: x.casca, r: sorteador(semente), emitir: () => {} }
    for (let proximo = 0; !l.fim; proximo -= 0.05) {
      passoLuta(l, 0.05, a)
      if (proximo > 0) continue
      proximo += 1 / COMUM.cps
      cliqueLuta(l, LUGAR.chefe, 130, a)
    }
    return l.fim === 'vitoria'
  }
  it('a primeira chefe se vence martelando. Do segundo em diante, nem com um terço a mais de força', () => {
    const chegou: Armas[] = []
    const { regioes } = simularCampanha({ semente: 7, aoCair: (e) => { chegou.push(armasDe(e)) } })
    const vence = (regiao: number, vezes: number): number =>
      Array.from({ length: 12 }, (_, s) => martelar(regiao, regioes[regiao].hp, { ...chegou[regiao], clique: chegou[regiao].clique * vezes, ataque: chegou[regiao].ataque * vezes }, s * 31 + 5)).filter(Boolean).length
    expect(vence(0, 1.15)).toBeGreaterThan(8)
    // a última conhece a pessoa há doze regiões, e quem cansa é ela
    for (let i = 1; i < REGIOES.length - 1; i++) expect(vence(i, 1.33), REGIOES[i].chefe.nome).toBe(0)
  })
})
