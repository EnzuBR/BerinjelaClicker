// Quem aparece na horta entre uma briga e outra.
import { describe, expect, it } from 'vitest'
import { FISCALIZACOES, NEGOCIOS, PROSAS } from '../src/dados/acontecimentos'
import { chaveDaProsa, revolucao } from '../src/dados/historia'
import { BICHO, caminho, ESPERA_CASO, LIMPOU, novoCaso, rende, type Caso } from '../src/jogo/casos'
import { CASO_VEM, novoEstado, type Estado } from '../src/jogo/estado'
import { Jogo, type EventoJogo } from '../src/jogo/motor'
import { sorteador } from '../src/jogo/numeros'
import { codificar, decodificar } from '../src/jogo/salvar'

/** Uma horta sem nada plantado e com dinheiro no bolso: o que entrar ou sair veio de quem apareceu. */
function horta(resto: Partial<Estado> = {}, semente = 9): { j: Jogo; ev: EventoJogo[] } {
  const e = { ...novoEstado(), regioes: 1, berinjelas: 1000, proximaDourada: 9999, ...resto }
  const j = new Jogo(e, { r: sorteador(semente), agora: () => new Date(2026, 5, 1, 12).getTime() })
  j.noTitulo = false
  const ev: EventoJogo[] = []
  j.ouvir((x) => ev.push(x))
  return { j, ev }
}
const passar = (j: Jogo, s: number): void => { for (let t = 0; t < s; t += 0.05) j.tick(0.05) }
/** Chama o próximo agora, e conta quem veio. */
function chamar(j: Jogo): 'praga' | Caso['tipo'] {
  j.e.proximoCaso = 0
  passar(j, 7)
  expect(j.praga ?? j.caso).not.toBeNull()
  return j.praga ? 'praga' : j.caso!.tipo
}
/** Todo mundo já se apresentou, e ninguém tem assunto: só vem o que o teste pedir. */
const conhecidos = ['caso:praga', 'caso:vendedor', 'caso:fiscal', 'praga:1', ...PROSAS.map((_, r) => `prosa:${r}`)]
/** Põe na horta alguém daquele tipo, já com o cartão aberto. */
function atender(j: Jogo, tipo: 'vendedor' | 'fiscal', como: { presta?: boolean; suando?: boolean } = {}): Exclude<Caso, { tipo: 'prosa' }> {
  j.caso = Object.assign(novoCaso(j.e, tipo, j.r), como)
  j.abrirCaso()
  expect(j.caso.aberto).toBe(true)
  return j.caso as Exclude<Caso, { tipo: 'prosa' }>
}

describe('quem aparece na horta', () => {
  it('praga, vendedor e fiscal se apresentam nessa ordem, e dali em diante ninguém vem duas vezes seguidas', () => {
    const { j } = horta()
    const vieram: string[] = []
    for (let i = 0; i < 16; i++) {
      vieram.push(chamar(j))
      j.fecharCaso()
      passar(j, 16)
      expect(j.praga ?? j.caso).toBeNull()
    }
    expect(vieram.slice(0, 3)).toEqual(['praga', 'vendedor', 'fiscal'])
    for (let i = 1; i < vieram.length; i++) expect(vieram[i], `${i}`).not.toBe(vieram[i - 1])
    expect(new Set(vieram.slice(3)).size).toBe(3)
  })

  it('o próximo demora: a primeira visita vem cedo, as outras de longe em longe', () => {
    const { j, ev } = horta()
    passar(j, CASO_VEM.primeiro - 2)
    expect(ev.some((x) => x.tipo === 'praga')).toBe(false)
    passar(j, 4)
    expect(ev.some((x) => x.tipo === 'praga')).toBe(true)
    expect(j.e.proximoCaso).toBeGreaterThan(CASO_VEM.de - 5)
  })

  it('uma coisa de cada vez: com dourada na tela, cena aberta, briga ou outra página por cima, ninguém chega', () => {
    const { j } = horta({ proximoCaso: 0 })
    j.dourada = { x: 0, y: 60, idade: 0, resta: 9999 }
    passar(j, 20)
    expect(j.praga ?? j.caso).toBeNull()
    j.dourada = null
    j.olhando = false
    passar(j, 20)
    expect(j.praga ?? j.caso).toBeNull()
    j.olhando = true
    j.mostrar({ tipo: 'placa' })
    passar(j, 20)
    expect(j.praga ?? j.caso).toBeNull()
    j.avancarCena()
    passar(j, 1)
    expect(j.praga).not.toBeNull()
    // e com alguém ali a dourada espera a vez dela
    j.e.proximaDourada = 0
    passar(j, 2)
    expect(j.dourada).toBeNull()
  })

  it('na primeira cozinha da vida só vem quem tem assunto; de volta nela, vem todo mundo', () => {
    const { j, ev } = horta({ regioes: 0 })
    passar(j, 900)
    expect(ev.some((x) => x.tipo === 'praga' || x.tipo === 'caso')).toBe(false)
    j.e.etapa = 2
    passar(j, 40)
    expect(j.caso).toMatchObject({ tipo: 'prosa', regiao: 0 })
    const outra = horta({ regioes: 0, ciclo: 2, vistos: conhecidos })
    chamar(outra.j)
  })

  it('a briga esvazia a horta', () => {
    const { j } = horta({ missao: 20 })
    chamar(j)
    expect(j.praga).not.toBeNull()
    j.lutar()
    expect(j.praga).toBeNull()
    j.fugir()
    atender(j, 'vendedor')
    j.lutar()
    expect(j.caso).toBeNull()
  })
})

