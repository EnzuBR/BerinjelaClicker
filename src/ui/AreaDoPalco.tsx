// O palco e tudo que flutua por cima dele: placar, missão, bônus, letreiro, batalha e avisos.
import { useEffect, useLayoutEffect, useRef, useState } from 'preact/hooks'
import { Palco } from '../cena/palco'
import { nomeDoInimigo } from '../dados/historia'
import { legumeDoCiclo } from '../dados/legumes'
import { missaoAtual, PREMIO_MISSAO } from '../dados/missoes'
import { proximaNoticia } from '../dados/noticias'
import { PROPOSTAS, REGIOES } from '../dados/regioes'
import { DEDO_VEZES, producao, SAFRA_VEZES } from '../jogo/economia'
import type { TipoBonus } from '../jogo/estado'
import { TEMPO_VOTO, type Luta } from '../jogo/luta'
import type { ResultadoLuta } from '../jogo/motor'
import { curto, longo } from '../jogo/numeros'
import { Barra, Botao, calmo, soltar, Sprite } from './pecas'
import { app, fala, fazendaCoberta, irPara, tirarAviso, ui, useTique } from './vivo'

export function AreaDoPalco() {
  useTique('lento')
  const ref = useRef<HTMLCanvasElement>(null)
  useEffect(() => { app.palco = new Palco(ref.current!, app.jogo) }, [])
  return (
    <main class="palco">
      <div class="palco-tela"><canvas ref={ref} role="img" aria-label="A fazenda. Clique, ou aperte espaço, pra colher." /></div>
      {fazendaCoberta() && <button type="button" class="ver-fazenda" aria-label="Voltar pra fazenda" onClick={() => irPara('horta')} />}
      <Placar />
      <Missao />
      <Bonus />
      <LutaTopo />
      <LutaBase />
      <Desfecho />
      <Letreiro />
    </main>
  )
}

function Placar() {
  useTique('rapido')
  const e = app.jogo.e
  const legume = legumeDoCiclo(e.ciclo)
  return (
    <div class="placar">
      <p class="placar-total"><Sprite nome="i_berinjela" escala={2} /><span class="largo">{longo(e.berinjelas)}</span><span class="estreito">{curto(e.berinjelas)}</span></p>
      <p class="placar-taxa"><span class="largo">{legume.varios},</span> {curto(producao(e))} por segundo</p>
      <p class="placar-gemas"><Sprite nome="i_gema" escala={1} /><span>{curto(e.gemas)}</span></p>
    </div>
  )
}

function Missao() {
  useTique('lento')
  const m = missaoAtual(app.jogo.e)
  const ir = m.aba
  const conta = `${curto(m.feito)}/${curto(m.alvo)}`
  const miolo = (
    <>
      <span class="missao-topo"><span>Missão {m.numero}</span><span class="missao-premio">{curto(PREMIO_MISSAO)} <Sprite nome="i_gema" escala={1} /></span><span class="missao-conta">{conta}</span></span>
      <span class="missao-texto">{fala(m.texto)}</span>
      <span class="missao-barra"><Barra k={m.feito / m.alvo} rotulo="Progresso da missão" /><span>{conta}</span></span>
    </>
  )
  return ir ? <button type="button" class="missao" onClick={(ev) => { soltar(ev); irPara(ir) }}>{miolo}</button> : <div class="missao">{miolo}</div>
}

const BONUS: Record<TipoBonus, [string, string]> = {
  safra: ['Safra Boa', `produção ${SAFRA_VEZES}x`],
  dedo: ['Dedo de Ouro', `clique ${DEDO_VEZES}x`],
  xepa: ['Hora da Xepa', 'tudo 25% mais barato'],
}
function Bonus() {
  useTique('rapido')
  const { bonus } = app.jogo.e
  if (!bonus.length) return null
  return (
    <ul class="bonus" aria-label="Efeitos ativos">
      {bonus.map((b) => (
        <li key={b.tipo}><strong>{BONUS[b.tipo][0]}</strong><b>{Math.ceil(b.resta)}s</b><span class="bonus-faz">{BONUS[b.tipo][1]}</span><Barra k={b.resta / b.total} /></li>
      ))}
    </ul>
  )
}

// ------------------------------------------------------------------ letreiro de notícias
function Letreiro() {
  const recentes = useRef<string[]>([])
  const passar = (): { texto: string; n: number } => {
    const crua = proximaNoticia(app.jogo.e, recentes.current, Math.random)
    recentes.current = [...recentes.current, crua].slice(-14)
    return { texto: fala(crua), n: recentes.current.length + Math.random() }
  }
  const [nota, setNota] = useState(passar)
  const parado = calmo()
  useEffect(() => {
    if (!parado) return
    const id = window.setTimeout(() => setNota(passar()), 9000)
    return () => window.clearTimeout(id)
  }, [nota, parado])
  return (
    <button type="button" class="letreiro" title="Próxima notícia" onClick={(ev) => { soltar(ev); setNota(passar()) }}>
      <span key={nota.n} class="letreiro-texto" style={{ animationDuration: `${7 + nota.texto.length * 0.125}s` }} onAnimationEnd={() => setNota(passar())}>{nota.texto}</span>
    </button>
  )
}

// ------------------------------------------------------------------ batalha
/** Na última cozinha, quando ela cansa, some tudo que lembra um jogo. */
const calou = (l: Luta): boolean => l.truque === 'ultima' && l.fase >= 2

