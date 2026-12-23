// A gaveta: banco genético, diário, cartão, números, opções e créditos.
import type { ComponentChildren } from 'preact'
import { useEffect, useRef, useState } from 'preact/hooks'
import { mandarNoGrupo, montarCartao } from '../cena/cartao'
import { BONUS_POR_SEMENTE, GENES } from '../dados/genetica'
import { CREDITOS, DIARIO, DIARIO_DE_NOVO, DIARIO_JA_ESCRITA, EQUIPE, nomeDoChefe } from '../dados/historia'
import { legumeDoCiclo } from '../dados/legumes'
import { PORTAS } from '../dados/missoes'
import { QTD_REGIOES } from '../dados/regioes'
import * as eco from '../jogo/economia'
import type { Estado } from '../jogo/estado'
import { curto, duracao, longo } from '../jogo/numeros'
import { apagar, codificar, decodificar } from '../jogo/salvar'
import { Botao, Cadeado, escalaDe, soltar, Sprite } from './pecas'
import { app, atualizar, avisar, fala, irPara, mudar, ui, useTique, type Pagina } from './vivo'

export function Mais() {
  useTique('lento')
  switch (ui.pagina) {
    case 'banco': return <Folha titulo="Banco Genético"><Banco /></Folha>
    case 'diario': return <Folha titulo={fala('Diário {da} {n}')}><Diario /></Folha>
    case 'cartao': return <Folha titulo="Cartão da revolução"><Cartao /></Folha>
    case 'numeros': return <Folha titulo="Números"><Numeros /></Folha>
    case 'opcoes': return <Folha titulo="Opções"><Opcoes /></Folha>
    case 'creditos': return <Folha titulo="Créditos"><Creditos /></Folha>
    default: return <Menu />
  }
}

function Folha({ titulo, children }: { titulo: string; children: ComponentChildren }) {
  return (
    <div class="folha">
      <button type="button" class="voltar" onClick={(ev) => { soltar(ev); irPara('mais') }}><Sprite nome="i_voltar" escala={2} /> Voltar</button>
      <h2>{titulo}</h2>
      {children}
    </div>
  )
}

function Menu() {
  const e = app.jogo.e
  const itens: [Pagina, string, string, string][] = [
    ['diario', 'i_folha', fala('Diário {da} {n}'), e.regioes ? `${e.regioes + 1} páginas` : 'Uma página, por enquanto'],
    ['cartao', 'i_jornal', 'Cartão da revolução', 'Uma imagem pra provocar o grupo'],
    ['numeros', 'i_cesta', 'Números', 'Quanto você já clicou, colheu e apanhou'],
    ['opcoes', 'i_som', 'Opções', 'Som, tela e salvamento'],
    ['creditos', 'i_estrela', 'Créditos', 'Quem fez e quem dormiu'],
  ]
  const [batida, setBatida] = useState(0)
  const aberto = PORTAS.banco.aberta(e)
  if (aberto) itens.unshift(['banco', 'i_semente', 'Banco Genético', `${curto(e.sementes)} sementes pra gastar`])
  return (
    <ul class="gavetas">
      {itens.map(([p, icone, nome, resumo]) => (
        <li key={p}><button type="button" class="gaveta" onClick={(ev) => { soltar(ev); irPara('mais', p) }}><Sprite nome={icone} escala={2} /><span><strong>{nome}</strong><small>{resumo}</small></span></button></li>
      ))}
      {!aberto && (
        <li>
          <button type="button" class="gaveta gaveta-trancada" aria-disabled="true" onClick={(ev) => { soltar(ev); app.som.efeito('semSaldo'); setBatida(batida + 1) }}>
            <Cadeado batida={batida} /><span><strong>Banco Genético</strong><small>{PORTAS.banco.quando(e)}</small></span>
          </button>
        </li>
      )}
    </ul>
  )
}

