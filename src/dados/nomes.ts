// Ninguém no grupo escreve berinjela igual. O jogo também não: cada vez que abre, uma grafia.
import { escolher, type Sorteio } from '../jogo/numeros'
import { ehSegunda, PATENTES_DA_SEGUNDA } from './segunda'

/** Mantém o tamanho igual a TOTAL_GRAFIAS (conquistas.ts). */
export const GRAFIAS = [
  'Berinjela', 'Beringela', 'Berigela', 'Berijela', 'Beringuela', 'Berinjella', 'Birinjela', 'Brinjela', 'Biringela', 'Bereginla', 'Berinjelha', 'Verinjela',
]

const DE_OUTROS: Record<string, string[]> = {
  abobrinha: ['Abobrinha', 'Aboborinha', 'Abrobinha', 'Abobrina'],
  beterraba: ['Beterraba', 'Betarraba', 'Beterava', 'Bete Raba'],
  chuchu: ['Chuchu', 'Xuxu', 'Xuchu', 'Chuxu'],
  jilo: ['Jiló', 'Giló', 'Jilô', 'Gilo'],
}

/** Sorteia a grafia da vez, sem repetir a última se der. As que a pessoa ainda não viu saem primeiro. */
export function sortearGrafia(legume: string, ultima: string | undefined, r: Sorteio, vistas: readonly string[] = []): string {
  const lista = DE_OUTROS[legume] ?? GRAFIAS
  const outras = lista.filter((g) => g !== ultima)
  const novas = outras.filter((g) => !vistas.includes(g))
  return escolher(novas.length ? novas : outras, r)
}

/** Título do cartão, de acordo com o que já caiu. */
const PATENTES = [
  'Fugitiv{a} da geladeira', 'Don{a} da cozinha', '{Rainha|Rei} da xepa', 'Líder de boteco', 'Terror do bairro', 'General de tampinha', '{Apresentadora única|Apresentador único}',
  'Don{a} da terra', '{Imperatriz|Imperador} do Brasil', 'Ameaça internacional', 'Problema diplomático', 'Quase tudo', 'Don{a} do mundo',
]
export const patente = (regioes: number, ciclo: number): string => (ehSegunda(ciclo) ? PATENTES_DA_SEGUNDA : PATENTES)[Math.max(0, Math.min(PATENTES.length - 1, regioes))]
