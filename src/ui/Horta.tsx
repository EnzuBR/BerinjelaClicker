// A banca: melhorias em cartaz de oferta e construções na prateleira.
import { useRef, useState } from 'preact/hooks'
import { CONSTRUCOES, regiaoPraLiberar } from '../dados/construcoes'
import { nomeDoChefe } from '../dados/historia'
import { missaoAtual } from '../dados/missoes'
import * as eco from '../jogo/economia'
import { curto, duracao } from '../jogo/numeros'
import { soltar, Sprite } from './pecas'
import { app, fala, mudar, ui, useTique } from './vivo'

const LOTES: [number, string][] = [[1, '1x'], [10, '10x'], [100, '100x'], [Infinity, 'Máx']]
/** quantos cartazes cabem antes do "ver mais" (no celular a fila rola de lado e mostra todos) */
const VITRINE = 4
/** comprar de dez em dez só interessa a quem já tem uma horta */
const HORTA_FEITA = 10
/** quando um cartaz entra ou sai a banca anda, e o dedo que já vinha descendo acertaria outra coisa */
const PASSOU_O_SUSTO = 350

/** "Faltam 35 berinjelas (uns 12s no ritmo da horta)", pra quem para o mouse em cima. Nada se já dá. */
function falta(custo: number, tem: number, porSegundo: number): string | undefined {
  if (tem >= custo) return undefined
  const s = porSegundo > 0 ? (custo - tem) / porSegundo : Infinity
  return fala(`Faltam ${curto(Math.ceil(custo - tem))} {ls}${s < 36000 ? ` (uns ${duracao(Math.max(1, s))} no ritmo da horta)` : ''}`)
}

/** A etiqueta enche conforme a pessoa junta, em vinte degraus. */
function Preco({ custo, tem, qtd = 1 }: { custo: number; tem: number; qtd?: number }) {
  return <span class="preco" style={{ '--k': Math.floor(Math.min(1, tem / custo) * 20) / 20 }}>{qtd > 1 && <b>{qtd}x</b>}<span>{curto(custo)}</span></span>
}

export function Horta() {
  useTique('lento')
  const [tudo, setTudo] = useState(false)
  const { jogo } = app
  const e = jogo.e
  const f = eco.forca(e)
  const porSegundo = eco.producao(e, f)
  // o cartaz que a missão pede vem na frente: no celular a fila rola de lado, e ninguém procura o que não vê
  const pedida = missaoAtual(e).item
  const melhorias = eco.melhoriasVisiveis(e).sort((a, b) => Number(b.id === pedida) - Number(a.id === pedida))
  const partes = eco.producaoPorConstrucao(e, f)
  const soma = partes.reduce((a, b) => a + b, 0)
  const liberadas = CONSTRUCOES.filter((_, i) => eco.construcaoLiberada(e, i))
  const trancada = CONSTRUCOES[liberadas.length]
  // abrir a aba não conta como mudança: ali ninguém tinha mirado em nada ainda
  const andou = useRef<{ lista: string | null; em: number }>({ lista: null, em: -Infinity })
  const lista = melhorias.map((m) => m.id).join()
  if (andou.current.lista !== lista) andou.current = { lista, em: andou.current.lista === null ? -Infinity : performance.now() }

  return (
    <div class="horta" onClickCapture={(ev) => { if (performance.now() - andou.current.em < PASSOU_O_SUSTO) { ev.stopPropagation(); ev.preventDefault() } }}>
      {melhorias.length > 0 && (
        <section aria-label="Melhorias">
          <ul key={melhorias[0].id === pedida ? pedida : ''} class={tudo ? 'cartazes' : 'cartazes cartazes-vitrine'}>
            {melhorias.map((m) => {
              const custo = eco.custoMelhoria(e, m)
              const pode = e.berinjelas >= custo
              return (
                <li key={m.id}>
                  <button type="button" class={m.id === pedida ? 'cartaz cartaz-pedido' : 'cartaz'} data-item={m.id} aria-disabled={!pode} title={falta(custo, e.berinjelas, porSegundo)} onClick={(ev) => { soltar(ev); jogo.comprarMelhoria(m.id) }}>
                    <span class="cartaz-topo"><Sprite nome={m.icone} escala={1} /><strong>{fala(m.nome)}</strong></span>
                    <span class="cartaz-faz">{fala(m.faz)}</span>
                    <span class="cartaz-piada">{fala(m.piada)}</span>
                    <Preco custo={custo} tem={e.berinjelas} />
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
              <button type="button" class="item" data-item={c.id} aria-disabled={!pode} title={falta(custo, e.berinjelas, porSegundo)} onClick={(ev) => { soltar(ev); jogo.comprarConstrucao(i, ui.qtd) }}>
                <span class="item-arte"><Sprite nome={c.sprite} escala={c.sprite === 'c_predio' ? 1.5 : 2} /></span>
                <span class="item-texto">
                  <span class="item-nome">{fala(c.nome)}</span>
                  <span class="item-faz">{tem ? <>{curto(partes[i])} por segundo{fatia >= 0.01 && soma > partes[i] ? <i> {Math.round(fatia * 100)}%<span class="item-de"> da horta</span></i> : null}</> : `Rende ${curto(c.producao * f.construcao[i] * f.tudo * eco.heranca(e))} por segundo`}</span>
                  <span class="item-frase">{fala(c.frase)}</span>
                </span>
                <span class="item-qtd" aria-label={`Você tem ${tem}`}>{tem || ''}</span>
                <Preco custo={custo} tem={e.berinjelas} qtd={qtd} />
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
