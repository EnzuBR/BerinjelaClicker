// A conquista: vida dos inimigos, prêmios, avanço de região e replantio.
import { DUREZA, QTD_REGIOES, REGIOES } from '../dados/regioes'
import { SKIN_DA_REGIAO, SKIN_DAS_TAMPINHAS, SKINS_DO_CICLO } from '../dados/skins'
import { dasSementes, dosGenes, producaoBase, tampinhas, temGene, temRaposa } from './economia'
import { marcarVisto, novoEstado, viu, type Estado } from './estado'
import type { Jeito } from './luta'
import { bonito } from './numeros'

/**
 * O que veio de outro ciclo entra na conta: quem volta com mais sementes e com gene de produção volta mais forte, e assim nenhum ciclo vira passeio nem parede,
 * em qualquer ordem que a pessoa gaste as sementes. No bairro isso pesa menos, que a volta por lá tem que ser rápida.
 * O resto é o quanto a horta da volta cresce a mais, região por região (`DUREZA`).
 */
function dureza(e: Estado, regiao: number): number {
  const antigos = { ...e, genes: e.genes.filter((id) => !viu(e, plantadoEm(id, regiao))) }
  return (dasSementes(antigos) * dosGenes(antigos)) ** Math.min(1, 0.35 + 0.09 * regiao) * DUREZA[Math.min(e.ciclo, DUREZA.length) - 1][regiao]
}
/** Gene plantado no meio de uma região só pesa da próxima em diante: quem planta pra passar do chefe que está na porta tem que sentir a diferença. */
const plantadoEm = (gene: string, regiao: number): string => `ciclo:gene:${gene}:${regiao}`

/** Quem está cercado enfraquece: 1% da resistência por minuto de jogo, até sobrar 40%. Perto do fim da região a horta quase não cresce mais, e sem isto quem clica devagar ficava preso. */
export const cerco = (e: Estado): number => Math.min(0.6, e.cerco / 6000)

/** Quanta resistência tem o inimigo da vez. */
export const vidaInimigo = (e: Estado, regiao: number, etapa: number): number =>
  Math.ceil(bonito(REGIOES[regiao].hp[Math.min(3, etapa)] * dureza(e, regiao)) * (1 - cerco(e)))

/** Na segunda vez que a pessoa bate na porta, o chefe já sabe o que ela sabe. */
export const jeitoDoChefe = (e: Estado): Jeito => (e.ciclo > 1 ? 'torcido' : 'comum')

export interface Premio {
  berinjelas: number
  gemas: number
}

export function recompensaBatalha(e: Estado, regiao: number, etapa: number): Premio {
  const chefe = etapa >= 3
  const base = producaoBase(e)
  return {
    berinjelas: Math.ceil(Math.max(20 * (regiao + 1), base * (chefe ? 240 : 60))),
    gemas: chefe ? 1000 + regiao * 100 : 100 + regiao * 10,
  }
}

export interface Avanco {
  premio: Premio
  /** região que acabou de cair, se caiu */
  regiao: number | null
  skin: string | null
  /** quando este ciclo foi mais rápido até aqui, em quantos segundos tinha sido no melhor deles */
  antes: number | null
  fim: boolean
}

/** Registra uma vitória e devolve o que ela rendeu. */
export function vencerBatalha(e: Estado): Avanco {
  const regiao = e.regioes
  const chefe = e.etapa >= 3
  const premio = recompensaBatalha(e, regiao, e.etapa)
  e.berinjelas += premio.berinjelas
  e.colhidas += premio.berinjelas
  e.colhidasSempre += premio.berinjelas
  e.gemas += premio.gemas
  e.contadores.vitorias++
  e.apanhou = 0
  e.cerco = 0
  if (!chefe) {
    // Pular a Novela: uma escaramuça e já vem o chefe
    e.etapa = temGene(e, 'pular_novela') ? 3 : e.etapa + 1
    return { premio, regiao: null, skin: null, antes: null, fim: false }
  }
  e.regioes++
  e.etapa = 0
  const marca = e.recordes[regiao]
  const recorde = marca === null || e.tempoCiclo < marca
  if (recorde) e.recordes[regiao] = Math.round(e.tempoCiclo)
  const skin = SKIN_DA_REGIAO[regiao] ?? null
  const ganhou = skin && !e.skins.includes(skin) ? skin : null
  if (ganhou) e.skins.push(ganhou)
  return { premio, regiao, skin: ganhou, antes: recorde ? marca : null, fim: e.regioes >= QTD_REGIOES }
}

/** Anota em quantos segundos o chefe caiu e acerta as contas com quem mandou o link. Desafio perdido continua valendo pra próxima. */
export function cronometrar(e: Estado, regiao: number, durou: number): { tempo: number; desafio: number | null } {
  const tempo = Math.max(1, Math.round(durou))
  e.tempos[regiao] = Math.min(tempo, e.tempos[regiao] ?? Infinity)
  const deles = e.desafio?.regiao === regiao ? e.desafio.segundos : null
  if (deles !== null && tempo < deles) e.desafio = null
  return { tempo, desafio: deles }
}

