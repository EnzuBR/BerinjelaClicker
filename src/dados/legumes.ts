// Cada ciclo tem um legume no poder. Os textos do jogo usam marcadores ({l}, {n}, {roxo}...)
// e passam por `falar()` pra concordar com quem está mandando agora.

export interface Legume {
  id: string
  /** apelido da protagonista */
  nome: string
  um: string
  varios: string
  feminino: boolean
  cor: string
  corFeminina: string
  corpo: string
  /** cor de interface e tom (graus) usados pra repintar o mundo */
  hex: string
  tom: number
  saturacao: number
  /** como foi servido por quem mandava antes */
  prato: string
}

export const LEGUMES: Legume[] = [
  { id: 'berinjela', nome: 'Beri', um: 'berinjela', varios: 'berinjelas', feminino: true, cor: 'roxo', corFeminina: 'roxa', corpo: 'berinjela', hex: '#8a6bdb', tom: 262, saturacao: 1, prato: 'lasanha de berinjela' },
  { id: 'abobrinha', nome: 'Brinha', um: 'abobrinha', varios: 'abobrinhas', feminino: true, cor: 'verde', corFeminina: 'verde', corpo: 'abobrinha', hex: '#5aa84e', tom: 112, saturacao: 0.9, prato: 'abobrinha recheada' },
  { id: 'beterraba', nome: 'Beta', um: 'beterraba', varios: 'beterrabas', feminino: true, cor: 'carmim', corFeminina: 'carmim', corpo: 'beterraba', hex: '#d9466f', tom: 343, saturacao: 1.1, prato: 'beterraba assada' },
  { id: 'chuchu', nome: 'Chu', um: 'chuchu', varios: 'chuchus', feminino: false, cor: 'verde-claro', corFeminina: 'verde-clara', corpo: 'chuchu', hex: '#b3d06a', tom: 77, saturacao: 0.95, prato: 'suflê de chuchu' },
  { id: 'jilo', nome: 'Ló', um: 'jiló', varios: 'jilós', feminino: false, cor: 'laranja', corFeminina: 'laranja', corpo: 'jilo', hex: '#f89a38', tom: 30, saturacao: 1.2, prato: 'jiló frito' },
]

export const legumeDoCiclo = (ciclo: number): Legume => LEGUMES[(Math.max(1, ciclo) - 1) % LEGUMES.length]
/** Quem mandava antes: no 1º ciclo eram as pessoas (null). */
export const legumeAnterior = (ciclo: number): Legume | null => (ciclo <= 1 ? null : legumeDoCiclo(ciclo - 1))

const maiuscula = (s: string): string => s.charAt(0).toUpperCase() + s.slice(1)

/** Carmim e laranja são nome de coisa: na hora de pintar duas, não vão pro plural. */
export const corNoPlural = (cor: string): string => (cor === 'carmim' || cor === 'laranja' ? cor : `${cor}s`)

/** Troca os marcadores pelo legume do ciclo. Quando a frase muda com o gênero: `{minha filha|meu filho}`. */
export function falar(texto: string, ciclo = 1): string {
  if (!texto.includes('{')) return texto
  const g = legumeDoCiclo(ciclo)
  const antes = legumeAnterior(ciclo)
  const depois = legumeDoCiclo(ciclo + 1)
  const f = g.feminino
  const tabela: Record<string, string> = {
    n: g.nome, l: g.um, ls: g.varios, roxo: g.cor, roxa: g.corFeminina, roxos: corNoPlural(g.cor), roxas: corNoPlural(g.corFeminina),
    a: f ? 'a' : 'o', as: f ? 'as' : 'os', uma: f ? 'uma' : 'um', da: f ? 'da' : 'do', das: f ? 'das' : 'dos', na: f ? 'na' : 'no', nas: f ? 'nas' : 'nos',
    ela: f ? 'ela' : 'ele', elas: f ? 'elas' : 'eles', dela: f ? 'dela' : 'dele', nenhuma: f ? 'nenhuma' : 'nenhum', toda: f ? 'toda' : 'todo', todas: f ? 'todas' : 'todos',
    dourada: f ? 'dourada' : 'dourado', douradas: f ? 'douradas' : 'dourados',
    ex: antes ? antes.varios : 'humanos',
    seguinte: depois.um, seguintes: depois.varios, prato: depois.prato,
    a_seguinte: `${depois.feminino ? 'a' : 'o'} ${depois.um}`, as_seguintes: `${depois.feminino ? 'as' : 'os'} ${depois.varios}`,
  }
  return texto.replace(/\{(?:(\w+)|([^{}|]+)\|([^{}|]+))\}/g, (inteiro, chave: string | undefined, nela: string, nele: string) => {
    if (chave === undefined) return f ? nela : nele
    const v = tabela[chave.toLowerCase()]
    if (v === undefined) return inteiro
    if (chave.length > 1 && chave === chave.toUpperCase()) return v.toUpperCase()
    return chave.charAt(0) !== chave.charAt(0).toLowerCase() ? maiuscula(v) : v
  })
}
