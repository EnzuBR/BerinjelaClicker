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
}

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

/** o que aconteceu no meio de uma briga ou de uma cena espera a tela ficar livre */
const espera: Omit<Aviso, 'id'>[] = []
let ultimoSolto = 0
const ocupado = (): boolean => Boolean(app.jogo.luta || app.jogo.resultado || app.jogo.cena)
export function soltarAvisos(agora: number): void {
  if (!espera.length || ocupado() || agora - ultimoSolto < 1100) return
  ultimoSolto = agora
  avisar(espera.shift()!)
}

export function avisar(a: Omit<Aviso, 'id'>): void {
  if (ocupado()) {
    espera.push(a)
    return
  }
  const id = proximo++
  const fila = ui.avisos.filter((x) => x.tipo !== 'dourada' || a.tipo !== 'dourada')
  mudar({ avisos: [...fila.slice(-2), { ...a, id }] })
  window.setTimeout(() => tirarAviso(id), DURA[a.tipo])
}
export function tirarAviso(id: number): void {
  if (ui.avisos.some((a) => a.id === id)) mudar({ avisos: ui.avisos.filter((a) => a.id !== id) })
}
