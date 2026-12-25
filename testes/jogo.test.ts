import { describe, expect, it } from 'vitest'
import { QTD_CONSTRUCOES } from '../src/dados/construcoes'
import { FATIAS } from '../src/dados/datas'
import { missaoAtual, MISSAO_GUERRA, MISSAO_PLACA, MISSAO_SKIN, MISSOES } from '../src/dados/missoes'
import { cerco, replantar, sementesDoReplantio, vencerBatalha, vidaInimigo } from '../src/jogo/campanha'
import { DOURADA_VEM, marcarVisto, novoEstado, RITMO, type Estado } from '../src/jogo/estado'
import { turnoDaRaposa } from '../src/jogo/economia'
import { Jogo, type EventoJogo } from '../src/jogo/motor'
import { sorteador } from '../src/jogo/numeros'
import { codificar, decodificar, higienizar } from '../src/jogo/salvar'
import { Embalo } from '../src/ui/embalo'

const MEIO_DIA = new Date(2026, 5, 1, 12).getTime()
function novo(e = novoEstado(), agora = () => MEIO_DIA): { j: Jogo; ev: EventoJogo[] } {
  const j = new Jogo(e, { r: sorteador(9), agora })
  j.noTitulo = false
  const ev: EventoJogo[] = []
  j.ouvir((x) => ev.push(x))
  return { j, ev }
}
const passar = (j: Jogo, s: number): void => { for (let t = 0; t < s; t += 0.05) j.tick(0.05) }
/** Deixa a briga correr até ela ter um resultado. */
function brigar(j: Jogo): void {
  for (let t = 0; t < 60 && !j.resultado; t += 0.05) j.tick(0.05)
  expect(j.resultado).not.toBeNull()
}
function pularCenas(j: Jogo): string[] {
  const vistas: string[] = []
  while (j.cena && vistas.length < 20) {
    vistas.push(j.cena.tipo)
    j.avancarCena()
  }
  return vistas
}

