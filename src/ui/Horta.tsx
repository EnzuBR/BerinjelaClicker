// A banca: melhorias em cartaz de oferta e construções na prateleira.
import type { HTMLAttributes } from 'preact'
import { useLayoutEffect, useRef, useState } from 'preact/hooks'
import { CONSTRUCOES, fraseDa, regiaoPraLiberar } from '../dados/construcoes'
import { chefeNaFrase } from '../dados/historia'
import { subida, type Melhoria } from '../dados/melhorias'
import { missaoAtual } from '../dados/missoes'
import { comTinta } from '../dados/reformas'
import * as eco from '../jogo/economia'
import type { Estado } from '../jogo/estado'
import { curto, de, duracao } from '../jogo/numeros'
import { letraGrande, soltar, Sprite } from './pecas'
import { app, fala, irPara, mudar, ui, useTique } from './vivo'

const LOTES: [number, string][] = [[1, '1x'], [10, '10x'], [100, '100x'], [Infinity, 'Máx']]
/** quantos cartazes cabem antes do "ver mais". Em janela baixa eles empurrariam as construções pra fora, e com letra grande é um por linha (no celular a fila rola de lado e mostra todos) */
const vitrine = (): number => (innerHeight < (letraGrande() ? 1000 : 700) ? 2 : 4)
/** comprar de dez em dez só interessa a quem já tem uma horta */
const HORTA_FEITA = 10

/** O que está exposto agora, na ordem em que está. */
interface Arrumacao {
  e: Estado
  cartazes: Melhoria[]
  /** o cartaz que a missão pedia quando a banca foi arrumada */
  pedida?: string
  lotes: boolean
  /** as construções que a pessoa já tinha: no celular a frase delas dá lugar à próxima prateleira */
  tinha: boolean[]
}
const etiquetas = ({ cartazes, lotes, tinha }: Arrumacao): string => [cartazes.map((m) => m.id), lotes, tinha].join('|')

/** A banca acabou de se arrumar. `foco`: em qual cartaz estava quem compra pelo teclado, ou -1 */
interface Mudanca { foco: number }

/** quanto tempo sem ninguém mexer na banca até ela se arrumar, em milissegundos: com o dedo, e com o mouse parado em cima */
const DESCANSO = { dedo: 1600, mouse: 12000 }
/** e, quando ela se arruma, por quanto tempo o clique que já vinha descendo não vale */
const SUSTO = 500

/**
 * A banca não muda de lugar debaixo da mão: cartaz vendido fica onde estava, com carimbo, e o que chegou espera a pessoa
 * tirar o mouse de cima ou descansar o dedo. Quem ia clicar no vizinho clica no vizinho.
 */
