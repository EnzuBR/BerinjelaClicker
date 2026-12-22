// O que a interface guarda e como ela se redesenha: dois ritmos de tique e um aviso imediato quando algo muda.
import { useEffect, useReducer } from 'preact/hooks'
import type { Palco } from '../cena/palco'
import { falar } from '../dados/legumes'
import type { Jogo } from '../jogo/motor'
import type { Som } from '../som/som'

export type Aba = 'horta' | 'mundo' | 'skins' | 'trofeus' | 'mais'
export type Pagina = 'menu' | 'banco' | 'diario' | 'cartao' | 'numeros' | 'opcoes' | 'creditos'

export interface Aviso {
  id: number
  tipo: 'missao' | 'conquista' | 'recado' | 'dourada' | 'sistema'
  titulo: string
  texto?: string
  icone?: string
  /** recado do narrador que entrou no lugar do antigo */
  oficial?: boolean
  /** quando apareceu, no relógio do navegador */
  nasceu: number
}
type Recado = Omit<Aviso, 'id' | 'nasceu'>

interface Interface {
  aba: Aba
  pagina: Pagina
  /** quantas construções por compra; Infinity = o que der */
  qtd: number
  /** como o nome do jogo está escrito desta vez */
  grafia: string
  avisos: Aviso[]
  /** outra aba do navegador assumiu a partida */
  outraAba: boolean
  /** o navegador recusou o salvamento */
  semSalvar: boolean
}

export const app = {} as { jogo: Jogo; som: Som; palco: Palco | null; salvar: () => boolean }

export const ui: Interface = { aba: 'horta', pagina: 'menu', qtd: 1, grafia: 'Berinjela', avisos: [], outraAba: false, semSalvar: false }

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
  if (ui.aba !== aba || ui.pagina !== pagina) app.som.efeito('aba')
  mudar({ aba, pagina })
}

// ------------------------------------------------------------------ avisos que aparecem e somem
let proximo = 1
const DURA: Record<Aviso['tipo'], number> = { missao: 4200, conquista: 5200, recado: 7500, dourada: 3600, sistema: 5000 }

/** celular em pé: palco em cima, banca embaixo (palco.css) */
const emPe = matchMedia('(max-width: 899px) and (orientation: portrait), (max-width: 639px) and (min-height: 521px)')
/** Em pé, quem abre outra página ganha a tela pra ela, e da fazenda sobra o céu com o placar. */
export const fazendaCoberta = (): boolean => ui.aba !== 'horta' && emPe.matches

/** na tela pequena só cabe um por vez (palco.css); na grande eles se empilham */
const pequena = matchMedia('(max-width: 899px) and (orientation: portrait), (max-width: 639px), (max-height: 520px)')
const leitura = (a: Recado): number => 1400 + 40 * (a.titulo.length + (a.texto?.length ?? 0))
const espera: Recado[] = []
/** quando o próximo da fila pode aparecer */
let vaga = 0
const ocupado = (): boolean => Boolean(app.jogo.luta || app.jogo.cena)

/** Limpa a tela. O que não deu tempo de ler volta pro começo da fila. */
function recolher(agora: number): void {
  if (!ui.avisos.length) return
  espera.unshift(...ui.avisos.filter((a) => agora - a.nasceu < leitura(a)))
  mudar({ avisos: [] })
}

function mostrar(a: Recado, agora: number): void {
  if (pequena.matches) recolher(agora)
  const id = proximo++
  const fila = ui.avisos.filter((x) => x.tipo !== 'dourada' || a.tipo !== 'dourada')
  vaga = agora + (pequena.matches ? leitura(a) : 1100)
  mudar({ avisos: [...fila.slice(-2), { ...a, id, nasceu: agora }] })
  window.setTimeout(() => tirarAviso(id), DURA[a.tipo])
}

/** Solta o próximo da fila, se a tela estiver livre: briga e cena vêm primeiro. */
export function soltarAvisos(agora = performance.now()): void {
  if (ocupado()) recolher(agora)
  else if (espera.length && agora >= vaga) mostrar(espera.shift()!, agora)
}

export function avisar(a: Recado): void {
  // o bônus dourado já está correndo e resposta de botão não espera: os dois furam a fila
  if (!ocupado() && (a.tipo === 'dourada' || a.tipo === 'sistema')) mostrar(a, performance.now())
  else espera.push(a)
  soltarAvisos()
}
export function tirarAviso(id: number): void {
  if (ui.avisos.some((a) => a.id === id)) mudar({ avisos: ui.avisos.filter((a) => a.id !== id) })
}
