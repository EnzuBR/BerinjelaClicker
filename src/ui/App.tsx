// A moldura do jogo: palco de um lado, banca do outro, cenas por cima.
import { useEffect, useLayoutEffect, useRef } from 'preact/hooks'
import { quadroSolto } from '../cena/atlas'
import { GENES } from '../dados/genetica'
import { paginaNova } from '../dados/historia'
import { missaoAtual, PORTAS, type Porta } from '../dados/missoes'
import { reformasAbertas, toldo } from '../dados/reformas'
import { atoDaRegiao, QTD_REGIOES } from '../dados/regioes'
import * as eco from '../jogo/economia'
import { viu } from '../jogo/estado'
import { AreaDoPalco, Avisos } from './AreaDoPalco'
import { CartaoDoCaso } from './Caso'
import { CenaAtual } from './Cenas'
import { Embalo } from './embalo'
import { Horta } from './Horta'
import { alternarMudo, Mais } from './Mais'
import { Mundo } from './Mundo'
import { Botao, Cadeado, calmo, letraGrande, soltar, Sprite, useRolagem } from './pecas'
import { Planilha } from './Planilha'
import { Reformas, Skins } from './Skins'
import { Titulo } from './Titulo'
import { Trofeus } from './Trofeus'
import { voltarUm } from './volta'
import { app, baterNaPorta, disfarcar, irPara, largarBriga, mudar, naHorta, perguntarFuga, ui, useTique, type Aba } from './vivo'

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

/** Tocar na aba em que já se está volta pro começo dela. */
function entrar(s: Secao): void {
  if (trancada(s)) return baterNaPorta(s.id, s.porta!.quando(app.jogo.e))
  if (ui.aba === s.id && ui.pagina === 'menu') document.querySelector('.conteudo')?.scrollTo({ top: 0, behavior: calmo() ? 'auto' : 'smooth' })
  irPara(s.id)
}

/** A única aba com "!": onde vale a pena a pessoa olhar agora. Duas chamando ao mesmo tempo não chamam ninguém. */
function quemChama(): Aba | null {
  const e = app.jogo.e
  if (missaoAtual(e).aba === 'skins') return 'skins'
  if (e.regioes >= QTD_REGIOES || app.jogo.luta || !PORTAS.batalha.aberta(e)) return null
  return app.jogo.veredito().chama ? 'batalha' : null
}

const CONTA: Partial<Record<Aba, [uma: string, varias: string]>> = { horta: ['melhoria pra comprar', 'melhorias pra comprar'], skins: ['novidade', 'novidades'], trofeus: ['novo', 'novos'], mais: ['novidade', 'novidades'] }

/** O número na aba: o que espera a pessoa lá dentro e ela não está vendo agora. */
function quantos(aba: Aba): number {
  const e = app.jogo.e
  // com a banca rolada pra baixo os cartazes também ficam fora de vista
  if (aba === 'horta' ? naHorta() && !ui.longe : ui.aba === aba) return 0
  switch (aba) {
    case 'horta': return eco.melhoriasVisiveis(e).filter((m) => e.berinjelas >= eco.custoMelhoria(e, m)).length
    case 'skins': return Number(reformasAbertas(e) && !viu(e, 'reformas'))
    case 'trofeus': return e.conquistas.length - e.trofeusVistos
    case 'mais': return Number(paginaNova(e)) + (e.ciclo > 1 ? GENES.filter((g) => !e.genes.includes(g.id) && e.sementes >= g.custo).length : 0)
    default: return 0
  }
}

function Abas() {
  useTique('lento')
  const chama = quemChama()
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
        const n = quantos(id)
        return (
          <button
            key={id} type="button" aria-current={ui.aba === id ? 'page' : undefined}
            class={['aba', chama === id && ui.aba !== id && 'aba-chama', !conhecidas.current?.has(id) && 'aba-nova'].filter(Boolean).join(' ')}
            onClick={(ev) => { soltar(ev); entrar(s) }}
          >
            <Sprite nome={icone} escala={2} /><span>{nome}</span>
            {n > 0 && <b class="aba-conta" aria-label={`${n} ${CONTA[id]![n > 1 ? 1 : 0]}`}>{n}</b>}
          </button>
        )
      })}
      {batida && onde >= 0 && <div key={batida.n} class="resposta" style={{ '--aba': onde }} aria-hidden="true"><p>{batida.diz}</p></div>}
    </nav>
  )
}