describe('motor', () => {
  it('clicar rende, cumpre missão e paga gemas', () => {
    const { j, ev } = novo()
    for (let i = 0; i < 10; i++) j.clicar(0, 120)
    passar(j, 1)
    expect(j.e.contadores.cliques).toBe(10)
    expect(j.e.missao).toBe(1)
    expect(j.e.gemas).toBe(MISSOES[0].premio)
    expect(ev.find((x) => x.tipo === 'missao')).toMatchObject({ numero: 1, premio: MISSOES[0].premio, quantas: 1 })
  })

  it('no começo o narrador só interrompe uma vez, o resto ele fala no letreiro', () => {
    const { j, ev } = novo()
    j.e.construcoes[0] = 1
    j.e.contadores.cliques = 400
    j.e.contadores.tempo = 1300
    j.e.contadores.derrotas = j.e.contadores.douradasPerdidas = 1
    passar(j, 8)
    const recados = ev.filter((x) => x.tipo === 'recado')
    expect(recados).toHaveLength(6)
    expect(recados.filter((x) => !x.letreiro)).toHaveLength(1)
  })

  it('quem se escondeu atrás da planilha ganha o troféu, e o narrador comenta uma vez', () => {
    const { j, ev } = novo()
    passar(j, 2)
    expect(j.e.conquistas).not.toContain('planilha')
    marcarVisto(j.e, 'planilha')
    passar(j, 4)
    expect(j.e.conquistas).toContain('planilha')
    expect(ev.filter((x) => x.tipo === 'recado' && /planilha/.test(x.texto))).toMatchObject([{ letreiro: true }])
  })

  it('com a tela coberta a briga para, e a dourada também', () => {
    const { j } = novo({ ...novoEstado(), missao: MISSAO_GUERRA })
    const falta = j.e.proximaDourada
    for (let i = 0; i < 40; i++) { j.olhando = false; j.tick(0.05, false) }
    expect(j.e.proximaDourada).toBe(falta)
    j.lutar()
    const antes = j.luta!.decorrido
    for (let i = 0; i < 40; i++) j.tick(0.05, false)
    expect(j.luta!.decorrido).toBe(antes)
  })

  it('o que a pessoa fez antes de a missão pedir sai num cartão só, e a próxima espera ele comemorar', () => {
    const { j, ev } = novo()
    const pagas = (): EventoJogo[] => ev.filter((x) => x.tipo === 'missao')
    j.e.berinjelas = j.e.colhidas = 1e6
    j.e.contadores.cliques = 50
    j.comprarConstrucao(0, 10)
    j.comprarMelhoria('click_1')
    passar(j, 0.5)
    expect(j.e.missao).toBe(4)
    expect(pagas()).toMatchObject([{ numero: 1, quantas: 4, premio: 400 }])
    expect(j.e.gemas).toBe(400)
    j.comprarConstrucao(1, 1)
    passar(j, 1)
    expect(j.e.missao).toBe(4)
    passar(j, 3)
    expect(pagas()[1]).toMatchObject({ numero: 5, quantas: 1 })
  })

  it('missão de contar só conta o que veio depois dela', () => {
    const { j } = novo()
    const i = MISSOES.findIndex((m) => m.texto === 'Dê mais 500 cliques')
    j.e.missao = i - 1
    j.e.contadores.cliques = 4000
    j.e.construcoes[2] = 5
    j.e.construcoes[3] = 5
    passar(j, 1)
    expect(missaoAtual(j.e)).toMatchObject({ numero: i + 1, feito: 0, alvo: 500 })
    for (let k = 0; k < 499; k++) j.clicar()
    passar(j, 3)
    expect(j.e.missao).toBe(i)
    j.clicar()
    passar(j, 1)
    expect(j.e.missao).toBeGreaterThan(i)
  })

  it('no título a fazenda rende, mas cliques não contam', () => {
    const { j } = novo()
    j.noTitulo = true
    j.e.construcoes[0] = 10
    j.clicar(0, 0)
    passar(j, 2)
    expect(j.e.contadores.cliques).toBe(0)
    expect(j.e.berinjelas).toBeGreaterThan(3)
  })

  it('a dourada aparece, some e deixa pegar', () => {
    const { j, ev } = novo()
    // a primeira espera a pessoa entender a horta
    passar(j, DOURADA_VEM.primeira - 1)
    expect(j.dourada).toBeNull()
    passar(j, 2)
    expect(j.dourada).not.toBeNull()
    j.pegarDourada()
    expect(ev.some((x) => x.tipo === 'douradaPegou')).toBe(true)
    expect(j.e.proximaDourada).toBeGreaterThanOrEqual(DOURADA_VEM.de)
    j.e.proximaDourada = 0.01
    passar(j, 13)
    expect(j.dourada).toBeNull()
    expect(j.e.contadores.douradasPerdidas).toBe(1)
  })

  it('o que a dourada deu espera a briga acabar, com faixa de resultado e tudo', () => {
    const { j, ev } = novo()
    j.e.construcoes[0] = 2000
    j.e.bonus.push({ tipo: 'safra', resta: 10, total: 30 })
    passar(j, 1)
    const antes = j.e.bonus[0].resta
    expect(antes).toBeLessThan(10)
    j.lutar()
    brigar(j)
    passar(j, 1)
    expect(j.e.bonus[0].resta).toBe(antes)
    j.fecharResultado()
    passar(j, 2)
    expect(j.e.bonus[0].resta).toBeCloseTo(antes - 2)
    passar(j, 10)
    expect(j.e.bonus).toEqual([])
    expect(ev.filter((x) => x.tipo === 'bonusFim')).toHaveLength(1)
  })

  it('quem joga só no teclado também pega a dourada, os pingos e lê a placa que a missão pede', () => {
    const { j, ev } = novo()
    j.e.proximaDourada = 0.01
    passar(j, 0.1)
    expect(j.dourada).not.toBeNull()
    j.clicarAlvo()
    expect(j.dourada).toBeNull()
    expect(j.e.contadores.douradas).toBe(1)
    j.pingos = [{ id: 7, x: 0, y: -30, vy: 1 }, { id: 8, x: 0, y: 90, vy: 1 }, { id: 9, x: 0, y: 120, vy: 1 }]
    j.clicarAlvo()
    j.clicarAlvo()
    // o que ainda nem entrou na tela não conta
    j.clicarAlvo()
    expect(ev.filter((x) => x.tipo === 'pingo')).toHaveLength(2)
    expect(j.pingos.map((p) => p.id)).toEqual([7])
    expect(j.cena).toBeUndefined()
    // e com coisa ainda caindo ele não abre mais nada
    j.e.missao = MISSAO_PLACA
    j.clicarAlvo()
    expect(j.cena).toBeUndefined()
    j.pingos = []
    j.clicarAlvo()
    expect(j.cena?.tipo).toBe('placa')
  })

  it('no teclado o X acerta quem espera o alvo, e não quem martela no escuro', () => {
    const { j } = novo()
    j.lutar()
    passar(j, 1)
    const l = j.luta!
    const alvo = (): void => { l.alvos = [{ id: 99, tipo: 'ponto', x: 30, y: 120, raio: 8, vida: 9, vidaMax: 9, idade: 0, dado: 0 }] }
    // um aperto adiantado não tira ninguém do ritmo
    l.alvos = []
    j.clicarAlvo()
    expect(l.cliques).toBe(0)
    alvo()
    j.clicarAlvo()
    expect(l.cliques).toBe(1)
    // martelando, o alvo aparece e vai embora sem ser acertado
    for (let i = 0; i < 12; i++) {
      if (i === 8) alvo()
      else if (i < 8) l.alvos = []
      j.clicarAlvo()
      passar(j, 0.15)
    }
    expect(l.cliques).toBe(1)
    // e basta parar um instante pra voltar a valer
    passar(j, 0.4)
    alvo()
    j.clicarAlvo()
    expect(l.cliques).toBe(2)
  })

  it('vence a escaramuça, vê o chefe, conquista a região e ganha a capa do jornal', () => {
    const { j } = novo()
    j.e.construcoes[0] = 2000
    for (let i = 0; i < 3; i++) {
      j.lutar()
      expect(j.luta?.etapa).toBe(i)
      brigar(j)
      expect(j.resultado?.venceu).toBe(true)
    }
    j.e.construcoes[0] = 5000
    j.lutar()
    expect(j.luta).toBeNull()
    expect(j.cena?.tipo).toBe('dialogo')
    pularCenas(j)
    expect(j.luta?.chefe).toBe(true)
    passar(j, 47)
    expect(j.e.regioes).toBe(1)
    expect(pularCenas(j)).toEqual(['dialogo', 'conquista', 'jornal'])
  })

  describe('fechar no meio', () => {
    /** O mesmo jogo, aberto de novo um instante depois. */
    const reabrir = (e: Estado): ReturnType<typeof novo> => {
      e.salvoEm = MEIO_DIA
      const x = novo(decodificar(codificar(e))!)
      x.j.retomar()
      return x
    }
    /** Chefe da região no chão, com o "Nocaute!" ainda na tela. */
    function nocaute(regiao: number): Jogo {
      const { j } = novo()
      j.e.regioes = regiao
      j.e.etapa = 3
      j.e.vistos.push(`ciclo:antes:${regiao}`)
      j.e.construcoes = j.e.construcoes.map(() => 5000)
      j.lutar()
      if (regiao === 11) {
        // o último golpe é da pessoa
        passar(j, 0.5)
        j.luta!.fase = 3
        j.clicar(24, 130)
      } else for (let t = 0; t < 60 && !j.luta!.fim; t += 0.05) j.tick(0.05)
      expect(j.luta?.fim).toBe('vitoria')
      expect(j.e.regioes).toBe(regiao)
      return j
    }

    it('no nocaute do chefe a vitória já é da pessoa', () => {
      const j = nocaute(0)
      j.encerrarChefe()
      const { j: volta, ev } = reabrir(j.e)
      expect(volta.e.regioes).toBe(1)
      expect(ev.some((x) => x.tipo === 'largou')).toBe(false)
      expect(pularCenas(volta)).toEqual(['dialogo', 'conquista', 'jornal'])
    })

    it('o que faltava ver da região aparece na volta, uma vez só', () => {
      const j = nocaute(7)
      passar(j, 3)
      expect(j.cena?.tipo).toBe('dialogo')
      j.avancarCena()
      const { j: volta } = reabrir(j.e)
      expect(volta.cena).toMatchObject({ tipo: 'conquista', regiao: 7, skin: 'imperatriz', gemas: 1700 })
      volta.avancarCena()
      const { j: outra } = reabrir(volta.e)
      expect(pularCenas(outra)).toEqual(['jornal', 'ato'])
      expect(reabrir(outra.e).j.cena).toBeUndefined()
    })

    it('o final espera por quem saiu na última conversa, e conta uma vez só', () => {
      const j = nocaute(11)
      passar(j, 4)
      const { j: volta } = reabrir(j.e)
      expect(volta.e.contadores.finais).toBe(1)
      expect(pularCenas(volta)).toEqual(['dialogo', 'final', 'replantio'])
      expect(reabrir(volta.e).j.cena).toBeUndefined()
    })

    it('a conversa de antes do chefe só conta como vista quando acaba', () => {
      const { j } = novo()
      j.e.etapa = 3
      j.lutar()
      expect(j.cena?.tipo).toBe('dialogo')
      const { j: volta } = reabrir(j.e)
      volta.lutar()
      expect(volta.cena?.tipo).toBe('dialogo')
      volta.avancarCena()
      expect(volta.luta?.chefe).toBe(true)
      volta.fugir()
      volta.lutar()
      expect(volta.luta?.chefe).toBe(true)
    })

    it('quem sai no meio da briga fica sabendo, e quem saiu depois do resultado não', () => {
      const { j } = novo()
      j.lutar()
      passar(j, 1)
      const largou = (e: Estado): boolean => reabrir(e).ev.some((x) => x.tipo === 'largou')
      expect(largou(j.e)).toBe(true)
      brigar(j)
      expect(largou(j.e)).toBe(false)
      j.fecharResultado()
      expect(j.e.briga).toBeNull()
    })

    it('replantou e saiu antes do primeiro clique: o ciclo começa de novo do banco', () => {
      const { j } = novo()
      j.e.regioes = 12
      j.replantar()
      const { j: volta } = reabrir(j.e)
      // o segundo ciclo é outra história, e ela também tem o cartão do primeiro ato
      expect(pularCenas(volta)).toEqual(['banco', 'abertura', 'ato'])
      volta.clicar(0, 0)
      expect(reabrir(volta.e).j.cena).toBeUndefined()
    })

    it('história torta no salvamento é ignorada', () => {
      const e = { ...novoEstado(), regioes: 3 }
      const h = { regiao: 2, skin: 'inexistente', berinjelas: 5, gemas: 'x', paz: 1, vistas: -4 }
      expect(higienizar({ ...e, historia: h })?.historia).toEqual({ regiao: 2, skin: null, berinjelas: 5, gemas: 0, antes: null, tempo: null, desafio: null, paz: false, vistas: 0 })
      for (const historia of [{ ...h, regiao: 1 }, { ...h, regiao: 'a' }, 'oi', null, undefined]) expect(higienizar({ ...e, historia })?.historia).toBeNull()
      const { j } = reabrir({ ...e, historia: { regiao: 2, skin: null, berinjelas: 1, gemas: 1, antes: null, tempo: null, desafio: null, paz: false, vistas: 9 } })
      expect(j.cena).toBeUndefined()
      expect(j.e.historia).toBeNull()
    })
  })

  it('o prêmio cai na hora, e a vitória em que ninguém tocou vai embora sozinha', () => {
    const { j, ev } = novo()
    j.e.construcoes[0] = 2000
    j.lutar()
    brigar(j)
    expect(j.luta?.fim).toBe('vitoria')
    expect(j.e.gemas).toBeGreaterThanOrEqual(j.resultado!.gemas)
    const cliques = j.e.contadores.cliques
    j.clicar(24, 130)
    expect(j.e.contadores.cliques).toBe(cliques)
    passar(j, 9)
    expect(j.resultado).not.toBeNull()
    passar(j, 1.5)
    expect(j.resultado).toBeNull()
    expect(j.luta).toBeNull()
    expect(ev.filter((x) => x.tipo === 'lutaFechou')).toHaveLength(1)
  })

  it('quem perdeu, ou encostou na faixa, sai dela quando quiser', () => {
    const { j } = novo()
    j.lutar()
    brigar(j)
    expect(j.resultado?.venceu).toBe(false)
    passar(j, 60)
    expect(j.resultado).not.toBeNull()
    j.e.construcoes[0] = 2000
    j.lutar()
    brigar(j)
    expect(j.resultado?.venceu).toBe(true)
    j.resultado!.dura = Infinity
    passar(j, 60)
    expect(j.resultado).not.toBeNull()
    j.fecharResultado()
    expect(j.luta).toBeNull()
  })

  it('a missão que a vitória cumpriu só aparece quando a fazenda volta', () => {
    const { j, ev } = novo()
    j.e.missao = 5 // Vença o Garfo
    j.e.construcoes[0] = 2000
    j.lutar()
    brigar(j)
    passar(j, 2)
    expect(j.e.missao).toBe(5)
    j.fecharResultado()
    passar(j, 1)
    expect(j.e.missao).toBe(6)
    expect(ev.findIndex((x) => x.tipo === 'missao')).toBeGreaterThan(ev.findIndex((x) => x.tipo === 'lutaFechou'))
  })

  it('a escaramuça mede o ritmo de quem joga, e o replantio lembra dele', () => {
    const { j } = novo()
    j.lutar()
    j.luta!.hp = j.luta!.hpMax = 1e9
    // dez toques por segundo, até o tempo acabar
    while (!j.resultado) {
      j.clicar(24, 130)
      passar(j, 0.1)
    }
    expect(j.e.ritmo).toBeGreaterThan(RITMO + 1)
    expect(j.e.ritmo).toBeLessThan(10)
    const depois = j.e.ritmo
    // quem só olha não vira lesma de uma briga pra outra
    j.lutar()
    j.luta!.hp = j.luta!.hpMax = 1e9
    brigar(j)
    expect(j.e.ritmo).toBeLessThan(depois)
    expect(j.e.ritmo).toBeGreaterThan(depois * 0.8)
    expect(replantar(j.e).ritmo).toBe(j.e.ritmo)
    expect(decodificar(codificar(j.e))?.ritmo).toBe(j.e.ritmo)
  })

  it('perder não custa nada além do orgulho', () => {
    const { j } = novo()
    j.e.berinjelas = 50
    j.lutar()
    brigar(j)
    expect(j.resultado).toMatchObject({ venceu: false })
    expect(j.e.contadores.derrotas).toBe(1)
    expect(j.e.berinjelas).toBeGreaterThanOrEqual(50)
    expect(j.e.etapa).toBe(0)
  })

  it('o jogo lembra quantas vezes a pessoa apanhou deste inimigo, até ela ganhar', () => {
    const { j } = novo()
    for (let i = 1; i <= 2; i++) {
      j.lutar()
      brigar(j)
      expect(j.e.apanhou).toBe(i)
    }
    expect(decodificar(codificar(j.e))?.apanhou).toBe(2)
    // fugir não é apanhar
    j.lutar()
    j.fugir()
    expect(j.e.apanhou).toBe(2)
    j.e.construcoes[0] = 2000
    j.lutar()
    brigar(j)
    expect(j.resultado?.venceu).toBe(true)
    expect(j.e.apanhou).toBe(0)
  })

  it('quem está cercado perde 1% da resistência por minuto, e o próximo chega inteiro', () => {
    const { j, ev } = novo()
    const inteiro = vidaInimigo(j.e, 0, 0)
    passar(j, 60)
    expect(cerco(j.e)).toBeCloseTo(0.01)
    j.e.cerco = 20 * 60
    expect(vidaInimigo(j.e, 0, 0)).toBeCloseTo(inteiro * 0.8, -1)
    j.lutar()
    expect(j.luta?.hpMax).toBe(vidaInimigo(j.e, 0, 0))
    j.fugir()
    expect(decodificar(codificar(j.e))?.cerco).toBe(j.e.cerco)
    // o narrador conta a regra uma vez, no letreiro
    passar(j, 30)
    expect(ev.filter((x) => x.tipo === 'recado' && /Cercamos/.test(x.texto))).toMatchObject([{ letreiro: true }])
    // ninguém some de fome
    j.e.cerco = 1e6
    expect(cerco(j.e)).toBe(0.6)
    vencerBatalha(j.e)
    expect(cerco(j.e)).toBe(0)
  })

  it('o toque que passou a última fala não vale como golpe', () => {
    const { j } = novo()
    j.lutar()
    const { hp } = j.luta!
    j.clicar(24, 130)
    expect(j.luta!.hp).toBe(hp)
    expect(j.e.contadores.cliques).toBe(0)
    passar(j, 0.5)
    j.clicar(24, 130)
    expect(j.luta!.hp).toBeLessThan(hp)
  })

  it('quem volta no meio da briga conta até três antes de ela continuar', () => {
    const { j } = novo()
    j.e.melhorias.push('raposa')
    j.lutar()
    passar(j, 1)
    const { tempo, hp } = j.luta!
    const parada = (): void => {
      passar(j, 2.8)
      j.clicar(24, 130)
      j.clicarAlvo()
      expect(j.luta).toMatchObject({ tempo, hp })
    }
    j.retomarLuta()
    parada()
    // o aparelho dormiu: primeiro o bilhete da raposa, e só quando ele fecha começa a contagem
    j.e.construcoes[0] = 100
    j.e.colhidas = 1e6
    j.e.salvoEm = MEIO_DIA - 1200_000
    j.voltar()
    expect(j.cena?.tipo).toBe('ausencia')
    passar(j, 5)
    j.avancarCena()
    parada()
    passar(j, 0.5)
    expect(j.luta!.tempo).toBeLessThan(tempo)
    j.clicar(24, 130)
    expect(j.luta!.hp).toBeLessThan(hp)
  })

  it('a conta dos TÓIN é da frigideira: o ferro do halter não entra', () => {
    const toins = (regiao: number): number => {
      const { j } = novo()
      Object.assign(j.e, { regioes: regiao, etapa: 3, vistos: [`ciclo:antes:${regiao}`] })
      j.lutar()
      passar(j, 0.5)
      for (let t = 0; t < 8 && !/defesa|baixo/.test(j.luta!.pose); t += 0.05) j.tick(0.05)
      j.clicar(24, 130)
      return j.e.contadores.toins
    }
    expect(toins(0)).toBe(1)
    expect(toins(4)).toBe(0)
    expect(toins(11)).toBe(1)
  })

  describe('visita', () => {
    /** Fazenda que dá conta do Garfo, com a missão dele na vez. */
    const pronta = (missao = MISSAO_GUERRA): ReturnType<typeof novo> => {
      const x = novo()
      x.j.e.construcoes[0] = 2000
      x.j.e.missao = missao
      return x
    }

    it('antes da missão das batalhas ninguém bate na porteira', () => {
      const { j } = pronta(MISSAO_GUERRA - 1)
      j.e.construcoes[1] = 0
      passar(j, 20)
      expect(j.visita).toBeNull()
    })

    it('o próximo inimigo vem até a fazenda, e vai embora quando a briga começa', () => {
      const { j, ev } = pronta()
      passar(j, 6)
      expect(j.visita).toMatchObject({ regiao: 0, etapa: 0 })
      expect(ev.filter((x) => x.tipo === 'visita')).toHaveLength(1)
      j.lutar()
      expect(j.visita).toBeNull()
      expect(ev.find((x) => x.tipo === 'lutaComecou')).toMatchObject({ etapa: 0, apresentado: true })
    })

    it('com a dourada no céu, ele espera ela sair pra não chamar pra briga no meio da corrida', () => {
      const { j } = pronta()
      j.e.proximaDourada = 0.01
      passar(j, 6)
      expect(j.dourada).not.toBeNull()
      expect(j.visita).toBeNull()
      j.pegarDourada()
      passar(j, 1)
      expect(j.visita).toMatchObject({ regiao: 0, etapa: 0 })
    })

    it('com outra página por cima da fazenda, ele espera', () => {
      const { j } = pronta()
      j.olhando = false
      passar(j, 20)
      expect(j.visita).toBeNull()
    })

    it('depois de uma derrota dá um sossego maior que depois de uma vitória', () => {
      const { j } = pronta()
      j.lutar()
      brigar(j)
      expect(j.resultado?.venceu).toBe(true)
      j.fecharResultado()
      passar(j, 20)
      expect(j.visita).toMatchObject({ etapa: 1 })
      j.lutar()
      j.fugir()
      passar(j, 20)
      expect(j.visita).toBeNull()
      passar(j, 25)
      expect(j.visita).toMatchObject({ etapa: 1 })
    })

    it('na última cozinha ninguém vem chamar', () => {
      const { j } = pronta(40)
      j.e.regioes = 11
      j.e.construcoes = j.e.construcoes.map(() => 5000)
      passar(j, 20)
      expect(j.veredito().nivel).toBe('moleza')
      expect(j.visita).toBeNull()
    })
  })

  it('a placa muda quieta, e reler depois vale conquista', () => {
    const { j } = novo()
    j.lerPlaca()
    pularCenas(j)
    expect(j.e.conquistas).not.toContain('placa')
    j.e.regioes = 5
    j.lerPlaca()
    expect(j.e.conquistas).toContain('placa')
  })

  it('no teclado o X lê a placa que mudou, e só enquanto ela é novidade', () => {
    const { j } = novo()
    j.lerPlaca()
    pularCenas(j)
    j.clicarAlvo()
    expect(j.cena).toBeUndefined()
    j.e.regioes = 5
    j.clicarAlvo()
    expect(j.cena?.tipo).toBe('placa')
    pularCenas(j)
    j.clicarAlvo()
    expect(j.cena).toBeUndefined()
  })

  it('a missão da placa espera uma leitura feita nela, mesmo de quem já tinha lido por conta', () => {
    const { j } = novo()
    j.lerPlaca()
    pularCenas(j)
    j.e.missao = MISSAO_PLACA
    passar(j, 6)
    expect(j.e.missao).toBe(MISSAO_PLACA)
    j.lerPlaca()
    pularCenas(j)
    passar(j, 6)
    expect(j.e.missao).toBeGreaterThan(MISSAO_PLACA)
  })

  it('dez cutucadas acordam a raposa, mas só depois de contratada', () => {
    const { j, ev } = novo()
    for (let i = 0; i < 12; i++) j.cutucarRaposa()
    expect(ev).toHaveLength(0)
    expect(j.e.skins).not.toContain('raposa')
    j.e.melhorias.push('raposa')
    for (let i = 0; i < 9; i++) j.cutucarRaposa()
    expect(ev.at(-1)).toMatchObject({ tipo: 'raposa', vez: 9, acordou: false })
    j.cutucarRaposa()
    expect(ev.at(-1)).toMatchObject({ vez: 10, acordou: true, ganhou: true })
    expect(j.e.skins).toContain('raposa')
    j.cutucarRaposa()
    expect(ev.at(-1)).toMatchObject({ vez: 11, acordou: true, ganhou: false })
  })

  it('quem fez as pazes ganha o cachecol uma vez só, e quem fez antes de ele existir também', () => {
    const achados = (ev: EventoJogo[]): EventoJogo[] => ev.filter((x) => x.tipo === 'achou')
    const e = { ...novoEstado(), regioes: 12 }
    const { j, ev } = novo(e)
    passar(j, 3)
    expect(achados(ev)).toEqual([])
    e.contadores.pazes = 1
    passar(j, 3)
    expect(achados(ev)).toEqual([{ tipo: 'achou', skin: 'cachecol' }])
    expect(j.e.skins).toContain('cachecol')
    passar(j, 3)
    expect(achados(ev)).toHaveLength(1)
  })

  it('a missão de gastar gemas não se cumpre com skin achada, só com skin comprada', () => {
    const { j } = novo()
    j.e.missao = MISSAO_SKIN
    j.e.skins.push('raposa')
    passar(j, 1)
    expect(j.e.missao).toBe(MISSAO_SKIN)
    j.e.gemas = 1500
    j.comprarSkin('praia')
    passar(j, 1)
    expect(j.e.missao).toBe(MISSAO_SKIN + 1)
  })

  it('paga o que a fazenda fez com o jogo fechado, e conta se ela parou antes de a pessoa voltar', () => {
    const voltarDepoisDe = (horas: number): Jogo => {
      const e = novoEstado()
      e.construcoes[0] = 100
      e.colhidas = 1e6
      e.melhorias.push('raposa')
      e.salvoEm = MEIO_DIA - horas * 3600_000
      const { j } = novo(e)
      j.voltar()
      return j
    }
    expect(voltarDepoisDe(0.25).cena).toMatchObject({ tipo: 'ausencia', segundos: 900, dormiu: false, onde: '' })
    const j = voltarDepoisDe(9)
    expect(j.cena).toMatchObject({ tipo: 'ausencia', segundos: 1800, dormiu: true, onde: expect.stringContaining('Ela leu o seu diário') })
    expect(j.e.conquistas).toContain('voltou')
  })

  it('o tempo parado na capa já rendeu: a raposa não paga ele de novo', () => {
    const contar = (naCapa: number): number => {
      const e = novoEstado()
      e.construcoes[0] = 100
      e.colhidas = 1e9
      e.melhorias.push('raposa')
      e.salvoEm = MEIO_DIA - 1200_000
      const { j } = novo(e)
      j.noTitulo = true
      for (let t = 0; t < naCapa; t++) j.tick(1)
      j.noTitulo = false
      j.retomar()
      return j.cena?.tipo === 'ausencia' ? j.cena.segundos : 0
    }
    expect(contar(0)).toBe(1200)
    expect(contar(300)).toBe(900)
  })

  it('na capa ela sente o cutucão, mas não colhe nada', () => {
    const { j, ev } = novo()
    j.noTitulo = true
    j.cutucar()
    j.clicar(0, 120)
    expect(ev.map((x) => x.tipo)).toEqual(['cutucou'])
    expect(j.e.contadores.cliques).toBe(0)
    j.noTitulo = false
    j.cutucar()
    expect(ev).toHaveLength(1)
  })

  it('na capa já aparece o que a raposa guardou, e é isso que ela entrega', () => {
    const e = novoEstado()
    e.construcoes[0] = 100
    e.colhidas = 1e6
    e.salvoEm = MEIO_DIA - 1200_000
    expect(novo(e).j.guardado).toBe(0)
    e.melhorias.push('raposa')
    const { j } = novo(e)
    const { guardado } = j
    expect(guardado).toBeGreaterThan(1000)
    j.retomar()
    expect(j.cena).toMatchObject({ tipo: 'ausencia', ganho: guardado })
    // quem só deu uma volta não acha nada separado
    e.salvoEm = MEIO_DIA - 120_000
    expect(novo(e).j.guardado).toBe(0)
  })

  it('sem a raposa a fazenda para quando a pessoa sai, e isso é explicado uma vez só', () => {
    const e = novoEstado()
    e.construcoes[1] = 10
    e.colhidas = e.berinjelas = 5000
    const voltar = (): Jogo => {
      e.salvoEm = MEIO_DIA - 3600_000
      const { j } = novo(e)
      j.voltar()
      return j
    }
    expect(voltar().cena).toMatchObject({ tipo: 'semVigia' })
    expect(e.berinjelas).toBe(5000)
    expect(voltar().cena).toBeUndefined()
    // depois de contratada, a mesma saída rende
    voltar().comprarMelhoria('raposa')
    expect(voltar().cena).toMatchObject({ tipo: 'ausencia' })
    expect(e.berinjelas).toBeGreaterThan(5000)
  })

  it('quem sai antes de conhecer a raposa não ouve falar dela', () => {
    const e = novoEstado()
    e.construcoes[0] = 3
    e.salvoEm = MEIO_DIA - 3600_000
    const { j } = novo(e)
    j.voltar()
    expect(j.cena).toBeUndefined()
  })
})

