// O provador: escolhe embaixo, experimenta em cima.
import { useState } from 'preact/hooks'
import { ehNatal } from '../dados/datas'
import { missaoAtual } from '../dados/missoes'
import { daPraLevar, GRUPOS, SKIN, SKINS, type Skin } from '../dados/skins'
import { curto } from '../jogo/numeros'
import { Botao, Retrato, soltar, Sprite } from './pecas'
import { app, fala, useTique } from './vivo'

/** Os legumes de ciclos futuros não aparecem antes da hora, nem a de Natal em agosto. */
function aparece(s: Skin, ciclo: number, tem: string[]): boolean {
  if (tem.includes(s.id)) return true
  if (s.grupo === 'legumes') return ciclo >= 2
  return s.epoca !== 'natal' || ehNatal(new Date(app.jogo.agora()))
}

export function Skins() {
  useTique('lento')
  const { jogo } = app
  const e = jogo.e
  // quem chega pela missão já encontra no provador uma que dá pra levar
  const [id, setId] = useState(() => {
    const oferta = missaoAtual(e).aba === 'skins' ? daPraLevar(e.gemas, e.skins) : undefined
    return oferta?.id ?? e.skin
  })
  const s = SKIN.get(id) ?? SKINS[0]
  const minha = e.skins.includes(s.id)
  const secreta = !minha && s.grupo === 'secretas'
  const usar = (): void => {
    if (!minha && s.preco) jogo.comprarSkin(s.id)
    else if (minha) jogo.usarSkin(s.id)
  }
  return (
    <div class="skins">
      <section class="provador" aria-label="Provador">
        <div class="provador-palco"><Retrato skin={s.id} escala={4} apagado={secreta} /></div>
        <div class="provador-texto">
          <h3>{secreta ? '???' : fala(s.nome)}</h3>
          <p>{secreta ? 'Ninguém sabe o que é.' : fala(s.frase)}</p>
          {minha ? <Botao aoClicar={usar} desligado={e.skin === s.id}>{e.skin === s.id ? 'Vestida' : 'Vestir'}</Botao>
            : s.preco ? <Botao aoClicar={usar} desligado={e.gemas < s.preco}>Comprar por {curto(s.preco)} <Sprite nome="i_gema" escala={1} /></Botao>
              : <p class="provador-como">{s.como}</p>}
          {!minha && s.preco && e.gemas < s.preco ? <p class="provador-como">Faltam {curto(s.preco - e.gemas)} gemas. Quem paga bem é chefe.</p> : null}
        </div>
      </section>
      <p class="provador-nota">Muda a cara, o som e as falas. Os números continuam iguais.</p>
      {GRUPOS.map((g) => {
        const lista = SKINS.filter((x) => x.grupo === g.id && aparece(x, e.ciclo, e.skins))
        if (!lista.length) return null
        return (
          <section key={g.id} aria-label={g.nome}>
            <h3 class="faixa"><span>{g.nome}</span><span>{lista.filter((x) => e.skins.includes(x.id)).length} de {lista.length}</span></h3>
            <ul class="cabides">
              {lista.map((x) => {
                const tem = e.skins.includes(x.id)
                const etiqueta = e.skin === x.id ? 'uso' : tem ? 'tem' : !x.preco ? 'tranca' : e.gemas >= x.preco ? 'cabe' : 'cara'
                return (
                  <li key={x.id}>
                    <button type="button" class="cabide" aria-pressed={x.id === s.id} aria-label={x.grupo === 'secretas' && !tem ? 'Skin secreta' : fala(x.nome)} onClick={(ev) => { soltar(ev); app.som.efeito('aba'); setId(x.id) }}>
                      <Retrato skin={x.id} escala={1.5} apagado={!tem && x.grupo === 'secretas'} />
                      <span class={`etiqueta etiqueta-${etiqueta}`}>
                        {e.skin === x.id ? 'Vestida' : tem ? 'Sua' : x.preco ? <>{curto(x.preco)} <Sprite nome="i_gema" escala={1} /></> : <Sprite nome="i_cadeado" escala={2} />}
                      </span>
                    </button>
                  </li>
                )
              })}
            </ul>
          </section>
        )
      })}
    </div>
  )
}
