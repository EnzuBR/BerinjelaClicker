// A notinha: tudo que saiu da banca neste ciclo, separado pelo que cada coisa mudou, com o preço que a pessoa pagou.
import { CONSTRUCOES } from '../dados/construcoes'
import { MELHORIA, RAPOSA_DA_LUA, type Efeito, type Melhoria } from '../dados/melhorias'
import * as eco from './economia'
import type { Estado } from './estado'
import { curto, duracao, longo } from './numeros'

export interface Item {
  m: Melhoria
  /** o que ele fez, sem repetir pra quem: isso o nome da parte já diz */
  faz: string
  /** nada: veio de brinde */
  pagou: number | null
}

export interface Parte {
  id: string
  nome: string
  icone: string
  /** no que deu a soma dos itens dela */
  soma: string
  /** e o que mais eles mexem */
  tambem: string
  /** o último que chegou vem primeiro */
  itens: Item[]
}

const OUTRAS: Record<string, [nome: string, icone: string]> = {
  clique: ['Clique', 'i_clique'],
  raposa: ['Raposa', 'raposa_dorme'],
  briga: ['Briga', 'i_espada'],
  horta: ['A horta inteira', 'i_cesta'],
}

/** O id da construção que a melhoria muda ou, se não é de nenhuma, o de uma das `OUTRAS`. */
function donaDe(ef: Efeito): string {
  switch (ef.tipo) {
    case 'construcao': return CONSTRUCOES[ef.qual].id
    case 'sinergia': return CONSTRUCOES[ef.ganha].id
    case 'adubo': return 'composteira'
    case 'presentes': return 'espantalho'
    case 'propolis':
    case 'abelhas': return 'colmeia'
    case 'luva': return 'maozinha'
    case 'clique':
    case 'cliquePct':
    case 'critico': return 'clique'
    case 'vigia': return 'raposa'
    case 'ataque':
    case 'tempoLuta':
    case 'cascaGrossa': return 'briga'
    default: return 'horta'
  }
}

/** "Kombis da Colheita rendem +2% por Barraca de Feira" vira "+2% por Barraca de Feira" debaixo do nome delas. */
function semSujeito(faz: string): string {
  const s = faz.replace(/^\S.*? (?:rendem|trabalham) /, '')
  return s[0].toUpperCase() + s.slice(1)
}

/** Por extenso: "12.800x" é um número que cresceu, e "12,8 milx" não é nada. */
const vezes = (n: number): string => (n > 1 ? `${n < 10 ? curto(n) : longo(n)}x` : '')
const porcento = (n: number): string => (n > 1 ? `+${curto(Math.round((n - 1) * 100))}%` : '')

function somar(e: Estado, id: string, itens: Item[]): Pick<Parte, 'soma' | 'tambem'> {
  let n = 1
  let ataque = 1
  let tudo = 1
  let horta = 1
  let segundos = 0
  let cliquePct = 0
  let empurrao = 1
  for (const { m: { efeito: ef } } of itens) switch (ef.tipo) {
    case 'construcao':
      n *= ef.vezes
      horta *= ef.horta
      break
    // o que ela ganha das outras cresce com quantas a pessoa tem agora
    case 'sinergia': empurrao += ef.soma * e.construcoes[ef.por]; break
    case 'clique':
    case 'adubo':
    case 'presentes':
    case 'propolis': n *= ef.vezes; break
    case 'cliquePct': cliquePct += ef.soma; break
    case 'ataque': ataque *= ef.vezes; break
    case 'tempoLuta': segundos += ef.soma; break
    case 'tudo': tudo *= ef.vezes; break
    case 'ima': tudo *= 1 + ef.soma * eco.tampinhas(e); break
  }
  switch (id) {
    case 'raposa': return { soma: duracao(eco.turnoDaRaposa(e).horas * 3600), tambem: '' }
    case 'briga': return { soma: porcento(ataque), tambem: segundos ? `+${segundos}s` : '' }
    case 'horta': return { soma: porcento(tudo), tambem: '' }
    case 'clique': return { soma: vezes(n), tambem: cliquePct ? `${porcento(1 + cliquePct)} da produção` : '' }
    default: return { soma: vezes(n * empurrao), tambem: horta > 1 ? `${porcento(horta)} na horta` : '' }
  }
}

/** Uma parte pra cada coisa que mudou. A da última compra vem em cima: é a que a pessoa quer conferir. */
export function notinha(e: Estado): { partes: Parte[]; total: number } {
  const itens = new Map<string, Item[]>()
  let total = 0
  for (const id of [...e.melhorias].reverse()) {
    let m = MELHORIA.get(id)!
    if (id === 'raposa' && eco.temGene(e, 'noturna')) m = { ...m, ...RAPOSA_DA_LUA }
    const dona = donaDe(m.efeito)
    const pagou = e.pagos[id] ?? null
    if (!itens.has(dona)) itens.set(dona, [])
    itens.get(dona)!.push({ m, faz: semSujeito(m.faz), pagou })
    total += pagou ?? 0
  }
  const partes = [...itens].map(([id, os]): Parte => {
    const c = CONSTRUCOES.find((o) => o.id === id)
    const [nome, icone] = c ? [c.plural, c.sprite] : OUTRAS[id]
    return { id, nome, icone, ...somar(e, id, os), itens: os }
  })
  return { partes, total }
}