describe('datas', () => {
  const dezembro = (dia: number, hora = 15): number => new Date(2026, 11, dia, hora).getTime()
  const comSkins = (): Estado => ({ ...novoEstado(), missao: MISSAO_SKIN })

  it('o panetone chega com a aba das skins, e só até o dia 25', () => {
    const quanto = (quando: number, e = comSkins()): number | null => novo(e, () => quando).j.panetone
    expect(quanto(dezembro(1, 0))).toBe(0)
    expect(quanto(dezembro(25, 23))).toBe(0)
    expect(quanto(dezembro(26, 0))).toBeNull()
    expect(quanto(MEIO_DIA)).toBeNull()
    expect(quanto(dezembro(24), novoEstado())).toBeNull()
    const { j, ev } = novo(comSkins())
    j.comerPanetone()
    expect(ev).toEqual([])
  })

  it('cada fatia rende, no fundo do primeiro tem um gorro, e amanhã tem outro inteiro', () => {
    let hoje = dezembro(23)
    const { j, ev } = novo(comSkins(), () => hoje)
    const fatias = (): EventoJogo[] => ev.filter((x) => x.tipo === 'panetone')
    j.e.construcoes[0] = 100
    for (let i = 1; i <= FATIAS; i++) {
      const antes = j.e.berinjelas
      j.comerPanetone()
      expect(j.panetone).toBe(i)
      expect(j.e.berinjelas).toBeGreaterThan(antes)
      expect(fatias().at(-1)).toMatchObject({ fatias: i, ganhou: i === FATIAS })
    }
    expect(j.e.skins).toContain('noel')
    const cheia = j.e.berinjelas
    j.comerPanetone()
    expect(fatias().at(-1)).toMatchObject({ fatias: FATIAS, valor: 0, ganhou: false })
    expect(j.e.berinjelas).toBe(cheia)

    hoje = dezembro(24, 0)
    expect(j.panetone).toBe(0)
    for (let i = 0; i < FATIAS; i++) j.comerPanetone()
    expect(j.e.skins.filter((s) => s === 'noel')).toHaveLength(1)
    // o papel vazio continua lá depois de fechar o jogo e de replantar
    const guardado = decodificar(codificar(j.e))!
    expect(novo(guardado, () => hoje).j.panetone).toBe(FATIAS)
    for (let i = 0; i < 48; i++) vencerBatalha(guardado)
    expect(novo(replantar(guardado), () => hoje).j.panetone).toBe(FATIAS)
  })

  it('no teclado o panetone também se come, sem engolir a tecla depois que acaba', () => {
    const { j, ev } = novo(comSkins(), () => dezembro(24))
    for (let i = 0; i < FATIAS + 3; i++) j.clicarAlvo()
    expect(ev.filter((x) => x.tipo === 'panetone')).toHaveLength(FATIAS)
  })

  it('o ano vira uma vez só, e quem está no meio da briga vê quando sai', () => {
    let hoje = new Date(2026, 11, 31, 23, 59, 58).getTime()
    const { j, ev } = novo(novoEstado(), () => hoje)
    const viradas = (): EventoJogo[] => ev.filter((x) => x.tipo === 'anoNovo')
    passar(j, 1)
    j.lutar()
    hoje += 3000
    passar(j, 1)
    expect(viradas()).toEqual([])
    j.fugir()
    passar(j, 3)
    expect(viradas()).toEqual([{ tipo: 'anoNovo', ano: 2027 }])
    // reabriu o jogo no mesmo dia: já foi
    const outro = novo(decodificar(codificar(j.e))!, () => hoje + 3600_000)
    passar(outro.j, 2)
    expect(outro.ev.filter((x) => x.tipo === 'anoNovo')).toEqual([])
  })
})

