import { describe, expect, it } from 'vitest'
import { CONSTRUCOES, CRESCIMENTO, indiceDa, NIVEIS, QTD_DE_SEMPRE } from '../src/dados/construcoes'
import { MELHORIA, subida } from '../src/dados/melhorias'
import * as eco from '../src/jogo/economia'
import { novoEstado, type Estado } from '../src/jogo/estado'
import { curto, duracao, longo } from '../src/jogo/numeros'
import { simularCampanha } from '../src/jogo/robo'

describe('números em português', () => {
  it('escreve curto do jeito que se fala', () => {
    expect(curto(0)).toBe('0')
    expect(curto(4.27)).toBe('4,2')
    expect(curto(9999)).toBe('9.999')
    expect(curto(12_345)).toBe('12,3 mil')
    expect(curto(1.5e6)).toBe('1,5 mi')
    expect(curto(2e18)).toBe('2 qui')
  })
  it('nunca arredonda pra cima', () => {
    expect(curto(99_999)).toBe('99,9 mil')
    expect(longo(1_999_999)).toBe('1,999 milhão')
  })
  it('escreve longo com singular e plural', () => {
    expect(longo(123_456)).toBe('123.456')
    expect(longo(1.5e6)).toBe('1,500 milhão')
    expect(longo(2.5e9)).toBe('2,500 bilhões')
  })
  it('mostra durações', () => {
    expect(duracao(75)).toBe('1min\u00a015s')
    expect(duracao(3700)).toBe('1h\u00a001min')
  })
})