function useArrumacao(certa: Arrumacao): { exposta: Arrumacao; chegou: (id: string) => boolean; mexeu: { current: Mudanca | null }; mao: HTMLAttributes<HTMLDivElement> } {
  const exposta = useRef(certa)
  const antes = useRef<string[] | null>(null)
  const mao = useRef({ em: -Infinity, mouse: false })
  const arrumou = useRef(-Infinity)
  const mexeu = useRef<Mudanca | null>(null)
  const agora = performance.now()
  if (exposta.current.e !== certa.e) {
    exposta.current = certa
    antes.current = null
  } else if (etiquetas(exposta.current) !== etiquetas(certa)) {
    // com tudo vendido não tem em que mirar: ela não espera o mouse sair
    const sobrou = exposta.current.cartazes.some((m) => !certa.e.melhorias.includes(m.id))
    if (agora - mao.current.em > (mao.current.mouse && sobrou ? DESCANSO.mouse : DESCANSO.dedo)) {
      antes.current = exposta.current.cartazes.map((m) => m.id)
      exposta.current = certa
      arrumou.current = agora
      mexeu.current = { foco: antes.current.indexOf((document.activeElement as HTMLElement | null)?.dataset.item ?? '') }
    }
  }
  const pegar = (mouse: boolean, em = performance.now()): void => { mao.current = { em, mouse } }
  return {
    exposta: exposta.current,
    chegou: (id) => antes.current !== null && !antes.current.includes(id),
    mexeu,
    mao: {
      onPointerDownCapture: (ev) => pegar(ev.pointerType === 'mouse'),
      onPointerMove: (ev) => { if (ev.pointerType === 'mouse') pegar(true) },
      onPointerLeave: (ev) => { if (ev.pointerType === 'mouse') pegar(false, -Infinity) },
      onTouchEnd: () => pegar(false),
      onTouchCancel: () => pegar(false),
      onKeyDownCapture: () => pegar(false),
      onClickCapture: (ev) => {
        if (performance.now() - arrumou.current >= SUSTO) return
        ev.stopPropagation()
        ev.preventDefault()
      },
    },
  }
}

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
  const prateleiras = useRef<HTMLUListElement>(null)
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
  const { exposta: { cartazes, lotes, tinha, pedida: daFrente }, chegou, mexeu, mao } = useArrumacao({
    e, cartazes: melhorias, pedida: melhorias[0]?.id === pedida ? pedida : undefined, tinha: e.construcoes.map((n) => n > 0),
    lotes: e.construcoes.reduce((a, b) => a + b, 0) >= HORTA_FEITA || e.regioes > 0 || e.ciclo > 1,
  })
  // quem já rolou até as prateleiras não vê nada andar: a rolagem acompanha o que entrou ou saiu lá em cima
  const topo = useRef(0)
  useLayoutEffect(() => {
    const y = prateleiras.current!.offsetTop
    const rolo = prateleiras.current!.closest('.conteudo')!
    if (mexeu.current && rolo.scrollTop > 0) rolo.scrollTop += y - topo.current
    // no alto da banca elas descem, e quem está numa delas pelo teclado desce junto
    if (mexeu.current && prateleiras.current!.contains(document.activeElement)) document.activeElement!.scrollIntoView({ block: 'nearest' })
    // o cartaz em que a pessoa estava foi embora: o foco fica com quem tomou o lugar dele
    if (mexeu.current && mexeu.current.foco >= 0 && !rolo.contains(document.activeElement)) {
      const botoes = (fila.current ?? prateleiras.current!).querySelectorAll('button')
      botoes[Math.min(mexeu.current.foco, botoes.length - 1)]?.focus({ preventScroll: true })
    }
    mexeu.current = null
    topo.current = y
  })
  const partes = eco.producaoPorConstrucao(e, f)
  const soma = partes.reduce((a, b) => a + b, 0)
  // na ordem em que chegaram: as da segunda horta entram no meio das outras
  const liberadas = CONSTRUCOES.map((c, i) => ({ c, i })).filter(({ i }) => eco.construcaoLiberada(e, i)).sort((a, b) => regiaoPraLiberar(a.i) - regiaoPraLiberar(b.i))
  const proxima = CONSTRUCOES.findIndex((c, i) => !c.volta && !eco.construcaoLiberada(e, i))
  const trancada = CONSTRUCOES[proxima]
  const cabem = vitrine()

  return (
    <div class="horta" {...mao}>
      {cartazes.length > 0 && (
        <section aria-label="Melhorias">
          <ul key={daFrente ?? ''} class="cartazes" ref={fila} onScroll={apontar}>
            {cartazes.map((m, i) => {
              const custo = eco.custoMelhoria(e, m)
              const levou = e.melhorias.includes(m.id)
              const pode = !levou && e.berinjelas >= custo
              const classe = ['cartaz', levou ? 'cartaz-vendido' : m.id === pedida && 'cartaz-pedido', chegou(m.id) && 'cartaz-novo'].filter(Boolean).join(' ')
              return (
                <li key={m.id} class={!tudo && i >= cabem ? 'sobra' : undefined}>
                  <button type="button" class={classe} data-item={m.id} aria-disabled={!pode} title={levou ? undefined : falta(custo, e.berinjelas, porSegundo)} onClick={(ev) => { soltar(ev); if (!levou) jogo.comprarMelhoria(m.id) }}>
                    <span class="cartaz-topo"><Sprite nome={m.icone} escala={1} /><strong>{fala(m.nome)}</strong></span>
                    <span class="cartaz-texto"><span class="cartaz-faz">{fala(m.faz)}</span> <span class="cartaz-piada">{fala(m.piada)}</span></span>
                    {levou ? <span class="carimbo">Levou!</span> : <Preco custo={custo} tem={e.berinjelas} />}
                  </button>
                </li>
              )
            })}
          </ul>
          {cartazes.length > 1 && <p class="fila-pontos" ref={pontos} aria-hidden="true">{cartazes.map((m) => <i key={m.id} class={!e.melhorias.includes(m.id) && e.berinjelas >= eco.custoMelhoria(e, m) ? 'leva' : ''} />)}</p>}
          {cartazes.length > cabem && <p class="cartazes-pe"><button type="button" class="ver-mais" onClick={(ev) => { soltar(ev); setTudo(!tudo) }}>{tudo ? 'Mostrar só as mais baratas' : `Ver mais ${cartazes.length - cabem}`}</button></p>}
        </section>
      )}

      {lotes && (
        <div class="lotes" role="group" aria-label="Quantas comprar por vez">
          {e.melhorias.length > 0 && <button type="button" class="compradas" data-item="compradas" aria-label={`Notinha: ${e.melhorias.length > 1 ? `${e.melhorias.length} melhorias` : 'uma melhoria'}`} title="Notinha" onClick={(ev) => { soltar(ev); irPara('horta', 'compradas') }}><Sprite nome="i_notinha" escala={1} />{e.melhorias.length}</button>}
          {/* na tela larga dá pra comprar no meio da briga, e o placar saiu da frente dela */}
          {jogo.luta ? <span class="lotes-saldo"><Sprite nome="i_berinjela" escala={1} /> {curto(e.berinjelas)}</span> : <span>Comprar</span>}
          {LOTES.map(([n, s]) => <button key={s} type="button" aria-pressed={ui.qtd === n} onClick={(ev) => { soltar(ev); app.som.efeito('aba'); mudar({ qtd: n }) }}>{s}</button>)}
        </div>
      )}

      <ul class="prateleiras" aria-label="Construções" ref={prateleiras}>
        {liberadas.map(({ c, i }) => {
          const lotou = eco.cabem(e, i) < 1
          const qtd = Math.max(1, eco.lote(e, i, ui.qtd))
          const custo = eco.custoConstrucao(e, i, qtd)
          const pode = !lotou && e.berinjelas >= custo
          const tem = e.construcoes[i]
          const fatia = soma > 0 ? partes[i] / soma : 0
          const degrau = tem ? subida(i, tem) : null
          return (
            <li key={c.id}>
              <button type="button" class={['item', c.volta && 'item-volta', tinha[i] && 'item-tinha'].filter(Boolean).join(' ')} style={{ '--d': degrau?.quanto ?? 0 }} data-item={c.id} aria-disabled={!pode} title={lotou ? undefined : falta(custo, e.berinjelas, porSegundo)} onClick={(ev) => { soltar(ev); jogo.comprarConstrucao(i, ui.qtd) }}>
                <span class="item-arte"><Sprite nome={comTinta(c.sprite, e.tinta)} escala={c.sprite === 'c_predio' ? 1.5 : 2} /></span>
                <span class="item-texto">
                  <span class="item-nome">{fala(c.nome)}</span>
                  <span class="item-faz">{c.volta ? fala(c.volta.faz(Math.max(1, tem), f)) : tem ? <Rende n={partes[i]} fatia={fatia >= 0.01 && soma > partes[i] ? fatia : 0} /> : <>Rende <Rende n={c.producao * f.construcao[i] * f.tudo * eco.heranca(e)} /></>}</span>
                  <span class="item-frase">{fala(fraseDa(c, e))}</span>
                </span>
                <span class="item-qtd" aria-label={`Você tem ${tem}${degrau ? `. Com ${degrau.ate} chega um cartaz novo` : ''}`}>{tem || ''}</span>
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
