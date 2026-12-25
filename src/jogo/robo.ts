// Um jogador de mentira, usado pelo simulador e pelos testes de ritmo. Não entra no pacote do site.
import { CONQUISTAS } from '../dados/conquistas'
import { CONSTRUCOES, NIVEIS, QTD_DE_SEMPRE, quantas } from '../dados/construcoes'
import { GENES } from '../dados/genetica'
import { MELHORIA, MELHORIAS, precoDoNivel } from '../dados/melhorias'
import { andarFila, missaoDaFila } from '../dados/missoes'
import { DUREZA, REGIOES, TEMPO_ESCARAMUCA } from '../dados/regioes'
import { SKINS } from '../dados/skins'
import { cerco, plantarGene, recompensaBatalha, replantar, vidaInimigo } from './campanha'
import { rende } from './casos'
import * as eco from './economia'
import { CASO_VEM, DOURADA_VEM, novoEstado, type Estado } from './estado'
import { bonito, entre, sorteador } from './numeros'
import { armas, COMUM, palpite, robozada, type Armas, type Nocao, type Perfil } from './palpite'

/** Quando cada região deveria cair, em minutos de jogo. */
export const ALVOS_MIN = [9, 21, 37, 58, 98, 146, 200, 262, 332, 410, 494, 580]
/** O mesmo no segundo ciclo, pra quem planta os genes. */
export const ALVOS_DA_VOLTA = [4.2, 8.5, 13.5, 19.5, 28, 38, 50, 64, 80, 98, 116, 135]
/** E quanto dura cada ciclo depois do primeiro, sempre nesse compasso. Do 6º em diante a conta é a mesma. O robô chega uns minutos antes. */
export const CICLOS_MIN = [135, 125, 92, 72, 55]
/** Cliques por segundo cuidando da horta: menos do que na briga, que ninguém aguenta aquilo por meia hora. */
const NA_HORTA = 4.5

/** Maior vida que o robô derruba com folga usando essa força. */
function vidaPossivel(regiao: number, etapa: number, x: Armas): number {
  const tempo = (etapa >= 3 ? REGIOES[regiao].tempo : TEMPO_ESCARAMUCA) + x.tempo
  let a = 1
  let b = (x.clique * COMUM.cps * 4 + x.ataque * 3) * tempo * 2
  for (let i = 0; i < 18; i++) {
    const m = Math.sqrt(a * b)
    let vitorias = 0
    for (let s = 0; s < 8; s++) if (robozada(regiao, etapa, m, x, sorteador(s * 97 + 11)) !== null) vitorias++
    if (vitorias >= 6) a = m
    else b = m
  }
  return a
}

export interface Marco {
  tempo: number
  /** a resistência que o chefe tinha quando caiu, já com o cerco */
  hp: number
  producao: number
  clique: number
  construcoes: number[]
}
export interface Resultado {
  estado: Estado
  regioes: Marco[]
  compras: number
  /** maior tempo sem nada pra comprar */
  maiorEspera1h: number
  maiorEsperaDepois: number
  /** cada vez que entrou gema: o instante e quanto */
  gemas: [number, number][]
  /** as missões da fila que já chegaram cumpridas, pela posição */
  prontas: number[]
  /** quantas vezes apanhou de cada chefe antes de passar */
  derrotas: number[]
  /** quantas vezes perdeu pra um capanga */
  tropecos: number
}

interface Opcoes {
  semente?: number
  /** como ele briga */
  perfil?: Perfil
  /** cliques por segundo cuidando da horta */
  naHorta?: number
  /** compra velha de nível em nível, como faz quem reparou que o cartaz aparece com 75 e com 100 */
  repara?: boolean
  estado?: Estado
  /** segundos máximos */
  limite?: number
  /** para quando tantas regiões tiverem caído */
  ate?: number
  /** decide sozinho se a batalha é vencida (usado pra calibrar) */
  arbitro?: (e: Estado, regiao: number, etapa: number) => boolean
  /** chamado assim que uma região cai */
  aoCair?: (e: Estado, renda: number) => void
  /** chamado a cada acontecimento, pra imprimir a linha do tempo */
  contar?: (t: number, texto: string) => void
}