// ------------------------------------------------------------------ banco genético
export function Banco() {
  useTique('lento')
  const e = app.jogo.e
  const vale = BONUS_POR_SEMENTE * (eco.temGene(e, 'dna') ? 2 : 1)
  return (
    <div class="banco">
      <p class="banco-saldo"><Sprite nome="i_semente" escala={2} /> <strong>{curto(e.sementes)}</strong> pra gastar</p>
      <p>Você já guardou {curto(e.sementesTotais)} sementes. Elas aumentam a produção em {curto(Math.round(e.sementesTotais * vale * 100))}%, mesmo depois de gastas.</p>
      <ul class="genes">
        {GENES.map((g) => {
          const tem = e.genes.includes(g.id)
          return (
            <li key={g.id}>
              <button type="button" class={tem ? 'gene gene-tem' : 'gene'} aria-disabled={tem || e.sementes < g.custo} onClick={(ev) => { soltar(ev); if (!tem) app.jogo.comprarGene(g.id) }}>
                <Sprite nome={g.icone} escala={escalaDe(g.icone)} />
                <span><strong>{g.nome}</strong><small>{fala(g.faz)}.</small><i>{g.piada}</i></span>
                <span class="preco preco-semente">{tem ? 'Seu' : <>{g.custo} <Sprite nome="i_semente" escala={1} /></>}</span>
              </button>
            </li>
          )
        })}
      </ul>
    </div>
  )
}

// ------------------------------------------------------------------ diário
function Diario() {
  const e = app.jogo.e
  const ultima = Math.min(DIARIO.length - 1, e.regioes)
  const [p, setP] = useState(ultima)
  const pagina = Math.min(p, ultima)
  const nova = e.ciclo > 1
  return (
    <div class="diario">
      <article class="pagina">
        <span class="pagina-numero">{pagina + 1}</span>
        {nova && pagina === 0 ? <p>{DIARIO_DE_NOVO}</p> : <><p>{fala(DIARIO[pagina])}</p>{nova && <p class="pagina-nota">{DIARIO_JA_ESCRITA}</p>}</>}
      </article>
      <nav class="passar" aria-label="Páginas do diário">
        <Botao tipo="claro" desligado={pagina === 0} aoClicar={() => { app.som.efeito('pagina'); setP(pagina - 1) }}>Anterior</Botao>
        <span>{pagina + 1} de {ultima + 1}</span>
        <Botao tipo="claro" desligado={pagina >= ultima} aoClicar={() => { app.som.efeito('pagina'); setP(pagina + 1) }}>Próxima</Botao>
      </nav>
      {ultima < DIARIO.length - 1 && <p>Cada região tomada rende uma página nova.</p>}
    </div>
  )
}

// ------------------------------------------------------------------ cartão
export async function enviarCartao(): Promise<void> {
  const r = await mandarNoGrupo(app.jogo.e, ui.grafia)
  if (r === 'cancelado') return
  app.jogo.compartilhou()
  if (r === 'enviado') return
  avisar({ tipo: 'sistema', titulo: 'Cartão baixado', texto: r === 'copiado' ? 'O texto com o link já está copiado. É só colar no grupo.' : 'O link do jogo está escrito nele. É só mandar no grupo.', icone: 'i_jornal' })
}

function Cartao() {
  const ref = useRef<HTMLCanvasElement>(null)
  const e = app.jogo.e
  useEffect(() => {
    const t = montarCartao(app.jogo.e, ui.grafia)
    const c = ref.current!
    c.width = t.width
    c.height = t.height
    c.getContext('2d')!.drawImage(t, 0, 0)
  }, [e.regioes, e.skin, e.ciclo])
  return (
    <div class="cartao">
      <canvas ref={ref} role="img" aria-label="Prévia do cartão com a sua skin, as regiões tomadas e a produção" />
      <Botao aoClicar={() => void enviarCartao()}>Mandar no grupo</Botao>
      <p>No celular abre o compartilhar. No computador baixa a imagem e copia o link.</p>
    </div>
  )
}

// ------------------------------------------------------------------ números
function Numeros() {
  const e = app.jogo.e
  const c = e.contadores
  const f = eco.forca(e)
  const linhas: [string, string][] = [
    ['Colhidas neste ciclo', longo(e.colhidas)],
    ['Colhidas na vida', longo(e.colhidasSempre)],
    ['Melhor produção', `${curto(c.melhorProducao)} por segundo`],
    ['Um clique rende', curto(eco.valorClique(e, f))],
    ['A fazenda ataca com', `${curto(eco.danoFazenda(e, f))} por segundo`],
    ['Cliques', longo(c.cliques)],
    ['Cliques críticos', longo(c.criticos)],
    [fala('{Douradas} que você pegou'), curto(c.douradas)],
    [fala('{Douradas} que foram embora'), curto(c.douradasPerdidas)],
    ['Batalhas vencidas', curto(c.vitorias)],
    ['Batalhas perdidas', curto(c.derrotas)],
    ['Vezes que a frigideira fez TÓIN', curto(c.toins)],
    ['Construções', curto(e.construcoes.reduce((a, b) => a + b, 0))],
    ['Ciclo', `${e.ciclo}, com ${legumeDoCiclo(e.ciclo).varios} no poder`],
    ['Tempo de jogo', duracao(c.tempo)],
  ]
  return <dl class="numeros">{linhas.map(([a, b]) => <div key={a}><dt>{a}</dt><dd>{b}</dd></div>)}</dl>
}