describe('praga', () => {
  it('cada bicho espantado rende na hora, e quem não deixa passar nenhum leva o prêmio', () => {
    const { j, ev } = horta()
    chamar(j)
    const quantos = j.praga!.bichos.length
    expect(quantos).toBeGreaterThanOrEqual(5)
    const [um, todos] = [rende(j.e, BICHO), rende(j.e, LIMPOU)]
    // quem joga no teclado espanta sempre o que está mais perto de escapar
    while (j.praga) {
      j.clicarAlvo()
      passar(j, 0.2)
    }
    expect(j.e.berinjelas).toBe(1000 + quantos * um + todos)
    expect(j.e.contadores).toMatchObject({ bichos: quantos, pragas: 1 })
    expect(ev.findLast((x) => x.tipo === 'pragaFim')).toMatchObject({ fugiram: 0, valor: todos })
  })

  it('deixar passar não custa nada: só fica sem o prêmio', () => {
    const { j, ev } = horta()
    chamar(j)
    const quantos = j.praga!.bichos.length
    passar(j, 16)
    expect(j.praga).toBeNull()
    expect(j.e.berinjelas).toBe(1000)
    expect(j.e.contadores).toMatchObject({ bichos: 0, pragas: 0 })
    expect(ev.findLast((x) => x.tipo === 'pragaFim')).toMatchObject({ fugiram: quantos, valor: 0 })
  })

  it('bicho que ainda não entrou na tela não se espanta', () => {
    const { j } = horta()
    chamar(j)
    const p = j.praga!
    const fora = p.bichos.find((b) => caminho(p, b) <= 0) ?? { ...p.bichos[0], id: 99, atraso: 99 }
    if (!p.bichos.includes(fora)) p.bichos.push(fora)
    j.espantar(fora.id)
    expect(p.bichos).toContain(fora)
    expect(j.e.contadores.bichos).toBe(0)
  })
})