describe('campanha e replantio', () => {
  const fimDeJogo = (): Estado => {
    const e = novoEstado()
    for (let i = 0; i < 48; i++) vencerBatalha(e)
    return e
  }

  it('48 vitórias fecham as doze regiões e entregam as skins da história', () => {
    const e = fimDeJogo()
    expect(e.regioes).toBe(12)
    expect(e.skins).toEqual(expect.arrayContaining(['general', 'mecha', 'imperatriz', 'astronauta', 'sombria']))
    expect(sementesDoReplantio(e)).toBeGreaterThanOrEqual(6)
  })

  it('replantar zera a fazenda e guarda o que é seu', () => {
    const e = fimDeJogo()
    e.construcoes[3] = 40
    e.gemas = 777
    e.vistos.push('ciclo:antes:3', 'placa:0')
    const n = replantar(e)
    expect(n.ciclo).toBe(2)
    expect(n.regioes).toBe(0)
    expect(n.construcoes.every((x) => x === 0)).toBe(true)
    expect(n.gemas).toBe(777)
    expect(n.sementes).toBeGreaterThan(0)
    expect(n.skins).toContain('abobrinha')
    expect(n.vistos).toEqual(['placa:0'])
  })

  it('quem replantou e saiu do banco sem plantar nada recebe uma missão que fura a fila sem gastar número nela', () => {
    const { j, ev } = novo(fimDeJogo())
    expect(missaoAtual(j.e).numero).toBe(1)
    j.replantar()
    pularCenas(j)
    passar(j, 1)
    expect(missaoAtual(j.e)).toMatchObject({ numero: null, pagina: 'banco' })
    expect(ev.some((x) => x.tipo === 'missao')).toBe(false)
    j.comprarGene('raiz_forte')
    passar(j, 1)
    expect(ev.filter((x) => x.tipo === 'missao')).toMatchObject([{ numero: null, premio: 500, quantas: 1 }])
    expect(missaoAtual(j.e).numero).toBe(1)
    // quem já escolheu antes de o ciclo começar nem fica sabendo dela
    const outro = novo(fimDeJogo())
    outro.j.replantar()
    outro.j.comprarGene('raiz_forte')
    pularCenas(outro.j)
    passar(outro.j, 1)
    expect(outro.ev.some((x) => x.tipo === 'missao')).toBe(false)
  })

  it('região que cai mais depressa que da outra vez conta qual era o recorde', () => {
    const cair = (e: Estado, tempo: number): number | null => {
      e.etapa = 3
      e.tempoCiclo = tempo
      return vencerBatalha(e).antes
    }
    const e = novoEstado()
    expect(cair(e, 1577)).toBeNull()
    expect(cair(e, 2400)).toBeNull()
    e.regioes = 0
    expect(cair(e, 1013.4)).toBe(1577)
    expect(cair(e, 3000)).toBeNull()
    expect(e.recordes.slice(0, 2)).toEqual([1013, 2400])
  })

  it('o segundo ciclo endurece, mais no fim do que no começo', () => {
    const a = novoEstado()
    const b = { ...novoEstado(), ciclo: 2, sementesTotais: 12 }
    const vezes = (r: number): number => vidaInimigo(b, r, 3) / vidaInimigo(a, r, 3)
    expect(vezes(0)).toBeGreaterThan(1.2)
    expect(vezes(10)).toBeGreaterThan(vezes(0) * 2)
    // quem volta mais forte encontra gente mais forte
    for (const r of [10, 11]) expect(vidaInimigo({ ...b, sementesTotais: 30 }, r, 3)).toBeGreaterThan(vidaInimigo(b, r, 3) * 1.5)
  })

  it('gene de produção conta na vida dos inimigos, e quem está na porta quando ele é plantado continua como estava', () => {
    const { j } = novo({ ...novoEstado(), ciclo: 3, regioes: 9, etapa: 3, sementes: 40, sementesTotais: 40 })
    const vida = (regiao: number): number => vidaInimigo(j.e, regiao, 3)
    const antes = [9, 10].map(vida)
    j.comprarGene('transgenica')
    expect(vida(9)).toBe(antes[0])
    expect(vida(10) / antes[1]).toBeCloseTo(2, 1)
    j.comprarGene('terra_roxa')
    expect(vida(9)).toBe(antes[0])
    expect(vida(10) / antes[1]).toBeCloseTo(6, 0)
    // no ciclo seguinte ele já é de casa
    const n = replantar({ ...j.e, regioes: 12 })
    expect(n.genes).toEqual(['transgenica', 'terra_roxa'])
    expect(vidaInimigo(n, 9, 3)).toBeGreaterThan(vidaInimigo({ ...n, genes: [] }, 9, 3) * 5)
  })

  it('a raposa é da casa: fica no replantio, e vem junto com o gene do turno dela', () => {
    const e = fimDeJogo()
    e.melhorias.push('raposa', 'turno_1', 'pesticida_1')
    expect(replantar(e).melhorias).toEqual(['raposa'])
    const { j } = novo(fimDeJogo())
    j.replantar()
    expect(j.e.melhorias).toEqual([])
    j.e.sementes = 20
    j.comprarGene('noturna')
    j.comprarGene('crioula')
    expect(j.e.melhorias).toEqual(['raposa'])
    // quem já tinha o gene antes de ela virar funcionária não perde o que comprou
    expect(higienizar({ ...novoEstado(), genes: ['noturna'] })?.melhorias).toEqual(['raposa'])
  })

  it('quem contratou a raposa quando o turno era de duas horas continua com duas horas, uma vez só', () => {
    const { briga: _, ...antigo } = { ...novoEstado(), melhorias: ['click_1', 'raposa'] }
    const e = higienizar(antigo)!
    expect(turnoDaRaposa(e).horas).toBe(2)
    // no ciclo seguinte ela começa de barriga vazia, como todo mundo
    expect(turnoDaRaposa(higienizar(JSON.parse(JSON.stringify({ ...e, melhorias: ['raposa'] })))!).horas).toBe(0.5)
    expect(turnoDaRaposa(higienizar({ ...antigo, melhorias: [] })!).horas).toBe(0)
  })

  it('Memória de Planta e Semente Crioula valem na hora, sem acumular', () => {
    const e = fimDeJogo()
    e.melhorias.push('click_1', 'super_1', 'pesticida_1')
    const { j } = novo(e)
    j.replantar()
    j.e.sementes = 20
    j.comprarGene('memoria')
    j.comprarGene('crioula')
    expect(j.e.melhorias.sort()).toEqual(['click_1', 'super_1'])
    expect(j.e.construcoes.slice(0, 2)).toEqual([10, 5])
  })
})

