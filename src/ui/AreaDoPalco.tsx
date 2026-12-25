// O palco e tudo que flutua por cima dele: placar, missão, bônus, letreiro, batalha e avisos.
import type { RefObject } from 'preact'
import { useEffect, useLayoutEffect, useRef, useState } from 'preact/hooks'
import { DOURADA, Palco } from '../cena/palco'
import { saldoDoDesafio } from '../dados/desafio'
import { chefeNaFrase, nomeDoChefe, nomeDoInimigo } from '../dados/historia'
import { legumeDoCiclo } from '../dados/legumes'
import { missaoAtual, pedeAPlaca, variasMissoes } from '../dados/missoes'
import { proximaNoticia } from '../dados/noticias'
import { naCasaDela, PROPOSTAS, REGIOES } from '../dados/regioes'
import { caidos } from '../jogo/campanha'
import { producao } from '../jogo/economia'
import type { Luta } from '../jogo/luta'
import type { ResultadoLuta } from '../jogo/motor'
import { curto, de, longo } from '../jogo/numeros'
import { NIVEL, type Dificuldade } from '../jogo/palpite'
import { Barra, Botao, calmo, mostrarItem, soltar, Sprite } from './pecas'
import { app, fala, fazendaCoberta, irPara, tirarAviso, ui, useTique, type Aba } from './vivo'

export function AreaDoPalco() {
  useTique('lento')
  const ref = useRef<HTMLCanvasElement>(null)
  useEffect(() => { app.palco = new Palco(ref.current!, app.jogo) }, [])
  return (
    <main class="palco" tabIndex={-1}>
      <div class="palco-tela"><canvas ref={ref} role="img" aria-label="A horta. Clique, ou aperte espaço, pra colher." /></div>
      {fazendaCoberta() && <button type="button" class="ver-fazenda" aria-label="Voltar pra horta" onClick={() => irPara('horta')} />}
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
const FORA: Partial<Record<Aba, string>> = { batalha: 'Batalha', skins: 'Skins' }
const PAGINA = { banco: 'Banco', diario: 'Diário' }

/** A missão cumprida comemora aqui mesmo por um instante, e a próxima toma o lugar. */
function Missao() {
  useTique('lento')
  const ref = useRef<HTMLElement>(null)
  // o "!" da placa aparece logo abaixo daqui, e o tamanho do cartão depende do texto
  useLayoutEffect(() => {
    const el = ref.current
    if (el && app.palco) app.palco.cartao = el.offsetTop + el.offsetHeight
  })
  const feita = ui.cumprida
  if (feita) return (
    <div class="missao missao-feita" ref={ref as RefObject<HTMLDivElement>}>
      <span class="missao-n"><Sprite nome="i_certo" escala={1} /> {feita.quantas > 1 ? variasMissoes(feita) : feita.nome}</span>
      <span class="missao-premio">+{curto(feita.premio)} <Sprite nome="i_gema" escala={1} /></span>
      <span class="missao-texto">{feita.texto}</span>
    </div>
  )
  const { jogo } = app
  const m = missaoAtual(jogo.e)
  const placa = m.numero !== null && pedeAPlaca(jogo.e)
  const la = m.aba === ui.aba && (m.pagina ?? ui.pagina) === ui.pagina
  const acao = placa ? 'Ler' : m.aba && !la && (m.pagina ? PAGINA[m.pagina] : FORA[m.aba])
  const ir = (): void => {
    if (placa) return jogo.lerPlaca()
    irPara(m.aba!, m.pagina)
    if (m.item) mostrarItem(m.item)
  }
  const classe = jogo.pingos.length ? 'missao missao-atras' : 'missao'
  const miolo = (
    <>
      <span class="missao-n">{m.nome}</span>
      <span class="missao-premio">{curto(m.premio)} <Sprite nome="i_gema" escala={1} /></span>
      <span class="missao-texto">{fala(m.texto)}</span>
      {m.alvo > 1 && <Barra k={m.feito / m.alvo} rotulo="Progresso da missão" />}
      {m.alvo > 1 && <span class="missao-conta">{curto(m.feito)}/{curto(m.alvo)}</span>}
      {acao && <span class="missao-ir">{acao}</span>}
    </>
  )
  const chave = m.nome
  return m.aba || placa
    ? <button type="button" class={classe} key={chave} ref={ref as RefObject<HTMLButtonElement>} onClick={(ev) => { soltar(ev); ir() }}>{miolo}</button>
    : <div class={classe} key={chave} ref={ref as RefObject<HTMLDivElement>}>{miolo}</div>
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
    if (!el || !app.palco) return
    app.palco.barras = el.offsetTop + el.offsetHeight
    app.palco.larguraBarras = el.offsetWidth
  }, [!l, innerWidth, innerHeight])
  // venceu: não sobrou ninguém pra ter barra. Perdeu: a barra parada mostra quanto faltava
  if (!l || calou(l) || l.fim === 'vitoria') return null
  const nome = nomeDoInimigo(l.regiao, l.etapa, jogo.e.ciclo)
  const veto = l.alvos.find((a) => a.tipo === 'veto')
  const aperto = l.correndo && l.tempo <= 8
  const corre = l.alvos.some((a) => a.tipo === 'conta')
  // contra o tempo de quem mandou o link ou, na revanche, contra o da própria pessoa
  const { desafio, bravas } = jogo.e
  const deles = l.chefe && desafio?.regiao === l.regiao ? desafio.segundos : null
  const marca = deles ?? (l.jeito === 'bravo' ? bravas[l.regiao] : null)
  // meio segundo a menos: é o que falta pro tempo arredondado ainda ficar abaixo do outro
  const resta = marca === null ? 0 : Math.ceil(marca - 0.5 - l.decorrido)
  return (
    <>
      <div class="luta-topo" ref={ref}>
        <p class="luta-nome"><strong>{nome}</strong><span>{curto(l.hp)}</span></p>
        <Barra tom="barra-vida" k={l.hp / l.hpMax} rotulo={`Resistência: ${nome}`} />
        {!l.fim && <p class={['luta-tempo', (aperto || corre) && 'luta-aperto', corre && 'luta-corre'].filter(Boolean).join(' ')}><Sprite nome="i_ampulheta" escala={2} /><span>{Math.ceil(l.tempo)}s</span><Barra tom="barra-tempo" k={l.tempo / l.tempoMax} rotulo="Tempo" />{resta > 0 && <span class="luta-desafio"><Sprite nome={deles === null ? 'i_tampinha' : 'i_espada'} escala={1} /><span>{deles === null ? 'Recorde' : 'Desafio'}</span> {resta}s</span>}</p>}
      </div>
      {veto && <div class="proposta" role="status"><strong>Em votação</strong><p>{fala(PROPOSTAS[l.proposta].texto)}</p><Barra k={1 - veto.idade / veto.dado} /></div>}
    </>
  )
}