describe('vendedor', () => {
  it('o que ele oferece volta quatro vezes maior, ou não volta', () => {
    for (const presta of [true, false]) {
      const { j, ev } = horta()
      const c = atender(j, 'vendedor', { presta, suando: false })
      const { preco } = c
      expect(preco).toBeGreaterThan(0)
      j.responder(true)
      expect(j.e.berinjelas).toBe(1000 - preco + (presta ? 4 * preco : 0))
      expect(j.e.contadores).toMatchObject({ negocios: 1, golpes: presta ? 0 : 1 })
      expect(ev.findLast((x) => x.tipo === 'casoFim')).toMatchObject({ saldo: { bom: presta, valor: presta ? 4 * preco : -preco } })
      // respondeu uma vez, tá respondido
      j.responder(true)
      expect(j.e.contadores.negocios).toBe(1)
      passar(j, ESPERA_CASO.resposta + 0.2)
      expect(j.caso).toBeNull()
    }
  })

  it('nunca pede mais da metade do que a pessoa tem, e o preço não sobe enquanto ela lê', () => {
    const { j } = horta({ berinjelas: 40, construcoes: novoEstado().construcoes.with(0, 50) })
    const pobre = atender(j, 'vendedor')
    // só passa disso quando o bolso está quase vazio, e aí não dá pra fechar
    expect(pobre.preco).toBe(rende(j.e, 20))
    expect(pobre.preco).toBeGreaterThan(40)
    j.responder(true)
    expect(pobre.saldo).toBeNull()
    expect(j.e.berinjelas).toBe(40)
    j.e.berinjelas = 1e9
    expect(pobre.preco).toBe(rende(j.e, 20))
    j.fecharCaso()
    expect(atender(j, 'vendedor').preco).toBe(rende(j.e, 120))
    j.e.berinjelas = rende(j.e, 100)
    j.fecharCaso()
    expect(atender(j, 'vendedor').preco).toBe(Math.floor(rende(j.e, 100) / 2))
  })

  it('só sua quem está mentindo, e nem todo mentiroso sua', () => {
    const { j } = horta()
    const vieram = Array.from({ length: 400 }, () => novoCaso(j.e, 'vendedor', j.r) as Extract<Caso, { tipo: 'vendedor' }>)
    const golpes = vieram.filter((c) => !c.presta)
    expect(vieram.filter((c) => c.presta && c.suando)).toHaveLength(0)
    expect(golpes.length / 400).toBeGreaterThan(0.4)
    expect(golpes.length / 400).toBeLessThan(0.6)
    const suaram = golpes.filter((c) => c.suando).length / golpes.length
    expect(suaram).toBeGreaterThan(0.5)
    expect(suaram).toBeLessThan(0.7)
  })

  it('dizer não de olho na testa dele vale troféu; dizer não por dizer, nada', () => {
    const { j } = horta()
    atender(j, 'vendedor', { presta: false, suando: false })
    j.responder(false)
    expect(j.e.conquistas).not.toContain('suou')
    j.fecharCaso()
    atender(j, 'vendedor', { presta: false, suando: true })
    j.responder(false)
    expect(j.e.conquistas).toContain('suou')
    expect(j.e.berinjelas).toBe(1000)
  })

  it('cada um dos negócios do ato sai uma vez antes de repetir', () => {
    const { j } = horta()
    const n = NEGOCIOS[1].length
    const nomes = Array.from({ length: n * 2 }, () => (novoCaso(j.e, 'vendedor', j.r) as Extract<Caso, { tipo: 'vendedor' }>).item.id)
    expect(new Set(nomes.slice(0, n)).size).toBe(n)
    expect(new Set(nomes.slice(n)).size).toBe(n)
  })
})

describe('fiscal', () => {
  it('o cafezinho compra uma Safra de Ouro', () => {
    const { j } = horta()
    const c = atender(j, 'fiscal')
    j.responder(true)
    expect(j.e.berinjelas).toBe(1000 - c.preco)
    expect(j.e.bonus).toMatchObject([{ tipo: 'safra', resta: 20 }])
    expect(j.e.contadores.propinas).toBe(1)
  })

  it('no terceiro ato é ele que vem pagar', () => {
    const { j } = horta({ regioes: 8 })
    const c = atender(j, 'fiscal')
    expect(c.preco).toBe(0)
    j.responder(true)
    expect(j.e.berinjelas).toBe(1000 + rende(j.e, 60))
    expect(j.e.contadores.propinas).toBe(0)
  })

  it('dizer não nunca custa nada, e às vezes rende', () => {
    for (const regioes of [1, 5, 8]) {
      const deu = new Set<boolean>()
      for (let semente = 1; semente <= 20; semente++) {
        const { j } = horta({ regioes }, semente)
        const { saldo } = (atender(j, 'fiscal'), j.responder(false), j.caso as Extract<Caso, { tipo: 'fiscal' }>)
        expect(j.e.berinjelas).toBe(1000 + saldo!.valor)
        expect(saldo!.valor).toBeGreaterThanOrEqual(0)
        deu.add(saldo!.valor > 0)
      }
      expect(deu.size).toBe(2)
    }
  })

  it('só acorda a raposa quem tem raposa', () => {
    const vigilancia = FISCALIZACOES[1].find((x) => x.raposa)!.id
    const vieram = (melhorias: string[]): Set<string> => {
      const { j } = horta({ melhorias })
      return new Set(Array.from({ length: 20 }, () => (novoCaso(j.e, 'fiscal', j.r) as Extract<Caso, { tipo: 'fiscal' }>).item.id))
    }
    expect(vieram([])).not.toContain(vigilancia)
    expect(vieram(['raposa'])).toContain(vigilancia)
  })
})

