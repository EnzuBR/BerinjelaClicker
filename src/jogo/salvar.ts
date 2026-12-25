// Salvar, carregar, exportar e importar. Tudo que entra passa por `higienizar`: save velho, torto ou
// editado na mão não pode derrubar o jogo.
import { CONQUISTA } from '../dados/conquistas'
import { CONSTRUCOES, quantas } from '../dados/construcoes'
import { FATIAS } from '../dados/datas'
import { valeDesafio } from '../dados/desafio'
import { GENES } from '../dados/genetica'
import { MELHORIA } from '../dados/melhorias'
import { OBRAS, REFORMA } from '../dados/reformas'
import { SKIN } from '../dados/skins'
import { colheitaReferencia } from './campanha'
import { BONUS_MAXIMO, CASO_VEM, DOURADA_VEM, novoEstado, novosContadores, OPCOES_PADRAO, RITMO, TABELA, type Bonus, type Capa, type Estado, type Historia } from './estado'

export const CHAVE = 'berinjela-clicker-v2'

const ehObjeto = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v)
const numero = (v: unknown, padrao = 0, min = 0, max = 1e300): number => (typeof v === 'number' && Number.isFinite(v) ? Math.max(min, Math.min(max, v)) : padrao)
const inteiro = (v: unknown, padrao = 0, min = 0, max = 1e9): number => Math.floor(numero(v, padrao, min, max))
const textos = (v: unknown, vale: (s: string) => boolean = () => true): string[] =>
  Array.isArray(v) ? [...new Set(v.filter((s): s is string => typeof s === 'string' && s.length < 80 && vale(s)))] : []
const lista = (v: unknown): unknown[] => (Array.isArray(v) ? v : [])
/** Um número por região, ou nada. */
const marcas = (v: unknown): (number | null)[] => Array.from({ length: 12 }, (_, i) => (Array.isArray(v) && numero(v[i])) || null)

const skinQueExiste = (v: unknown): string | null => (typeof v === 'string' && SKIN.has(v) ? v : null)

/** Save de antes de a edição guardar isso: fica com a skin de agora e o melhor tempo, que era o que a pessoa via. */
function capasDe(v: unknown, e: Estado): Capa[] {
  const guardadas = lista(v)
  return Array.from({ length: e.regioes }, (_, i) => {
    const c = guardadas[i]
    return ehObjeto(c) ? { skin: skinQueExiste(c.skin) ?? 'beri', tempo: inteiro(c.tempo) || null } : { skin: e.skin, tempo: e.tempos[i] }
  })
}

/** Só a última região tomada pode ter história por contar. */
function historiaPendente(v: unknown, regioes: number): Historia | null {
  if (!ehObjeto(v) || !regioes || v.regiao !== regioes - 1) return null
  return {
    regiao: v.regiao, skin: skinQueExiste(v.skin),
    berinjelas: numero(v.berinjelas), gemas: numero(v.gemas), antes: numero(v.antes) || null,
    tempo: inteiro(v.tempo) || null, desafio: inteiro(v.desafio) || null, paz: v.paz === true, vistas: inteiro(v.vistas),
  }
}

/** Quanto cada tabela de preços que já existiu pedia pelo pacote básico de sementes. */
function pediaAntes(bruto: Record<string, unknown>, ciclo: number): number {
  const i = Math.min(ciclo, 6) - 1
  if (bruto.tabela === 2) return 4.5e20 * [1, 1.3e6, 1.4e6, 1.5e6, 8.6e6, 1.5e7][i]
  if (!('apanhou' in bruto)) return 1e19
  return 1.5e20 * ('deGraca' in bruto ? [1, 1200, 1000, 1000, 10000, 19000][i] : 1)
}

/** Save de antes de a notinha guardar o preço: vale o da tabela. O que veio de brinde se entrega pela ordem em que entrou. */
function pagosAntes(e: Estado): Record<string, number> {
  const brindes = new Set(e.genes.includes('memoria') ? e.lembranca : [])
  // no replantio a raposa entra antes de qualquer compra, e quem ganhou dois lanches ganhou um atrás do outro
  if (e.ciclo > 1 && e.melhorias[0] === 'raposa') brindes.add('raposa')
  const i = e.melhorias.indexOf('turno_1')
  if (i >= 0 && e.melhorias[i + 1] === 'turno_2') brindes.add('turno_1').add('turno_2')
  return Object.fromEntries(e.melhorias.filter((id) => !brindes.has(id)).map((id) => [id, MELHORIA.get(id)!.custo]))
}

