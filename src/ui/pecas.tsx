// Peças pequenas usadas em toda a interface.
import type { ButtonHTMLAttributes, ComponentChildren, RefObject } from 'preact'
import { useEffect, useLayoutEffect, useRef, useState } from 'preact/hooks'
import { alturaDoAtlas, larguraDoAtlas, QUADROS, type Pincel } from '../cena/atlas'
import { ALTURA_FOTO, fotoDoJornal, LARGURA_FOTO } from '../cena/foto'
import { heroi, LADO } from '../cena/heroi'
import type { ResultadoEnvio } from '../cena/imagem'
import { ALTURA_CENA, medirTela, mirar } from '../cena/janela'
import type { Folha, Ilustracao } from '../cena/quadrinhos'
import type { Rosto } from '../dados/regioes'
import { app } from './vivo'

/** Um quadro do atlas dentro do HTML. */
export function Sprite({ nome, escala = 2, apagado = false }: { nome: string; escala?: number; apagado?: boolean }) {
  const q = QUADROS[nome]
  if (!q) return null
  const [x, y, w, h, ox, oy, fw, fh] = q
  const px = (n: number): string => `${n * escala}px`
  return (
    <span class={apagado ? 'sprite sprite-apagado' : 'sprite'} style={{ width: px(fw), height: px(fh) }} aria-hidden="true">
      <i style={{ left: px(ox), top: px(oy), width: px(w), height: px(h), backgroundSize: `${px(larguraDoAtlas())} ${px(alturaDoAtlas())}`, backgroundPosition: `${px(-x)} ${px(-y)}` }} />
    </span>
  )
}

/** O cadeado do que ainda não abriu. `batida` conta as tentativas: a cada uma ele chacoalha. */
export function Cadeado({ batida }: { batida: number }) {
  return <span key={batida} class={batida ? 'cadeado cadeado-bateu' : 'cadeado'}><Sprite nome="i_cadeado" escala={2} /></span>
}

/** Ícone pequeno cresce, retrato grande fica do tamanho dele: tudo cabe no mesmo quadradinho de lista. */
export function escalaDe(nome: string): number {
  const q = QUADROS[nome]
  return q ? Math.max(1, Math.min(3, Math.floor(46 / Math.max(q[2], q[3])))) : 1
}

/** Um desenho do tamanho de uma skin. Só é refeito quando `de` muda. */
export function Estampa({ escala, de, pintar }: { escala: number; de: unknown[]; pintar: (g: Pincel) => void }) {
  const ref = useRef<HTMLCanvasElement>(null)
  useLayoutEffect(() => {
    const g = ref.current!.getContext('2d')!
    g.clearRect(0, 0, LADO, LADO)
    pintar(g)
  }, de)
  return <canvas ref={ref} class="retrato" width={LADO} height={LADO} style={{ width: `${LADO * escala}px`, height: `${LADO * escala}px` }} aria-hidden="true" />
}

/** A protagonista vestida, parada. */
export function Retrato({ skin, escala = 2, rosto, apagado = false }: { skin: string; escala?: number; rosto?: Rosto; apagado?: boolean }) {
  const { ciclo } = app.jogo.e
  const pintar = (g: Pincel): void => {
    g.drawImage(heroi({ skin, ciclo, rosto, comFiltro: true }), 0, 0)
    if (!apagado) return
    g.globalCompositeOperation = 'source-in'
    g.fillStyle = '#231c35'
    g.fillRect(0, 0, LADO, LADO)
    g.globalCompositeOperation = 'source-over'
  }
  return <Estampa escala={escala} de={[skin, ciclo, rosto, apagado]} pintar={pintar} />
}

/** A foto da capa de uma edição da Folha. */
export function Foto({ regiao, largura = LARGURA_FOTO, altura = ALTURA_FOTO, rotulo }: { regiao: number; largura?: number; altura?: number; rotulo?: string }) {
  const ref = useRef<HTMLCanvasElement>(null)
  const { capas, ciclo } = app.jogo.e
  const { skin } = capas[regiao]
  useEffect(() => { ref.current!.getContext('2d')!.drawImage(fotoDoJornal(regiao, { skin, ciclo }, largura, altura), 0, 0) }, [regiao, skin, ciclo])
  return <canvas ref={ref} width={largura} height={altura} role="img" aria-label={rotulo} aria-hidden={rotulo ? undefined : true} />
}

type BotaoProps = Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'onClick' | 'class'> & {
  class?: string
  tipo?: 'forte' | 'claro' | 'perigo'
  aoClicar: () => void
  desligado?: boolean
  foco?: boolean
  children: ComponentChildren
}