function LutaBase() {
  useTique('lento')
  const { jogo } = app
  const l = jogo.luta
  // o Tab passa a contar daqui: quem está brigando quer o "Fugir", e não a banca
  useEffect(() => { if (l) document.querySelector<HTMLElement>('.palco')!.focus({ preventScroll: true }) }, [l])
  if (!l) return null
  const { dica, torcida } = REGIOES[l.regiao].chefe
  const { bonus } = jogo.e
  return (
    <div class={l.fim || calou(l) ? 'luta-base luta-calada' : 'luta-base'}>
      <p class="so-leitor">{!l.chefe ? 'Quando o alvo aparecer, acerte. A cada acerto seguido ele vale mais.' : fala(torcida && l.jeito !== 'comum' ? `${dica} ${torcida}` : dica)}</p>
      <Botao tipo={ui.fugindo ? 'perigo' : 'claro'} aoClicar={() => jogo.fugir()}>{ui.fugindo ? 'Fugir mesmo?' : 'Fugir'}</Botao>
      {bonus.length > 0 && <p class="luta-espera"><Sprite nome="douradinha" escala={2} /> <span>{bonus.map((b) => `${Math.ceil(b.resta)}s`).join(' e ')} guardados pra horta</span></p>}
    </div>
  )
}

const ATE_O_CHEFE = ['', 'Faltam dois antes do chefe.', 'Falta um antes do chefe.', 'Agora só falta o chefe.']

