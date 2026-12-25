import { describe, expect, it } from 'vitest'
import bordas from '../src/arte/bordas.json'
import { PROPOSTAS, REGIOES } from '../src/dados/regioes'
import { alvoEm, alvoUrgente, APRESENTA, cliqueLuta, ferir, FIADO, forcaDaFazenda, LUGAR, novaLuta, PAPEIS, passoLuta, valorDoPonto, VOTO, type Ajuda, type Alvo, type EventoLuta, type Jeito, type Luta, type TipoAlvo } from '../src/jogo/luta'
import { sorteador } from '../src/jogo/numeros'
import { armas as armasDe, COMUM, palpite, robozada, type Armas, type Dificuldade } from '../src/jogo/palpite'
import { simularCampanha } from '../src/jogo/robo'

const CHEFE = 3
const regiao = (truque: string): number => REGIOES.findIndex((g) => g.chefe.truque === truque)

function montar(truque: string, hp = 1e6, jeito: Jeito = 'comum'): { l: Luta; a: Ajuda; ev: EventoLuta[]; ate: (f: () => boolean, max?: number) => void } {
  const ev: EventoLuta[] = []
  const l = novaLuta(regiao(truque), CHEFE, hp, 0, jeito)
  const a: Ajuda = { clique: 10, ataque: 0, critico: 0, cascaGrossa: false, r: sorteador(3), emitir: (x) => ev.push(x) }
  const ate = (f: () => boolean, max = 30): void => {
    for (let t = 0; t < max && !f(); t += 0.05) passoLuta(l, 0.05, a)
    expect(f()).toBe(true)
  }
  return { l, a, ev, ate }
}
const noCorpo = (l: Luta, a: Ajuda): boolean => cliqueLuta(l, LUGAR.chefe, 200, a, null)
const correr = (l: Luta, a: Ajuda, s: number): void => { for (let t = 0; t < s; t += 0.05) passoLuta(l, 0.05, a) }
/** Bate no alvo, ou o derruba de vez. */
const bater = (l: Luta, a: Ajuda, o: Alvo, vezes = o.vida): void => { for (let i = 0; i < vezes; i++) cliqueLuta(l, o.x, o.y, a, o) }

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

  it('escaramuça: o ponto fraco nasce em volta do corpo, e quem martela no meio não acerta nenhum', () => {
    for (const { id } of REGIOES.flatMap((g) => g.inimigos)) {
      const volta = (bordas as Record<string, number[][]>)[id]
      expect(volta.length, id).toBeGreaterThan(8)
      const [x, y] = [0, 1].map((k) => (Math.min(...volta.map((q) => q[k])) + Math.max(...volta.map((q) => q[k]))) / 2)
      // o raio do ponto mais a folga do dedo
      for (const q of volta) expect(Math.hypot(q[0] - x, q[1] - y), id).toBeGreaterThan(8 + 3)
    }
  })

  it('escaramuça: em um segundo e pouco o ponto fraco some', () => {
    const { a } = montar('frigideira')
    for (let regiao = 0; regiao < REGIOES.length; regiao++) {
      const l = novaLuta(regiao, 1, 1e6)
      for (let i = 0; i < 15; i++) {
        l.tempo = l.tempoMax
        ponto(l, a)
        let durou = 0
        for (; l.alvos.length; durou += 0.05) passoLuta(l, 0.05, a)
        expect(durou).toBeGreaterThan(0.8)
        expect(durou).toBeLessThan(1.35)
      }
    }
  })

  /** A maior parte dos alvos que alguém resolve batendo sempre no mesmo lugar, seja qual for o lugar. */
  function deOlhoFechado(truque: string, tipo: TipoAlvo, jeito: Jeito): number {
    let melhor = 0
    for (let x = -56; x <= 56; x += 8) for (let y = 84; y <= 156; y += 6) {
      const { l, a } = montar(truque, 1e9, jeito)
      const vieram = new Set<Alvo>()
      let certos = 0
      for (let passo = 0; vieram.size < 12 && passo < 4000; passo++) {
        l.tempo = l.tempoMax
        // a bebida do Combo só vem na salada
        if (truque === 'camadas') l.hp = l.hpMax * (jeito === 'comum' ? 0.6 : 0.7)
        passoLuta(l, 0.04, a)
        const agora = l.alvos.filter((o) => o.tipo === tipo && o.idade >= 0)
        for (const o of agora) vieram.add(o)
        if (passo % 3) continue
        cliqueLuta(l, x, y, a)
        certos += agora.filter((o) => !l.alvos.includes(o)).length
      }
      melhor = Math.max(melhor, certos / vieram.size)
    }
    return melhor
  }
  it('nenhum truque de mirar se resolve batendo sempre no mesmo lugar', () => {
    for (const [truque, tipo] of [['tomates', 'fruta'], ['conta', 'conta'], ['halter', 'ponto'], ['aviao', 'aviao'], ['camadas', 'refri'], ['mangia', 'prato'], ['votos', 'veto']] as const) {
      // com dois aviões em três alturas, às vezes um deles não tem pra onde fugir
      for (const jeito of ['comum', 'torcido'] as const) expect(deOlhoFechado(truque, tipo, jeito), `${truque} ${jeito}`).toBeLessThan(truque === 'aviao' ? 0.3 : 0.1)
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

  it('2. a fruta que passa debaixo de quem só martela segue viagem, e quem vai até ela acerta', () => {
    const { l, a, ate } = montar('tomates')
    /** martela onde a fruta vai estar, com a mão chegando ali agora ou plantada faz tempo */
    const acerta = (antes: number): boolean => {
      ate(() => l.alvos.some((o) => o.idade > 0.4))
      const f = l.alvos.find((o) => o.idade > 0.4)!
      for (let i = 0; i < antes; i++) cliqueLuta(l, f.x + 60, f.y, a)
      l.parada.x = f.x
      l.atordoado = 0
      cliqueLuta(l, f.x, f.y, a)
      const foi = !l.alvos.includes(f)
      l.alvos = []
      l.tempo = l.tempoMax
      return foi
    }
    expect(acerta(0)).toBe(true)
    expect(acerta(6)).toBe(false)
    expect(acerta(0)).toBe(true)
  })

  it('2. fruta na cara dela é venda: ele recupera vida', () => {
    const { l, ev, ate } = montar('tomates')
    l.hp = l.hpMax / 2
    ate(() => ev.some((x) => x.tipo === 'splat'))
    expect(l.hp).toBeCloseTo(l.hpMax * 0.52)
    expect(ev.at(-1)).toMatchObject({ tipo: 'cura' })
  })

  it('2. cada fruta tem o seu caminho: o tomate não encosta no chão, o mamão sim, e a banana passa por ela e volta', () => {
    const { l, ate } = montar('tomates')
    const voos = new Map<Alvo, [number, number, number][]>()
    ate(() => {
      l.tempo = l.tempoMax
      for (const f of l.alvos.filter((o) => o.idade >= 0)) voos.set(f, [...(voos.get(f) ?? []), [f.x, f.y, f.lado!]])
      return voos.size > 40
    }, 200)
    for (const [f, voo] of [...voos].slice(0, 40)) {
      const xs = voo.map(([x]) => x)
      const chao = voo.some(([, y]) => y > 146.5)
      if (f.dado === 0) expect(chao).toBe(false)
      if (f.dado === 1) expect(chao).toBe(true)
      const deuAVolta = Math.min(...xs) < LUGAR.heroi - 15
      expect(deuAVolta).toBe(f.dado === 2)
      // na ida ela passa por trás de quem está ali
      expect(new Set(voo.map(([, , lado]) => lado)).size).toBe(f.dado === 2 ? 2 : 1)
      if (f.dado === 2) expect(xs.at(-1)).toBeGreaterThan(Math.min(...xs))
    }
    // e cada uma ora vem por cima, ora por baixo
    for (const dado of [0, 1, 2]) {
      const chegam = [...voos].slice(0, 40).filter(([f]) => f.dado === dado).map(([, voo]) => voo.at(-1)![1])
      expect(Math.min(...chegam), String(dado)).toBeLessThan(122)
      expect(Math.max(...chegam), String(dado)).toBeGreaterThan(138)
    }
  })

  it('3. com a conta na mesa o tempo corre triplicado, e quem paga recebe troco', () => {
    const { l, a, ev, ate } = montar('conta')
    ate(() => l.alvos.length > 0)
    const t = l.tempo
    passoLuta(l, 1, a)
    expect(t - l.tempo).toBeCloseTo(3)
    const c = l.alvos[0]
    const antes = l.tempo
    for (let i = 0; i < 3; i++) cliqueLuta(l, c.x, c.y, a)
    expect(l.alvos).toHaveLength(0)
    expect(l.tempo - antes).toBeCloseTo(PAPEIS[0])
    // com o relógio quase cheio volta menos, e é isso que ele grita
    ate(() => l.alvos.length > 0)
    l.tempo = l.tempoMax - 1
    for (let i = 0; i < 3; i++) cliqueLuta(l, l.alvos[0].x, l.alvos[0].y, a)
    expect(l.tempo).toBe(l.tempoMax)
    expect(ev.flatMap((x) => (x.tipo === 'contaPaga' ? [x.parte] : []))).toEqual([PAPEIS[0], 1])
  })

  it('3. bater nele com a conta na mesa faz a conta crescer. Quem parou pra pagar não paga a mais', () => {
    const { l, a, ev, ate } = montar('conta')
    const bate = (vezes: number): number => {
      const { tempo } = l
      for (let i = 0; i < vezes; i++) noCorpo(l, a)
      return tempo - l.tempo
    }
    // sem conta, é só briga
    expect(bate(FIADO.golpes * 3)).toBe(0)
    ate(() => l.alvos.length > 0)
    // o que já estava a caminho quando ela chegou não entra
    expect(bate(FIADO.golpes * 3)).toBe(0)
    correr(l, a, 0.6)
    expect(bate(FIADO.golpes * 3)).toBeCloseTo(FIADO.segundos * 3)
    expect(ev.filter((x) => x.tipo === 'fiado').map((x) => 'parte' in x && x.parte)).toEqual([1, 2, 3])
    // acertou a conta, ela escorregou, e o dedo passou direto: também não
    const [c] = l.alvos
    cliqueLuta(l, c.x, c.y, a, c)
    expect(bate(FIADO.golpes)).toBe(0)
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
    bater(l, a, v)
    expect(hp - l.hp).toBeCloseTo(l.hpMax * 0.07)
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
    bater(l, a, refri)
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
    bater(l, a, p)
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

  it('11. vetar a boa também custa, e o botão nunca nasce onde a mão está', () => {
    const { l, a, ev, ate } = montar('votos')
    const lugares = new Set<string>()
    for (let k = 0; k < 40; k++) {
      ate(() => l.alvos.length > 0)
      const [v] = l.alvos
      lugares.add(`${v.x},${v.y}`)
      expect(alvoEm(l, ...l.mao)).toBeNull()
      l.tempo = 30
      cliqueLuta(l, v.x, v.y, a)
      expect(ev.at(-1)?.tipo === 'vetouBom').toBe(PROPOSTAS[l.proposta].boa)
      expect(l.tempo).toBeCloseTo(30 + (PROPOSTAS[l.proposta].boa ? VOTO.vetouBoa : 0))
    }
    expect(lugares.size).toBe(3)
  })

  it('11. nenhuma proposta volta antes de todas terem ido a votação', () => {
    for (const jeito of ['comum', 'torcido'] as const) {
      const { l, a, ate } = montar('votos', 1e9, jeito)
      const cabem = PROPOSTAS.filter((p) => jeito === 'torcido' || !p.torcida).length
      const vieram: number[] = []
      while (vieram.length < cabem * 3) {
        l.tempo = l.tempoMax
        ate(() => l.alvos.length > 0)
        vieram.push(l.proposta)
        cliqueLuta(l, l.alvos[0].x, l.alvos[0].y, a, l.alvos[0])
      }
      for (let i = 0; i < 3; i++) expect(new Set(vieram.slice(i * cabem, (i + 1) * cabem)).size).toBe(cabem)
      expect(vieram.every((p, i) => p !== vieram[i - 1])).toBe(true)
    }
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

describe('truque torcido', () => {
  /** A briga com quem já conhece a pessoa, sem pressa nenhuma no relógio. */
  const torcida = (truque: string, jeito: Jeito = 'torcido'): ReturnType<typeof montar> => {
    const m = montar(truque, 1e6, jeito)
    m.l.tempo = m.l.tempoMax = 1e5
    return m
  }
  /** O que vem depois da ameaça, em quarenta delas. */
  const depoisDe = (pose: string, { l, ate }: ReturnType<typeof montar>): Set<string> =>
    new Set(Array.from({ length: 40 }, () => {
      ate(() => l.pose === pose, 90)
      ate(() => l.pose !== pose)
      return l.pose
    }))

  it('1. a frigideira só passou na frente: quem não parou bate dobrado', () => {
    const m = torcida('frigideira')
    const { l, a, ev, ate } = m
    ate(() => l.pose === 'finge', 60)
    noCorpo(l, a)
    expect(l.hpMax - l.hp).toBe(20)
    expect(l.atordoado).toBe(0)
    // metade das vezes era verdade, e quem parou à toa ouve poucas e boas
    expect(depoisDe('finge', m)).toEqual(new Set(['normal', 'defesa']))
    expect(ev.filter((x) => x.tipo === 'caiuNaFinta').length).toBeGreaterThan(5)
  })

  it('1. e ela não perdoa mais: quem martela a frigideira segura a guarda fechada', () => {
    const fechada = (jeito: Jeito): number => {
      const { l, a, ate } = torcida('frigideira', jeito)
      ate(() => l.pose === 'defesa', 60)
      let durou = 0
      for (; l.pose === 'defesa'; durou += 0.05) {
        passoLuta(l, 0.05, a)
        noCorpo(l, a)
      }
      return durou
    }
    expect(fechada('comum')).toBeLessThan(2.5)
    expect(fechada('torcido')).toBeGreaterThan(10)
  })

  it('2. já vêm duas frutas de cada vez, cada uma numa mão; com pressa, três', () => {
    for (const [jeito, quantas] of [['torcido', 2], ['bravo', 3]] as const) {
      const { l, a, ate } = torcida('tomates', jeito)
      let mais = 0
      for (let i = 0; i < 12; i++) {
        const naMao = (): Alvo[] => l.alvos.filter((o) => o.idade < 0)
        ate(() => naMao().length > 0)
        expect(new Set(naMao().map((o) => `${o.x}|${o.y}`)).size).toBe(naMao().length)
        mais = Math.max(mais, naMao().length)
        correr(l, a, 2)
      }
      expect(mais).toBe(quantas)
    }
  })

  it('3. depois da conta vêm os 10%, em outro canto da mesa, e na revanche ainda tem o couvert. Cada papel devolve em segundos o que pediu em cliques', () => {
    for (const [jeito, papeis] of [['torcido', [3, 2]], ['bravo', [3, 2, 1]]] as const) {
      const { l, a, ev, ate } = torcida('conta', jeito)
      l.tempo = 100
      for (let vez = 0; vez < 20; vez++) {
        ate(() => l.alvos.length > 0)
        papeis.forEach((cliques, i) => {
          const [papel] = l.alvos
          const { tempo } = l
          expect(l.alvos).toHaveLength(1)
          expect(papel).toMatchObject({ dado: i, vida: cliques })
          // do lado de cá dele, sem tapar o rosto, e dentro da tela mais estreita
          expect(papel.x).toBeLessThanOrEqual(4)
          expect(papel.x).toBeGreaterThan(-52)
          bater(l, a, papel, cliques)
          expect(l.tempo - tempo).toBeCloseTo(cliques)
          // quem continua clicando no mesmo lugar não paga o próximo sem olhar
          expect(alvoEm(l, papel.x, papel.y)).toBeNull()
        })
        expect(l.alvos).toEqual([])
      }
      expect(ev.filter((x) => x.tipo === 'contaPaga')).toHaveLength(20 * papeis.length)
    }
  })

  it('4. a espuma racha em duas, que estouram com um clique e valem meia cada', () => {
    const { l, a, ate } = torcida('espuma')
    ate(() => l.alvos.length > 0)
    const abafa = 1 - forcaDaFazenda(l)
    const [grande] = l.alvos
    bater(l, a, grande)
    expect(l.alvos).toHaveLength(2)
    expect(1 - forcaDaFazenda(l)).toBeCloseTo(abafa)
    correr(l, a, 0.3)
    const [um, dois] = [...l.alvos]
    expect(Math.abs(um.x - dois.x)).toBeGreaterThan(20)
    bater(l, a, um)
    bater(l, a, dois)
    expect(l.alvos).toEqual([])
    expect(forcaDaFazenda(l)).toBe(1)
  })

  it('5. a barra que para no peito ainda é ferro, e metade das vezes desce de novo', () => {
    const m = torcida('halter')
    const { l, a, ev, ate } = m
    ate(() => l.pose === 'meio', 60)
    const { hp } = l
    expect(noCorpo(l, a)).toBe(false)
    expect(l.hp).toBe(hp)
    expect(ev.at(-1)?.tipo).toBe('toin')
    expect(depoisDe('meio', m)).toEqual(new Set(['alto', 'baixo']))
    expect(ev.filter((x) => x.tipo === 'falhou').length).toBeGreaterThan(5)
  })

  it('6. quando a luz muda, dois trocam de cadeira, e continua um em cada uma', () => {
    const { l, a, ev, ate } = torcida('jurados')
    const cadeiras = l.alvos.map((j) => j.x)
    for (let i = 0; i < 20; i++) {
      const antes = l.alvos.map((j) => Math.round(j.x))
      const n = ev.length
      ate(() => ev.length > n)
      correr(l, a, 0.8)
      const agora = l.alvos.map((j) => Math.round(j.x))
      expect([...agora].sort((p, q) => p - q)).toEqual(cadeiras)
      expect(agora.filter((x, k) => x !== antes[k])).toHaveLength(2)
      expect(l.alvos.map((j) => Math.round(j.y))).toEqual([130, 130, 130])
    }
  })

  it('6. na troca, quem está na luz vai pelo chão e o outro passa por cima. E a briga nunca acaba com um deles no ar', () => {
    const { l, a, ev, ate } = torcida('jurados')
    const cadeiras = l.alvos.map((j) => j.x)
    for (let i = 0; i < 20; i++) {
      const n = ev.length
      ate(() => ev.length > n)
      const [aceso, ...escuros] = [...l.alvos].sort((p, q) => Number(q.dado === l.fase) - Number(p.dado === l.fase))
      let topo = 130
      for (let t = 0; t < 0.8; t += 0.05) {
        passoLuta(l, 0.05, a)
        expect(aceso.y).toBe(130)
        topo = Math.min(topo, ...escuros.map((j) => j.y))
      }
      expect(topo).toBeLessThan(100)
    }
    const n = ev.length
    ate(() => ev.length > n)
    correr(l, a, 0.2)
    ferir(l, l.hp)
    expect(l.fim).toBe('vitoria')
    expect(l.alvos.map((j) => j.x).sort((p, q) => p - q)).toEqual(cadeiras)
    expect(l.alvos.map((j) => j.y)).toEqual([130, 130, 130])
  })

  it('7. vêm dois aviões, um de cada lado, cada um na sua altura', () => {
    const { l, a, ev, ate } = torcida('aviao')
    ate(() => l.alvos.filter((o) => o.idade > 0.3).length === 2)
    const antes = l.alvos.map((o) => o.x)
    passoLuta(l, 0.1, a)
    expect(l.alvos.map((o, i) => Math.sign(o.x - antes[i])).sort()).toEqual([-1, 1])
    const { hp } = l
    expect(Math.abs(l.alvos[0].y - l.alvos[1].y)).toBeGreaterThan(20)
    for (const v of [...l.alvos]) bater(l, a, v)
    expect(l.alvos).toEqual([])
    expect(hp - l.hp).toBeCloseTo(l.hpMax * 0.07 * 0.6 * 2)
    // e basta um passar
    ate(() => ev.some((x) => x.tipo === 'veneno'))
    expect(l.fazendaParada).toBeGreaterThan(0)
  })

  it('8. a cada carimbo certo, os papéis que faltam trocam de lugar', () => {
    const { l, a, ev, ate } = torcida('formularios')
    ate(() => l.alvos.length > 0)
    const faltam = (): string[] => l.alvos.filter((p) => p.vida > 0).map((p) => `${Math.round(p.x)},${Math.round(p.y)}`)
    bater(l, a, alvoUrgente(l)!)
    const antes = faltam()
    correr(l, a, 0.8)
    expect(faltam()).not.toEqual(antes)
    expect([...faltam()].sort()).toEqual([...antes].sort())
    for (let i = 0; i < 2; i++) bater(l, a, alvoUrgente(l)!)
    expect(ev.at(-1)?.tipo).toBe('imunidadeCaiu')
  })

  it('9. debaixo da salada tem outro pão, com outra salada', () => {
    const { l, a, ev } = torcida('camadas')
    const passou = [l.fase]
    for (const resta of [0.79, 0.59, 0.39, 0.19]) {
      l.hp = l.hpMax * resta
      passoLuta(l, 0.05, a)
      passou.push(l.fase)
    }
    expect(passou).toEqual([0, 1, 0, 1, 2])
    expect(ev.filter((x) => x.tipo === 'outroPao')).toHaveLength(1)
  })

  it('10. quem limpa o prato ganha outro na mesma hora, e só depois ela se dá por satisfeita', () => {
    const { l, a, ev, ate } = torcida('mangia')
    ate(() => l.alvos.length > 0)
    bater(l, a, l.alvos[0])
    expect(ev.at(-1)?.tipo).toBe('repete')
    expect(l.pose).toBe('servindo')
    expect(l.alvos).toHaveLength(1)
    bater(l, a, l.alvos[0])
    expect(ev.at(-1)?.tipo).toBe('pratoLimpo')
    expect(l.alvos).toEqual([])
  })

  it('11. proposta escrita ao contrário só aparece pra quem já decorou as outras', () => {
    const vieram = (jeito: Jeito): Set<number> => {
      const { l, ate } = torcida('votos', jeito)
      const s = new Set<number>()
      for (let i = 0; i < 150; i++) {
        ate(() => l.alvos.length > 0)
        s.add(l.proposta)
        ate(() => l.alvos.length === 0)
      }
      return s
    }
    expect([...vieram('comum')].filter((i) => PROPOSTAS[i].torcida)).toEqual([])
    expect(vieram('torcido').size).toBe(PROPOSTAS.length)
  })

  it('12. na última cozinha ninguém finge nada', () => {
    const { l, a, ev } = torcida('ultima', 'bravo')
    correr(l, a, 90)
    expect(ev.filter((x) => x.tipo === 'frigideira').length).toBeGreaterThan(5)
    expect(ev.some((x) => x.tipo === 'finta')).toBe(false)
  })

  it('na revanche ele já entra com pressa, sem precisar avisar', () => {
    for (const g of REGIOES) {
      const { l, a, ev } = torcida(g.chefe.truque, 'bravo')
      expect(l.furia).toBe(true)
      l.hp = l.hpMax * 0.4
      passoLuta(l, 0.05, a)
      expect(ev.some((x) => x.tipo === 'furia'), g.chefe.nome).toBe(false)
    }
  })

  it('com o truque torcido tudo que é pra acertar continua cabendo na tela do celular', () => {
    for (const g of REGIOES) for (const jeito of ['torcido', 'bravo'] as const) {
      const { l, a } = torcida(g.chefe.truque, jeito)
      a.clique = 0.01
      for (let i = 0; i < 1800; i++) {
        passoLuta(l, 0.05, a)
        for (const o of l.alvos.filter((x) => x.tipo !== 'aviao' && x.idade >= 0)) {
          expect(Math.abs(o.x), `${g.chefe.nome}: ${o.tipo}`).toBeLessThanOrEqual(56)
          expect(o.y).toBeGreaterThanOrEqual(80)
          expect(o.raio).toBeGreaterThanOrEqual(o.tipo === 'ponto' ? 8 : 13)
        }
        const o = i % 5 ? null : alvoUrgente(l)
        if (o) cliqueLuta(l, o.x, o.y, a, o)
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
    const notas = Array.from({ length: 280 }, (_, i) => ORDEM.indexOf(palpite(10, CHEFE, 800 * 1.01 ** i, armas(5, 20)).nivel))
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
    const l = novaLuta(regiao, CHEFE, hp, x.tempo, x.jeito)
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

  it('na volta não se vence martelando nem a primeira, e quem presta atenção vence todos', () => {
    for (let i = 0; i < REGIOES.length - 1; i++) for (const jeito of ['torcido', 'bravo'] as const) {
      const x = { ...armas(1, 3), jeito }
      const ganhou = (f: (hp: number, s: number) => boolean, hp: number): number => Array.from({ length: 12 }, (_, s) => f(hp, s * 31 + 5)).filter(Boolean).length
      // a maior resistência que quem conhece o truque derruba quase sempre
      let hp = 50
      while (ganhou((h, s) => robozada(i, CHEFE, h, x, sorteador(s)) !== null, hp * 1.1) >= 10) hp *= 1.1
      expect(hp, REGIOES[i].chefe.nome).toBeGreaterThan(100)
      expect(ganhou((h, s) => martelar(i, h, x, s), hp), `${REGIOES[i].chefe.nome} ${jeito}`).toBeLessThanOrEqual(1)
    }
  })
})
