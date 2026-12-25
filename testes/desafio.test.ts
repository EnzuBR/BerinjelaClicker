// O link que leva o tempo de uma pessoa pra outra, e o que o jogo escreve com ele.
import { describe, expect, it } from 'vitest'
import { ENDERECO, enderecoCom, lerDesafio, provocacao, textoDaCapa, textoDoCartao, ultimoFeito } from '../src/dados/desafio'
import { dialogo, ENTRE_AS_DUAS, legendaDaFoto } from '../src/dados/historia'
import { REGIOES } from '../src/dados/regioes'
import { cronometrar, replantar } from '../src/jogo/campanha'
import { novoEstado, type Estado } from '../src/jogo/estado'
import { Jogo } from '../src/jogo/motor'
import { codificar, decodificar, higienizar } from '../src/jogo/salvar'

const ULTIMA = REGIOES.length - 1
const busca = (endereco: string): string => new URL(endereco).search
const jogo = (e: Estado): Jogo => {
  const j = new Jogo(e, { r: () => 0.5, agora: () => 1000 })
  j.noTitulo = false
  return j
}

describe('o link', () => {
  it('leva o chefe e os segundos, e volta igual', () => {
    for (let regiao = 0; regiao < ULTIMA; regiao++) for (const segundos of [1, 31, 999]) {
      const endereco = enderecoCom({ regiao, segundos })
      expect(endereco).toMatch(/\?[a-z]+=\d+$/)
      expect(lerDesafio(busca(endereco))).toEqual({ regiao, segundos })
    }
  })
  it('sem tempo é o endereço de sempre, e a última cozinha não vira desafio', () => {
    expect(enderecoCom(null)).toBe(ENDERECO)
    expect(enderecoCom({ regiao: ULTIMA, segundos: 30 })).toBe(ENDERECO)
  })
  it('o que o aplicativo de mensagem pendura no endereço não atrapalha', () => {
    expect(lerDesafio('?fbclid=abc123&gaston=31&utm_source=zap')).toEqual({ regiao: 3, segundos: 31 })
  })
  it('link torto vira visita comum', () => {
    for (const s of ['', '?', '?gaston', '?gaston=', '?gaston=abc', '?gaston=0', '?gaston=1000', '?gaston=-3', '?gaston=3.5', '?gaston=1e2', '?ultima=30', '?beri=20', '?__proto__=3', '?31=gaston']) {
      expect(lerDesafio(s), s).toBeNull()
    }
  })
})

