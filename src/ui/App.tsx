// A moldura do jogo: palco de um lado, banca do outro, cenas por cima.
import { useEffect, useLayoutEffect, useRef } from 'preact/hooks'
import { missaoAtual, PORTAS, type Porta } from '../dados/missoes'
import { atoDaRegiao, QTD_REGIOES } from '../dados/regioes'
import { AreaDoPalco, Avisos } from './AreaDoPalco'
import { CenaAtual } from './Cenas'
import { Embalo } from './embalo'
import { Horta } from './Horta'
import { alternarMudo, Mais } from './Mais'
import { Mundo } from './Mundo'
import { Botao, Cadeado, soltar, Sprite } from './pecas'
import { Skins } from './Skins'
import { Titulo } from './Titulo'
import { Trofeus } from './Trofeus'
import { voltarUm } from './volta'
import { app, baterNaPorta, irPara, mudar, ui, useTique, type Aba } from './vivo'

interface Secao {
  id: Aba
  nome: string
  icone: string
  /** só as que abrem no meio da história */
  porta?: Porta
}
const ABAS: Secao[] = [
  { id: 'horta', nome: 'Horta', icone: 'i_cesta' },
  { id: 'batalha', nome: 'Batalha', icone: 'i_espada', porta: PORTAS.batalha },
  { id: 'skins', nome: 'Skins', icone: 'i_camiseta', porta: PORTAS.skins },
  { id: 'trofeus', nome: 'Troféus', icone: 'i_trofeu', porta: PORTAS.trofeus },
  { id: 'mais', nome: 'Mais', icone: 'i_mais' },
]
const trancada = ({ porta }: Secao): boolean => Boolean(porta && !porta.aberta(app.jogo.e))
const entrar = (s: Secao): void => (trancada(s) ? baterNaPorta(s.id, s.porta!.quando(app.jogo.e)) : irPara(s.id))

/** A única aba com "!": onde vale a pena a pessoa olhar agora. Duas chamando ao mesmo tempo não chamam ninguém. */
function quemChama(): Aba | null {
  const e = app.jogo.e
  if (missaoAtual(e).aba === 'skins') return 'skins'
  if (e.regioes >= QTD_REGIOES || app.jogo.luta || !PORTAS.batalha.aberta(e)) return null
  const d = app.jogo.veredito()
  return d === 'moleza' || d === 'parelho' ? 'batalha' : null
}

function Abas() {
  useTique('lento')
  const e = app.jogo.e
  const chama = quemChama()
  const trofeus = e.conquistas.length - e.trofeusVistos
  // a aba que abre no meio da partida dá um pulinho; as que já estavam, não
  const conhecidas = useRef<Set<Aba> | null>(null)
  conhecidas.current ??= new Set(ABAS.filter((a) => !trancada(a)).map((a) => a.id))
  const { batida } = ui
  const onde = ABAS.findIndex((a) => a.id === batida?.aba && trancada(a))
  return (
    <nav class="abas" aria-label="Seções">
      {ABAS.map((s) => {
        const { id, nome, icone } = s
        if (trancada(s)) return (
          <button key={`${id}?`} type="button" class="aba aba-trancada" aria-disabled="true" aria-label={`${nome}, ainda trancada`} onClick={(ev) => { soltar(ev); entrar(s) }}>
            <Cadeado batida={batida?.aba === id ? batida.n : 0} /><span>{nome}</span>
          </button>
        )
        return (
          <button
            key={id} type="button" aria-current={ui.aba === id ? 'page' : undefined}
            class={['aba', chama === id && ui.aba !== id && 'aba-chama', !conhecidas.current?.has(id) && 'aba-nova'].filter(Boolean).join(' ')}
            onClick={(ev) => { soltar(ev); entrar(s) }}
          >
            <Sprite nome={icone} escala={2} /><span>{nome}</span>
            {id === 'trofeus' && ui.aba !== id && trofeus > 0 && <b class="aba-conta" aria-label={`${trofeus} novos`}>{trofeus}</b>}
          </button>
        )
      })}
      {batida && onde >= 0 && <div key={batida.n} class="resposta" style={{ '--aba': onde }} aria-hidden="true"><p>{batida.diz}</p></div>}
    </nav>
  )
}

/** Altura mínima da barrinha, em pixels: menor que isso ninguém repara. */
const PUXADOR = 32

