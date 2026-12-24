// Antes de brigar, o jogo joga a batalha umas vezes sozinho e conta como foi.
// É daqui que sai o "Moleza / Parelho / Apertado / Difícil / Nem tenta" da aba Batalha, e a hora de o inimigo vir chamar.
import { atoDaRegiao, PROPOSTAS, QTD_REGIOES, REGIOES } from '../dados/regioes'
import { jeitoDoChefe } from './campanha'
import { danoClique, danoFazenda, forca } from './economia'
import { RITMO, type Estado } from './estado'
import { alvoUrgente, cliqueLuta, LUGAR, novaLuta, passoLuta, type Ajuda, type Alvo, type Jeito } from './luta'
import { sorteador, type Sorteio } from './numeros'

export interface Perfil {
  /** cliques por segundo no meio da briga */
  cps: number
  /** segundos até perceber que alguma coisa mudou */
  reacao: number
  /** segundos pra levar a mão até um alvo */
  mira: number
  /** quantos dos pontos fracos acerta, de 0 a 1 */
  pontaria: number
}
/** Alguém prestando atenção, sem ser de outro mundo. */
export const COMUM: Perfil = { cps: RITMO, reacao: 0.45, mira: 0.25, pontaria: 0.7 }
/** segundos pra ler uma proposta e resolver o que fazer com ela, e uma escrita ao contrário */
const LEITURA = { comum: 1.2, torcida: 2 }
/** as poses em que o chefe está atrás de ferro, e quem presta atenção para de bater */
const FERRO: ReadonlySet<string> = new Set(['defesa', 'velha_defesa', 'baixo', 'meio'])
/** e as que enganam quem ainda não reparou: a frigideira que não cobriu nada */
const ENGANA: ReadonlySet<string> = new Set(['finge'])

/** Quanto do truque de um chefe a pessoa já sacou, de 0 a 1. Aumenta durante a briga, cada vez que ele aparece. */
export interface Nocao {
  quanto: number
}
const APRENDE = 0.1
/** segundos sem entender até olhar de novo */
const DEMORA = 1.5

/** O que a pessoa leva pra batalha, e com que cara o chefe está esperando. */
export interface Armas {
  clique: number
  ataque: number
  critico: number
  tempo: number
  casca: boolean
  jeito?: Jeito
}

export function armas(e: Estado): Armas {
  const f = forca(e)
  return { clique: danoClique(e, f), ataque: danoFazenda(e, f), critico: f.critico, tempo: f.tempoLuta, casca: f.cascaGrossa, jeito: jeitoDoChefe(e) }
}

/** Joga uma batalha inteira. Devolve o tempo gasto ou null se perdeu. Sem `nocao`, já conhece o chefe de cor. */
export function robozada(regiao: number, etapa: number, hp: number, x: Armas, r: Sorteio, p: Perfil = COMUM, nocao?: Nocao): number | null {
  const l = novaLuta(regiao, etapa, hp, x.tempo, x.jeito)
  const a: Ajuda = { clique: x.clique, ataque: x.ataque, critico: x.critico, cascaGrossa: x.casca, r, emitir: () => {} }
  // o que a pessoa acha que está vendo: a cena muda, e ela leva um tempo de reação pra acompanhar
  let pose = l.pose
  let fase = l.fase
  let atraso = 0
  /** o último alvo que apareceu, quando ela reparou nele, e se este ela pega */
  let visto = 0
  let quando = 0
  let pega = false
  /** entendeu o que a pose ou a luz de agora quer dizer? */
  let entendeu = true
  const sacar = (): boolean => {
    if (!nocao || !l.chefe) return true
    const sacou = r() < nocao.quanto
    nocao.quanto = Math.min(1, nocao.quanto + APRENDE)
    return sacou
  }
  /** o alvo em que a mão está, e o alvo a que ela está chegando */
  let mao = 0
  let chegando = 0
  const olhar = (): Alvo | null => {
    if (l.truque === 'jurados') return l.alvos.find((o) => o.dado === (entendeu ? fase : (fase + 1) % 3)) ?? null
    const o = alvoUrgente(l)
    if (!o) return null
    if (o.id !== visto || (!pega && o.tipo !== 'ponto' && l.decorrido - quando > DEMORA)) {
      visto = o.id
      quando = l.decorrido
      pega = o.tipo === 'ponto' ? r() < p.pontaria : sacar()
    }
    const texto = o.tipo === 'veto' ? PROPOSTAS[l.proposta] : null
    if (!pega || texto?.boa) return null
    return o.idade < (texto ? LEITURA[texto.torcida ? 'torcida' : 'comum'] : p.reacao) ? null : o
  }
  let proximo = 0
  const dt = 0.05
  while (!l.fim && l.decorrido < 400) {
    passoLuta(l, dt, a)
    if (l.fim) break
    atraso = l.pose === pose && l.fase === fase ? 0 : atraso + dt
    if (atraso >= p.reacao) {
      if (FERRO.has(l.pose) || ENGANA.has(l.pose) || l.truque === 'jurados') entendeu = sacar()
      pose = l.pose
      fase = l.fase
      atraso = 0
    }
    // a mão formigou, ou o jurado reprovou: agora entendeu
    if (l.atordoado > 0) entendeu = true
    proximo -= dt
    if (proximo > 0) continue
    const alvo = olhar()
    // é outro, ou é o mesmo que fugiu do dedo: a mão vai atrás
    if (alvo && alvo.id !== chegando && (alvo.id !== mao || Math.hypot(alvo.x - l.mao[0], alvo.y - l.mao[1]) > alvo.raio + 3)) {
      mao = chegando = alvo.id
      proximo += p.mira
      continue
    }
    chegando = 0
    proximo += 1 / p.cps
    if (alvo) cliqueLuta(l, alvo.x, alvo.y, a, alvo)
    else if (l.truque !== 'jurados' && !(entendeu ? FERRO : ENGANA).has(pose)) cliqueLuta(l, LUGAR.chefe, 130, a, null)
  }
  return l.fim === 'vitoria' ? l.decorrido : null
}