/** Botão de verdade. Depois de um clique de mouse solta o foco, pra barra de espaço continuar sendo da horta. */
export function Botao({ tipo = 'forte', aoClicar, desligado = false, foco = false, children, class: c = '', ...resto }: BotaoProps) {
  const ref = useRef<HTMLButtonElement>(null)
  useEffect(() => { if (foco) ref.current?.focus({ preventScroll: true }) }, [foco])
  return (
    <button {...resto} ref={ref} type="button" class={`botao botao-${tipo} ${c}`} aria-disabled={desligado} onClick={(ev) => { soltar(ev); if (!desligado) aoClicar(); else app.som.efeito('semSaldo') }}>
      {children}
    </button>
  )
}

const RESPOSTA: Record<ResultadoEnvio, string> = { enviado: 'Mandado', copiado: 'Baixou, e o link tá copiado', baixado: 'Baixou', cancelado: '' }

/** O botão que manda uma imagem. A resposta sai nele mesmo: com uma cena aberta, aviso só apareceria depois de ela fechar. */
export function MandarNoGrupo({ tipo, enviar }: { tipo?: 'forte' | 'claro'; enviar: () => Promise<ResultadoEnvio> }) {
  const [foi, setFoi] = useState('')
  const relogio = useRef(0)
  const mandar = async (): Promise<void> => {
    const r = await enviar()
    if (r === 'cancelado') return
    app.jogo.compartilhou()
    setFoi(RESPOSTA[r])
    window.clearTimeout(relogio.current)
    relogio.current = window.setTimeout(() => setFoi(''), 4000)
  }
  return (
    <>
      <Botao tipo={tipo} aoClicar={() => void mandar()}>{foi || 'Mandar no grupo'}</Botao>
      <span class="so-leitor" role="status">{foi}</span>
    </>
  )
}

/** Tira o foco quando o clique foi de mouse ou dedo (detail > 0). No teclado o foco fica onde está. */
export function soltar(ev: { detail: number; currentTarget: EventTarget | null }): void {
  if (ev.detail > 0) (ev.currentTarget as HTMLElement | null)?.blur()
}

export function Barra({ k, rotulo, tom = '' }: { k: number; rotulo?: string; tom?: string }) {
  const v = Math.max(0, Math.min(1, k))
  return (
    <span class={`barra ${tom}`} role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.floor(v * 100)} aria-label={rotulo}>
      <span style={{ transform: `scaleX(${v})` }} />
    </span>
  )
}

/** Altura mínima da barrinha, em pixels: menor que isso ninguém repara. */
const PUXADOR = 32

/** A barra de rolagem do celular só aparece rolando, e aí não conta que a página continua. Onde o navegador já deixa a dele à vista, a do jogo some. */
export function useRolagem(): { rolo: RefObject<HTMLDivElement | null>; trilho: RefObject<HTMLDivElement | null>; medir: () => void } {
  const rolo = useRef<HTMLDivElement>(null)
  const trilho = useRef<HTMLDivElement>(null)
  const medir = (): void => {
    const c = rolo.current
    const t = trilho.current
    // o navegador ainda entrega a última rolagem de uma tela que acabou de sair
    if (!c || !t) return
    const sobra = c.scrollHeight - c.clientHeight
    t.hidden = sobra < 8 || c.offsetWidth > c.clientWidth
    if (t.hidden) return
    const alto = Math.max(PUXADOR, (t.clientHeight * c.clientHeight) / c.scrollHeight)
    const puxador = t.firstElementChild as HTMLElement
    puxador.style.height = `${alto}px`
    puxador.style.transform = `translateY(${(t.clientHeight - alto) * Math.min(1, Math.max(0, c.scrollTop / sobra))}px)`
  }
  // o tamanho da página muda sozinho (cartaz novo, construção nova), então a conta é refeita a cada tique
  useLayoutEffect(medir)
  return { rolo, trilho, medir }
}

const semMovimento = matchMedia('(prefers-reduced-motion: reduce)')
export const calmo = (): boolean => semMovimento.matches

/** Daqui pra cima, vinte pixels já é letra miúda pra quem pediu. */
const PEDE_GRANDE = 1.3
/** Quantas vezes a letra normal a pessoa pede no aparelho. Cada navegador conta de um jeito: no computador é o tamanho padrão, no Android uma variável, no iPhone um estilo de texto. */
function letraDoAparelho(): number {
  const regua = document.body.appendChild(document.createElement('i'))
  const medir = (estilo: string, campo: 'fontSize' | 'width', normal: number): number => {
    regua.style.cssText = `position: absolute; ${estilo}`
    return parseFloat(getComputedStyle(regua)[campo]) / normal
  }
  const vezes = Math.max(
    medir('font-size: medium', 'fontSize', 16),
    medir('width: calc(16px * env(preferred-text-scale, 1))', 'width', 16),
    CSS.supports('font', '-apple-system-body') ? medir('font: -apple-system-body', 'fontSize', 17) : 1,
  )
  regua.remove()
  return vezes
}
let pedida = 0

/** No iPhone e no Safari, o que um site guarda some depois de uma semana sem visita. Escapa quem abre o jogo pela tela de início. */
export const esquece = (): boolean => CSS.supports('font', '-apple-system-body') && !matchMedia('(display-mode: standalone)').matches