describe('fazenda', () => {
  it('cobra 15% a mais por unidade e soma compras em lote', () => {
    const e = novoEstado()
    const um = eco.custoConstrucao(e, 0)
    expect(um).toBe(CONSTRUCOES[0].custo)
    const lote = eco.custoConstrucao(e, 0, 3)
    e.berinjelas = 1e6
    let soma = 0
    for (let i = 0; i < 3; i++) {
      soma += eco.custoConstrucao(e, 0)
      eco.comprarConstrucao(e, 0)
    }
    expect(Math.abs(soma - lote)).toBeLessThanOrEqual(3) // só o arredondamento de cada uma
  })

  it('o máximo compravel cabe no bolso, e mais uma não', () => {
    const e = novoEstado()
    for (const dinheiro of [14, 15, 100, 12_345, 9e9]) {
      e.berinjelas = dinheiro
      const n = eco.maximoCompravel(e, 0)
      if (n) expect(eco.custoConstrucao(e, 0, n)).toBeLessThanOrEqual(dinheiro)
      expect(eco.custoConstrucao(e, 0, n + 1)).toBeGreaterThan(dinheiro)
    }
  })

  it('a melhoria Click já está à venda quando a missão pede, mesmo pra quem comprou a Mudinha com a conta certa', () => {
    const e = novoEstado()
    const temClick = (): boolean => eco.melhoriasVisiveis(e).some((m) => m.id === 'click_1')
    e.berinjelas = e.colhidas = CONSTRUCOES[0].custo
    expect(temClick()).toBe(false)
    expect(eco.comprarConstrucao(e, 0)).toBe(true)
    expect(temClick()).toBe(true)
  })

  it('não vende construção trancada nem fiado', () => {
    const e = novoEstado()
    e.berinjelas = 1e12
    expect(eco.comprarConstrucao(e, 2)).toBe(false)
    e.regioes = 1
    expect(eco.comprarConstrucao(e, 2)).toBe(true)
    e.berinjelas = 0
    expect(eco.comprarConstrucao(e, 2)).toBe(false)
  })

  it('melhorias dobram, somam e fazem sinergia', () => {
    const e = novoEstado()
    e.construcoes[0] = 10
    const antes = eco.producaoBase(e)
    e.melhorias.push('mudinha_1')
    expect(eco.producaoBase(e)).toBeCloseTo(antes * 2)
    e.construcoes[2] = 50
    e.construcoes[3] = 1
    const semKombi = eco.producaoPorConstrucao(e)[3]
    e.melhorias.push('sin_kombi')
    expect(eco.producaoPorConstrucao(e)[3]).toBeCloseTo(semKombi * 2)
  })

  it('insistir numa construção velha ainda conta, e não passa a que acabou de chegar', () => {
    /** a construção `i` comprada até a próxima custar dez segundos de horta, com todos os níveis dela, e que parte da horta ela vira */
    const insistir = (e: Estado, i: number): number => {
      const x = { ...e, construcoes: [...e.construcoes], melhorias: [...e.melhorias], berinjelas: 1e30, regioes: 12 }
      const segundos = eco.producaoBase(e)
      x.construcoes[i] = 0
      while (CONSTRUCOES[i].custo * CRESCIMENTO ** x.construcoes[i] < segundos * 10) x.construcoes[i]++
      NIVEIS.forEach((_, k) => eco.comprarMelhoria(x, `${CONSTRUCOES[i].id}_${k + 1}`))
      return eco.producaoPorConstrucao(x)[i] / eco.producaoBase(e)
    }
    for (const ate of [4, 5, 6, 7]) {
      const { estado: e } = simularCampanha({ semente: 7, ate })
      // a última e a penúltima são de agora. As três de antes delas são as velhas de quem está nesta região
      const nova = insistir(e, ate - 1)
      for (const i of [ate - 2, ate - 3, ate - 4]) {
        const parte = insistir(e, i)
        expect(parte, `${CONSTRUCOES[i].id} na região ${ate}`).toBeGreaterThan(0.003)
        expect(parte, `${CONSTRUCOES[i].id} na região ${ate}`).toBeLessThan(nova)
      }
    }
    // o caso de quem reclamou: cem mudinhas na quinta região rendiam um milésimo da horta
    const { estado: e } = simularCampanha({ semente: 7, ate: 5 })
    expect(insistir(e, 0)).toBeGreaterThan(0.01)
  })

  it('o nível alto de uma construção velha mexe na horta inteira, em qualquer altura do jogo', () => {
    for (const ate of [6, 8, 10]) {
      const { estado: e } = simularCampanha({ semente: 7, ate })
      const x = { ...e, construcoes: [...e.construcoes], melhorias: e.melhorias.filter((id) => !id.startsWith('mudinha_')), berinjelas: 1e30 }
      x.construcoes[0] = 150
      NIVEIS.forEach(({ horta }, k) => {
        const antes = eco.producaoBase(x)
        expect(eco.comprarMelhoria(x, `mudinha_${k + 1}`)).toBe(true)
        if (horta) expect(eco.producaoBase(x) / antes).toBeGreaterThanOrEqual(horta - 1e-9)
      })
    }
    // e o cartaz diz as duas coisas
    expect(MELHORIA.get('mudinha_1')!.faz).toBe('Mudinhas rendem o dobro')
    expect(MELHORIA.get('mudinha_5')!.faz).toBe('Mudinhas rendem 10x mais, e a horta inteira, +3%')
    expect(MELHORIA.get('mudinha_7')!.faz).toBe('Toda a produção aumenta 5%')
  })

  it('a quina da prateleira enche até o próximo cartaz da construção, e apaga quando não vem mais nenhum', () => {
    for (let i = 0; i < QTD_DE_SEMPRE; i++) {
      expect(subida(i, 0)).toEqual({ quanto: 0, ate: 5 })
      expect(subida(i, 5)).toEqual({ quanto: 0, ate: 20 })
      expect(subida(i, 60)).toEqual({ quanto: 0.5, ate: 75 })
      expect(subida(i, 149)!.quanto).toBeCloseTo(0.96)
      expect(subida(i, 150)).toBeNull()
    }
    expect(subida(indiceDa('espantalho'), 1)).toEqual({ quanto: 0.5, ate: 2 })
    expect(subida(indiceDa('maozinha'), 2)).toBeNull()
  })

  it('o que a dourada deu só vale na horta: a força da briga é a mesma com ela ou sem ela', () => {
    const e = novoEstado()
    e.construcoes[0] = 100
    const contas = (): number[] => [eco.producao(e), eco.valorClique(e), eco.custoConstrucao(e, 0), eco.danoFazenda(e), eco.danoClique(e)]
    const sem = contas()
    e.bonus.push({ tipo: 'safra', resta: 10, total: 30 }, { tipo: 'dedo', resta: 5, total: 10 }, { tipo: 'xepa', resta: 5, total: 20 })
    const [producao, clique, custo, ...briga] = contas()
    expect(producao).toBeCloseTo(sem[0] * eco.SAFRA_VEZES)
    expect(clique).toBeCloseTo(sem[1] * eco.DEDO_VEZES)
    expect(custo).toBeLessThan(sem[2])
    expect(briga).toEqual(sem.slice(3))
    e.briga = 'valendo'
    expect(contas()).toEqual(sem)
  })

  it('com o jogo fechado só rende se a raposa estiver de guarda: um quarto é da pessoa, e o turno cresce com o lanche', () => {
    const e = novoEstado()
    e.construcoes[0] = 10
    e.construcoes[1] = 1
    e.colhidas = e.berinjelas = 1e15
    expect(eco.ganhoAusente(e, 3600)).toEqual({ segundos: 0, ganho: 0 })
    const producao = eco.producaoBase(e)
    expect(eco.comprarMelhoria(e, 'raposa')).toBe(true)
    expect(eco.producaoBase(e)).toBe(producao)
    expect(eco.ganhoAusente(e, 100).ganho).toBeCloseTo(eco.producaoBase(e) * 25)
    expect(eco.ganhoAusente(e, 1e9)).toMatchObject({ segundos: 1800, ganho: eco.producaoBase(e) * 450 })
    expect(eco.ganhoAusente(e, -50).ganho).toBe(0)
    e.regioes = 12
    expect(eco.comprarMelhoria(e, 'turno_2')).toBe(false)
    for (const [n, horas] of [1, 2, 4, 8].entries()) {
      expect(eco.comprarMelhoria(e, `turno_${n + 1}`)).toBe(true)
      expect(eco.ganhoAusente(e, 1e9)).toMatchObject({ segundos: horas * 3600, ganho: eco.producaoBase(e) * horas * 900 })
    }
  })

  it('com o gene a raposa já faz o turno inteiro e racha no meio, e a banca não vende lanche à toa', () => {
    const e = novoEstado()
    e.construcoes[0] = 10
    e.regioes = 12
    e.berinjelas = 1e15
    e.melhorias.push('raposa')
    e.genes.push('noturna')
    expect(eco.ganhoAusente(e, 1e9)).toMatchObject({ segundos: 8 * 3600, ganho: eco.producaoBase(e) * 4 * 3600 })
    expect(eco.melhoriasVisiveis(e).some((m) => m.id.startsWith('turno_'))).toBe(false)
    expect(eco.comprarMelhoria(e, 'turno_1')).toBe(false)
  })
})