/** rolou mais que isto na horta, e os cartazes de melhoria já saíram da tela */
const LONGE = 100

function Conteudo() {
  useTique('lento')
  const { rolo, trilho, medir } = useRolagem()
  const pagina = ui.aba + ui.pagina
  const rolou = (): void => {
    medir()
    const longe = naHorta() && rolo.current!.scrollTop > LONGE
    if (longe !== ui.longe) mudar({ longe })
  }
  return (
    <>
      <div class="conteudo" key={pagina} ref={rolo} tabIndex={-1} onScroll={rolou}>
        {naHorta() ? <Horta /> : ui.aba === 'batalha' ? <Mundo /> : ui.aba === 'skins' ? ui.pagina === 'reformas' ? <Reformas /> : <Skins /> : ui.aba === 'trofeus' ? <Trofeus /> : <Mais />}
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
      if (ev.ctrlKey || ev.metaKey || ev.altKey || ui.outraAba) return
      // o chefe não espera: esta vale na capa, no meio da briga e no meio da conversa
      if ((ev.key === 'p' || ev.key === 'P') && !ev.repeat && !alvo.closest('textarea')) return disfarcar(true)
      if (jogo.noTitulo) return
      if (ev.key === 'Escape') {
        if (voltarUm()) return
        // sem nada aberto, solta a banca e o espaço volta a ser da horta. No meio da briga, com a banca já solta, é o "Fugir"
        if (jogo.luta && !jogo.luta.fim && !alvo.closest('button, a, input')) largarBriga()
        else alvo.blur()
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
      if (ui.planilha || (tecla && ![' ', 'Enter', 'x', 'X'].includes(ev.key))) return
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
      if (ui.planilha) return
      const { luta } = app.jogo
      const agora = performance.now()
      // no meio dela só o "Fugir" espera: comprar correndo faz parte. No primeiro instante a banca também, que ela acabou de virar horta
      if (luta && !luta.fim && luta.decorrido > 0.6 && !(ev.target as Element).closest('.luta-base')) return
      if (embalo.vale(agora) && agora - saiu >= 300) return
      segurar(ev)
      if (luta && !luta.fim && luta.decorrido > 0.6) perguntarFuga()
      // o botão mostra que sentiu, e que ainda não é a hora
      if (!calmo()) (ev.target as Element).closest('.botao')?.animate([{ transform: 'translateX(-4px)' }, { transform: 'translateX(4px)' }], { duration: 160, easing: 'steps(2, jump-none)' })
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
  /** conversa na horta mesmo: a fazenda volta pra frente de qualquer página */
  const prosa = !jogo.noTitulo && c?.tipo === 'prosa'
  const classes = ['app', jogo.noTitulo && 'no-titulo', jogo.luta && 'em-luta', conversando && 'em-conversa', prosa && 'em-prosa', !jogo.luta && !conversando && !prosa && !naHorta() && 'folheando'].filter(Boolean).join(' ')
  // o atributo muda as cores da banca: feira, propaganda e noite
  const ato = atoDaRegiao(c?.tipo === 'conquista' || c?.tipo === 'jornal' ? c.regiao : e.regioes)
  useEffect(() => { document.documentElement.dataset.ato = String(ato) }, [ato])
  const grande = letraGrande()
  useLayoutEffect(() => { document.documentElement.toggleAttribute('data-letra-grande', grande) }, [grande])
  // o pano sai do atlas, que é de onde vem o da barraca lá na horta: os dois são sempre o mesmo
  const pano = toldo(ato, e.tinta)
  useLayoutEffect(() => { document.documentElement.style.setProperty('--toldo', `url(${quadroSolto(pano).toDataURL()})`) }, [pano, e.ciclo])
  return (
    <>
      <div class={classes} inert={coberto && !jogo.noTitulo}>
        <AreaDoPalco />
        <div class="toldo"><p class="tabuleta">{ui.grafia} Clicker</p><BotaoDeSom /></div>
        <Abas />
        <Conteudo />
        <CartaoDoCaso />
        <Avisos />
        {ui.semSalvar && <p class="faixa-aviso" role="alert">Este navegador não deixou salvar. Copie o salvamento em Mais, Opções. <button type="button" onClick={() => mudar({ semSalvar: false })}>Entendi</button></p>}
      </div>
      {jogo.noTitulo && <Titulo />}
      <CenaAtual />
      {ui.outraAba && <OutraAba />}
      {ui.planilha && <Planilha />}
    </>
  )
}