// ---------------------------------------------------------------- revanche
/** Quantos chefes topam lutar de novo. A da última cozinha já disse o que tinha pra dizer. */
export const REVANCHES = QTD_REGIOES - 1
/** gemas pela primeira vitória em cada um. Depois dela o que vale é o tempo */
export const PREMIO_REVANCHE = 500
/** Abre quando o primeiro vem pedir. Quem já terminou uma vez não espera convite. */
export const revancheAberta = (e: Estado): boolean => e.ciclo > 1 || e.regioes >= QTD_REGIOES || viu(e, 'caso:revanche')
/** Quem já caiu neste ciclo, e por isso tem o que cobrar. */
export const caidos = (e: Estado): number[] => Array.from({ length: Math.min(e.regioes, REVANCHES) }, (_, regiao) => regiao)

/** A revanche não toma região nenhuma. `antes`: o recorde da pessoa contra ele, se já tinha um. */
export function vencerRevanche(e: Estado, regiao: number, tempo: number): { gemas: number; antes: number | null; skin: string | null } {
  const antes = e.bravas[regiao]
  const gemas = antes === null ? PREMIO_REVANCHE : 0
  e.gemas += gemas
  e.contadores.vitorias++
  e.bravas[regiao] = Math.min(tempo, antes ?? Infinity)
  const skin = tampinhas(e) >= REVANCHES && !e.skins.includes(SKIN_DAS_TAMPINHAS) ? SKIN_DAS_TAMPINHAS : null
  if (skin) e.skins.push(skin)
  return { gemas, antes, skin }
}

/** Quanto precisa ter colhido em cada ciclo pra receber o pacote básico de sementes, do 6º em diante sempre igual. A horta da volta colhe mil vezes mais: sem contar isso, o segundo replantio pagava o Banco Genético inteiro. */
const COLHEITA = [1.2e24, 2.64e29, 2.76e29, 2.76e29, 1.68e30, 3.12e30]
export const colheitaReferencia = (e: Pick<Estado, 'ciclo'>): number => COLHEITA[Math.min(e.ciclo, COLHEITA.length) - 1]

/** Doze no primeiro ciclo, e o pacote cresce duas por ciclo: quem segue replantando fecha o Banco Genético lá pelo sexto. */
export function sementesDoReplantio(e: Estado): number {
  if (e.regioes < QTD_REGIOES) return 0
  // o primeiro nunca paga menos que as doze: é o preço da Transgênica, e com onze ela ficava na vitrine por uma semente
  return Math.max(e.ciclo > 1 ? 6 : 12, Math.floor((10 + 2 * e.ciclo) * (e.colhidas / colheitaReferencia(e)) ** 0.22))
}

/** Começa o próximo ciclo. O que é de verdade seu (gemas, skins, reformas, conquistas, sementes) fica. */
export function replantar(e: Estado): Estado {
  const ganhas = sementesDoReplantio(e)
  const n = novoEstado(e.salvoEm)
  n.ciclo = e.ciclo + 1
  n.sementes = e.sementes + ganhas
  n.sementesTotais = e.sementesTotais + ganhas
  n.genes = [...e.genes]
  n.gemas = e.gemas
  n.missao = e.missao
  n.missaoBase = e.missaoBase
  n.conquistas = [...e.conquistas]
  n.trofeusVistos = e.trofeusVistos
  n.skins = [...e.skins]
  for (const s of SKINS_DO_CICLO[n.ciclo] ?? []) if (!n.skins.includes(s)) n.skins.push(s)
  n.skin = 'beri'
  n.reformas = [...e.reformas]
  n.tinta = { ...e.tinta }
  n.contadores = { ...e.contadores }
  n.vistos = e.vistos.filter((v) => !v.startsWith('ciclo:'))
  n.grafias = [...e.grafias]
  n.panetone = e.panetone
  n.recordes = [...e.recordes]
  n.tempos = [...e.tempos]
  n.bravas = [...e.bravas]
  n.desafio = e.desafio
  n.colhidasSempre = e.colhidasSempre
  n.ritmo = e.ritmo
  n.opcoes = { ...e.opcoes }
  n.lembranca = e.melhorias.filter((id) => /^(click|super)_/.test(id))
  if (temRaposa(e)) n.melhorias.push('raposa') // ela é da casa, não da safra
  aplicarGenesDeInicio(n)
  return n
}

export function plantarGene(e: Estado, id: string): void {
  e.genes.push(id)
  marcarVisto(e, plantadoEm(id, e.regioes))
  aplicarGenesDeInicio(e)
}

/** Genes que mexem no começo do ciclo. Chamado de novo a cada gene comprado: não acumula. */
export function aplicarGenesDeInicio(n: Estado): void {
  // o gene é sobre o turno da raposa: quem nunca a contratou ganha ela junto
  if (temGene(n, 'noturna') && !temRaposa(n)) n.melhorias.push('raposa')
  if (temGene(n, 'crioula')) {
    n.construcoes[0] = Math.max(n.construcoes[0], 10)
    n.construcoes[1] = Math.max(n.construcoes[1], 5)
  }
  if (temGene(n, 'memoria')) for (const id of n.lembranca) if (!n.melhorias.includes(id)) n.melhorias.push(id)
}