// ------------------------------------------------------------------ opções
/** A pergunta antes do que não tem volta. Rola até ficar à vista, e a saída segura vem primeiro. */
function Certeza({ fica, vai, aoFicar, aoIr, children }: { fica: string; vai: string; aoFicar: () => void; aoIr: () => void; children: ComponentChildren }) {
  const ref = useRef<HTMLDivElement>(null)
  useEffect(() => { ref.current!.scrollIntoView({ block: 'nearest' }) }, [])
  return (
    <div class="certeza" ref={ref}>
      {children}
      <Botao tipo="claro" foco aoClicar={aoFicar}>{fica}</Botao>
      <Botao tipo="perigo" aoClicar={aoIr}>{vai}</Botao>
    </div>
  )
}

const resumoDaPartida = (e: Estado): string => `${e.ciclo > 1 ? `Ciclo ${e.ciclo}, ` : ''}${e.regioes} de ${QTD_REGIOES} regiões, ${duracao(e.contadores.tempo)} de jogo`

function Opcoes() {
  const { jogo, som } = app
  const o = jogo.e.opcoes
  const [codigo, setCodigo] = useState('')
  const [certeza, setCerteza] = useState(false)
  /** a partida que veio no texto, esperando a pessoa confirmar */
  const [outra, setOutra] = useState<Estado | null>(null)
  const [erro, setErro] = useState('')
  const mexer = (parte: Partial<typeof o>): void => {
    Object.assign(o, parte)
    som.volumes(o.musica, o.efeitos)
    atualizar()
  }
  const copiar = async (): Promise<void> => {
    const s = codificar(jogo.e)
    setCodigo(s)
    try {
      await navigator.clipboard.writeText(s)
      avisar({ tipo: 'sistema', titulo: 'Salvamento copiado', texto: 'Cole no outro aparelho, nesta mesma tela.', icone: 'i_certo' })
    } catch {
      avisar({ tipo: 'sistema', titulo: 'Não deu pra copiar sozinho', texto: 'Selecione o texto da caixa e copie.', icone: 'i_alerta' })
    }
  }
  const lerCodigo = (): void => {
    const e = decodificar(codigo)
    if (e) setOutra(e)
    else setErro('Esse texto não é um salvamento do jogo. Copie de novo, inteiro.')
  }
  const trocar = (e: Estado): void => {
    const antes = jogo.e
    jogo.e = e
    if (!app.salvar()) {
      jogo.e = antes
      setOutra(null)
      setErro('Este navegador não deixa salvar. Abra o jogo em outro e cole lá.')
      return
    }
    // a partida que está na tela não pode ser salva na saída por cima da que acabou de entrar
    app.salvar = () => true
    location.reload()
  }
  const zerar = (): void => {
    // nada de salvar na saída por cima do que acabou de ser apagado
    app.salvar = () => true
    apagar()
    location.reload()
  }
  return (
    <div class="opcoes">
      <label>Música<input type="range" min={0} max={1} step={0.05} value={o.musica} onInput={(ev) => mexer({ musica: Number(ev.currentTarget.value) })} /></label>
      <label>Efeitos<input type="range" min={0} max={1} step={0.05} value={o.efeitos} onInput={(ev) => mexer({ efeitos: Number(ev.currentTarget.value) })} onChange={() => som.efeito('comprar')} /></label>
      <label class="marcar"><input type="checkbox" checked={o.numeros} onChange={(ev) => mexer({ numeros: ev.currentTarget.checked })} />Mostrar quanto cada clique rendeu</label>
      <label class="marcar"><input type="checkbox" checked={o.tremer} onChange={(ev) => mexer({ tremer: ev.currentTarget.checked })} />Tremer a tela nas pancadas</label>

      <h3>Salvamento</h3>
      <p>O jogo salva sozinho neste navegador, a cada dez segundos. Pra continuar em outro aparelho, copie daqui e carregue lá.</p>
      <Botao tipo="claro" aoClicar={() => void copiar()}>Copiar salvamento</Botao>
      <label class="caixa">Texto do salvamento<textarea rows={3} value={codigo} spellcheck={false} onInput={(ev) => { setErro(''); setOutra(null); setCodigo(ev.currentTarget.value) }} /></label>
      {erro && <p class="erro" role="alert">{erro}</p>}
      {outra ? (
        <Certeza fica="Ficar com a de agora" vai="Trocar de partida" aoFicar={() => setOutra(null)} aoIr={() => trocar(outra)}>
          <dl class="troca">
            <div><dt>A de agora</dt><dd>{resumoDaPartida(jogo.e)}</dd></div>
            <div><dt>A do texto</dt><dd>{resumoDaPartida(outra)}</dd></div>
          </dl>
          <p>Trocando, a de agora some. Não tem volta.</p>
        </Certeza>
      ) : <Botao tipo="claro" desligado={!codigo.trim()} aoClicar={lerCodigo}>Carregar este salvamento</Botao>}

      <h3>Teclado</h3>
      <dl class="teclas">
        <div><dt><kbd>Espaço</kbd></dt><dd>clica, colhe e bate</dd></div>
        <div><dt><kbd>X</kbd></dt><dd>acerta o alvo da vez, na briga e na horta</dd></div>
        <div><dt><kbd>1</kbd> a <kbd>5</kbd></dt><dd>trocam de aba</dd></div>
        <div><dt><kbd>Esc</kbd></dt><dd>fecha e volta</dd></div>
        <div><dt><kbd>M</kbd></dt><dd>liga e desliga o som</dd></div>
      </dl>

      <h3>Começar do zero</h3>
      {certeza ? (
        <Certeza fica="Deixa quieto" vai="Apagar tudo mesmo" aoFicar={() => setCerteza(false)} aoIr={zerar}>
          <p>Apaga tudo: regiões, skins, troféus e sementes. Não tem volta.</p>
        </Certeza>
      ) : <Botao tipo="perigo" aoClicar={() => setCerteza(true)}>Apagar meu jogo</Botao>}
    </div>
  )
}