describe('o tempo de cada chefe', () => {
  it('fica o melhor, e o desafio só sai da frente quando a pessoa vence', () => {
    const e = novoEstado()
    e.desafio = { regiao: 0, segundos: 20 }
    expect(cronometrar(e, 0, 24.6)).toEqual({ tempo: 25, desafio: 20 })
    expect(cronometrar(e, 0, 20.2)).toEqual({ tempo: 20, desafio: 20 })
    expect(cronometrar(e, 1, 5)).toEqual({ tempo: 5, desafio: null })
    expect(e.desafio).toEqual({ regiao: 0, segundos: 20 })
    expect(cronometrar(e, 0, 18)).toEqual({ tempo: 18, desafio: 20 })
    expect(e.desafio).toBeNull()
    expect(cronometrar(e, 0, 40)).toEqual({ tempo: 40, desafio: null })
    expect(e.tempos.slice(0, 3)).toEqual([18, 5, null])
  })
  it('atravessa o salvamento e o replantio', () => {
    const e = { ...novoEstado(), regioes: 12, tempos: novoEstado().tempos.map((_, i) => 20 + i), desafio: { regiao: 3, segundos: 11 } }
    const volta = decodificar(codificar(e))!
    expect(volta).toMatchObject({ tempos: e.tempos, desafio: e.desafio })
    expect(replantar(volta)).toMatchObject({ tempos: e.tempos, desafio: e.desafio })
  })
  it('salvamento torto perde só o que está torto', () => {
    const e = higienizar({ ...novoEstado(), tempos: [22, 'x', -4, null, 31], desafio: { regiao: 3, segundos: 31 } })!
    expect(e.tempos).toEqual([22, null, null, null, 31, ...Array(7).fill(null)])
    expect(e.desafio).toEqual({ regiao: 3, segundos: 31 })
    for (const desafio of ['oi', {}, [], { regiao: '3', segundos: 31 }, { regiao: 3, segundos: 31.5 }, { regiao: 3, segundos: 0 }, { regiao: ULTIMA, segundos: 30 }]) {
      expect(higienizar({ ...novoEstado(), desafio })!.desafio).toBeNull()
    }
  })
  it('quem já fez melhor não tem o que bater', () => {
    const e = novoEstado()
    e.tempos[3] = 28
    const j = jogo(e)
    j.desafiar({ regiao: 3, segundos: 31 })
    expect(e.desafio).toBeNull()
    for (const d of [{ regiao: 3, segundos: 28 }, { regiao: 3, segundos: 20 }, { regiao: 5, segundos: 40 }]) {
      j.desafiar(d)
      expect(e.desafio).toEqual(d)
    }
  })
  it('a vitória conta o tempo e o desafio na conquista e no jornal, e quem fecha no meio vê os mesmos números', () => {
    const e = novoEstado()
    Object.assign(e, { regioes: 1, etapa: 3, desafio: { regiao: 1, segundos: 50 }, construcoes: e.construcoes.map(() => 5000) })
    e.vistos.push('ciclo:antes:1')
    const j = jogo(e)
    j.lutar()
    for (let t = 0; t < 60 && !j.luta?.fim; t += 0.05) j.tick(0.05)
    j.encerrarChefe()
    const tempo = e.tempos[1]!
    expect(tempo).toBeGreaterThan(0)
    expect(tempo).toBeLessThan(50)
    expect(e.desafio).toBeNull()
    const volta = jogo(decodificar(codificar(e))!)
    volta.retomar()
    for (const x of [j, volta]) {
      x.avancarCena()
      expect(x.cena).toMatchObject({ tipo: 'conquista', tempo, desafio: 50 })
      x.avancarCena()
      expect(x.cena).toMatchObject({ tipo: 'jornal', tempo, desafio: 50 })
    }
  })
})

describe('o álbum da Folha', () => {
  it('a edição fica como saiu: a skin de hoje e o tempo da revanche não mexem nela, e o ciclo novo começa sem nenhuma', () => {
    const e = novoEstado()
    Object.assign(e, { regioes: 1, etapa: 3, skin: 'junina', skins: ['beri', 'junina'], construcoes: e.construcoes.map(() => 5000) })
    e.vistos.push('ciclo:antes:1')
    const j = jogo(e)
    j.lutar()
    j.luta!.decorrido = 20
    for (let t = 0; t < 60 && !j.luta?.fim; t += 0.05) j.tick(0.05)
    j.encerrarChefe()
    const tempo = e.tempos[1]!
    e.skin = 'beri'
    cronometrar(e, 1, tempo - 1)
    expect(e.tempos[1]).toBe(tempo - 1)
    const volta = decodificar(codificar(e))!
    expect(volta.capas[1]).toEqual({ skin: 'junina', tempo })
    expect(replantar({ ...volta, regioes: 12 }).capas).toEqual([])
  })
  it('salvamento de antes disso fica com a skin que a pessoa está usando e o melhor tempo, e o torto não derruba a página', () => {
    const { capas: _, ...velho } = { ...novoEstado(), regioes: 2, skin: 'junina', skins: ['beri', 'junina'], tempos: [22] }
    expect(higienizar(velho)!.capas).toEqual([{ skin: 'junina', tempo: 22 }, { skin: 'junina', tempo: null }])
    const capas = [{ skin: 'inexistente', tempo: 'x' }, { skin: 'junina', tempo: 31 }, { skin: 'junina', tempo: 40 }]
    expect(higienizar({ ...velho, capas })!.capas).toEqual([{ skin: 'beri', tempo: null }, { skin: 'junina', tempo: 31 }])
    expect(higienizar({ ...velho, capas: [7, null] })!.capas).toHaveLength(2)
  })
  it('reabre a edição, e a conversa inteira no lugar dela', () => {
    const e = { ...novoEstado(), regioes: 4, capas: [20, 30, null, 28].map((tempo) => ({ skin: 'beri', tempo })) }
    const j = jogo(e)
    j.abrirEdicao(3)
    expect(j.cena).toEqual({ tipo: 'jornal', regiao: 3, tempo: 28, desafio: null, arquivo: true })
    j.reverConversa(3)
    const antes = [...dialogo(3, 'antes', 1), ENTRE_AS_DUAS]
    expect(j.cena).toMatchObject({ tipo: 'dialogo', regiao: 3, viraNa: antes.length, falas: [...antes, ...dialogo(3, 'depois', 1)] })
    j.avancarCena()
    expect(j.cena).toBeUndefined()
    // reler não mexe em nada: a região continua tomada e a história continua contada
    expect(e).toMatchObject({ regioes: 4, historia: null })
  })
})

