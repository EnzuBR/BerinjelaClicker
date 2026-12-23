// O palco e tudo que flutua por cima dele: placar, missão, bônus, letreiro, batalha e avisos.
import { useEffect, useLayoutEffect, useRef, useState } from 'preact/hooks'
import { DOURADA, Palco } from '../cena/palco'
import { chefeNaFrase, nomeDoInimigo } from '../dados/historia'
import { legumeDoCiclo } from '../dados/legumes'
import { MISSAO_PLACA, missaoAtual } from '../dados/missoes'
import { proximaNoticia } from '../dados/noticias'
import { PROPOSTAS, REGIOES } from '../dados/regioes'
import { producao } from '../jogo/economia'
import { TEMPO_VOTO, type Luta } from '../jogo/luta'
import type { ResultadoLuta } from '../jogo/motor'
import { curto, de, longo } from '../jogo/numeros'
import { Barra, Botao, calmo, mostrarItem, soltar, Sprite } from './pecas'
import { app, fala, fazendaCoberta, irPara, tirarAviso, ui, useTique, type Aba } from './vivo'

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
  const rende = curto(producao(e))
  return (
    <div class="placar">
      <p class="placar-total"><Sprite nome="i_berinjela" escala={2} /><span class="largo">{longo(e.berinjelas)}</span><span class="estreito">{curto(e.berinjelas)}</span></p>
      <p class="placar-taxa"><span class="largo">{de(e.berinjelas)}{legume.varios}, {rende} por segundo</span><span class="estreito">{rende}/s</span></p>
      <p class="placar-gemas" key={e.gemas}><Sprite nome="i_gema" escala={1} /><span>{curto(e.gemas)}</span></p>
    </div>
  )
}

/** Missão que se resolve em outra página leva o nome dela no cartão. */
const FORA: Partial<Record<Aba, string>> = { batalha: 'Batalha', skins: 'Skins', mais: 'Banco' }
const nomeDaMissao = (numero: number | null): string => (numero === null ? 'Extra' : `Missão ${numero}`)

/** A missão cumprida comemora aqui mesmo por um instante, e a próxima toma o lugar. */
function Missao() {
  useTique('lento')
  const feita = ui.cumprida
  if (feita) return (
    <div class="missao missao-feita">
      <span class="missao-n"><Sprite nome="i_certo" escala={1} /> {feita.quantas > 1 ? `${feita.quantas} missões` : nomeDaMissao(feita.numero)}</span>
      <span class="missao-premio">+{curto(feita.premio)} <Sprite nome="i_gema" escala={1} /></span>
      <span class="missao-texto">{feita.texto}</span>
    </div>
  )
  const { jogo } = app
  const m = missaoAtual(jogo.e)
  const placa = m.numero === MISSAO_PLACA + 1
  const la = m.aba === ui.aba && (m.pagina ?? ui.pagina) === ui.pagina
  const acao = placa ? 'Ler' : m.aba && !la && FORA[m.aba]
  const ir = (): void => {
    if (placa) return jogo.lerPlaca()
    irPara(m.aba!, m.pagina)
    if (m.item) mostrarItem(m.item)
  }
  const classe = jogo.pingos.length ? 'missao missao-atras' : 'missao'
  const miolo = (
    <>
      <span class="missao-n">{nomeDaMissao(m.numero)}</span>
      <span class="missao-premio">{curto(m.premio)} <Sprite nome="i_gema" escala={1} /></span>
      <span class="missao-texto">{fala(m.texto)}</span>
      {m.alvo > 1 && <Barra k={m.feito / m.alvo} rotulo="Progresso da missão" />}
      {m.alvo > 1 && <span class="missao-conta">{curto(m.feito)}/{curto(m.alvo)}</span>}
      {acao && <span class="missao-ir">{acao}</span>}
    </>
  )
  return m.aba || placa ? <button type="button" class={classe} key={m.numero ?? 'extra'} onClick={(ev) => { soltar(ev); ir() }}>{miolo}</button> : <div class={classe} key={m.numero ?? 'extra'}>{miolo}</div>
}