/** Liga e desliga tudo de uma vez, lembrando onde estava. */
let antesDoMudo: [number, number] = [0.5, 0.7]
export function alternarMudo(): void {
  const o = app.jogo.e.opcoes
  if (o.musica > 0 || o.efeitos > 0) {
    antesDoMudo = [o.musica, o.efeitos]
    o.musica = 0
    o.efeitos = 0
  } else [o.musica, o.efeitos] = antesDoMudo
  app.som.volumes(o.musica, o.efeitos)
  mudar({})
}

// ------------------------------------------------------------------ créditos
export function Creditos({ noFim = false }: { noFim?: boolean }) {
  const e = app.jogo.e
  const total = e.contadores.cliques
  const partes = (lista: typeof CREDITOS.antes): ComponentChildren => lista.map((c) => <section key={c.titulo}><h3>{c.titulo}</h3>{c.linhas.map((l) => <p key={l}>{l}</p>)}</section>)
  // no primeiro ciclo a equipe só cresce com quem já perdeu: a lista inteira contaria a história antes da hora
  const equipe = EQUIPE.map((funcao, i) => [funcao, nomeDoChefe(i, e.ciclo)]).slice(0, e.ciclo > 1 ? EQUIPE.length : e.regioes)
  return (
    <div class="creditos">
      {noFim && <p>Foram {longo(total)} cliques em {duracao(e.contadores.tempo)}. Seu dedo quer conversar.</p>}
      {partes(CREDITOS.antes)}
      <section>
        <h3>Equipe</h3>
        <dl class="equipe">
          {equipe.map(([funcao, quem]) => <div key={funcao}><dt>{funcao}</dt><dd>{quem}</dd></div>)}
          <div><dt>Vigia</dt><dd>A raposa, dormindo</dd></div>
        </dl>
        {equipe.length < EQUIPE.length && <p class="equipe-nota">Quem perde pra você ganha emprego.</p>}
      </section>
      {partes(CREDITOS.depois)}
      {!noFim && <p><a href="https://github.com/kikepuppi/PyGame-BeringelaClicker" target="_blank" rel="noreferrer">Ver o código da v1</a></p>}
    </div>
  )
}
