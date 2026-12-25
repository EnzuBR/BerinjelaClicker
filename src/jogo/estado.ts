// Tudo que é salvo. Só dado puro: nada de função, classe ou referência circular.
import { QTD_CONSTRUCOES } from '../dados/construcoes'
import type { Tinta } from '../dados/reformas'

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
  /** bichos que não levaram nada, e pragas em que não escapou nenhum */
  bichos: number
  pragas: number
  /** o que comprou do Juca, e quantas vezes não era nada daquilo */
  negocios: number
  golpes: number
  /** cafezinhos pagos pro fiscal, e as vezes em que ele ficou sem */
  propinas: number
  recusas: number
  compartilhou: number
  /** douradas que a Colmeia guardou e a pessoa usou */
  mel: number
  melhorProducao: number
  tempo: number
}

/** O tempo de outra pessoa, que chegou pelo link (dados/desafio.ts) e espera alguém bater. */
export interface Desafio {
  regiao: number
  segundos: number
}

/** Como saiu a edição de uma região. `tempo`: em quantos segundos o chefe caiu, quando já se contava. */
export interface Capa {
  skin: string
  tempo: number | null
}

/** O que contar da última região tomada. Fica salvo até a pessoa ver tudo: quem fecha no meio continua de onde parou. */
export interface Historia {
  regiao: number
  skin: string | null
  berinjelas: number
  gemas: number
  /** foi recorde: em quantos segundos ela tinha caído no ciclo mais rápido até então */
  antes: number | null
  /** quantos segundos o chefe durou */
  tempo: number | null
  /** e em quantos quem mandou o link derrubou o mesmo chefe */
  desafio: number | null
  /** a última briga acabou sem golpe final */
  paz: boolean
  /** quantas cenas dela já passaram */
  vistas: number
}

export interface Opcoes {
  musica: number
  efeitos: number
  numeros: boolean
  tremer: boolean
  /** null: a pessoa não escolheu, e vale o que ela pede no aparelho */
  letraGrande: boolean | null
}

export interface Estado {
  versao: 1
  /** com que tabela de preços esta partida foi salva */
  tabela: number
  berinjelas: number
  /** produzidas neste ciclo */
  colhidas: number
  /** produzidas na vida toda */
  colhidasSempre: number
  cliquesCiclo: number
  gemas: number
  construcoes: number[]
  /** quantas delas o Espantalho arrumou */
  deGraca: number[]
  /** douradas que a Colmeia está guardando */
  mel: number
  melhorias: string[]
  /** quanto a pessoa pagou em cada melhoria. A que não está aqui veio de brinde */
  pagos: Record<string, number>
  /** quantas regiões já caíram neste ciclo (0..12) */
  regioes: number
  /** próxima etapa dentro da região: 0..2 escaramuça, 3 chefe */
  etapa: number
  /** quantas vezes já perdeu pra este inimigo */
  apanhou: number
  /** segundos jogados desde que este inimigo é o próximo */
  cerco: number
  /** a briga na tela: valendo região, já decidida e contando como foi, ou uma revanche, que ninguém cobra de quem largou no meio */
  briga: 'valendo' | 'decidida' | 'revanche' | null
  historia: Historia | null
  /** uma pra cada região tomada neste ciclo */
  capas: Capa[]
  ciclo: number
  sementes: number
  sementesTotais: number
  genes: string[]
  missao: number
  /** quanto o contador já marcava quando a missão da vez chegou */
  missaoBase: number
  /** o mesmo na fila que só existe na segunda horta (missoes.ts, `PROPOSITOS`) */
  proposito: number
  propositoBase: number
  conquistas: string[]
  /** quantas delas a pessoa já viu na estante */
  trofeusVistos: number
  skins: string[]
  skin: string
  /** o que o pintor já fez, e o que está em uso na horta */
  reformas: string[]
  tinta: Tinta
  bonus: Bonus[]
  /** segundos até a próxima berinjela dourada */
  proximaDourada: number
  /** segundos até alguém aparecer na horta */
  proximoCaso: number
  contadores: Contadores
  /** cenas, tutoriais e avisos que já apareceram */
  vistos: string[]
  /** grafias do título já vistas */
  grafias: string[]
  /** melhorias de clique do ciclo passado (o gene Memória de Planta devolve) */
  lembranca: string[]
  /** o panetone do dia: de que dia ele é (datas.ts) e quantas fatias já foram */
  panetone: { dia: number; fatias: number } | null
  /** segundos jogados neste ciclo */
  tempoCiclo: number
  /** segundos jogados quando cada região caiu, no melhor ciclo */
  recordes: (number | null)[]
  /** segundos de briga até cada chefe cair, na vez mais rápida */
  tempos: (number | null)[]
  /** o mesmo na revanche. Quem tem tempo aqui já entregou a tampinha */
  bravas: (number | null)[]
  desafio: Desafio | null
  salvoEm: number
  /** cliques por segundo no meio da briga, medidos nas escaramuças: é com eles que o veredito é feito */
  ritmo: number
  opcoes: Opcoes
}