function Conteudo() {
  useTique('lento')
  const ref = useRef<HTMLDivElement>(null)
  const trilho = useRef<HTMLDivElement>(null)
  const pagina = ui.aba + ui.pagina
  /** A barra de rolagem do celular só aparece rolando, e aí não conta que a página continua. Onde o navegador já deixa a dele à vista, a do jogo some. */
  const medir = (): void => {
    const c = ref.current!
    const t = trilho.current!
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
  return (
    <>
      <div class="conteudo" key={pagina} ref={ref} tabIndex={-1} onScroll={medir}>
        {ui.aba === 'horta' ? <Horta /> : ui.aba === 'batalha' ? <Mundo /> : ui.aba === 'skins' ? <Skins /> : ui.aba === 'trofeus' ? <Trofeus /> : <Mais />}
      </div>
      <div class="rolagem" ref={trilho} hidden aria-hidden="true"><i /></div>
    </>
  )
}

function BotaoDeSom() {
  useTique('lento')
  const o = app.jogo.e.opcoes
  const mudo = o.musica === 0 && o.efeitos === 0
  return <button type="button" class="som" aria-label={mudo ? 'Ligar o som' : 'Desligar o som'} onClick={(ev) => { soltar(ev); alternarMudo() }}><Sprite nome={mudo ? 'i_som_mudo' : 'i_som'} escala={2} /></button>
}

/** Atalhos que valem em qualquer lugar, menos dentro de campo de texto. */
function useTeclado(): void {
  useEffect(() => {
    const tecla = (ev: KeyboardEvent): void => {
      const { jogo } = app
      const alvo = ev.target as HTMLElement
      if (ev.ctrlKey || ev.metaKey || ev.altKey || jogo.noTitulo || ui.outraAba) return
      if (ev.key === 'Escape') {
        // no meio da briga quem foge é o botão. Sem nada aberto, solta a banca e o espaço volta a ser da horta
        if (!(jogo.luta && !jogo.luta.fim) && !voltarUm()) alvo.blur()
        return
      }
      if (jogo.cena || alvo.closest('textarea')) return
      if (ev.key === ' ') {
        if (alvo.closest('button, a, input')) return
        ev.preventDefault()
        if (!ev.repeat) jogo.clicar()
      } else if (ev.key === 'x' || ev.key === 'X') { if (!ev.repeat) jogo.clicarAlvo() } else if (ev.key === 'm' || ev.key === 'M') alternarMudo()
      else if (ev.key >= '1' && ev.key <= '5') {
        entrar(ABAS[Number(ev.key) - 1])
        // o foco vai junto: quem abre as skins pelo 3 já está nelas
        requestAnimationFrame(() => document.querySelector<HTMLElement>('.conteudo')?.focus({ preventScroll: true }))
      }
    }
    window.addEventListener('keydown', tecla)
    return () => window.removeEventListener('keydown', tecla)
  }, [])
}

/** Segura o clique de quem ainda está martelando por causa da tela de antes (embalo.ts). */
function useEmbalo(): void {
  useEffect(() => {
    const embalo = new Embalo()
    /** quando a cena da briga saiu da tela: o que estava embaixo dela não pode levar o toque que era pra ela */
    let saiu = -Infinity
    const largar = app.jogo.ouvir((ev) => { if (ev.tipo === 'lutaFechou') saiu = performance.now() })
    const segurar = (ev: Event): void => { ev.preventDefault(); ev.stopPropagation() }
    const bateu = (ev: PointerEvent | KeyboardEvent): void => {
      const tecla = 'key' in ev
      if (tecla && ![' ', 'Enter', 'x', 'X'].includes(ev.key)) return
      const agora = performance.now()
      const { luta, cena, noTitulo } = app.jogo
      const naBriga = luta !== null && !luta.fim
      const onde = noTitulo ? 'titulo' : cena?.tipo ?? (naBriga ? 'briga' : luta ? 'resultado' : 'horta')
      const botao = (ev.target as Element).closest('button, a, input, textarea')
      if (onde === 'horta' && !botao) return embalo.colher(agora, onde)
      const preso = embalo.bater(agora, onde, naBriga && !botao)
      // fora da briga a tecla passaria a fala ou apertaria o botão em foco
      if (preso && tecla && !naBriga) segurar(ev)
    }
    const clicou = (ev: MouseEvent): void => {
      const { luta } = app.jogo
      const agora = performance.now()
      // no meio dela só o "Fugir" espera: comprar correndo faz parte. No primeiro instante a banca também, que ela acabou de virar horta
      if (luta && !luta.fim && luta.decorrido > 0.6 && !(ev.target as Element).closest('.luta-base')) return
      if (!embalo.vale(agora) || agora - saiu < 300) segurar(ev)
    }
    window.addEventListener('pointerdown', bateu, true)
    window.addEventListener('keydown', bateu, true)
    window.addEventListener('click', clicou, true)
    return () => {
      largar()
      window.removeEventListener('pointerdown', bateu, true)
      window.removeEventListener('keydown', bateu, true)
      window.removeEventListener('click', clicou, true)
    }
  }, [])
}

function OutraAba() {
  return (
    <div class="cortina ausencia" role="dialog" aria-modal="true" aria-label="Jogo aberto em outra aba">
      <div class="bilhete">
        <h2>A horta está em outra aba</h2>
        <p>Pra não salvar uma partida por cima da outra, esta aqui parou.</p>
        <Botao foco aoClicar={() => location.reload()}>Jogar nesta</Botao>
      </div>
    </div>
  )
}

export function App() {
  useTique('lento')
  useTeclado()
  useEmbalo()
  const { jogo } = app
  const e = jogo.e
  const c = jogo.cena
  const coberto = jogo.noTitulo || ui.outraAba || (c !== undefined && c.tipo !== 'dialogo')
  const conversando = !jogo.noTitulo && c?.tipo === 'dialogo'
  const classes = ['app', jogo.noTitulo && 'no-titulo', jogo.luta && 'em-luta', conversando && 'em-conversa', !jogo.luta && !conversando && ui.aba !== 'horta' && 'folheando'].filter(Boolean).join(' ')
  // o atributo muda as cores da banca: feira, propaganda e noite
  const ato = atoDaRegiao(c?.tipo === 'conquista' || c?.tipo === 'jornal' ? c.regiao : e.regioes)
  useEffect(() => { document.documentElement.dataset.ato = String(ato) }, [ato])
  return (
    <>
      <div class={classes} inert={coberto && !jogo.noTitulo}>
        <AreaDoPalco />
        <div class="toldo"><p class="tabuleta">{ui.grafia} Clicker</p><BotaoDeSom /></div>
        <Abas />
        <Conteudo />
        <Avisos />
        {ui.semSalvar && <p class="faixa-aviso" role="alert">Este navegador não deixou salvar. Copie o salvamento em Mais, Opções. <button type="button" onClick={() => mudar({ semSalvar: false })}>Entendi</button></p>}
      </div>
      {jogo.noTitulo && <Titulo />}
      <CenaAtual />
      {ui.outraAba && <OutraAba />}
    </>
  )
}