/** Transforma qualquer coisa num Estado válido, ou devolve null se não for um save nosso. */
export function higienizar(bruto: unknown): Estado | null {
  if (!ehObjeto(bruto) || bruto.versao !== 1) return null
  const e = novoEstado()
  e.berinjelas = numero(bruto.berinjelas)
  e.colhidas = Math.max(e.berinjelas, numero(bruto.colhidas))
  e.ciclo = inteiro(bruto.ciclo, 1, 1)
  // zerou com outra tabela e ainda não replantou: a conta das sementes mudou, e o que já estava prometido não
  if (bruto.tabela !== TABELA && bruto.regioes === 12) e.colhidas *= colheitaReferencia(e) / pediaAntes(bruto, e.ciclo)
  e.colhidasSempre = Math.max(e.colhidas, numero(bruto.colhidasSempre))
  e.cliquesCiclo = numero(bruto.cliquesCiclo)
  e.gemas = numero(bruto.gemas)
  const [construcoes, deGraca] = [lista(bruto.construcoes), lista(bruto.deGraca)]
  e.construcoes = CONSTRUCOES.map((c, i) => inteiro(construcoes[i], 0, 0, c.volta?.maximo ?? 5000))
  e.deGraca = e.construcoes.map((n, i) => inteiro(deGraca[i], 0, 0, n))
  e.mel = inteiro(bruto.mel, 0, 0, quantas(e, 'colmeia'))
  e.melhorias = textos(bruto.melhorias, (id) => MELHORIA.has(id))
  e.lembranca = textos(bruto.lembranca, (id) => MELHORIA.has(id))
  e.regioes = inteiro(bruto.regioes, 0, 0, 12)
  e.etapa = inteiro(bruto.etapa, 0, 0, 3)
  e.apanhou = inteiro(bruto.apanhou)
  e.cerco = numero(bruto.cerco)
  e.briga = bruto.briga === 'valendo' || bruto.briga === 'decidida' ? bruto.briga : null
  e.historia = historiaPendente(bruto.historia, e.regioes)
  e.sementesTotais = inteiro(bruto.sementesTotais)
  e.sementes = Math.min(e.sementesTotais, inteiro(bruto.sementes))
  e.genes = textos(bruto.genes, (id) => GENES.some((g) => g.id === id))
  if (e.genes.includes('noturna') && !e.melhorias.includes('raposa')) e.melhorias.push('raposa') // save de antes de ela ter emprego
  // e de quando o turno era de duas horas pra todo mundo: quem já contava com elas não perde
  else if (!('briga' in bruto) && e.melhorias.includes('raposa')) e.melhorias.push('turno_1', 'turno_2')
  const pagos = ehObjeto(bruto.pagos) ? bruto.pagos : pagosAntes(e)
  for (const id of e.melhorias) if (numero(pagos[id]) > 0) e.pagos[id] = numero(pagos[id])
  e.missao = inteiro(bruto.missao)
  e.missaoBase = numero(bruto.missaoBase)
  e.proposito = inteiro(bruto.proposito)
  e.propositoBase = numero(bruto.propositoBase)
  e.conquistas = textos(bruto.conquistas, (id) => CONQUISTA.has(id))
  e.trofeusVistos = inteiro(bruto.trofeusVistos, e.conquistas.length, 0, e.conquistas.length)
  e.skins = [...new Set(['beri', ...textos(bruto.skins, (id) => SKIN.has(id))])]
  e.skin = typeof bruto.skin === 'string' && e.skins.includes(bruto.skin) ? bruto.skin : 'beri'
  e.reformas = textos(bruto.reformas, (id) => REFORMA.has(id))
  const tinta = ehObjeto(bruto.tinta) ? bruto.tinta : {}
  for (const { id: obra } of OBRAS) e.tinta[obra] = e.reformas.find((id) => id === tinta[obra] && REFORMA.get(id)!.obra === obra) ?? null
  e.bonus = lista(bruto.bonus).filter(
    (b): b is Bonus => ehObjeto(b) && (b.tipo === 'safra' || b.tipo === 'dedo' || b.tipo === 'xepa') && numero(b.resta) > 0 && numero(b.resta) <= BONUS_MAXIMO && numero(b.total) > 0,
  )
  e.proximaDourada = numero(bruto.proximaDourada, DOURADA_VEM.primeira, 0, 300)
  e.proximoCaso = numero(bruto.proximoCaso, CASO_VEM.primeiro, 0, CASO_VEM.ate)
  const contas = ehObjeto(bruto.contadores) ? bruto.contadores : {}
  for (const k of Object.keys(novosContadores()) as (keyof Estado['contadores'])[]) e.contadores[k] = numero(contas[k])
  e.vistos = textos(bruto.vistos)
  e.grafias = textos(bruto.grafias)
  if (ehObjeto(bruto.panetone)) e.panetone = { dia: inteiro(bruto.panetone.dia), fatias: inteiro(bruto.panetone.fatias, 0, 0, FATIAS) }
  e.tempoCiclo = numero(bruto.tempoCiclo)
  e.recordes = marcas(bruto.recordes)
  e.tempos = marcas(bruto.tempos)
  e.capas = capasDe(bruto.capas, e)
  e.bravas = marcas(bruto.bravas)
  const { regiao, segundos } = ehObjeto(bruto.desafio) ? bruto.desafio : {}
  if (valeDesafio(regiao, segundos)) e.desafio = { regiao: Number(regiao), segundos: Number(segundos) }
  e.salvoEm = numero(bruto.salvoEm)
  e.ritmo = numero(bruto.ritmo, RITMO, 3, 12)
  const op = ehObjeto(bruto.opcoes) ? bruto.opcoes : {}
  e.opcoes = {
    musica: numero(op.musica, OPCOES_PADRAO.musica, 0, 1),
    efeitos: numero(op.efeitos, OPCOES_PADRAO.efeitos, 0, 1),
    numeros: typeof op.numeros === 'boolean' ? op.numeros : true,
    tremer: typeof op.tremer === 'boolean' ? op.tremer : true,
    letraGrande: typeof op.letraGrande === 'boolean' ? op.letraGrande : null,
  }
  return e
}

