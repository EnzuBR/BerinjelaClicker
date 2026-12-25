// A estante de conquistas.
import { useEffect, useState } from 'preact/hooks'
import { CONQUISTAS } from '../dados/conquistas'
import { POR_CONQUISTA } from '../jogo/economia'
import { curto } from '../jogo/numeros'
import { Barra, escalaDe, Sprite } from './pecas'
import { app, fala, useTique } from './vivo'

/** Dali pra baixo a barra ainda parece vazia, e o troféu está longe demais pra ter conta. */
const COMECOU = 0.01

export function Trofeus() {
  useTique('lento')
  const e = app.jogo.e
  const tem = new Set(e.conquistas)
  // o que chegou desde a última visita vem na frente, e continua marcado até a pessoa sair da página
  const [desde] = useState(e.trofeusVistos)
  useEffect(() => { e.trofeusVistos = e.conquistas.length })
  const novos = new Set(e.conquistas.slice(desde))
  const lugar = (id: string): number => (novos.has(id) ? 0 : tem.has(id) ? 1 : 2)
  const ordem = [...CONQUISTAS].sort((a, b) => lugar(a.id) - lugar(b.id))
  return (
    <div class="trofeus">
      <header class="trofeus-topo">
        <Sprite nome="i_trofeu" escala={3} />
        <p><strong>{tem.size} de {CONQUISTAS.length}</strong> Cada troféu aumenta a produção em 1% pra sempre. Até agora, +{Math.round(tem.size * POR_CONQUISTA * 100)}%.</p>
        <Barra k={tem.size / CONQUISTAS.length} rotulo="Troféus" />
      </header>
      <ul class="estante">
        {ordem.map((c) => {
          const ok = tem.has(c.id)
          const oculta = !ok && (c.secreta || (c.volta && e.ciclo === 1))
          const feito = ok || oculta ? 0 : c.conta?.(e) ?? 0
          const k = feito / (c.alvo ?? 1)
          return (
            <li key={c.id} class={ok ? 'trofeu trofeu-ok' : 'trofeu'}>
              <span class="trofeu-icone"><Sprite nome={oculta ? 'i_cadeado' : c.icone} escala={oculta ? 2 : escalaDe(c.icone)} apagado={!ok && !oculta} /></span>
              <span><strong>{oculta ? 'Segredo' : fala(c.nome)}{novos.has(c.id) && <> <b class="novo">Novo</b></>}</strong><small>{oculta ? 'Só descobrindo.' : fala(c.descricao)}</small>{k >= COMECOU && <span class="trofeu-conta"><Barra k={k} rotulo="Quanto já foi" /> {curto(feito)}</span>}</span>
            </li>
          )
        })}
      </ul>
    </div>
  )
}