describe('embalo', () => {
  /** martela o palco na briga até o instante 1000, um toque a cada 150 ms */
  function martelando(): Embalo {
    const m = new Embalo()
    for (let t = 100; t <= 1000; t += 150) expect(m.bater(t, true, true)).toBe(false)
    return m
  }

  it('o toque que sobrou da briga não aperta nada, e depois de uma pausa aperta', () => {
    const m = martelando()
    for (const t of [1150, 1300, 1450]) {
      expect(m.bater(t, false, false)).toBe(true)
      expect(m.vale(t + 80)).toBe(false)
    }
    expect(m.bater(1900, false, false)).toBe(false)
    expect(m.vale(1980)).toBe(true)
    expect(m.bater(2050, false, false)).toBe(false)
  })

  it('no meio da briga o Fugir espera a pausa, e comprar seguido não', () => {
    const m = martelando()
    expect(m.bater(1120, true, false)).toBe(true)
    expect(m.bater(1700, true, false)).toBe(false)
    expect(m.bater(1850, true, false)).toBe(false)
  })

  it('o segundo toque de um toque duplo não atravessa a troca de tela', () => {
    const m = new Embalo()
    expect(m.bater(100, false, false)).toBe(false)
    expect(m.bater(280, true, false)).toBe(true)
    expect(m.bater(900, true, false)).toBe(false)
    expect(m.bater(1080, false, false)).toBe(true)
  })

  it('de uma cena pra outra o toque que sobrou também não passa', () => {
    const m = new Embalo()
    expect(m.bater(100, 'conquista', false)).toBe(false)
    expect(m.bater(300, 'jornal', false)).toBe(true)
    expect(m.vale(380)).toBe(false)
    expect(m.bater(800, 'jornal', false)).toBe(false)
    // dentro da mesma tela, passar as falas depressa vale
    expect(m.bater(950, 'jornal', false)).toBe(false)
  })

  it('martelar a fazenda não prende o botão que o outro dedo aperta', () => {
    const m = martelando()
    for (let t = 1150; t < 1900; t += 150) m.colher(t, 'horta')
    expect(m.bater(1950, 'horta', false)).toBe(false)
    expect(m.vale(2000)).toBe(true)
    // mas a janela que abriu embaixo do dedo espera
    m.colher(2100, 'horta')
    expect(m.bater(2250, 'placa', false)).toBe(true)
  })

  it('clique que vem sem toque nenhum, de leitor de tela, sempre vale', () => {
    const m = martelando()
    m.bater(1150, false, false)
    expect(m.vale(5000)).toBe(true)
    expect(new Embalo().vale(0)).toBe(true)
  })
})

