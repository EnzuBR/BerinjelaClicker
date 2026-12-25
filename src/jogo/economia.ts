// A conta da fazenda. Funções puras sobre o Estado: o jogo, os testes e o simulador usam as mesmas.
import { CONSTRUCOES, CRESCIMENTO, quantas, regiaoPraLiberar } from '../dados/construcoes'
import { BONUS_POR_SEMENTE } from '../dados/genetica'
import { MELHORIA, MELHORIAS, type Melhoria } from '../dados/melhorias'
import type { Estado, TipoBonus } from './estado'
import { escolher, type Sorteio } from './numeros'

export const SAFRA_VEZES = 7
export const DEDO_VEZES = 20
export const XEPA_DESCONTO = 0.75
export const POR_CONQUISTA = 0.01
/** o que uma Composteira soma na horta inteira, sem melhoria nenhuma */
const POR_COMPOSTEIRA = 0.05

const tem = (lista: string[], id: string): boolean => lista.includes(id)
export const temGene = (e: Estado, id: string): boolean => tem(e.genes, id)
/** O que a dourada deu só vale na horta. Na briga ele para, e continua de onde estava quando a pessoa volta. */
export const temBonus = (e: Estado, tipo: TipoBonus): boolean => !e.briga && e.bonus.some((b) => b.tipo === tipo)

/** Efeitos somados de tudo que foi comprado. */
export interface Forca {
  construcao: number[]
  sinergia: { ganha: number; por: number; soma: number }[]
  tudo: number
  clique: number
  cliquePct: number
  /** multiplica o clique inteiro, com a parte da produção junto */
  cliqueTotal: number
  ataque: number
  tempoLuta: number
  critico: number
  cascaGrossa: boolean
  douradaFrequencia: number
  douradaDuracao: number
  /** o que cada Composteira soma na horta inteira */
  adubo: number
  /** quantas construções cada Espantalho arruma por minuto */
  presentes: number
  propolis: number
  abelhas: boolean
  luva: boolean
}

/** Quantas tampinhas de revanche a pessoa já juntou. */
export const tampinhas = (e: Estado): number => e.bravas.filter((t) => t !== null).length

export function forca(e: Estado): Forca {
  const f: Forca = {
    construcao: CONSTRUCOES.map(() => 1), sinergia: [], tudo: 1, clique: 1, cliquePct: 0, cliqueTotal: 1, ataque: 1, tempoLuta: 0, critico: 0,
    cascaGrossa: false, douradaFrequencia: 1, douradaDuracao: 1, adubo: POR_COMPOSTEIRA, presentes: 1, propolis: 1, abelhas: false, luva: false,
  }
  for (const id of e.melhorias) {
    const ef = MELHORIA.get(id)?.efeito
    if (!ef) continue
    switch (ef.tipo) {
      case 'construcao':
        f.construcao[ef.qual] *= ef.vezes
        f.tudo *= ef.horta
        break
      case 'sinergia': f.sinergia.push(ef); break
      case 'tudo': f.tudo *= ef.vezes; break
      case 'clique': f.clique *= ef.vezes; break
      case 'cliquePct': f.cliquePct += ef.soma; break
      case 'ataque': f.ataque *= ef.vezes; break
      case 'tempoLuta': f.tempoLuta += ef.soma; break
      case 'critico': f.critico += ef.soma; break
      case 'cascaGrossa': f.cascaGrossa = true; break
      case 'douradaFrequencia': f.douradaFrequencia *= ef.vezes; break
      case 'douradaDuracao': f.douradaDuracao *= ef.vezes; break
      case 'adubo': f.adubo *= ef.vezes; break
      case 'presentes': f.presentes *= ef.vezes; break
      case 'propolis': f.propolis *= ef.vezes; break
      case 'abelhas': f.abelhas = true; break
      case 'luva': f.luva = true; break
      case 'ima': f.tudo *= 1 + ef.soma * tampinhas(e); break
    }
  }
  f.tudo *= 1 + f.adubo * quantas(e, 'composteira')
  if (temGene(e, 'raiz_forte')) f.cliqueTotal *= 2
  if (temGene(e, 'casca_dura')) f.ataque *= 1.5
  if (temGene(e, 'polinizacao')) f.douradaFrequencia *= 2
  f.tudo *= dosGenes(e)
  return f
}