describe('quem não quer nada com ninguém', () => {
  it('ignorar ou fechar o cartão não custa nada, e a pessoa vai embora sozinha', () => {
    for (const tipo of ['vendedor', 'fiscal'] as const) {
      const { j, ev } = horta()
      j.caso = novoCaso(j.e, tipo, j.r)
      passar(j, ESPERA_CASO.chama + 0.2)
      expect(j.caso).toBeNull()
      atender(j, tipo)
      passar(j, ESPERA_CASO.cartao + 0.2)
      expect(j.caso).toBeNull()
      atender(j, tipo)
      j.fecharCaso()
      expect(j.caso).toBeNull()
      expect(j.e.berinjelas).toBe(1000)
      expect(ev.filter((x) => x.tipo === 'casoFoi')).toHaveLength(3)
      expect(j.e.contadores).toMatchObject({ negocios: 0, golpes: 0, propinas: 0, recusas: 0 })
    }
  })

  it('com o mouse em cima do cartão ele espera a pessoa ler', () => {
    const { j } = horta()
    const c = atender(j, 'vendedor')
    c.parado = true
    passar(j, ESPERA_CASO.cartao * 2)
    expect(j.caso).toBe(c)
  })
})

describe('prosa', () => {
  it('no meio de cada região alguém vem conversar, uma vez só, e cada história tem as suas visitas', () => {
    for (const ciclo of [1, 2]) revolucao(ciclo).prosas.forEach(({ quem, falas }, regioes) => {
      const { j } = horta({ ciclo, regioes, etapa: 2, vistos: ['caso:praga', 'caso:vendedor', 'caso:fiscal'], proximoCaso: 500 })
      passar(j, 32)
      expect(j.caso, quem).toMatchObject({ tipo: 'prosa', regiao: regioes, sprite: `visita_${quem}` })
      j.clicarAlvo()
      expect(j.cena).toMatchObject({ tipo: 'prosa', quem, falas })
      j.avancarCena()
      expect(j.cena).toBeUndefined()
      expect(j.caso).toBeNull()
      expect(j.e.vistos).toContain(chaveDaProsa(regioes, ciclo))
      expect(j.e.vistos).not.toContain(chaveDaProsa(regioes, 3 - ciclo))
      j.e.proximoCaso = 0
      passar(j, 7)
      expect(j.caso?.tipo).not.toBe('prosa')
    })
  })

  it('quem não foi atendido volta outra hora, e quem foi trocado por uma briga volta logo depois dela', () => {
    const { j } = horta({ etapa: 2, proximoCaso: 0, missao: 20 })
    passar(j, 7)
    expect(j.caso?.tipo).toBe('prosa')
    passar(j, ESPERA_CASO.chama)
    expect(j.caso).toBeNull()
    expect(j.e.proximoCaso).toBeGreaterThan(CASO_VEM.de - 60)
    expect(chamar(j)).toBe('prosa')
    j.lutar()
    expect(j.caso).toBeNull()
    expect(j.e.proximoCaso).toBe(CASO_VEM.primeiro)
    // quem largou a briga tem quarenta segundos de sossego
    j.fugir()
    passar(j, 41)
    expect(chamar(j)).toBe('prosa')
  })

  it('do arquivo do jornal dá pra ver de novo, sem mexer em quem está na horta', () => {
    const { j } = horta({ regioes: 3, capas: [20, 30, 40].map((tempo) => ({ skin: 'beri', tempo })), vistos: conhecidos })
    const c = novoCaso(j.e, 'vendedor', j.r)
    j.caso = c
    j.abrirEdicao(1)
    j.reverProsa(1)
    expect(j.cena).toMatchObject({ tipo: 'prosa', regiao: 1, quem: 'neide' })
    j.avancarCena()
    expect(j.cena).toBeUndefined()
    expect(j.caso).toBe(c)
  })
})

describe('salvar', () => {
  it('guarda quando vem o próximo e o que já aconteceu, e save antigo começa do zero', () => {
    const e = { ...novoEstado(), proximoCaso: 123, vistos: ['caso:praga', 'prosa:0'] }
    Object.assign(e.contadores, { bichos: 30, pragas: 4, negocios: 3, golpes: 2, propinas: 1, recusas: 5 })
    const volta = decodificar(codificar(e))!
    expect(volta).toMatchObject({ proximoCaso: 123, vistos: e.vistos, contadores: e.contadores })
    const { proximoCaso: _, ...velho } = e
    const { bichos: _b, pragas: _p, negocios: _n, golpes: _g, propinas: _pr, recusas: _r, ...contas } = e.contadores
    const antigo = decodificar(codificar({ ...velho, contadores: contas } as Estado))!
    expect(antigo.proximoCaso).toBe(CASO_VEM.primeiro)
    expect(antigo.contadores).toMatchObject({ bichos: 0, golpes: 0, recusas: 0 })
  })
})
