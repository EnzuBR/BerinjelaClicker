// Antes de brigar, o jogo joga a batalha umas vezes sozinho e conta como foi.
// É daqui que sai o "Moleza / Parelho / Difícil / Nem tenta" da aba Batalha.
import { PROPOSTAS } from '../dados/regioes'
import { danoClique, danoFazenda, forca } from './economia'
import type { Estado } from './estado'
import { alvoUrgente, cliqueLuta, LUGAR, novaLuta, passoLuta, type Ajuda } from './luta'
import { sorteador, type Sorteio } from './numeros'

export interface Perfil {
  /** cliques por segundo quando está jogando de verdade */
  cps: number
  /** tempo de reação aos truques */
  reacao: number
}
export const COMUM: Perfil = { cps: 4.5, reacao: 0.45 }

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
  let ruim = 0 // segundos que ainda vai demorar pra perceber que mudou
  const a: Ajuda = {
    clique: x.clique, ataque: x.ataque, critico: x.critico, cascaGrossa: x.casca, r,
    emitir(ev) {
      if (ev.tipo === 'frigideira' || ev.tipo === 'luzMudou') ruim = p.reacao
    },
  }
  let proximo = 0
  const dt = 0.05
  while (!l.fim && l.decorrido < 400) {
    passoLuta(l, dt, a)
    if (l.fim) break
    ruim = Math.max(0, ruim - dt)
    proximo -= dt
    if (proximo > 0) continue
    proximo += 1 / p.cps
    let alvo = alvoUrgente(l)
    if (alvo && alvo.idade < p.reacao) alvo = null
    if (alvo?.tipo === 'veto' && PROPOSTAS[l.proposta].boa) alvo = null
    if (alvo) cliqueLuta(l, alvo.x, alvo.y, a, alvo)
    else if (l.truque !== 'jurados' && !(l.pose.endsWith('defesa') && ruim <= 0)) cliqueLuta(l, LUGAR.chefe, 200, a, null)
  }
  return l.fim === 'vitoria' ? l.decorrido : null
}

export type Dificuldade = 'moleza' | 'parelho' | 'dificil' | 'suicidio'

/** Joga algumas vezes e dá o veredito. */
export function palpite(regiao: number, etapa: number, hp: number, x: Armas): Dificuldade {
  // chute rápido: longe demais dos dois lados nem precisa simular
  const bruto = (x.clique * COMUM.cps * 3 + x.ataque * 2) * 60
  if (bruto < hp * 0.35) return 'suicidio'
  let vitorias = 0
  let tempo = 0
  for (let s = 0; s < 6; s++) {
    const t = robozada(regiao, etapa, hp, x, sorteador(s * 97 + 11))
    if (t !== null) {
      vitorias++
      tempo += t
    }
  }
  if (vitorias === 0) return robozada(regiao, etapa, hp * 0.6, x, sorteador(5)) === null ? 'suicidio' : 'dificil'
  if (vitorias < 5) return 'dificil'
  return tempo / vitorias < 22 ? 'moleza' : 'parelho'
}