function Bonus() {
  useTique('rapido')
  const { bonus } = app.jogo.e
  if (!bonus.length) return null
  return (
    <ul class="bonus" aria-label="Efeitos ativos">
      {bonus.map((b) => (
        <li key={b.tipo}><strong>{DOURADA[b.tipo][0]}</strong><b>{Math.ceil(b.resta)}s</b><span class="bonus-faz">{DOURADA[b.tipo][1]}</span><Barra k={b.resta / b.total} /></li>
      ))}
    </ul>
  )
}

// ------------------------------------------------------------------ letreiro de notícias, onde o narrador também dá palpite
function Letreiro() {
  const recentes = useRef<string[]>([])
  const passar = (): { texto: string; n: number; narrador: boolean } => {
    const nota = ui.notas.shift()
    if (nota) return { texto: nota, n: Math.random(), narrador: true }
    const crua = proximaNoticia(app.jogo.e, recentes.current, Math.random, new Date(app.jogo.agora()))
    recentes.current = [...recentes.current, crua].slice(-14)
    return { texto: fala(crua), n: recentes.current.length + Math.random(), narrador: false }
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
      <span key={nota.n} class={nota.narrador ? 'letreiro-texto letreiro-narrador' : 'letreiro-texto'} style={{ animationDuration: `${7 + nota.texto.length * 0.125}s` }} onAnimationEnd={() => setNota(passar())}>{nota.texto}</span>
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
  // meio segundo a menos: é o que falta pro tempo arredondado ainda ficar abaixo do outro
  const { desafio } = jogo.e
  const resta = l.chefe && desafio?.regiao === l.regiao ? Math.ceil(desafio.segundos - 0.5 - l.decorrido) : 0
  return (
    <>
      <div class="luta-topo" ref={ref}>
        <p class="luta-nome"><strong>{nome}</strong><span>{curto(l.hp)}</span></p>
        <Barra tom="barra-vida" k={l.hp / l.hpMax} rotulo={`Resistência: ${nome}`} />
        {!l.fim && <p class={aperto ? 'luta-tempo luta-aperto' : 'luta-tempo'}><Sprite nome="i_ampulheta" escala={2} /><span>{Math.ceil(l.tempo)}s</span><Barra tom="barra-tempo" k={l.tempo / l.tempoMax} rotulo="Tempo" />{resta > 0 && <span class="luta-desafio"><Sprite nome="i_espada" escala={1} /><span>Desafio</span> {resta}s</span>}</p>}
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
      <p class="so-leitor">{l.chefe ? fala(REGIOES[l.regiao].chefe.dica) : 'Acerte o alvo. A cada acerto seguido ele vale mais.'}</p>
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

/** O fim de uma escaramuça, ou de qualquer derrota: a faixa toma o lugar do botão de fugir, conta como foi, espera uns segundos e sai sozinha. */
function Desfecho() {
  useTique('rapido')
  const { jogo } = app
  const r = jogo.resultado
  if (!r) return null
  const e = jogo.e
  const d = jogo.veredito()
  const da = d === 'moleza' || d === 'parelho'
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
      <Botao foco tipo={da ? 'forte' : 'claro'} aoClicar={() => jogo.lutar()}>{!r.venceu ? 'Tentar de novo' : e.etapa >= 3 ? `Encarar ${chefeNaFrase(e.regioes, e.ciclo)}` : `Próximo: ${nomeDoInimigo(e.regioes, e.etapa, e.ciclo)}`}</Botao>
      <button type="button" class="fechar" aria-label="Voltar pra horta" title="Voltar pra horta" onClick={() => jogo.fecharResultado()}><Sprite nome="i_xis" escala={2} /></button>
    </section>
  )
}

// ------------------------------------------------------------------ avisos
export function Avisos() {
  useTique('lento')
  const a = ui.aviso
  return (
    <>
      <div class="avisos" role="status">
        {a && (
          <div key={a.id} class={`aviso aviso-${a.tipo}${a.oficial ? ' aviso-oficial' : ''}`}>
            {a.icone && <Sprite nome={a.icone} escala={2} />}
            <p><strong>{a.titulo}</strong> {a.detalhe && <span class="aviso-detalhe">{a.detalhe} </span>}{a.texto}</p>
            <button type="button" class="fechar" aria-label="Fechar" onClick={(ev) => { soltar(ev); tirarAviso(a.id) }}><Sprite nome="i_xis" escala={2} /></button>
          </div>
        )}
      </div>
      <p class="so-leitor" role="status">{ui.dito}</p>
    </>
  )
}
