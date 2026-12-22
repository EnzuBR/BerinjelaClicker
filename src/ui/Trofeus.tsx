// A estante de conquistas.
import { CONQUISTAS } from '../dados/conquistas'
import { QUADROS } from '../cena/atlas'
import { POR_CONQUISTA } from '../jogo/economia'
import { Barra, Sprite } from './pecas'
import { app, fala, useTique } from './vivo'

/** Ícone pequeno cresce, retrato grande fica do tamanho dele: tudo cabe no mesmo quadradinho. */
const escalaDe = (nome: string): number => {
  const q = QUADROS[nome]
  if (!q) return 1
  const maior = Math.max(q[2], q[3])
  return maior <= 13 ? 3 : maior <= 22 ? 2 : 1
}

export function Trofeus() {
  useTique('lento')
  const e = app.jogo.e
  const tem = new Set(e.conquistas)
  const ordem = [...CONQUISTAS].sort((a, b) => Number(tem.has(b.id)) - Number(tem.has(a.id)))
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
          const oculta = !ok && c.secreta
          return (
            <li key={c.id} class={ok ? 'trofeu trofeu-ok' : 'trofeu'}>
              <span class="trofeu-icone"><Sprite nome={oculta ? 'i_cadeado' : c.icone} escala={oculta ? 2 : escalaDe(c.icone)} apagado={!ok && !oculta} /></span>
              <span><strong>{oculta ? 'Segredo' : fala(c.nome)}</strong><small>{oculta ? 'Só descobrindo.' : fala(c.descricao)}</small></span>
            </li>
          )
        })}
      </ul>
    </div>
  )
}