/** O que dá pra adivinhar do truque de um chefe só de olhar pra ele, no primeiro ciclo e no segundo, quando a pegadinha é nova e o resto não. A última já é conhecida. */
const NOVIDADE = [0.3, 0.6]
const primeiraVez = (e: Estado): Nocao | undefined => (e.ciclo > NOVIDADE.length || REGIOES[e.regioes]?.chefe.truque === 'ultima' ? undefined : { quanto: NOVIDADE[e.ciclo - 1] })

/** Quanto valem, em cliques por segundo, os que ninguém deu. */
const sozinhos = (e: Estado, f: eco.Forca): number => eco.cliquesSozinhos(e) + (f.luva ? quantas(e, 'maozinha') * f.critico * (eco.CRITICO_VEZES - 1) : 0)

/** Renda média por segundo: fazenda mais os cliques de quem joga metade do tempo. */
function rendaMedia(e: Estado, t: number, cps: number, f = eco.forca(e)): number {
  const b = eco.producaoBase(e, f)
  const clique = f.clique * eco.heranca(e) + b * f.cliquePct
  return b + clique * f.cliqueTotal * (cps * (t < 1800 ? 1 : 0.5) + sozinhos(e, f))
}

/** Uma campanha inteira, comprando pelo retorno mais rápido. */
export function simularCampanha({ semente = 1, perfil = COMUM, naHorta = NA_HORTA, repara = true, estado, limite = 20 * 3600, ate = REGIOES.length, arbitro, aoCair, contar }: Opcoes = {}): Resultado {
  const e = estado ?? novoEstado()
  const r = sorteador(semente)
  const marcos: Marco[] = []
  let compras = 0
  let ultimaCompra = 0
  let maior1h = 0
  let maiorDepois = 0
  const gemas: [number, number][] = []
  const prontas: number[] = []
  const derrotas = REGIOES.map(() => 0)
  let tropecos = 0
  let nocao = primeiraVez(e)
  let proximaTentativa = 0
  let apanhou = false
  /** quanto falta pro próximo presente do Espantalho, de 0 a 1 */
  let presente = 0
  let t = 0
  const dt = 0.5
  let alvoCompra: { tipo: 'c' | 'm'; i: number } | null = null
  const vistas = new Set(e.conquistas)

  const ativo = (): boolean => t < 1800 || Math.floor(t / 240) % 2 === 0

  const escolher = (): void => {
    const agora = rendaMedia(e, t, naHorta)
    let melhor = Infinity
    alvoCompra = null
    const pedido = missaoDaFila(e).item
    // gente não junta dinheiro por dez minutos: acima da paciência, só se não houver mais nada
    const paciencia = t < 900 ? 45 : 120
    const avaliar = (custo: number, ganho: number, alvo: { tipo: 'c' | 'm'; i: number }): void => {
      if (ganho <= 0) return
      const espera = Math.max(0, custo - e.berinjelas) / Math.max(agora, 0.5)
      // a missão pediu e já dá pra pagar: ninguém faz conta
      const pediram = pedido === (alvo.tipo === 'c' ? CONSTRUCOES : MELHORIAS)[alvo.i].id && espera < 5
      const nota = pediram ? 0 : espera > paciencia ? 1e9 + espera : espera + custo / ganho
      if (nota < melhor) { melhor = nota; alvoCompra = alvo }
    }
    for (let i = 0; i < CONSTRUCOES.length; i++) {
      if (!eco.construcaoLiberada(e, i) || eco.cabem(e, i) < 1) continue
      e.construcoes[i]++
      // o Espantalho e a Colmeia não mudam a conta na hora, mas ninguém deixa de levar
      const ganho = rendaMedia(e, t, naHorta) - agora || agora * 0.06
      e.construcoes[i]--
      avaliar(eco.custoConstrucao(e, i), ganho, { tipo: 'c', i })
      // ou inteira logo a conta do próximo nível dela, que é o que faz alguém levar mudinha de dez em dez
      const nivel = !repara || CONSTRUCOES[i].volta ? -1 : NIVEIS.findIndex((n) => n.unidades > e.construcoes[i])
      if (nivel < 0) continue
      const m = MELHORIA.get(`${CONSTRUCOES[i].id}_${nivel + 1}`)!
      const faltam = NIVEIS[nivel].unidades - e.construcoes[i]
      const custo = eco.custoConstrucao(e, i, faltam) + eco.custoMelhoria(e, m)
      if (custo > e.berinjelas + agora * paciencia) continue
      e.construcoes[i] += faltam
      e.melhorias.push(m.id)
      const junto = rendaMedia(e, t, naHorta) - agora
      e.melhorias.pop()
      e.construcoes[i] -= faltam
      avaliar(custo, junto, { tipo: 'c', i })
    }
    MELHORIAS.forEach((m, i) => {
      if (!eco.melhoriaVisivel(e, m)) return
      e.melhorias.push(m.id)
      let ganho = rendaMedia(e, t, naHorta) - agora
      e.melhorias.pop()
      if (ganho <= 0) ganho = agora * (m.id === 'raposa' ? 0.1 : 0.04) // efeitos de luta e dourada valem um pouco, e a raposa é missão
      // quem acabou de perder vai atrás de força
      if (apanhou && /^(clique|cliquePct|ataque|critico|tempoLuta|cascaGrossa)$/.test(m.efeito.tipo)) ganho += agora * 0.15
      avaliar(eco.custoMelhoria(e, m), ganho, { tipo: 'm', i })
    })
  }

  while (t < limite && e.regioes < ate) {
    t += dt
    e.tempoCiclo += dt
    e.cerco += dt
    const f = eco.forca(e)
    for (const b of e.bonus) b.resta -= dt
    e.bonus = e.bonus.filter((b) => b.resta > 0)
    eco.colher(e, eco.producao(e, f) * dt)
    if (ativo()) {
      const c = naHorta * dt
      e.contadores.cliques += c
      e.contadores.criticos += c * f.critico
      e.cliquesCiclo += c
      eco.colher(e, eco.valorClique(e, f) * c * (1 + f.critico * 6))
    }
    eco.colher(e, eco.valorClique(e, f) * sozinhos(e, f) * dt)
    for (presente += (dt * quantas(e, 'espantalho') * f.presentes) / 60; presente >= 1; presente--) eco.darDeGraca(e, r)
    // dourada: quem está olhando pega quase todas, e a Colmeia guarda as outras
    const abrir = (dura: number): void => {
      e.contadores.douradas++
      const s = r()
      if (s < 0.38) e.bonus.push({ tipo: 'safra', resta: 30 * dura, total: 30 })
      else if (s < 0.58) e.bonus.push({ tipo: 'dedo', resta: 10 * dura, total: 10 })
      else if (s < 0.9) eco.colher(e, Math.min(e.berinjelas * 0.15, eco.producaoBase(e, f) * 600) + 13)
    }
    e.proximaDourada -= dt * f.douradaFrequencia
    if (e.proximaDourada <= 0) {
      e.proximaDourada = entre(DOURADA_VEM.de, DOURADA_VEM.ate, r)
      if (ativo() && r() < 0.75) abrir(f.douradaDuracao)
      else if (e.mel < quantas(e, 'colmeia')) e.mel++
    }
    if (e.mel && ativo() && !e.bonus.length) {
      e.mel--
      e.contadores.mel++
      abrir(f.douradaDuracao * f.propolis)
    }
    // praga, vendedor e fiscal: só andam com alguém olhando, e na média valem um minuto e pouco de horta
    if (e.regioes > 0 && ativo() && (e.proximoCaso -= dt) <= 0) {
      e.proximoCaso = entre(CASO_VEM.de, CASO_VEM.ate, r)
      if (r() < 0.8) eco.colher(e, rende(e, 70, f))
    }
    // missões e conquistas
    for (let g = 0; g < 3; g++) {
      const m = missaoDaFila(e)
      // o que não se faz na horta nem na briga o robô dá por feito
      if (m.feito < m.alvo && !/skin|placa|diário|segunda chance/.test(m.texto)) break
      andarFila(e)
      gemas.push([t, m.premio])
      const nova = missaoDaFila(e)
      if (nova.feito >= nova.alvo) prontas.push(e.missao)
    }
    if (Math.floor(t) % 5 === 0) for (const q of CONQUISTAS) {
      if (!vistas.has(q.id) && q.quando?.(e)) {
        vistas.add(q.id)
        e.conquistas.push(q.id)
      }
    }
    // compras
    for (let k = 0; k < 40; k++) {
      if (!alvoCompra || k === 0) escolher()
      const x = alvoCompra as { tipo: 'c' | 'm'; i: number } | null
      if (!x) break
      const ok = x.tipo === 'c' ? eco.comprarConstrucao(e, x.i) : eco.comprarMelhoria(e, MELHORIAS[x.i].id)
      if (!ok) break
      contar?.(t, x.tipo === 'c' ? `${CONSTRUCOES[x.i].nome} (${e.construcoes[x.i]})` : `* ${MELHORIAS[x.i].nome}`)
      compras++
      const espera = t - ultimaCompra
      if (t < 3600) maior1h = Math.max(maior1h, espera)
      else maiorDepois = Math.max(maiorDepois, espera)
      ultimaCompra = t
      alvoCompra = null
    }
    // guerra
    if (ativo() && t >= proximaTentativa) {
      const { regioes: regiao, etapa } = e
      const chefe = etapa >= 3
      const a = armas(e)
      const hp = vidaInimigo(e, regiao, etapa)
      // vai quando chamam, como quem está vendo a visita na porteira
      const vai = arbitro ? arbitro(e, regiao, etapa) : palpite(regiao, etapa, hp, a, perfil.cps, e.apanhou).chama
      const pode = vai && (arbitro !== undefined || robozada(regiao, etapa, hp, a, r, perfil, chefe ? nocao : undefined) !== null)
      apanhou = vai && !pode
      proximaTentativa = t + (pode ? 5 : vai ? 45 : 20) // perdeu, vai comprar mais um pouco antes de voltar
      if (apanhou) {
        e.apanhou++
        if (chefe) derrotas[regiao]++
        else tropecos++
      }
      if (vai && !arbitro) contar?.(t, `${pode ? 'VENCEU' : 'perdeu'} região ${regiao + 1} etapa ${etapa + 1}`)
      if (vai) {
        // quem perde fica até o tempo acabar
        const gasto = !chefe ? 18 : pode ? 35 : REGIOES[regiao].tempo
        t += gasto
        e.tempoCiclo += gasto
        e.cerco += gasto
        ultimaCompra += gasto // lutar não é ficar sem ter o que fazer
        eco.colher(e, eco.producaoBase(e) * gasto)
      }
      if (pode) {
        const p = recompensaBatalha(e, e.regioes, e.etapa)
        eco.colher(e, p.berinjelas)
        gemas.push([t, p.gemas])
        e.contadores.vitorias++
        e.apanhou = 0
        e.cerco = 0
        if (e.etapa >= 3) {
          marcos.push({ tempo: t, hp, producao: eco.producaoBase(e), clique: a.clique, construcoes: [...e.construcoes] })
          e.regioes++
          e.etapa = 0
          nocao = primeiraVez(e)
          aoCair?.(e, rendaMedia(e, t, naHorta))
        } else e.etapa = e.genes.includes('pular_novela') ? 3 : e.etapa + 1
      }
    }
  }
  return { estado: e, regioes: marcos, compras, maiorEspera1h: maior1h, maiorEsperaDepois: maiorDepois, gemas, prontas, derrotas, tropecos }
}

