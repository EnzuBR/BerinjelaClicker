// A notinha: cada melhoria na parte certa, o preço que foi pago mesmo, e brinde fora da conta.
import { describe, expect, it } from 'vitest'
import { MELHORIA, MELHORIAS } from '../src/dados/melhorias'
import { replantar } from '../src/jogo/campanha'
import { comprarMelhoria, turnoDaRaposa } from '../src/jogo/economia'
import { novoEstado, type Estado } from '../src/jogo/estado'
import { notinha, type Parte } from '../src/jogo/notinha'
import { codificar, decodificar, higienizar } from '../src/jogo/salvar'

/** já pode tudo: é só escolher o que levar */
function rica(): Estado {
  const e = { ...novoEstado(), regioes: 11, cliquesCiclo: 1e4, colhidas: 1e30, berinjelas: 1e30 }
  e.construcoes = e.construcoes.map(() => 150)
  return e
}
const parte = (e: Estado, id: string): Parte => notinha(e).partes.find((p) => p.id === id)!

describe('notinha', () => {
  it('separa por construção e diz no que deu', () => {
    const e = rica()
    for (const id of ['mudinha_1', 'click_1', 'mudinha_2', 'raposa', 'mudinha_3', 'mudinha_4', 'sin_kombi', 'grito_de_guerra', 'pesticida_1']) expect(comprarMelhoria(e, id), id).toBe(true)
    // a da última compra vem em cima, e dentro dela também
    expect(notinha(e).partes.map((p) => p.id)).toEqual(['horta', 'briga', 'kombi', 'mudinha', 'raposa', 'clique'])
    expect(parte(e, 'mudinha')).toMatchObject({ nome: 'Mudinhas', soma: '128x', tambem: '+2% na horta' })
    expect(parte(e, 'mudinha').itens.map((i) => i.m.id)).toEqual(['mudinha_4', 'mudinha_3', 'mudinha_2', 'mudinha_1'])
    // o que a Kombi ganha das barracas depende de quantas barracas tem agora
    expect(parte(e, 'kombi')).toMatchObject({ soma: '4x', itens: [{ faz: '+2% por Barraca de Feira' }] })
    e.construcoes[2] = 10
    expect(parte(e, 'kombi').soma).toBe('1,2x')
    expect(parte(e, 'raposa').soma).toBe('30min')
    expect([parte(e, 'briga').soma, parte(e, 'horta').soma, parte(e, 'clique').soma]).toEqual(['+25%', '+15%', '2x'])
    expect(parte(e, 'mudinha').itens.at(-1)!.faz).toBe('O dobro')
  })

  it('toda melhoria do jogo cai em alguma parte, sem repetir o nome dela no que faz', () => {
    const e = rica()
    e.melhorias = MELHORIAS.map((m) => m.id)
    const { partes } = notinha(e)
    expect(partes.flatMap((p) => p.itens)).toHaveLength(MELHORIAS.length)
    for (const p of partes) for (const i of p.itens) {
      expect(i.faz, i.m.id).toMatch(/^[+\dA-Z{]/)
      if (i.m.efeito.tipo === 'construcao' && i.m.efeito.vezes > 1) expect(i.faz).not.toContain('rendem')
    }
  })

  it('guarda o preço que a pessoa pagou, com o desconto do dia', () => {
    const e = rica()
    comprarMelhoria(e, 'click_1')
    e.bonus = [{ tipo: 'xepa', resta: 20, total: 20 }]
    comprarMelhoria(e, 'click_2')
    expect(e.pagos).toEqual({ click_1: 50, click_2: 300 })
    expect(notinha(decodificar(codificar(e))!).total).toBe(350)
  })

  it('brinde fica fora do total: a raposa que veio da outra horta e o que o gene lembrou', () => {
    const e = { ...rica(), regioes: 12, sementes: 0, genes: ['memoria'] }
    for (const id of ['click_1', 'raposa', 'pesticida_1']) comprarMelhoria(e, id)
    const n = replantar(e)
    expect(n.melhorias).toEqual(['raposa', 'click_1'])
    expect(notinha(n).total).toBe(0)
    expect(notinha(n).partes.flatMap((p) => p.itens).every((i) => i.pagou === null)).toBe(true)
  })

  it('com o gene da lua, a raposa de guarda sai no cupom com o turno e a partilha de agora', () => {
    const e = rica()
    comprarMelhoria(e, 'raposa')
    const [antes] = parte(e, 'raposa').itens
    expect(antes.faz).toContain(parte(e, 'raposa').soma)
    e.genes = ['noturna']
    const [agora] = parte(e, 'raposa').itens
    expect(parte(e, 'raposa').soma).toBe('8h')
    expect(agora.faz).toContain('8h')
    expect(agora.m.piada).not.toBe(antes.m.piada)
    expect(MELHORIA.get('raposa')!.faz).toBe(antes.faz)
  })

  it('save de antes não cobra o que ela ganhou, e o resto vale o preço da tabela', () => {
    const { pagos: _, ...antigo } = { ...novoEstado(), regioes: 4 }
    const brindes = (e: Estado): string[] => e.melhorias.filter((id) => !(id in e.pagos))
    const ganhou = higienizar({ ...antigo, melhorias: ['click_1', 'raposa', 'pesticida_1', 'turno_1', 'turno_2', 'click_2'] })!
    expect(brindes(ganhou)).toEqual(['turno_1', 'turno_2'])
    expect(notinha(ganhou).total).toBe(['click_1', 'raposa', 'pesticida_1', 'click_2'].reduce((a, id) => a + MELHORIA.get(id)!.custo, 0))
    // quem comprou os lanches foi levando outras coisas entre um e outro
    expect(brindes(higienizar({ ...antigo, melhorias: ['click_1', 'raposa', 'turno_1', 'pesticida_1', 'turno_2'] })!)).toEqual([])
    expect(brindes(higienizar({ ...antigo, ciclo: 3, genes: ['memoria'], lembranca: ['click_1'], melhorias: ['raposa', 'click_1', 'mudinha_1'] })!)).toEqual(['raposa', 'click_1'])
  })
})

describe('turno da raposa', () => {
  it('cada lanche estica o turno e acaba do seu jeito', () => {
    const e = rica()
    const fins = ['raposa', 'turno_1', 'turno_2', 'turno_3', 'turno_4'].map((id) => {
      comprarMelhoria(e, id)
      return turnoDaRaposa(e)
    })
    expect(fins.map((f) => f.horas)).toEqual([0.5, 1, 2, 4, 8])
    expect(new Set(fins.map((f) => f.ate)).size).toBe(5)
    e.genes = ['noturna']
    expect(turnoDaRaposa({ ...e, melhorias: ['raposa'] })).toMatchObject({ horas: 8 })
  })
})
