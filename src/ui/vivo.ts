// O que a interface guarda e como ela se redesenha: dois ritmos de tique e um aviso imediato quando algo muda.
import { useEffect, useReducer } from 'preact/hooks'
import { emPe } from '../cena/janela'
import type { Palco } from '../cena/palco'
import { falar } from '../dados/legumes'
import { variasMissoes } from '../dados/missoes'
import { marcarVisto, type Desafio } from '../jogo/estado'
import type { Jogo } from '../jogo/motor'
import { curto } from '../jogo/numeros'
import type { Som } from '../som/som'

export type Aba = 'horta' | 'batalha' | 'skins' | 'trofeus' | 'mais'
export type Pagina = 'menu' | 'compradas' | 'reformas' | 'banco' | 'diario' | 'jornais' | 'cartao' | 'numeros' | 'opcoes' | 'teclado' | 'creditos'

export interface Aviso {
  id: number
  tipo: 'conquista' | 'recado' | 'sistema'
  titulo: string
  /** a parte que a tela pequena deixa de fora */
  detalhe?: string
  texto?: string
  icone?: string
  /** os troféus que este aviso junta */
  nomes?: string[]
  /** recado do narrador que entrou no lugar do antigo */
  oficial?: boolean
  /** uma briga já tinha tirado ele da tela antes de dar pra ler. Só volta uma vez */
  voltou?: boolean
  /** quando apareceu, no relógio do navegador */
  nasceu: number
}
type Recado = Omit<Aviso, 'id' | 'nasceu'>

export interface Cumprida {
  nome: string
  texto: string
  premio: number
  /** quantas saíram de uma vez */
  quantas: number
}

interface Interface {
  aba: Aba
  pagina: Pagina
  /** a banca está rolada pra longe dos cartazes de melhoria */
  longe: boolean
  /** quantas construções por compra; Infinity = o que der */
  qtd: number
  /** como o nome do jogo está escrito desta vez */
  grafia: string
  aviso: Aviso | null
  /** a missão que acabou de ser cumprida, enquanto o cartão dela comemora */
  cumprida: Cumprida | null
  /** a aba trancada em que a pessoa acabou de bater, e o que ela respondeu */
  batida: { aba: Aba; diz: string; n: number } | null
  /** o que o narrador deixou pro letreiro falar */
  notas: string[]
  /** o que a tela mostra só com desenho, pra leitor de tela */
  dito: string
  /** o que veio no link de quem mandou a pessoa pra cá, pra capa contar */
  desafio: Desafio | null
  /** na capa, a janela de trazer a partida de outro aparelho está aberta */
  trazendo: boolean
  /** o chefe passou: tem uma planilha na frente do jogo */
  planilha: boolean
  /** o "Fugir" está perguntando se é pra valer */
  fugindo: boolean
  /** como responder "não" pra pergunta aberta na página, que é o que o Esc faz */
  pergunta: (() => void) | null
  /** a revanche da vez saiu da grade da Batalha, e é pra lá que a pessoa volta */
  daGrade: boolean
  /** outra aba do navegador assumiu a partida */
  outraAba: boolean
  /** o navegador recusou o salvamento */
  semSalvar: boolean
}

export const app = {} as { jogo: Jogo; som: Som; palco: Palco | null; salvar: () => boolean }

export const ui: Interface = { aba: 'horta', pagina: 'menu', longe: false, qtd: 1, grafia: 'Berinjela', aviso: null, cumprida: null, batida: null, notas: [], dito: '', desafio: null, trazendo: false, planilha: false, fugindo: false, pergunta: null, daGrade: false, outraAba: false, semSalvar: false }

type Ritmo = 'rapido' | 'lento'
const assinantes: Record<Ritmo, Set<() => void>> = { rapido: new Set(), lento: new Set() }

export function bater(ritmo: Ritmo): void {
  for (const f of assinantes[ritmo]) f()
}

let marcado = false
/** Redesenha tudo já, uma vez só mesmo se for chamado dez vezes seguidas. */
export function atualizar(): void {
  if (marcado) return
  marcado = true
  queueMicrotask(() => {
    marcado = false
    bater('rapido')
    bater('lento')
  })
}

export function mudar(parte: Partial<Interface>): void {
  Object.assign(ui, parte)
  atualizar()
}

/** Faz o componente acompanhar o jogo: `rapido` ~12x por segundo, `lento` ~4x. */
export function useTique(ritmo: Ritmo = 'lento'): void {
  const [, f] = useReducer((n: number) => n + 1, 0)
  useEffect(() => {
    const s = assinantes[ritmo]
    const g = (): void => f(undefined as never)
    s.add(g)
    return () => { s.delete(g) }
  }, [ritmo])
}

/** Texto do jogo com o legume da vez. */
export const fala = (s: string): string => falar(s, app.jogo.e.ciclo)

export function irPara(aba: Aba, pagina: Pagina = 'menu'): void {
  if (ui.aba !== aba || ui.pagina !== pagina) {
    app.som.efeito('aba')
    ui.longe = false
  }
  mudar({ aba, pagina, batida: null })
}