/** Replanta e gasta as sementes no Banco Genético, do gene mais barato pro mais caro. */
export function replantarPlantando(e: Estado): Estado {
  const n = replantar(e)
  for (const g of [...GENES].sort((a, b) => a.custo - b.custo)) {
    if (n.genes.includes(g.id) || n.sementes < g.custo) continue
    n.sementes -= g.custo
    plantarGene(n, g.id)
  }
  return n
}

const LOJA = SKINS.flatMap((x) => (x.preco ? [x.preco] : [])).sort((a, b) => a - b)

/** A que horas cada skin da loja fica ao alcance de quem compra sempre a mais barata que falta. */
export function guardaRoupa(gemas: [number, number][]): number[] {
  const horas: number[] = []
  let caixa = 0
  for (const [t, n] of gemas) {
    caixa += n
    while (horas.length < LOJA.length && caixa >= LOJA[horas.length]) {
      caixa -= LOJA[horas.length]
      horas.push(t)
    }
  }
  return horas
}

/** Segundos de renda que cada melhoria deve custar quando a região dela cai. */
const SEGUNDOS: Record<string, number> = {
  super_1: 45, turno_1: 60, pesticida_1: 80, turno_2: 90, turno_3: 120, turno_4: 200, super_2: 60, olho_clinico: 90, golpe_baixo: 50, click_4: 60, grito_de_guerra: 80, sin_kombi: 150,
  super_3: 70, pesticida_2: 120, casca_grossa: 90, super_4: 90, adubo_de_ouro: 120, super_5: 100, pesticida_3: 160, acrescimos: 110, sin_remoto: 260,
  sorte_de_feirante: 160, golpe_mais_baixo: 120, sin_tv: 300, super_6: 130, pesticida_4: 200, sin_andar: 340, super_7: 160, fogos: 160, sin_nota: 380,
  sin_espaco: 420, super_8: 220, decreto_final: 700,
}
/** Quanto custa a primeira unidade de cada construção (em segundos de renda) e quanto da renda ela soma. */
const ESPERA = [0, 0, 60, 90, 120, 150, 170, 190, 210, 230, 240, 250]
const PARTE = [0, 0, 0.2, 0.2, 0.2, 0.2, 0.19, 0.18, 0.17, 0.16, 0.15, 0.15]

