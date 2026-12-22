// Antes de brigar, o jogo joga a batalha umas vezes sozinho e conta como foi.
// É daqui que sai o "Moleza / Parelho / Difícil / Nem tenta" da aba Batalha.
import { PROPOSTAS } from '../dados/regioes'
import { danoClique, danoFazenda, forca } from './economia'
import { RITMO, type Estado } from './estado'
import { alvoUrgente, cliqueLuta, LUGAR, novaLuta, passoLuta, type Ajuda, type Alvo } from './luta'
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
/** segundos pra ler uma proposta e resolver o que fazer com ela */
const LEITURA = 1.2

/** O que a pessoa leva pra batalha. */
export interface Armas {
  clique: number
  ataque: number
  critico: number
  tempo: number
  casca: boolean
}

export function armas(e: Estado): Armas {
  const f = forca(e)
  return { clique: danoClique(e, f), ataque: danoFazenda(e, f), critico: f.critico, tempo: f.tempoLuta, casca: f.cascaGrossa }
}

/** Joga uma batalha inteira. Devolve o tempo gasto ou null se perdeu. */
export function robozada(regiao: number, etapa: number, hp: number, x: Armas, r: Sorteio, p: Perfil = COMUM): number | null {
  const l = novaLuta(regiao, etapa, hp, x.tempo)
  const a: Ajuda = { clique: x.clique, ataque: x.ataque, critico: x.critico, cascaGrossa: x.casca, r, emitir: () => {} }
  // o que a pessoa acha que está vendo: a cena muda, e ela leva um tempo de reação pra acompanhar
  let pose = l.pose
  let fase = l.fase
  let atraso = 0
  /** o último ponto fraco que apareceu, e se este ela pega */
  let ponto = 0
  let pega = false
  /** o alvo em que a mão está */
  let mao = 0
  const olhar = (): Alvo | null => {
    if (l.truque === 'jurados') return l.alvos.find((o) => o.dado === fase) ?? null
    const o = alvoUrgente(l)
    if (!o) return null
    if (o.tipo === 'ponto') {
      if (o.id !== ponto) {
        ponto = o.id
        pega = r() < p.pontaria
      }
      if (!pega) return null
    }
    if (o.tipo === 'veto' && PROPOSTAS[l.proposta].boa) return null
    return o.idade < (o.tipo === 'veto' ? LEITURA : p.reacao) ? null : o
  }
  let proximo = 0
  const dt = 0.05
  while (!l.fim && l.decorrido < 400) {
    passoLuta(l, dt, a)
    if (l.fim) break
    atraso = l.pose === pose && l.fase === fase ? 0 : atraso + dt
    if (atraso >= p.reacao) {
      pose = l.pose
      fase = l.fase
      atraso = 0
    }
    proximo -= dt
    if (proximo > 0) continue
    const alvo = olhar()
    if (alvo && alvo.id !== mao) {
      mao = alvo.id
      proximo += p.mira
      continue
    }
    proximo += 1 / p.cps
    if (alvo) cliqueLuta(l, alvo.x, alvo.y, a, alvo)
    else if (l.truque !== 'jurados' && !pose.endsWith('defesa')) cliqueLuta(l, LUGAR.chefe, 200, a, null)
  }
  return l.fim === 'vitoria' ? l.decorrido : null
}

export type Dificuldade = 'moleza' | 'parelho' | 'dificil' | 'suicidio'

/** Joga algumas vezes, no ritmo de quem está jogando, e dá o veredito. */
export function palpite(regiao: number, etapa: number, hp: number, x: Armas, cps = RITMO): Dificuldade {
  const p: Perfil = { ...COMUM, cps }
  // chute rápido: longe demais nem precisa simular
  const bruto = (x.clique * cps * 3 + x.ataque * 2) * 60
  if (bruto < hp * 0.35) return 'suicidio'
  let vitorias = 0
  let tempo = 0
  for (let s = 0; s < 6; s++) {
    const t = robozada(regiao, etapa, hp, x, sorteador(s * 97 + 11), p)
    if (t !== null) {
      vitorias++
      tempo += t
    }
  }
  if (vitorias === 0) return robozada(regiao, etapa, hp * 0.6, x, sorteador(5), p) === null ? 'suicidio' : 'dificil'
  if (vitorias < 3) return 'dificil'
  return vitorias === 6 && tempo / vitorias < 22 ? 'moleza' : 'parelho'
}