let batidas = 0
/** Aba trancada não abre, mas conta quando abre. */
export function baterNaPorta(aba: Aba, diz: string): void {
  const n = ++batidas
  app.som.efeito('semSaldo')
  mudar({ batida: { aba, diz, n }, dito: diz })
  window.setTimeout(() => { if (ui.batida?.n === n) mudar({ batida: null }) }, 4500)
}

/** A tecla do chefe. Atrás da planilha a briga para, a música cala e ninguém bate na porteira; na volta, tudo continua. */
export function disfarcar(sim: boolean): void {
  if (ui.planilha === sim) return
  const { jogo, som } = app
  const { musica, efeitos } = jogo.e.opcoes
  som.volumes(sim ? 0 : musica, sim ? 0 : efeitos)
  if (!sim) {
    marcarVisto(jogo.e, 'planilha')
    jogo.retomarLuta()
  }
  mudar({ planilha: sim })
}

let perguntas = 0
/** O toque veio no meio da pancada, e pode ter sido sem querer: o "Fugir" pergunta antes. */
export function perguntarFuga(): void {
  const n = ++perguntas
  mudar({ fugindo: true })
  window.setTimeout(() => { if (n === perguntas) mudar({ fugindo: false }) }, 4000)
}
/** Esc e o voltar do celular, no meio da briga: o primeiro pergunta, o segundo larga. */
export function largarBriga(): void {
  if (ui.fugindo) app.jogo.fugir()
  else perguntarFuga()
}

/** A banca está na vitrine da horta, e não numa página aberta a partir dela. */
export const naHorta = (): boolean => ui.aba === 'horta' && ui.pagina === 'menu'

/** Em pé, quem abre outra página ganha a tela pra ela, e da fazenda sobra o céu com o placar. */
export const fazendaCoberta = (): boolean => !naHorta() && emPe.matches

// ------------------------------------------------------------------ avisos: um por vez, na faixa do letreiro
let proximo = 1
const DURA: Record<Aviso['tipo'], number> = { conquista: 4200, recado: 6500, sistema: 5000 }
/** silêncio entre um e outro: dois avisos seguidos já parecem três */
const RESPIRO = 2500
/** com menos que isso na tela, ninguém leu */
const leitura = (a: Recado): number => 1400 + 40 * [a.titulo, a.detalhe, a.texto].join(' ').length
const espera: Recado[] = []
/** quando o próximo da fila pode aparecer */
let vaga = 0
const ocupado = (): boolean => Boolean(ui.planilha || app.jogo.luta || app.jogo.cena || app.jogo.caso?.aberto)

/** Limpa a tela. O que não deu tempo de ler volta pro começo da fila, uma vez só. */
function recolher(agora: number): void {
  const a = ui.aviso
  if (!a) return
  if (!a.voltou && agora - a.nasceu < leitura(a)) espera.unshift({ ...a, voltou: true })
  mudar({ aviso: null })
}

function mostrar(a: Recado, agora: number): void {
  recolher(agora)
  const id = proximo++
  vaga = agora + DURA[a.tipo] + RESPIRO
  mudar({ aviso: { ...a, id, nasceu: agora } })
  window.setTimeout(() => tirarAviso(id), DURA[a.tipo])
}

/** Chefe derrotado costuma render três troféus de uma vez: viram um aviso só. */
function juntarTrofeus(a: Recado): Recado {
  if (a.tipo !== 'conquista') return a
  // um resumo que não deu tempo de ler volta pra fila, e aqui ganha os que chegaram depois
  const nomes = [a, ...espera.filter((x) => x.tipo === 'conquista')].flatMap((x) => x.nomes ?? [x.titulo])
  if (nomes.length < 2) return a
  espera.splice(0, espera.length, ...espera.filter((x) => x.tipo !== 'conquista'))
  const lista = nomes.length > 2 ? `${nomes[0]} e mais ${nomes.length - 1}` : nomes.join(' e ')
  return { ...a, nomes, titulo: `${nomes.length} troféus novos`, detalhe: `${lista}.`, texto: `+${nomes.length}% de produção` }
}

/** Solta o próximo da fila, se a tela estiver livre: briga e cena vêm primeiro. */
export function soltarAvisos(agora = performance.now()): void {
  if (ocupado()) recolher(agora)
  else if (!ui.aviso && espera.length && agora >= vaga) mostrar(juntarTrofeus(espera.shift()!), agora)
}

export function avisar(a: Recado): void {
  // resposta de botão não espera: fura a fila
  if (!ocupado() && a.tipo === 'sistema') mostrar(a, performance.now())
  else espera.push(a)
  soltarAvisos()
}
export function tirarAviso(id: number): void {
  if (ui.aviso?.id === id) mudar({ aviso: null })
}

/** A missão cumprida comemora no próprio cartão, e só depois ele mostra a próxima. */
export function cumprir(m: Cumprida): void {
  const juntas = m.quantas > 1
  mudar({ cumprida: m, dito: `Feito: ${juntas ? variasMissoes(m) : m.texto}. Mais ${curto(m.premio)} gemas.` })
  window.setTimeout(() => { if (ui.cumprida === m) mudar({ cumprida: null }) }, juntas ? 2700 : 1700)
}