/** O próximo está longe do alcance. As frases se revezam, e `[um|vários]` concorda com o nome. */
const CRESCER: Partial<Record<Dificuldade, string[]>> = {
  dificil: ['X [é|são] osso. Umas compras antes ajudam.', 'X já [está|estão] alongando. Compre alguma coisa.', 'X não [veio|vieram] pra brincar. Cresça mais um pouco.'],
  suicidio: ['X ainda te [janta|jantam]. Volte pra horta.', 'X nem [levantou|levantaram] da cadeira. Cresça a horta antes.', 'X [viu|viram] sua horta e [riu|riram]. Volte maior.'],
}

/** Quanto sobrou no relógio de quem ganhou. */
const sobra = ({ tempo }: Luta): string => (tempo > 1 ? `Sobraram ${Math.ceil(tempo)}s.` : 'No último segundo.')

/** A conta da briga, e o que fazer com ela. Onde a tela é baixa demais só cabe a conta. */
type Recado = [conta: string, conselho: string]
const Dito = ({ de: [conta, conselho] }: { de: Recado }) => <p>{conta} <span class="desfecho-conselho">{conselho}</span></p>

/** Quanto sobrou dele. */
function faltaram(quanto: number, conselho: string): Recado {
  const pct = Math.max(1, Math.round(quanto * 100))
  return pct < 15 ? [`Faltou só ${pct}% da resistência.`, 'Quase.'] : [`Faltaram ${pct}% da resistência.`, conselho]
}

/** O que dizer depois de uma briga: o que vem agora, ou o que faltou. */
function recado(r: ResultadoLuta, nivel: Dificuldade): Recado {
  const { e, luta } = app.jogo
  const frases = CRESCER[nivel]
  if (r.venceu) {
    const dela = naCasaDela(r.regiao)
    const conta = dela ? '' : sobra(luta!)
    if (!frases) return [conta, dela && e.etapa >= 3 ? 'Agora só falta ela.' : ATE_O_CHEFE[e.etapa]]
    const quem = e.etapa >= 3 ? chefeNaFrase(e.regioes, e.ciclo) : nomeDoInimigo(e.regioes, e.etapa, e.ciclo)
    const nome = quem.charAt(0).toUpperCase() + quem.slice(1)
    return [conta, frases[e.contadores.batalhas % frases.length].replace(/\[(.+?)\|(.+?)\]/g, nome.startsWith('Os ') ? '$2' : '$1').replace('X', nome)]
  }
  if (luta?.truque === 'ultima' && !luta.cliques) return ['Ela esperou. Você também.', '']
  return faltaram(r.faltou, frases ? 'Cresça a horta e volte.' : nivel === 'apertado' ? 'Dá, mas no sufoco.' : r.etapa >= 3 ? 'Força você tem, falta jeito.' : 'Dá pra ir de novo.')
}

/** O que caiu do bolso dele, com o desenho de cada coisa. */
function Ganhos({ tampinhas = 0, berinjelas, gemas }: { tampinhas?: number; berinjelas: number; gemas: number }) {
  const veio = ([['i_tampinha', tampinhas], ['i_berinjela', berinjelas], ['i_gema', gemas]] as const).filter(([, n]) => n > 0)
  if (!veio.length) return null
  return <ul class="ganhos">{veio.map(([nome, n]) => <li key={nome}><Sprite nome={nome} escala={2} /><span>+{curto(n)}</span></li>)}</ul>
}

