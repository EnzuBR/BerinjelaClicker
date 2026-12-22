// Tudo que é salvo. Só dado puro: nada de função, classe ou referência circular.
import { QTD_CONSTRUCOES } from '../dados/construcoes'

export type TipoBonus = 'safra' | 'dedo' | 'xepa'

export interface Bonus {
  tipo: TipoBonus
  resta: number
  total: number
}

export interface Contadores {
  /** cliques na vida toda */
  cliques: number
  criticos: number
  douradas: number
  douradasPerdidas: number
  batalhas: number
  vitorias: number
  derrotas: number
  toins: number
  tomates: number
  avioes: number
  contaPendurada: number
  finais: number
  pazes: number
  raposa: number
  compartilhou: number
  melhorProducao: number
  tempo: number
}

export interface Opcoes {
  musica: number
  efeitos: number
  numeros: boolean
  tremer: boolean
}

export interface Estado {
  versao: 1
  berinjelas: number
  /** produzidas neste ciclo */
  colhidas: number
  /** produzidas na vida toda */
  colhidasSempre: number
  cliquesCiclo: number
  gemas: number
  construcoes: number[]
  melhorias: string[]
  /** quantas regiões já caíram neste ciclo (0..12) */
  regioes: number
  /** próxima etapa dentro da região: 0..2 escaramuça, 3 chefe */
  etapa: number
  ciclo: number
  sementes: number
  sementesTotais: number
  genes: string[]
  missao: number
  /** valor do contador quando a missão infinita começou */
  missaoBase: number
  conquistas: string[]
  /** quantas delas a pessoa já viu na estante */
  trofeusVistos: number
  skins: string[]
  skin: string
  bonus: Bonus[]
  /** segundos até a próxima berinjela dourada */
  proximaDourada: number
  contadores: Contadores
  /** cenas, tutoriais e avisos que já apareceram */
  vistos: string[]
  /** grafias do título já vistas */
  grafias: string[]
  /** melhorias de clique do ciclo passado (o gene Memória de Planta devolve) */
  lembranca: string[]
  /** segundos jogados neste ciclo */
  tempoCiclo: number
  /** segundos jogados quando cada região caiu, no melhor ciclo */
  recordes: (number | null)[]
  salvoEm: number
  opcoes: Opcoes
}

export const OPCOES_PADRAO: Opcoes = { musica: 0.5, efeitos: 0.7, numeros: true, tremer: true }

export function novosContadores(): Contadores {
  return {
    cliques: 0, criticos: 0, douradas: 0, douradasPerdidas: 0, batalhas: 0, vitorias: 0, derrotas: 0, toins: 0, tomates: 0, avioes: 0,
    contaPendurada: 0, finais: 0, pazes: 0, raposa: 0, compartilhou: 0, melhorProducao: 0, tempo: 0,
  }
}

export function novoEstado(agora = 0): Estado {
  return {
    versao: 1,
    berinjelas: 0, colhidas: 0, colhidasSempre: 0, cliquesCiclo: 0, gemas: 0,
    construcoes: Array.from({ length: QTD_CONSTRUCOES }, () => 0),
    melhorias: [],
    regioes: 0, etapa: 0, ciclo: 1,
    sementes: 0, sementesTotais: 0, genes: [],
    missao: 0, missaoBase: 0,
    conquistas: [], trofeusVistos: 0,
    skins: ['beri'], skin: 'beri',
    bonus: [], proximaDourada: 75,
    contadores: novosContadores(),
    vistos: [], grafias: [], lembranca: [],
    tempoCiclo: 0,
    recordes: Array.from({ length: 12 }, () => null),
    salvoEm: agora,
    opcoes: { ...OPCOES_PADRAO },
  }
}

/** A estante de troféus só entra na conversa depois do primeiro chefe. */
export const estanteAberta = (e: Estado): boolean => e.regioes > 0 || e.ciclo > 1

export const viu = (e: Estado, chave: string): boolean => e.vistos.includes(chave)
export function marcarVisto(e: Estado, chave: string): boolean {
  if (viu(e, chave)) return false
  e.vistos.push(chave)
  return true
}
