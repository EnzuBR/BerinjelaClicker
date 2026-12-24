// A banca: melhorias em cartaz de oferta e construções na prateleira.
import { useLayoutEffect, useRef, useState } from 'preact/hooks'
import { CONSTRUCOES, fraseDa, regiaoPraLiberar } from '../dados/construcoes'
import { chefeNaFrase } from '../dados/historia'
import { missaoAtual } from '../dados/missoes'
import { comTinta } from '../dados/reformas'
import * as eco from '../jogo/economia'
import { curto, de, duracao } from '../jogo/numeros'
import { soltar, Sprite } from './pecas'
import { app, fala, irPara, mudar, ui, useTique } from './vivo'

const LOTES: [number, string][] = [[1, '1x'], [10, '10x'], [100, '100x'], [Infinity, 'Máx']]
/** quantos cartazes cabem antes do "ver mais". Em janela baixa eles empurrariam as construções pra fora (no celular a fila rola de lado e mostra todos) */
const vitrine = (): number => (innerHeight < 700 ? 2 : 4)
/** comprar de dez em dez só interessa a quem já tem uma horta */
const HORTA_FEITA = 10
/** quando um cartaz entra ou sai a banca anda, e o dedo que já vinha descendo acertaria outra coisa */
const PASSOU_O_SUSTO = 350

/** "Faltam 35 berinjelas (coisa de 12s no ritmo da horta)", pra quem para o mouse em cima. Nada se já dá. */
function falta(custo: number, tem: number, porSegundo: number): string | undefined {
  if (tem >= custo) return undefined
  const n = Math.ceil(custo - tem)
  const s = porSegundo > 0 ? n / porSegundo : Infinity
  return fala(`${n > 1 ? `Faltam ${curto(n)} ${de(n)}{ls}` : 'Falta 1 {l}'}${s < 36000 ? ` (coisa de ${duracao(Math.max(1, s))} no ritmo da horta)` : ''}`)
}

/** A etiqueta enche conforme a pessoa junta, em vinte degraus. */
function Preco({ custo, tem, qtd = 1 }: { custo: number; tem: number; qtd?: number }) {
  return <span class="preco" style={{ '--k': Math.floor(Math.min(1, tem / custo) * 20) / 20 }}>{qtd > 1 && <b>{qtd}x</b>}<span>{curto(custo)}</span></span>
}

/** Quanto rende por segundo, e que parte da horta é. */
function Rende({ n, fatia = 0 }: { n: number; fatia?: number }) {
  return <>{curto(n)}<span class="largo"> por segundo</span><span class="estreito">/s</span>{fatia > 0 && <i> {Math.round(fatia * 100)}% da horta</i>}</>
}