/** Sobe quando os preços mudam tanto que a colheita de antes não se compara com a de agora (salvar.ts, `pediaAntes`). */
export const TABELA = 3
/** De quem ainda não brigou. */
export const RITMO = 6
/** Segundos até a dourada: a primeira da partida, e depois o intervalo entre uma e outra. */
export const DOURADA_VEM = { primeira: 150, de: 120, ate: 240 }
/** Até quantos segundos um efeito dourado acumula. */
export const BONUS_MAXIMO = 600
/** O mesmo pra praga, vendedor e visita (casos.ts). */
export const CASO_VEM = { primeiro: 60, de: 330, ate: 540 }

export const OPCOES_PADRAO: Opcoes = { musica: 0.5, efeitos: 0.7, numeros: true, tremer: true, letraGrande: null }

export function novosContadores(): Contadores {
  return {
    cliques: 0, criticos: 0, douradas: 0, douradasPerdidas: 0, batalhas: 0, vitorias: 0, derrotas: 0, toins: 0, tomates: 0, avioes: 0,
    contaPendurada: 0, finais: 0, pazes: 0, raposa: 0, bichos: 0, pragas: 0, negocios: 0, golpes: 0, propinas: 0, recusas: 0, compartilhou: 0, mel: 0, melhorProducao: 0, tempo: 0,
  }
}

export function novoEstado(agora = 0): Estado {
  return {
    versao: 1, tabela: TABELA,
    berinjelas: 0, colhidas: 0, colhidasSempre: 0, cliquesCiclo: 0, gemas: 0,
    construcoes: Array.from({ length: QTD_CONSTRUCOES }, () => 0),
    deGraca: Array.from({ length: QTD_CONSTRUCOES }, () => 0),
    mel: 0,
    melhorias: [], pagos: {},
    regioes: 0, etapa: 0, apanhou: 0, cerco: 0, briga: null, historia: null, capas: [], ciclo: 1,
    sementes: 0, sementesTotais: 0, genes: [],
    missao: 0, missaoBase: 0, proposito: 0, propositoBase: 0,
    conquistas: [], trofeusVistos: 0,
    skins: ['beri'], skin: 'beri',
    reformas: [], tinta: { kombi: null, banca: null, celeiro: null },
    bonus: [], proximaDourada: DOURADA_VEM.primeira, proximoCaso: CASO_VEM.primeiro,
    contadores: novosContadores(),
    vistos: [], grafias: [], lembranca: [], panetone: null,
    tempoCiclo: 0,
    recordes: Array.from({ length: 12 }, () => null),
    tempos: Array.from({ length: 12 }, () => null),
    bravas: Array.from({ length: 12 }, () => null),
    desafio: null,
    salvoEm: agora,
    ritmo: RITMO,
    opcoes: { ...OPCOES_PADRAO },
  }
}

export const viu = (e: Estado, chave: string): boolean => e.vistos.includes(chave)
export function marcarVisto(e: Estado, chave: string): boolean {
  if (viu(e, chave)) return false
  e.vistos.push(chave)
  return true
}