describe('o que vai escrito', () => {
  it('o cartão leva a última vitória que tem tempo, e nunca entrega a última cozinha', () => {
    const e = novoEstado()
    expect(ultimoFeito(e)).toBeNull()
    expect(textoDoCartao(e)).toContain(ENDERECO)
    e.regioes = 12
    e.tempos[ULTIMA] = 30
    expect(ultimoFeito(e)).toBeNull()
    e.tempos[2] = 44
    e.tempos[7] = 52
    expect(ultimoFeito(e)).toEqual({ regiao: 7, segundos: 52 })
    // tempo de outro ciclo em região que ainda não caiu neste não conta
    expect(ultimoFeito({ ...e, regioes: 5 })).toEqual({ regiao: 2, segundos: 44 })
    expect(textoDoCartao(e)).toMatch(/\?deputado=52$/)
  })
  it('a capa responde pra quem mandou o desafio', () => {
    expect(textoDaCapa(3, 1, 31, null)).toBe(`Saiu na Folha de Berinjela: "O bairro é roxo". Derrubei o Chef Gaston em 31s. Duvido você fazer em menos. ${ENDERECO}?gaston=31`)
    expect(textoDaCapa(3, 1, 28, 31)).toContain('em 28s. E você se achando com 31s.')
    expect(textoDaCapa(3, 1, 35, 31)).toContain('em 35s. Os seus 31s foram sorte.')
    expect(textoDaCapa(3, 1, 31, 31)).toContain('em 31s também. Desempata.')
    expect(textoDaCapa(3, 1, null, null)).toMatch(/Duvido você chegar aqui\. \S+\/$/)
    // na segunda história o jornal é outro
    expect(textoDaCapa(3, 2, 31, null)).toContain('Saiu na Folha de Todos: "Bairro não tem mais chefe, decide a chefe". Derrubei')
  })
  it('a legenda da foto sabe contar até um', () => {
    expect(legendaDaFoto(0, 1, 22)).toBe('Dona Neide em seus 22 segundos de resistência.')
    expect(legendaDaFoto(0, 1, 1)).toBe('Dona Neide em seu único segundo de resistência.')
  })
  it('a entrada provoca de um jeito pra cada placar', () => {
    const d = { regiao: 3, segundos: 31 }
    const ditas = [null, 28, 31, 35].map((meu) => provocacao(d, meu))
    expect(new Set(ditas).size).toBe(4)
    for (const t of ditas) expect(t).toContain('o Chef Gaston em 31s')
  })
  it('nada sai torto em nenhum ciclo', () => {
    const todos: string[] = []
    for (let regiao = 0; regiao < ULTIMA; regiao++) {
      for (const meu of [null, 28, 31, 35]) todos.push(provocacao({ regiao, segundos: 31 }, meu))
      for (let ciclo = 1; ciclo <= 6; ciclo++) {
        todos.push(legendaDaFoto(regiao, ciclo, 31), textoDoCartao({ ...novoEstado(), ciclo, regioes: regiao + 1 }))
        for (const [tempo, deles] of [[null, null], [31, null], [28, 31], [35, 31], [31, 31]] as const) todos.push(textoDaCapa(regiao, ciclo, tempo, deles))
      }
    }
    for (const t of todos) {
      expect(t).not.toMatch(/[{}—–ºª°]| {2}|\s[,.!?](\s|$)|\.\.|undefined|null|NaN/)
      expect(t).toMatch(/^[A-ZÀ-Ú]/)
    }
  })
})