export function Horta() {
  useTique('lento')
  const [tudo, setTudo] = useState(false)
  const fila = useRef<HTMLUListElement>(null)
  const pontos = useRef<HTMLParagraphElement>(null)
  /** Na fila que anda de lado, aponta qual cartaz está na frente. Se todos cabem na tela, não tem o que apontar. */
  const apontar = (): void => {
    const ul = fila.current
    const p = pontos.current
    if (!ul || !p) return
    const sobra = ul.scrollWidth - ul.clientWidth
    p.hidden = sobra < 8
    const [a, b] = ul.children as unknown as HTMLElement[]
    const frente = ul.scrollLeft > sobra - 8 ? p.children.length - 1 : Math.round(ul.scrollLeft / (b.offsetLeft - a.offsetLeft))
    for (let i = 0; i < p.children.length; i++) p.children[i].classList.toggle('frente', i === Math.min(frente, p.children.length - 1))
  }
  useLayoutEffect(apontar)
  const { jogo } = app
  const e = jogo.e
  const f = eco.forca(e)
  const porSegundo = eco.producao(e, f)
  // o cartaz que a missão pede vem na frente: no celular a fila rola de lado, e ninguém procura o que não vê
  const pedida = missaoAtual(e).item
  const melhorias = eco.melhoriasVisiveis(e).sort((a, b) => Number(b.id === pedida) - Number(a.id === pedida))
  const partes = eco.producaoPorConstrucao(e, f)
  const soma = partes.reduce((a, b) => a + b, 0)
  // na ordem em que chegaram: as da segunda horta entram no meio das outras
  const liberadas = CONSTRUCOES.map((c, i) => ({ c, i })).filter(({ i }) => eco.construcaoLiberada(e, i)).sort((a, b) => regiaoPraLiberar(a.i) - regiaoPraLiberar(b.i))
  const proxima = CONSTRUCOES.findIndex((c, i) => !c.volta && !eco.construcaoLiberada(e, i))
  const trancada = CONSTRUCOES[proxima]
  // abrir a aba não conta como mudança: ali ninguém tinha mirado em nada ainda
  const andou = useRef<{ lista: string | null; em: number }>({ lista: null, em: -Infinity })
  const cabem = vitrine()
  const lista = melhorias.map((m) => m.id).join()
  if (andou.current.lista !== lista) andou.current = { lista, em: andou.current.lista === null ? -Infinity : performance.now() }

  return (
    <div class="horta" onClickCapture={(ev) => { if (performance.now() - andou.current.em < PASSOU_O_SUSTO) { ev.stopPropagation(); ev.preventDefault() } }}>
      {melhorias.length + e.melhorias.length > 0 && (
        <section aria-label="Melhorias">
          {melhorias.length > 0 && <ul key={melhorias[0].id === pedida ? pedida : ''} class="cartazes" ref={fila} onScroll={apontar}>
            {melhorias.map((m, i) => {
              const custo = eco.custoMelhoria(e, m)
              const pode = e.berinjelas >= custo
              return (
                <li key={m.id} class={!tudo && i >= cabem ? 'sobra' : undefined}>
                  <button type="button" class={m.id === pedida ? 'cartaz cartaz-pedido' : 'cartaz'} data-item={m.id} aria-disabled={!pode} title={falta(custo, e.berinjelas, porSegundo)} onClick={(ev) => { soltar(ev); jogo.comprarMelhoria(m.id) }}>
                    <span class="cartaz-topo"><Sprite nome={m.icone} escala={1} /><strong>{fala(m.nome)}</strong></span>
                    <span class="cartaz-texto"><span class="cartaz-faz">{fala(m.faz)}</span> <span class="cartaz-piada">{fala(m.piada)}</span></span>
                    <Preco custo={custo} tem={e.berinjelas} />
                  </button>
                </li>
              )
            })}
            {e.melhorias.length > 0 && <li class="cartaz-fim"><button type="button" class="compradas" onClick={(ev) => { soltar(ev); irPara('horta', 'compradas') }}><Sprite nome="i_notinha" escala={2} /><span>Já compradas</span><b>{e.melhorias.length}</b></button></li>}
          </ul>}
          {melhorias.length > 1 && <p class="fila-pontos" ref={pontos} aria-hidden="true">{melhorias.map((m) => <i key={m.id} class={e.berinjelas >= eco.custoMelhoria(e, m) ? 'leva' : ''} />)}</p>}
          <p class={melhorias.length ? 'cartazes-pe' : 'cartazes-pe cartazes-pe-so'}>
            {melhorias.length > cabem && <button type="button" class="ver-mais" onClick={(ev) => { soltar(ev); setTudo(!tudo) }}>{tudo ? 'Mostrar só as mais baratas' : `Ver mais ${melhorias.length - cabem}`}</button>}
            {e.melhorias.length > 0 && <button type="button" class="ver-mais compradas" onClick={(ev) => { soltar(ev); irPara('horta', 'compradas') }}>Já compradas: {e.melhorias.length}</button>}
          </p>
        </section>
      )}

      {(e.construcoes.reduce((a, b) => a + b, 0) >= HORTA_FEITA || e.regioes > 0 || e.ciclo > 1) && (
        <div class="lotes" role="group" aria-label="Quantas comprar por vez">
          {/* na tela larga dá pra comprar no meio da briga, e o placar saiu da frente dela */}
          {jogo.luta ? <span class="lotes-saldo"><Sprite nome="i_berinjela" escala={1} /> {curto(e.berinjelas)}</span> : <span>Comprar</span>}
          {LOTES.map(([n, s]) => <button key={s} type="button" aria-pressed={ui.qtd === n} onClick={(ev) => { soltar(ev); app.som.efeito('aba'); mudar({ qtd: n }) }}>{s}</button>)}
        </div>
      )}

      <ul class="prateleiras" aria-label="Construções">
        {liberadas.map(({ c, i }) => {
          const lotou = eco.cabem(e, i) < 1
          const qtd = Math.max(1, eco.lote(e, i, ui.qtd))
          const custo = eco.custoConstrucao(e, i, qtd)
          const pode = !lotou && e.berinjelas >= custo
          const tem = e.construcoes[i]
          const fatia = soma > 0 ? partes[i] / soma : 0
          return (
            <li key={c.id}>
              <button type="button" class={c.volta ? 'item item-volta' : 'item'} data-item={c.id} aria-disabled={!pode} title={lotou ? undefined : falta(custo, e.berinjelas, porSegundo)} onClick={(ev) => { soltar(ev); jogo.comprarConstrucao(i, ui.qtd) }}>
                <span class="item-arte"><Sprite nome={comTinta(c.sprite, e.tinta)} escala={c.sprite === 'c_predio' ? 1.5 : 2} /></span>
                <span class="item-texto">
                  <span class="item-nome">{fala(c.nome)}</span>
                  <span class="item-faz">{c.volta ? fala(c.volta.faz(Math.max(1, tem), f)) : tem ? <Rende n={partes[i]} fatia={fatia >= 0.01 && soma > partes[i] ? fatia : 0} /> : <>Rende <Rende n={c.producao * f.construcao[i] * f.tudo * eco.heranca(e)} /></>}</span>
                  <span class="item-frase">{fala(fraseDa(c, e))}</span>
                </span>
                <span class="item-qtd" aria-label={`Você tem ${tem}`}>{tem || ''}</span>
                {lotou ? <span class="preco">Lotou</span> : <Preco custo={custo} tem={e.berinjelas} qtd={qtd} />}
              </button>
            </li>
          )
        })}
        {trancada && (
          <li class="item item-trancado">
            <span class="item-arte"><Sprite nome={comTinta(trancada.sprite, e.tinta)} escala={trancada.sprite === 'c_predio' ? 1.5 : 2} apagado /></span>
            <span class="item-texto">
              <span class="item-nome">Encomenda a caminho</span>
              <span class="item-faz">Chega depois que você derrotar {chefeNaFrase(regiaoPraLiberar(proxima) - 1, e.ciclo)}.</span>
            </span>
          </li>
        )}
      </ul>
    </div>
  )
}
