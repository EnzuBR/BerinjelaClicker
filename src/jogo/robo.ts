// Um jogador de mentira, usado pelo simulador e pelos testes de ritmo. Não entra no pacote do site.
import { CONQUISTAS } from '../dados/conquistas'
import { CONSTRUCOES, CRESCIMENTO, NIVEIS_EM } from '../dados/construcoes'
import { MELHORIA, MELHORIAS } from '../dados/melhorias'
import { basePraMissao, missaoAtual, MISSOES } from '../dados/missoes'
import { REGIOES, TEMPO_ESCARAMUCA } from '../dados/regioes'
import { SKINS } from '../dados/skins'
import { recompensaBatalha, vidaInimigo } from './campanha'
import * as eco from './economia'
import { DOURADA_VEM, novoEstado, type Estado } from './estado'
import { bonito, entre, sorteador } from './numeros'
import { armas, COMUM, robozada, type Armas, type Perfil } from './palpite'

/** Quando cada região deveria cair, em minutos de jogo. */
export const ALVOS_MIN = [9, 21, 37, 58, 88, 124, 165, 211, 262, 318, 379, 424]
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

/** O que ele leva pra briga. A dourada só ajuda enquanto dura, e ela costuma acabar no meio. */
function armasNaBriga(e: Estado, tempo: number): Armas {
  const cheias = armas(e)
  if (!e.bonus.length) return cheias
  const puras = armas({ ...e, bonus: [] })
  const parte = (tipo: string): number => Math.min(1, (e.bonus.find((b) => b.tipo === tipo)?.resta ?? 0) / tempo)
  return { ...cheias, ataque: puras.ataque + (cheias.ataque - puras.ataque) * parte('safra'), clique: puras.clique + (cheias.clique - puras.clique) * parte('dedo') }
}

export interface Marco {
  tempo: number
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
  derrotas: number
}

interface Opcoes {
  semente?: number
  /** como ele briga */
  perfil?: Perfil
  /** cliques por segundo cuidando da horta */
  naHorta?: number
  estado?: Estado
  /** segundos máximos */
  limite?: number
  /** decide sozinho se a batalha é vencida (usado pra calibrar) */
  arbitro?: (e: Estado, regiao: number, etapa: number) => boolean
  /** chamado assim que uma região cai */
  aoCair?: (e: Estado, renda: number) => void
  /** chamado a cada acontecimento, pra imprimir a linha do tempo */
  contar?: (t: number, texto: string) => void
}

/** Renda média por segundo: fazenda mais os cliques de quem joga metade do tempo. */
function rendaMedia(e: Estado, t: number, cps: number, f = eco.forca(e)): number {
  const b = eco.producaoBase(e, f)
  const clique = f.clique * eco.heranca(e) + b * f.cliquePct
  return b + clique * f.cliqueTotal * cps * (t < 1800 ? 1 : 0.5)
}

