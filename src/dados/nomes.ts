// Ninguém no grupo escreve berinjela igual. O jogo também não: cada vez que abre, uma grafia.
import { escolher, type Sorteio } from '../jogo/numeros'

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

/** Sorteia a grafia da vez, sem repetir a última se der. */
export function sortearGrafia(legume: string, ultima: string | undefined, r: Sorteio): string {
  const lista = DE_OUTROS[legume] ?? GRAFIAS
  const outras = lista.filter((g) => g !== ultima)
  return escolher(outras.length ? outras : lista, r)
}

/** Título do cartão, de acordo com o que já caiu. */
const PATENTES = [
  'Fugitiva da geladeira', 'Dona da cozinha', 'Rainha da xepa', 'Líder de boteco', 'Terror do bairro', 'General de tampinha', 'Apresentadora única',
  'Dona da terra', 'Imperatriz do Brasil', 'Ameaça internacional', 'Problema diplomático', 'Quase tudo', 'Dona do mundo',
]
export const patente = (regioes: number): string => PATENTES[Math.max(0, Math.min(PATENTES.length - 1, regioes))]
