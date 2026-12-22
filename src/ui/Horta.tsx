// A banca: melhorias em cartaz de oferta e construções na prateleira.
import { useState } from 'preact/hooks'
import { CONSTRUCOES, regiaoPraLiberar } from '../dados/construcoes'
import { nomeDoChefe } from '../dados/historia'
import * as eco from '../jogo/economia'
import { curto, duracao } from '../jogo/numeros'
import { soltar, Sprite } from './pecas'
import { app, fala, mudar, ui, useTique } from './vivo'

const LOTES: [number, string][] = [[1, '1x'], [10, '10x'], [100, '100x'], [Infinity, 'Máx']]
/** quantos cartazes cabem antes do "ver mais" (no celular a fila rola de lado e mostra todos) */
const VITRINE = 4
/** comprar de dez em dez só interessa a quem já tem uma horta */
const HORTA_FEITA = 10

/** "em 2min 10s", ou nada se já dá ou se vai demorar demais pra importar. */
function espera(custo: number, tem: number, porSegundo: number): string {
  if (tem >= custo || porSegundo <= 0) return ''
  const s = (custo - tem) / porSegundo
  return s < 1 ? 'já já' : s > 36000 ? '' : `em ${duracao(s)}`
}

function Preco({ custo, falta, qtd = 1 }: { custo: number; falta: string; qtd?: number }) {
  return <span class="preco">{qtd > 1 && <b>{qtd}x</b>}<span>{curto(custo)}</span>{falta && <small>{falta}</small>}</span>
}

export function Horta() {
  useTique('lento')
  const [tudo, setTudo] = useState(false)
  const { jogo } = app
  const e = jogo.e
  const f = eco.forca(e)
  const porSegundo = eco.producao(e, f)
  const melhorias = eco.melhoriasVisiveis(e)
  const partes = eco.producaoPorConstrucao(e, f)
  const soma = partes.reduce((a, b) => a + b, 0)
  const liberadas = CONSTRUCOES.filter((_, i) => eco.construcaoLiberada(e, i))
  const trancada = CONSTRUCOES[liberadas.length]

  return (
    <div class="horta">
      {melhorias.length > 0 && (
        <section aria-label="Melhorias">
          <ul class={tudo ? 'cartazes' : 'cartazes cartazes-vitrine'}>
            {melhorias.map((m) => {
              const custo = eco.custoMelhoria(e, m)
              const pode = e.berinjelas >= custo
              return (
                <li key={m.id}>
                  <button type="button" class="cartaz" aria-disabled={!pode} onClick={(ev) => { soltar(ev); jogo.comprarMelhoria(m.id) }}>
                    <span class="cartaz-topo"><Sprite nome={m.icone} escala={1} /><strong>{fala(m.nome)}</strong></span>
                    <span class="cartaz-faz">{fala(m.faz)}</span>
                    <span class="cartaz-piada">{fala(m.piada)}</span>
                    <Preco custo={custo} falta={espera(custo, e.berinjelas, porSegundo)} />
                  </button>
                </li>
              )
            })}
          </ul>
          {melhorias.length > VITRINE && (
            <button type="button" class="ver-mais" onClick={(ev) => { soltar(ev); setTudo(!tudo) }}>{tudo ? 'Mostrar só as mais baratas' : `Ver mais ${melhorias.length - VITRINE}`}</button>
          )}
        </section>
      )}

      {(e.construcoes.reduce((a, b) => a + b, 0) >= HORTA_FEITA || e.regioes > 0 || e.ciclo > 1) && (
        <div class="lotes" role="group" aria-label="Quantas comprar por vez">
          <span>Comprar de</span>
          {LOTES.map(([n, s]) => <button key={s} type="button" aria-pressed={ui.qtd === n} onClick={(ev) => { soltar(ev); app.som.efeito('aba'); mudar({ qtd: n }) }}>{s}</button>)}
        </div>
      )}

      <ul class="prateleiras" aria-label="Construções">
        {liberadas.map((c, i) => {
          const qtd = ui.qtd === Infinity ? Math.max(1, eco.maximoCompravel(e, i)) : ui.qtd
          const custo = eco.custoConstrucao(e, i, qtd)
          const pode = e.berinjelas >= custo
          const tem = e.construcoes[i]
          const fatia = soma > 0 ? partes[i] / soma : 0
          return (
            <li key={c.id}>
              <button type="button" class="item" aria-disabled={!pode} onClick={(ev) => { soltar(ev); jogo.comprarConstrucao(i, ui.qtd) }}>
                <span class="item-arte"><Sprite nome={c.sprite} escala={c.sprite === 'c_predio' ? 1.5 : 2} /></span>
                <span class="item-texto">
                  <span class="item-nome">{fala(c.nome)}</span>
                  <span class="item-faz">{tem ? <>{curto(partes[i])} por segundo{fatia >= 0.01 && soma > partes[i] ? <i> {Math.round(fatia * 100)}%<span class="item-de"> da horta</span></i> : null}</> : `Rende ${curto(c.producao * f.construcao[i] * f.tudo * eco.heranca(e))} por segundo`}</span>
                  <span class="item-frase">{fala(c.frase)}</span>
                </span>
                <span class="item-qtd" aria-label={`Você tem ${tem}`}>{tem || ''}</span>
                <Preco custo={custo} falta={espera(custo, e.berinjelas, porSegundo)} qtd={qtd} />
              </button>
            </li>
          )
        })}
        {trancada && (
          <li class="item item-trancado">
            <span class="item-arte"><Sprite nome={trancada.sprite} escala={trancada.sprite === 'c_predio' ? 1.5 : 2} apagado /></span>
            <span class="item-texto">
              <span class="item-nome">Encomenda a caminho</span>
              <span class="item-faz">Chega depois que você derrotar {nomeDoChefe(regiaoPraLiberar(liberadas.length) - 1, e.ciclo)}.</span>
            </span>
          </li>
        )}
      </ul>
    </div>
  )
}