/** Na revanche não tem o que tomar nem pra onde crescer: quem fala é o relógio. */
function DaRevanche({ r: { venceu, regiao, berinjelas, gemas, faltou, revanche } }: { r: ResultadoLuta }) {
  const { jogo } = app
  const e = jogo.e
  const { tempo, antes, desafio } = revanche!
  const nome = nomeDoChefe(regiao, e.ciclo)
  const foi = desafio === null ? `${tempo} segundos.` : `Desafio ${saldoDoDesafio(tempo, desafio)}: ${tempo}s, contra ${desafio}s.`
  const marca = antes === null ? 'A tampinha é sua.' : tempo < antes ? `Seu recorde era ${antes}s.` : tempo > antes ? `Seu recorde é ${antes}s.` : 'Igual ao seu recorde.'
  const proximo = venceu ? caidos(e).find((i) => e.bravas[i] === null) : undefined
  const sair = ui.daGrade ? 'Escolher outro' : 'Voltar pra horta'
  return (
    <>
      <div class="desfecho-texto">
        <div class="desfecho-topo">
          <h2>{venceu ? `${nome} ${nome.startsWith('Os ') ? 'perderam' : 'perdeu'} de novo` : 'Não foi dessa vez'}</h2>
          <Ganhos tampinhas={venceu && antes === null ? 1 : 0} berinjelas={berinjelas} gemas={gemas} />
        </div>
        <Dito de={venceu ? [foi, marca] : faltaram(faltou, 'Crescer não muda nada: aqui é no jeito.')} />
      </div>
      <div class="desfecho-acoes">
        <Botao foco={proximo === undefined} tipo={proximo === undefined ? 'forte' : 'claro'} aoClicar={() => jogo.revanche(regiao)}>{venceu ? 'De novo' : 'Tentar de novo'}</Botao>
        {proximo !== undefined && <Botao foco aoClicar={() => jogo.revanche(proximo)}>Próximo</Botao>}
      </div>
      <button type="button" class="fechar" aria-label={sair} title={sair} onClick={() => jogo.fecharResultado()}><Sprite nome="i_xis" escala={2} /></button>
    </>
  )
}

function DaCampanha({ r }: { r: ResultadoLuta }) {
  const { jogo } = app
  const e = jogo.e
  const { nivel } = jogo.veredito()
  /** o próximo já está ao alcance? Quem ainda está longe dele tem é que voltar pra horta */
  const da = !CRESCER[nivel]
  // comprando com a faixa aberta o conselho muda, mas o foco fica onde a pessoa deixou
  const [davaNaHora] = useState(da)
  const dela = naCasaDela(r.regiao)
  return (
    <>
      <div class="desfecho-texto">
        <div class="desfecho-topo">
          <h2>{!r.venceu ? 'Não foi dessa vez' : dela ? 'Ninguém comemorou' : `${nomeDoInimigo(r.regiao, r.etapa, e.ciclo)} já era`}</h2>
          <Ganhos berinjelas={r.berinjelas} gemas={r.gemas} />
        </div>
        <Dito de={recado(r, nivel)} />
      </div>
      <div class="desfecho-acoes">
        <Botao foco={!davaNaHora} tipo={da ? 'claro' : 'forte'} aoClicar={() => jogo.fecharResultado()}>Voltar pra horta</Botao>
        <Botao foco={davaNaHora} tipo={da ? 'forte' : 'claro'} aoClicar={() => jogo.lutar()}>
          <span>{!r.venceu ? 'Tentar de novo' : e.etapa >= 3 ? `Encarar ${chefeNaFrase(e.regioes, e.ciclo)}` : `Próximo: ${nomeDoInimigo(e.regioes, e.etapa, e.ciclo)}`}</span>
          {!dela && <small>{NIVEL[nivel]}</small>}
        </Botao>
      </div>
    </>
  )
}

/** O fim de uma escaramuça, de uma revanche ou de qualquer derrota: a faixa toma o lugar do botão de fugir e conta como foi. A vitória sai sozinha depois de um tempo, a não ser que alguém toque nela. */
function Desfecho() {
  useTique('rapido')
  const { jogo } = app
  const r = jogo.resultado
  const ref = useRef<HTMLElement>(null)
  // no celular ela é alta, e a cena sobe pra ninguém ficar atrás
  useLayoutEffect(() => {
    const el = ref.current
    if (el && app.palco) app.palco.faixa = app.palco.tela.parentElement!.offsetHeight - el.offsetTop
  }, [!r, r && !r.revanche && jogo.veredito().nivel, innerWidth, innerHeight])
  if (!r) return null
  // passou o mouse, encostou o dedo ou mexeu no teclado: tem alguém lendo
  const segurar = (): void => { r.dura = Infinity }
  return (
    <section class="desfecho" ref={ref} aria-label={r.venceu ? 'Vitória' : 'Derrota'} onPointerEnter={segurar} onKeyDown={segurar}>
      {r.dura < Infinity && <span class="desfecho-tempo" style={{ transform: `scaleX(${Math.max(0, 1 - r.idade / r.dura)})` }} />}
      {r.revanche ? <DaRevanche r={r} /> : <DaCampanha r={r} />}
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