/** Save em texto, pra copiar de um aparelho pro outro. */
export function codificar(e: Estado): string {
  const bytes = new TextEncoder().encode(JSON.stringify(e))
  let s = ''
  for (const b of bytes) s += String.fromCharCode(b)
  return btoa(s)
}

export function decodificar(texto: string): Estado | null {
  try {
    const s = atob(texto.replace(/\s+/g, ''))
    const bytes = Uint8Array.from(s, (c) => c.charCodeAt(0))
    return higienizar(JSON.parse(new TextDecoder().decode(bytes)))
  } catch {
    return null
  }
}

/** O navegador pode negar o armazenamento (aba anônima, disco cheio): aí o jogo segue sem salvar. */
export function carregar(): Estado | null {
  try {
    const s = localStorage.getItem(CHAVE)
    return s ? higienizar(JSON.parse(s)) : null
  } catch {
    return null
  }
}

export function salvar(e: Estado, agora: number): boolean {
  e.salvoEm = agora
  try {
    localStorage.setItem(CHAVE, JSON.stringify(e))
    return true
  } catch {
    return false
  }
}

export function apagar(): void {
  try {
    localStorage.removeItem(CHAVE)
  } catch {
    // sem armazenamento, não há o que apagar
  }
}

/** Com o que a pessoa joga: teclado ou ponteiro. É do aparelho, e não da partida, então fica fora do save. */
export function entrada(nova?: string): string | null {
  try {
    if (nova) localStorage.setItem(`${CHAVE}:entrada`, nova)
    return localStorage.getItem(`${CHAVE}:entrada`)
  } catch {
    return nova ?? null
  }
}