describe('salvar', () => {
  it('vai e volta inteiro', () => {
    const e = novoEstado()
    e.berinjelas = 1234.5
    e.regioes = 3
    e.melhorias.push('click_1')
    e.vistos.push('ação:é')
    const volta = decodificar(codificar(e))
    expect(volta).toMatchObject({ berinjelas: 1234.5, regioes: 3, melhorias: ['click_1'], vistos: ['ação:é'] })
  })
  it('recusa lixo sem quebrar', () => {
    for (const x of [null, 3, 'oi', [], {}, { versao: 99 }]) expect(higienizar(x)).toBeNull()
    for (const x of ['', 'não é base64!!', btoa('{"versao":2}'), btoa('[1,2')]) expect(decodificar(x)).toBeNull()
  })
  it('conserta save editado na mão', () => {
    const e = higienizar({
      versao: 1, berinjelas: 'muitas', gemas: -5, regioes: 99, etapa: -2, construcoes: [3, 'x', null, 1e99], skin: 'inexistente', melhorias: ['click_1', 'click_1', 'hack', 7],
      bonus: [{ tipo: 'safra', resta: 1e9, total: 1 }], conquistas: ['c1', 'nada'], recordes: 'oi', opcoes: { musica: 40 }, panetone: { dia: 20261224, fatias: 900 },
    })!
    expect(e.panetone).toEqual({ dia: 20261224, fatias: FATIAS })
    expect(higienizar({ versao: 1, panetone: 'todo' })?.panetone).toBeNull()
    expect(e.berinjelas).toBe(0)
    expect(e.gemas).toBe(0)
    expect(e.regioes).toBe(12)
    expect(e.etapa).toBe(0)
    expect(e.construcoes.slice(0, 4)).toEqual([3, 0, 0, 5000])
    expect(e.construcoes).toHaveLength(QTD_CONSTRUCOES)
    expect(e.skin).toBe('beri')
    expect(e.melhorias).toEqual(['click_1'])
    expect(e.conquistas).toEqual(['c1'])
    expect(e.bonus).toEqual([])
    expect(e.recordes).toHaveLength(12)
    expect(e.opcoes.musica).toBe(1)
  })
  it('letra grande só é de quem mexeu nela, e a escolha vai junto no código e no replantio', () => {
    const e = novoEstado()
    expect(e.opcoes.letraGrande).toBeNull()
    const { letraGrande: _, ...deAntes } = e.opcoes
    for (const opcoes of [deAntes, { ...deAntes, letraGrande: 'sim' }]) expect(higienizar({ ...e, opcoes })!.opcoes.letraGrande).toBeNull()
    for (const quer of [true, false]) {
      e.opcoes.letraGrande = quer
      expect(decodificar(codificar(e))!.opcoes.letraGrande).toBe(quer)
      expect(replantar({ ...e, regioes: 12 }).opcoes.letraGrande).toBe(quer)
    }
  })
  it('quem zerou antes de a conta das sementes mudar leva as que ela prometeu', () => {
    const { tabela: ___, ...deHoje } = { ...novoEstado(), regioes: 12, colhidas: 1.5e20 }
    // de quando construção velha ainda não empurrava a horta inteira
    expect([1, 2, 6].map((ciclo) => sementesDoReplantio(higienizar({ ...deHoje, tabela: 2, ciclo, colhidas: 4.5e20 * [1, 1.3e6, 0, 0, 0, 1.5e7][ciclo - 1] })!))).toEqual([12, 14, 22])
    // a segunda horta já existia: cada ciclo tinha a sua conta
    expect([1, 2, 3, 6, 9].map((ciclo) => sementesDoReplantio(higienizar({ ...deHoje, ciclo, colhidas: 1.5e20 * [1, 1200, 1000, 1000, 10000, 19000][Math.min(ciclo, 6) - 1] })!))).toEqual([12, 14, 16, 22, 28])
    const { deGraca: _, ...deOntem } = deHoje
    const { apanhou: __, ...deAntes } = { ...deOntem, colhidas: 1e19 }
    for (const antigo of [deOntem, deAntes]) {
      const e = higienizar(antigo)!
      expect(sementesDoReplantio(e)).toBe(12)
      expect(e.colhidasSempre).toBeGreaterThanOrEqual(e.colhidas)
      // e uma vez só
      expect(sementesDoReplantio(decodificar(codificar(e))!)).toBe(12)
      expect(higienizar({ ...antigo, regioes: 11 })?.colhidas).toBe(antigo.colhidas)
      // na horta da volta também: lá o mesmo tanto já valia doze, e não passa a valer menos
      expect(sementesDoReplantio(higienizar({ ...antigo, ciclo: 2 })!)).toBeGreaterThanOrEqual(12)
    }
  })
  it('troféu de save antigo já foi visto, e troféu novo não', () => {
    const e = novoEstado()
    e.conquistas.push('c1', 'placa')
    e.trofeusVistos = 1
    expect(higienizar(e)?.trofeusVistos).toBe(1)
    expect(higienizar({ ...e, trofeusVistos: undefined })?.trofeusVistos).toBe(2)
    expect(higienizar({ ...e, trofeusVistos: 50 })?.trofeusVistos).toBe(2)
  })
  it('a fila tem 40 missões, como a conquista promete', () => {
    expect(MISSOES).toHaveLength(40)
  })
})