/** O que as sementes somam na horta inteira, e o que os genes de produção multiplicam em cima. */
export const dasSementes = (e: Estado): number => 1 + BONUS_POR_SEMENTE * (temGene(e, 'dna') ? 2 : 1) * e.sementesTotais
export const dosGenes = (e: Estado): number => (temGene(e, 'transgenica') ? 2 : 1) * (temGene(e, 'terra_roxa') ? 3 : 1)

/** Multiplicador que vem de sementes e conquistas (vale pra produção e pro clique). */
export const heranca = (e: Estado): number => dasSementes(e) * (1 + POR_CONQUISTA * e.conquistas.length)

/** Produção por segundo de cada construção, sem os bônus de tempo limitado. */
export function producaoPorConstrucao(e: Estado, f = forca(e)): number[] {
  const geral = f.tudo * heranca(e)
  const sin = CONSTRUCOES.map(() => 1)
  for (const s of f.sinergia) sin[s.ganha] += s.soma * e.construcoes[s.por]
  return CONSTRUCOES.map((c, i) => c.producao * e.construcoes[i] * f.construcao[i] * sin[i] * geral)
}

export const producaoBase = (e: Estado, f = forca(e)): number => producaoPorConstrucao(e, f).reduce((a, b) => a + b, 0)

/** Produção por segundo valendo agora, com Safra de Ouro e tudo. */
export const producao = (e: Estado, f = forca(e)): number => producaoBase(e, f) * (temBonus(e, 'safra') ? SAFRA_VEZES : 1)

/** Quanto rende um clique (sem crítico). */
export function valorClique(e: Estado, f = forca(e)): number {
  const base = f.clique * heranca(e) + producao(e, f) * f.cliquePct
  return base * f.cliqueTotal * (temBonus(e, 'dedo') ? DEDO_VEZES : 1)
}

export const CRITICO_VEZES = 7

/** Cliques por segundo que ninguém deu: o galho do Rizoma e as Mãozinhas. Só valem na horta. */
export const CLIQUES_DO_GALHO = 3
export const cliquesSozinhos = (e: Estado): number => (temGene(e, 'rizoma') ? CLIQUES_DO_GALHO : 0) + quantas(e, 'maozinha')

// Na batalha a força vem só do que a pessoa comprou: chefe não pode depender de sorte.
export const FATOR_ATAQUE = 0.2

/** Dano por segundo da fazenda. */
export const danoFazenda = (e: Estado, f = forca(e)): number => producaoBase(e, f) * FATOR_ATAQUE * f.ataque

/** Dano de um clique comum. */
export const danoClique = (e: Estado, f = forca(e)): number => (f.clique * heranca(e) + producaoBase(e, f) * f.cliquePct) * f.cliqueTotal

export function desconto(e: Estado): number {
  return (temBonus(e, 'xepa') ? XEPA_DESCONTO : 1) * (temGene(e, 'enxerto') ? 0.9 : 1)
}

/** Por quanto o preço da construção `i` multiplica a cada uma, e o preço da próxima. O que o Espantalho deu não encarece nada. */
const cresce = (i: number): number => CONSTRUCOES[i].volta?.cresce ?? CRESCIMENTO
const precoDeUma = (e: Estado, i: number): number => CONSTRUCOES[i].custo * cresce(i) ** (e.construcoes[i] - e.deGraca[i]) * desconto(e)

/** Custo de comprar `qtd` unidades da construção `i`. */
export function custoConstrucao(e: Estado, i: number, qtd = 1): number {
  const k = cresce(i)
  return Math.ceil((precoDeUma(e, i) * (k ** qtd - 1)) / (k - 1))
}

/** Quantas da construção `i` ainda cabem na horta. */
export const cabem = (e: Estado, i: number): number => (CONSTRUCOES[i].volta?.maximo ?? Infinity) - e.construcoes[i]

/** Quantas dá pra comprar com o dinheiro de agora. */
export function maximoCompravel(e: Estado, i: number): number {
  const k = cresce(i)
  const um = precoDeUma(e, i)
  if (e.berinjelas < um) return 0
  let n = Math.floor(Math.log((e.berinjelas * (k - 1)) / um + 1) / Math.log(k))
  while (n > 0 && custoConstrucao(e, i, n) > e.berinjelas) n--
  while (custoConstrucao(e, i, n + 1) <= e.berinjelas) n++
  return Math.min(n, cabem(e, i))
}