export function mudarConstrucao(i: number, custo: number, producao: number): void {
  const c = CONSTRUCOES[i]
  c.custo = bonito(custo)
  c.producao = bonito(producao)
  NIVEIS.forEach(({ unidades }, k) => { MELHORIA.get(`${c.id}_${k + 1}`)!.custo = precoDoNivel(c.custo, unidades) })
}

/** Em que altura da região cai cada um. O primeiro capanga vem logo depois da festa do chefe, que é quando a vontade de brigar está no máximo, e o muro fica pro chefe seguinte. */
const FRACOES = [0.08, 0.36, 0.68, 1]
/** Já está na hora de esta briga acontecer? */
const naHora = (alvos: number[]) => (e: Estado, regiao: number, etapa: number): boolean => {
  const ini = regiao ? alvos[regiao - 1] * 60 : 0
  return e.tempoCiclo >= ini + (alvos[regiao] * 60 - ini) * FRACOES[etapa]
}
/** A maior vida que ela derruba agora. O Decreto Final existe pra derrubar o último chefe: a vida dele conta que a pessoa assinou. */
function maiorVida(e: Estado, regiao: number, etapa: number): number {
  const decreto = regiao === REGIOES.length - 1 && etapa === 3 && !e.melhorias.includes('decreto_final') ? ['decreto_final'] : []
  return vidaPossivel(regiao, etapa, armas({ ...e, melhorias: [...e.melhorias, ...decreto] }))
}