/** A régua da revanche: alguém de mão mais lenta, que não erra nada. Ninguém fica de fora por causa do reflexo, e quem é rápido ganha no relógio. */
const REGUA: Perfil = { ...COMUM, reacao: 0.7, mira: 0.4 }
/** quanto da maior resistência que a régua derruba o chefe traz */
const APERTO = 0.95
/** Na revanche o chefe vem do tamanho de quem aceita: a resistência sai da força que a pessoa tem agora, e o que decide é o jeito. */
export function vidaBrava(e: Estado, regiao: number): number {
  const x: Armas = { ...armas(e), jeito: 'bravo' }
  const p: Perfil = { ...REGUA, cps: e.ritmo }
  const derruba = (hp: number): boolean => [11, 108, 205, 302].every((s) => robozada(regiao, 3, hp, x, sorteador(s), p) !== null)
  let a = 0
  let b = (x.clique * p.cps * 3 + x.ataque * 2) * (REGIOES[regiao].tempo + x.tempo)
  for (let i = 0; i < 9; i++) {
    const meio = (a + b) / 2
    if (derruba(meio)) a = meio
    else b = meio
  }
  return Math.max(1, Math.ceil(a * APERTO))
}

export type Dificuldade = 'moleza' | 'parelho' | 'apertado' | 'dificil' | 'suicidio'
export const NIVEL: Record<Dificuldade, string> = { moleza: 'Moleza', parelho: 'Parelho', apertado: 'Apertado', dificil: 'Difícil', suicidio: 'Nem tenta' }
export interface Palpite {
  nivel: Dificuldade
  /** está na hora: o inimigo vem chamar, e a aba avisa */
  chama: boolean
}

const PARTIDAS = 6
/** Quantas das seis tem que ganhar pra ser chamada por um chefe, por ato. No bairro ele espera a pessoa ficar pronta, e no mundo ninguém espera. */
export const CHAMA = [5, 1, 1]
/** Capanga e a última cozinha são no cara ou coroa. Quem já apanhou cresce mais um pouco antes de ser chamado de novo, e no mundo demora mais a pegarem leve. */
function vitoriasPraChamar(regiao: number, etapa: number, apanhou: number): number {
  const ato = atoDaRegiao(regiao)
  const novo = etapa >= 3 && regiao < QTD_REGIOES - 1
  return Math.min(PARTIDAS - 1, novo ? CHAMA[ato - 1] + (ato === 3 ? Math.floor(apanhou / 2) : apanhou) : PARTIDAS / 2 + apanhou)
}

/** Joga algumas vezes, no ritmo de quem está jogando, e dá o veredito. */
export function palpite(regiao: number, etapa: number, hp: number, x: Armas, cps = RITMO, apanhou = 0): Palpite {
  const p: Perfil = { ...COMUM, cps }
  // chute rápido: longe demais nem precisa simular
  const bruto = (x.clique * cps * 3 + x.ataque * 2) * 60
  if (bruto < hp * 0.35) return { nivel: 'suicidio', chama: false }
  let vitorias = 0
  let tempo = 0
  for (let s = 0; s < PARTIDAS; s++) {
    const t = robozada(regiao, etapa, hp, x, sorteador(s * 97 + 11), p)
    if (t !== null) {
      vitorias++
      tempo += t
    }
  }
  if (vitorias === 0) return { nivel: robozada(regiao, etapa, hp * 0.6, x, sorteador(5), p) === null ? 'suicidio' : 'dificil', chama: false }
  const nivel = vitorias < PARTIDAS / 2 ? 'apertado' : vitorias === PARTIDAS && tempo / vitorias < 22 ? 'moleza' : 'parelho'
  return { nivel, chama: vitorias >= vitoriasPraChamar(regiao, etapa, apanhou) }
}