/** Quantas um toque leva. As da segunda horta encarecem tanto que dez de uma vez não existe: vai uma, ou tudo que der. */
export const lote = (e: Estado, i: number, qtd: number): number =>
  (qtd === Infinity ? maximoCompravel(e, i) : CONSTRUCOES[i].volta ? Math.min(1, cabem(e, i)) : qtd)

export const custoMelhoria = (e: Estado, m: Melhoria): number => Math.ceil(m.custo * (temBonus(e, 'xepa') ? XEPA_DESCONTO : 1))

export const construcaoLiberada = (e: Estado, i: number): boolean => e.regioes >= regiaoPraLiberar(i) && (e.ciclo > 1 || !CONSTRUCOES[i].volta)

export function melhoriaVisivel(e: Estado, m: Melhoria): boolean {
  if (tem(e.melhorias, m.id)) return false
  const x = m.exige
  if (x.ciclo !== undefined && e.ciclo < x.ciclo) return false
  if (x.regioes !== undefined && e.regioes < x.regioes) return false
  if (x.construcao && e.construcoes[x.construcao[0]] < x.construcao[1]) return false
  if (x.cliques !== undefined && e.cliquesCiclo < x.cliques) return false
  if (x.melhoria && !tem(e.melhorias, x.melhoria)) return false
  // com o gene ela já faz o turno inteiro: não tem lanche que melhore
  if (m.efeito.tipo === 'vigia' && m.id !== 'raposa' && temGene(e, 'noturna')) return false
  // a primeira só aparece quando a pessoa já entendeu que clicar rende, e nunca depois de a missão pedir
  return m.id !== 'click_1' || e.colhidas >= 25 || e.construcoes[0] > 0
}

export const melhoriasVisiveis = (e: Estado): Melhoria[] => MELHORIAS.filter((m) => melhoriaVisivel(e, m)).sort((a, b) => a.custo - b.custo)

export function colher(e: Estado, qtd: number): void {
  e.berinjelas += qtd
  e.colhidas += qtd
  e.colhidasSempre += qtd
}

export function comprarConstrucao(e: Estado, i: number, qtd = 1): boolean {
  if (qtd < 1 || qtd > cabem(e, i) || !construcaoLiberada(e, i)) return false
  const custo = custoConstrucao(e, i, qtd)
  if (e.berinjelas < custo) return false
  e.berinjelas -= custo
  e.construcoes[i] += qtd
  return true
}

/** O Espantalho arruma uma qualquer, das que já chegaram. Devolve qual. */
export function darDeGraca(e: Estado, r: Sorteio): number {
  const i = escolher(CONSTRUCOES.flatMap((c, k) => (c.volta || !construcaoLiberada(e, k) ? [] : [k])), r)
  e.construcoes[i]++
  e.deGraca[i]++
  return i
}

export function comprarMelhoria(e: Estado, id: string): boolean {
  const m = MELHORIA.get(id)
  if (!m || !melhoriaVisivel(e, m)) return false
  const custo = custoMelhoria(e, m)
  if (e.berinjelas < custo) return false
  e.berinjelas -= custo
  e.melhorias.push(id)
  e.pagos[id] = custo
  return true
}

/** A raposa dorme com o jogo aberto e vigia com ele fechado. Sem ela, a fazenda para quando a pessoa sai. */
export const temRaposa = (e: Estado): boolean => tem(e.melhorias, 'raposa')

/** Quantas horas ela aguenta, e o que acontece quando elas acabam. */
export function turnoDaRaposa(e: Estado): { horas: number; ate: string } {
  let maior = { horas: 0, ate: '' }
  if (temRaposa(e) && temGene(e, 'noturna')) return { horas: 8, ate: 'a lua ir embora' }
  for (const id of e.melhorias) {
    const ef = MELHORIA.get(id)?.efeito
    if (ef?.tipo === 'vigia' && ef.horas > maior.horas) maior = ef
  }
  return maior
}

/** Que parte do que ela colhe é da pessoa: um agrado pra quem volta, e não um jeito de pular região. */
export const parteDaPessoa = (e: Estado): number => (temGene(e, 'noturna') ? 0.5 : 0.25)

/** O que a pessoa leva do que a horta rendeu com o jogo fechado. */
export function ganhoAusente(e: Estado, segundos: number): { segundos: number; ganho: number } {
  const s = Math.max(0, Math.min(segundos, turnoDaRaposa(e).horas * 3600))
  return { segundos: s, ganho: producaoBase(e) * s * parteDaPessoa(e) }
}