/** Num monitor destes a fazenda cresce tanto que a letra de sempre some do lado dela. */
const monitorGrande = matchMedia('(min-width: 2200px) and (min-height: 1100px)')
/** O que a pessoa escolheu nas Opções ou, enquanto ela não escolhe, o que a tela e o aparelho dela já pedem. O desenho está em letra.css. */
export const letraGrande = (): boolean => app.jogo.e.opcoes.letraGrande ?? (monitorGrande.matches || (pedida ||= letraDoAparelho()) >= PEDE_GRANDE)

/** Rola a banca até uma construção ou melhoria e dá um pulinho nela. Espera um quadro: a aba pode ter acabado de trocar. */
export function mostrarItem(id: string): void {
  requestAnimationFrame(() => {
    const el = document.querySelector(`[data-item="${id}"]`)
    if (!el) return
    el.scrollIntoView({ block: 'center', inline: 'center', behavior: calmo() ? 'auto' : 'smooth' })
    if (!calmo()) el.animate([{}, { transform: 'translateY(-8px)' }, {}], { duration: 240, iterations: 2, delay: 260, easing: 'steps(3)' })
  })
}

/** Tela animada em pixel inteiro. `pintar` recebe o pincel já com a origem no meio da base. */
export function Ilustra({ pintar, rotulo, minW = 124, minH = 130, class: c = '' }: { pintar: Ilustracao; rotulo: string; minW?: number; minH?: number; class?: string }) {
  const ref = useRef<HTMLCanvasElement>(null)
  const atual = useRef(pintar)
  const inicio = useRef(0)
  if (atual.current !== pintar) {
    atual.current = pintar
    inicio.current = 0
  }
  useEffect(() => {
    const tela = ref.current!
    const g = tela.getContext('2d')!
    let id = 0
    let antes = 0
    const quadro = (agora: number): void => {
      id = requestAnimationFrame(quadro)
      if (antes) inicio.current += Math.min(0.1, (agora - antes) / 1000)
      antes = agora
      const { w, h } = medirTela(tela, minW, minH)
      const e = app.jogo.e
      const f: Folha = { g, w, h, hw: Math.floor(w / 2), topo: ALTURA_CENA - h, t: inicio.current, ciclo: e.ciclo, skin: e.skin, calmo: calmo() }
      g.imageSmoothingEnabled = false
      mirar(g, w, h)
      atual.current(f)
    }
    id = requestAnimationFrame(quadro)
    return () => cancelAnimationFrame(id)
  }, [minW, minH])
  return <div class={`ilustra ${c}`}><canvas ref={ref} role="img" aria-label={rotulo} /></div>
}

/** Texto que aparece letra por letra. Devolve o pedaço visível, se já acabou e um jeito de apressar. */
export function useDigitar(texto: string, porSegundo = 38, altura = 0): { visto: string; resto: string; pronto: boolean; apressar: () => void } {
  // o texto vai junto da conta: quando ele troca, a fala nova já nasce do zero, sem piscar inteira
  const [feito, setFeito] = useState({ texto: '', n: 0 })
  const relogio = useRef(0)
  const n = feito.texto === texto ? feito.n : 0
  const apressar = (): void => {
    window.clearInterval(relogio.current)
    setFeito({ texto, n: texto.length })
  }
  useEffect(() => {
    if (calmo()) { apressar(); return }
    let i = 0
    relogio.current = window.setInterval(() => {
      i++
      setFeito({ texto, n: i })
      const letra = texto[i - 1]
      if (letra && letra !== ' ' && i % 2 && altura) app.som.voz(altura)
      if (i >= texto.length) window.clearInterval(relogio.current)
    }, 1000 / porSegundo)
    return () => window.clearInterval(relogio.current)
  }, [texto, porSegundo, altura])
  return { visto: texto.slice(0, n), resto: texto.slice(n), pronto: n >= texto.length, apressar }
}

/** O texto inteiro ocupa espaço desde o começo: a caixa não cresce enquanto digita. */
export function Digitado({ visto, resto }: { visto: string; resto: string }) {
  return <><span aria-hidden="true">{visto}<span class="invisivel">{resto}</span></span><span class="so-leitor">{visto + resto}</span></>
}

/** Avança cena com espaço, enter ou toque em qualquer lugar. */
export function useAvancar(f: () => void): void {
  const ref = useRef(f)
  ref.current = f
  useEffect(() => {
    const tecla = (ev: KeyboardEvent): void => {
      if (ev.repeat || (ev.key !== ' ' && ev.key !== 'Enter')) return
      if ((ev.target as HTMLElement).closest('button, a, input, textarea, select')) return
      ev.preventDefault()
      ref.current()
    }
    window.addEventListener('keydown', tecla)
    return () => window.removeEventListener('keydown', tecla)
  }, [])
}