function LutaTopo() {
  useTique('rapido')
  const { jogo } = app
  const l = jogo.luta
  const ref = useRef<HTMLDivElement>(null)
  // o palco escreve por baixo daqui e precisa saber onde as barras acabam
  useLayoutEffect(() => {
    const el = ref.current
    if (el && app.palco) app.palco.barras = el.offsetTop + el.offsetHeight
  }, [!l, innerWidth, innerHeight])
  // venceu: não sobrou ninguém pra ter barra. Perdeu: a barra parada mostra quanto faltava
  if (!l || calou(l) || jogo.resultado?.venceu) return null
  const nome = nomeDoInimigo(l.regiao, l.etapa, jogo.e.ciclo)
  const veto = l.alvos.find((a) => a.tipo === 'veto')
  const aperto = l.correndo && l.tempo <= 8
  return (
    <>
      <div class="luta-topo" ref={ref}>
        <p class="luta-nome"><strong>{nome}</strong><span>{curto(l.hp)}</span></p>
        <Barra tom="barra-vida" k={l.hp / l.hpMax} rotulo={`Resistência de ${nome}`} />
        {!l.fim && <p class={aperto ? 'luta-tempo luta-aperto' : 'luta-tempo'}><Sprite nome="i_ampulheta" escala={2} /><span>{Math.ceil(l.tempo)}s</span><Barra tom="barra-tempo" k={l.tempo / l.tempoMax} rotulo="Tempo" /></p>}
      </div>
      {veto && <div class="proposta" role="status"><strong>Em votação</strong><p>{fala(PROPOSTAS[l.proposta].texto)}</p><Barra k={1 - veto.idade / TEMPO_VOTO} /></div>}
    </>
  )
}

function LutaBase() {
  useTique('lento')
  const { jogo } = app
  const l = jogo.luta
  if (!l) return null
  return (
    <div class={l.fim || calou(l) ? 'luta-base luta-calada' : 'luta-base'}>
      <p class="luta-dica">{l.chefe ? fala(REGIOES[l.regiao].chefe.dica) : 'Clique sem dó. A fazenda bate junto.'}</p>
      <Botao tipo="claro" aoClicar={() => jogo.fugir()}>Fugir</Botao>
    </div>
  )
}

const ATE_O_CHEFE = ['', 'Faltam dois antes do chefe.', 'Falta um antes do chefe.', 'Agora só falta o chefe.']

/** O que dizer depois de uma briga: o que vem agora, ou o que faltou. `da`: o próximo está ao alcance. */
function recado(r: ResultadoLuta, etapa: number, da: boolean): string {
  if (r.venceu) return da ? ATE_O_CHEFE[etapa] : 'O próximo é osso. Cresça a horta antes.'
  const pct = Math.max(1, Math.round(r.faltou * 100))
  if (pct < 15) return `Faltou só ${pct}% da resistência. Quase.`
  return `Faltaram ${pct}% da resistência. ${!da ? 'Cresça a horta e volte.' : r.etapa >= 3 ? 'Força você tem, falta jeito.' : 'Dá pra ir de novo.'}`
}

/** O fim de uma escaramuça, ou de qualquer derrota: a faixa toma o lugar da dica, conta como foi, espera uns segundos e sai sozinha. */
function Desfecho() {
  useTique('rapido')
  const { jogo } = app
  const r = jogo.resultado
  if (!r) return null
  const e = jogo.e
  const d = jogo.veredito()
  const da = d === 'moleza' || d === 'parelho'
  const proximo = nomeDoInimigo(e.regioes, e.etapa, e.ciclo)
  const ler = (parado: boolean) => (ev: PointerEvent): void => { if (ev.pointerType === 'mouse') r.parado = parado }
  return (
    <section class="desfecho" aria-label={r.venceu ? 'Vitória' : 'Derrota'} onPointerEnter={ler(true)} onPointerLeave={ler(false)}>
      <span class="desfecho-tempo" style={{ transform: `scaleX(${Math.max(0, r.resta / r.total)})` }} />
      <div class="desfecho-texto">
        <h2>{r.venceu ? `${nomeDoInimigo(r.regiao, r.etapa, e.ciclo)} já era` : 'Não foi dessa vez'}</h2>
        <p>{recado(r, e.etapa, da)}</p>
      </div>
      {r.venceu && (
        <ul class="ganhos">
          <li><Sprite nome="i_berinjela" escala={2} /><span>+{curto(r.berinjelas)}</span></li>
          <li><Sprite nome="i_gema" escala={2} /><span>+{curto(r.gemas)}</span></li>
        </ul>
      )}
      <Botao foco tipo={da ? 'forte' : 'claro'} aoClicar={() => jogo.lutar()}>{!r.venceu ? 'Tentar de novo' : e.etapa >= 3 ? `Encarar ${proximo}` : `Próximo: ${proximo}`}</Botao>
      <button type="button" class="fechar" aria-label="Voltar pra horta" title="Voltar pra horta" onClick={() => jogo.fecharResultado()}><Sprite nome="i_xis" escala={2} /></button>
    </section>
  )
}

// ------------------------------------------------------------------ avisos
export function Avisos() {
  useTique('lento')
  return (
    <div class="avisos" role="status">
      {ui.avisos.map((a) => (
        <button key={a.id} type="button" class={`aviso aviso-${a.tipo}${a.oficial ? ' aviso-oficial' : ''}`} onClick={() => tirarAviso(a.id)}>
          {a.icone && <Sprite nome={a.icone} escala={a.tipo === 'recado' ? 1 : 2} />}
          <span><strong>{a.titulo}</strong>{a.texto && <span>{a.texto}</span>}</span>
        </button>
      ))}
    </div>
  )
}
