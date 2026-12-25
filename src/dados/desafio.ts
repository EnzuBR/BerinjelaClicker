// O desafio que viaja no link, e as frases que vão com ele. Quem manda o jornal ou o cartão manda junto em quantos
// segundos derrubou o chefe. Não tem servidor no meio: o endereço é tudo que vai de uma pessoa pra outra.
import type { Desafio, Estado } from '../jogo/estado'
import { chefeNaFrase, revolucao } from './historia'
import { falar } from './legumes'
import { patente } from './nomes'
import { atoDaRegiao, QTD_REGIOES } from './regioes'

export const ENDERECO = 'https://enzubr.github.io/BerinjelaClicker/'
/** Do jeito certo, pra quem recebe achar. A grafia sorteada não sai do jogo. */
const NOME_DO_JOGO = 'Berinjela Clicker'

/** Como cada chefe se escreve no link. A última cozinha fica de fora: ela contaria o fim pra quem nem começou. */
const NO_LINK = ['neide', 'osvaldo', 'jair', 'gaston', 'kleber', 'jurados', 'agro', 'deputado', 'combo', 'nonna', 'fouet']

/** Chefe que tem lugar no link, com um tempo que uma briga pode ter. Vale pro link e pro salvamento. */
export const valeDesafio = (regiao: unknown, segundos: unknown): boolean =>
  Number.isInteger(regiao) && NO_LINK[regiao as number] !== undefined && Number.isInteger(segundos) && (segundos as number) > 0 && (segundos as number) < 1000

/** `?gaston=31`. Link torto vira visita comum. */
export function lerDesafio(busca: string): Desafio | null {
  for (const [chave, valor] of new URLSearchParams(busca)) {
    const regiao = NO_LINK.indexOf(chave)
    const segundos = /^\d+$/.test(valor) ? Number(valor) : 0
    if (valeDesafio(regiao, segundos)) return { regiao, segundos }
  }
  return null
}

export const enderecoCom = (d: Desafio | null): string => (d && valeDesafio(d.regiao, d.segundos) ? `${ENDERECO}?${NO_LINK[d.regiao]}=${d.segundos}` : ENDERECO)

/** A última vitória que dá pra jogar na cara de alguém. */
export function ultimoFeito(e: Estado): Desafio | null {
  for (let regiao = Math.min(e.regioes, NO_LINK.length) - 1; regiao >= 0; regiao--) {
    const segundos = e.tempos[regiao]
    if (segundos !== null) return { regiao, segundos }
  }
  return null
}

/** Na entrada de quem chegou pelo link. O chefe vai sem a cor: quem mandou pode estar em outro ciclo. */
export function provocacao({ regiao, segundos }: Desafio, meu: number | null): string {
  const feito = `Quem te mandou aqui derrubou ${chefeNaFrase(regiao, 1)} em ${segundos}s`
  if (meu === null) return `${feito} e tá se achando.`
  if (meu < segundos) return `${feito}. Mal sabe que você fez em ${meu}s.`
  return `${feito}. ${meu > segundos ? `Você levou ${meu}s.` : 'Você também.'}`
}

/** Como acabou o desafio que veio no link. */
export const saldoDoDesafio = (meu: number, deles: number): string => (meu < deles ? 'vencido' : meu > deles ? 'perdido' : 'empatado')

/** O que vai escrito com a capa do jornal. `deles`: o tempo que a pessoa tinha recebido pra bater. */
export function textoDaCapa(regiao: number, ciclo: number, tempo: number | null, deles: number | null): string {
  const { capas, jornal } = revolucao(ciclo)
  const saiu = `Saiu na ${falar(jornal[atoDaRegiao(regiao)].nome, ciclo)}: "${falar(capas[regiao].manchete, ciclo)}".`
  if (tempo === null) return `${saiu} Duvido você chegar aqui. ${ENDERECO}`
  const provoca = deles === null ? '. Duvido você fazer em menos.' : tempo < deles ? `. E você se achando com ${deles}s.` : tempo > deles ? `. Os seus ${deles}s foram sorte.` : ' também. Desempata.'
  return `${saiu} Derrubei ${chefeNaFrase(regiao, ciclo)} em ${tempo}s${provoca} ${enderecoCom({ regiao, segundos: tempo })}`
}

export function textoDoCartao(e: Estado): string {
  const quanto = e.regioes >= QTD_REGIOES ? 'O mundo já é meu' : `${e.regioes} de ${QTD_REGIOES} regiões tomadas`
  return `${falar(patente(e.regioes, e.ciclo), e.ciclo)} no ${NOME_DO_JOGO}. ${quanto}. Duvido você chegar aqui. ${enderecoCom(ultimoFeito(e))}`
}