/** Uma campanha inteira, comprando pelo retorno mais rápido. */
export function simularCampanha({ semente = 1, perfil = COMUM, naHorta = NA_HORTA, estado, limite = 20 * 3600, arbitro, aoCair, contar }: Opcoes = {}): Resultado {
  const e = estado ?? novoEstado()
  const r = sorteador(semente)
  const marcos: Marco[] = []
  let compras = 0
  let ultimaCompra = 0
  let maior1h = 0
  let maiorDepois = 0
  const gemas: [number, number][] = []
  let derrotas = 0
  let proximaTentativa = 0
  let apanhou = false
  let t = 0
  const dt = 0.5
  let alvoCompra: { tipo: 'c' | 'm'; i: number } | null = null
  const vistas = new Set(e.conquistas)

  const ativo = (): boolean => t < 1800 || Math.floor(t / 240) % 2 === 0

  const escolher = (): void => {
    const agora = rendaMedia(e, t, naHorta)
    let melhor = Infinity
    alvoCompra = null
    // gente não junta dinheiro por dez minutos: acima da paciência, só se não houver mais nada
    const paciencia = t < 900 ? 45 : 120
    const avaliar = (custo: number, ganho: number, alvo: { tipo: 'c' | 'm'; i: number }): void => {
      if (ganho <= 0) return
      const espera = Math.max(0, custo - e.berinjelas) / Math.max(agora, 0.5)
      const nota = espera > paciencia ? 1e9 + espera : espera + custo / ganho
      if (nota < melhor) { melhor = nota; alvoCompra = alvo }
    }
    for (let i = 0; i < CONSTRUCOES.length; i++) {
      if (!eco.construcaoLiberada(e, i)) continue
      e.construcoes[i]++
      const ganho = rendaMedia(e, t, naHorta) - agora
      e.construcoes[i]--
      avaliar(eco.custoConstrucao(e, i), ganho, { tipo: 'c', i })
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

  while (t < limite && e.regioes < 12) {
    t += dt
    e.tempoCiclo += dt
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
    if (e.genes.includes('rizoma')) eco.colher(e, eco.valorClique(e, f) * 3 * dt)
    // dourada: quem está olhando pega quase todas
    e.proximaDourada -= dt * f.douradaFrequencia
    if (e.proximaDourada <= 0) {
      e.proximaDourada = entre(DOURADA_VEM.de, DOURADA_VEM.ate, r)
      if (ativo() && r() < 0.75) {
        e.contadores.douradas++
        const s = r()
        if (s < 0.38) e.bonus.push({ tipo: 'safra', resta: 30 * f.douradaDuracao, total: 30 })
        else if (s < 0.58) e.bonus.push({ tipo: 'dedo', resta: 10 * f.douradaDuracao, total: 10 })
        else if (s < 0.9) eco.colher(e, Math.min(e.berinjelas * 0.15, eco.producaoBase(e, f) * 600) + 13)
      }
    }
    // missões e conquistas
    for (let g = 0; g < 3; g++) {
      const m = missaoAtual(e)
      const texto = MISSOES[e.missao]?.texto ?? ''
      const feita = m.feito >= m.alvo || /skin|placa/.test(texto)
      if (!feita) break
      e.missao++
      e.missaoBase = basePraMissao(e)
      gemas.push([t, m.premio])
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
      const gasto = e.etapa >= 3 ? 35 : 18
      const a = armasNaBriga(e, gasto)
      const pode = arbitro
        ? arbitro(e, e.regioes, e.etapa)
        : robozada(e.regioes, e.etapa, vidaInimigo(e, e.regioes, e.etapa), a, r, perfil) !== null
      proximaTentativa = t + (pode ? 5 : 45) // perdeu, vai comprar mais um pouco antes de voltar
      apanhou = !pode && !arbitro
      if (apanhou) derrotas++
      if (!arbitro) contar?.(t, `${pode ? 'VENCEU' : 'perdeu'} região ${e.regioes + 1} etapa ${e.etapa + 1}`)
      if (pode) {
        t += gasto
        e.tempoCiclo += gasto
        for (const b of e.bonus) b.resta -= gasto
        ultimaCompra += gasto // lutar não é ficar sem ter o que fazer
        eco.colher(e, eco.producaoBase(e) * gasto)
        const p = recompensaBatalha(e, e.regioes, e.etapa)
        eco.colher(e, p.berinjelas)
        gemas.push([t, p.gemas])
        e.contadores.vitorias++
        if (e.etapa >= 3) {
          marcos.push({ tempo: t, producao: eco.producaoBase(e), clique: a.clique, construcoes: [...e.construcoes] })
          e.regioes++
          e.etapa = 0
          aoCair?.(e, rendaMedia(e, t, naHorta))
        } else e.etapa = e.genes.includes('pular_novela') ? 3 : e.etapa + 1
      }
    }
  }
  return { estado: e, regioes: marcos, compras, maiorEspera1h: maior1h, maiorEsperaDepois: maiorDepois, gemas, derrotas }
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
  super_1: 45, pesticida_1: 80, super_2: 60, olho_clinico: 90, golpe_baixo: 50, click_4: 60, grito_de_guerra: 80, sin_kombi: 150,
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
  NIVEIS_EM.forEach((n, k) => { MELHORIA.get(`${c.id}_${k + 1}`)!.custo = bonito(c.custo * 8 * CRESCIMENTO ** n) })
}

const FRACOES = [0.24, 0.5, 0.76, 1]
const naHora = (e: Estado, regiao: number, etapa: number): boolean => {
  const ini = regiao ? ALVOS_MIN[regiao - 1] * 60 : 0
  return e.tempoCiclo >= ini + (ALVOS_MIN[regiao] * 60 - ini) * FRACOES[etapa]
}

/** Quanto da maior vida possível cada um leva: a escaramuça perdoa um pouco, o chefe não perdoa nada. */
const FOLGA = { escaramuca: 0.92, chefe: 1 }
/** Cada escaramuça aguenta no mínimo isto a mais que a anterior, mesmo onde a fazenda mal cresce entre uma e outra. */
const DEGRAU = 1.2

/** Joga a campanha com hora marcada e acerta custos, produções e a vida de cada inimigo. */
export function calibrar(folga = FOLGA): void {
  // 1. economia: o que cada região libera custa um tanto de segundos da renda daquele momento
  simularCampanha({
    semente: 7,
    arbitro: naHora,
    aoCair(e, renda) {
      const i = e.regioes + 1
      if (i < CONSTRUCOES.length) mudarConstrucao(i, renda * ESPERA[i], renda * PARTE[i])
      for (const m of MELHORIAS) if (m.exige.regioes === e.regioes && SEGUNDOS[m.id]) m.custo = bonito(renda * SEGUNDOS[m.id])
    },
  })
  // 2. vidas: a menor entre várias partidas, pra ninguém depender de sorte
  const hp = REGIOES.map(() => [Infinity, Infinity, Infinity, Infinity])
  for (const semente of [7, 21, 99, 1234]) {
    simularCampanha({
      semente,
      arbitro(e, regiao, etapa) {
        if (!naHora(e, regiao, etapa)) return false
        // o Decreto Final existe pra derrubar o último chefe: a vida dele conta que a pessoa assinou
        const decreto = regiao === 11 && etapa === 3 && !e.melhorias.includes('decreto_final') ? ['decreto_final'] : []
        const forma = { ...e, bonus: [], melhorias: [...e.melhorias, ...decreto] }
        hp[regiao][etapa] = Math.min(hp[regiao][etapa], vidaPossivel(regiao, etapa, armas(forma)))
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
}