/** Quanto da maior vida possível cada um leva: a escaramuça perdoa um pouco, o chefe não perdoa nada. */
const FOLGA = { escaramuca: 0.92, chefe: 1 }
/** Cada escaramuça aguenta no mínimo isto a mais que a anterior, mesmo onde a fazenda mal cresce entre uma e outra. */
const DEGRAU = 1.2

/** Joga a campanha com hora marcada e acerta custos, produções e a vida de cada inimigo. Sem a `economia`, os preços ficam como estão. */
export function calibrar(folga = FOLGA, economia = true): void {
  // 1. economia: o que cada região libera custa um tanto de segundos da renda daquele momento
  const chegou = naHora(ALVOS_MIN)
  if (economia) simularCampanha({
    semente: 7,
    arbitro: chegou,
    aoCair(e, renda) {
      const i = e.regioes + 1
      if (i < QTD_DE_SEMPRE) mudarConstrucao(i, renda * ESPERA[i], renda * PARTE[i])
      for (const m of MELHORIAS) if (m.exige.regioes === e.regioes && SEGUNDOS[m.id]) m.custo = bonito(renda * SEGUNDOS[m.id])
    },
  })
  // 2. vidas: a menor entre várias partidas, pra ninguém depender de sorte
  const hp = REGIOES.map(() => [Infinity, Infinity, Infinity, Infinity])
  for (const semente of [7, 21, 99, 1234]) {
    simularCampanha({
      semente,
      arbitro(e, regiao, etapa) {
        if (!chegou(e, regiao, etapa)) return false
        hp[regiao][etapa] = Math.min(hp[regiao][etapa], maiorVida(e, regiao, etapa) / (1 - cerco(e)))
        return true
      },
    })
  }
  hp.forEach((l, i) => l.forEach((v, k) => {
    const g = REGIOES[i]
    g.hp[k] = bonito(k === 3 ? v * folga.chefe : Math.max(v * folga.escaramuca, k ? g.hp[k - 1] * DEGRAU : 0))
  }))
  // o primeiro bairro ensina a brigar: o Garfo tem que dar certo de primeira, e as outras duas perdoam quem clica devagar
  REGIOES[0].hp.splice(0, 3, 280, 800, 1050)
  calibrarVoltas(folga)
}

/** 3. os ciclos seguintes, também com hora marcada: cada região endurece o tanto que a horta de quem plantou os genes cresceu a mais até ali. */
export function calibrarVoltas(folga = FOLGA): void {
  let partidas = [7, 21, 99].map((semente) => simularCampanha({ semente }).estado)
  CICLOS_MIN.forEach((minutos, i) => {
    const chegou = naHora(ALVOS_DA_VOLTA.map((m) => (m * minutos) / CICLOS_MIN[0]))
    const jogar = (arbitro?: Opcoes['arbitro']): Estado[] => partidas.map((e, n) => simularCampanha({ semente: 10 * i + n, estado: replantarPlantando(e), arbitro }).estado)
    DUREZA[i + 1] = REGIOES.map(() => 1)
    const linha = REGIOES.map(() => Infinity)
    jogar((e, regiao, etapa) => {
      if (!chegou(e, regiao, etapa)) return false
      linha[regiao] = Math.min(linha[regiao], (maiorVida(e, regiao, etapa) * (etapa < 3 ? folga.escaramuca : folga.chefe)) / vidaInimigo(e, regiao, etapa))
      return true
    })
    DUREZA[i + 1] = linha.map((v) => Number(v.toPrecision(2)))
    partidas = jogar()
  })
}
