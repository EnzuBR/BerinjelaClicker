// A gaveta: banco genético, diário, jornais, cartão, notinha, números, opções e créditos.
import type { ComponentChildren } from 'preact'
import { useEffect, useRef, useState } from 'preact/hooks'
import { marcaDe } from '../cena/atlas'
import { montarCartao } from '../cena/cartao'
import { mandar } from '../cena/imagem'
import { textoDoCartao } from '../dados/desafio'
import { BONUS_POR_SEMENTE, GENES } from '../dados/genetica'
import { CREDITOS, DIARIO, EQUIPE, folhasDoDiario, revolucao, lerPagina, nomeDoChefe, paginaDaVez, paginaDoDiario, paginasDoDiario, paginasNovas, rabiscos, tituloDoDiario } from '../dados/historia'
import { legumeDoCiclo } from '../dados/legumes'
import { PORTAS } from '../dados/missoes'
import { atoDaRegiao, QTD_REGIOES } from '../dados/regioes'
import { REVANCHES } from '../jogo/campanha'
import * as eco from '../jogo/economia'
import { marcarVisto, type Estado } from '../jogo/estado'
import { notinha } from '../jogo/notinha'
import { curto, de, duracao, longo } from '../jogo/numeros'
import { apagar, codificar, decodificar } from '../jogo/salvar'
import { Botao, Cadeado, calmo, escalaDe, esquece, Foto, letraGrande, MandarNoGrupo, soltar, Sprite } from './pecas'
import { app, atualizar, avisar, disfarcar, fala, irPara, mudar, ui, useTique, type Pagina } from './vivo'

export function Mais() {
  useTique('lento')
  switch (ui.pagina) {
    case 'compradas': return <Folha titulo="Notinha"><Notinha /></Folha>
    case 'banco': return <Folha titulo="Banco Genético"><Banco /></Folha>
    case 'diario': return <Folha titulo={<Rabiscado texto={tituloDoDiario(app.jogo.e.ciclo)} />}><Diario /></Folha>
    case 'jornais': return <Folha titulo={nomeDaFolha()}><Jornais /></Folha>
    case 'cartao': return <Folha titulo="Cartão da revolução"><Cartao /></Folha>
    case 'numeros': return <Folha titulo="Números"><Numeros /></Folha>
    case 'opcoes': return <Folha titulo="Opções"><Opcoes /></Folha>
    case 'teclado': return <Folha titulo="Teclado"><Teclado /></Folha>
    case 'creditos': return <Folha titulo="Créditos"><Creditos /></Folha>
    default: return <Menu />
  }
}

function Folha({ titulo, children }: { titulo: ComponentChildren; children: ComponentChildren }) {
  return (
    <div class="folha">
      <p class="folha-topo"><button type="button" class="voltar" onClick={(ev) => { soltar(ev); irPara(ui.aba) }}><Sprite nome="i_voltar" escala={2} /> Voltar</button></p>
      <h2>{titulo}</h2>
      {children}
    </div>
  )
}

function Menu() {
  const e = app.jogo.e
  const mudo = e.opcoes.musica === 0 && e.opcoes.efeitos === 0
  const novas = paginasNovas(e)
  const folhas = folhasDoDiario(e)
  const itens: [Pagina, string, string, string][] = [
    ['diario', 'i_folha', fala('Diário {da} {n}'), novas > 1 ? `${novas} páginas novas` : novas ? 'Página nova' : folhas > 1 ? `${folhas} páginas` : 'Uma página, por enquanto'],
    ['cartao', 'i_foto', 'Cartão da revolução', 'Uma imagem pra provocar o grupo'],
    ['numeros', 'i_cesta', 'Números', 'Quanto você já clicou, colheu e apanhou'],
    ['opcoes', 'i_controles', 'Opções', 'Som, tela e salvamento'],
    ['teclado', 'i_teclado', 'Teclado', 'O espaço colhe, o Enter compra'],
    ['creditos', 'i_estrela', 'Créditos', 'Quem fez e quem dormiu'],
  ]
  const [batida, setBatida] = useState(0)
  const jornais = edicoes(e)
  const compradas = e.melhorias.length
  if (compradas) itens.splice(2, 0, ['compradas', 'i_notinha', 'Notinha', compradas > 1 ? `${compradas} melhorias até agora` : 'Uma melhoria, por enquanto'])
  if (jornais) itens.splice(1, 0, ['jornais', 'i_jornal', nomeDaFolha(), jornais > 1 ? `${jornais} edições guardadas` : 'A primeira edição'])
  const aberto = PORTAS.banco.aberta(e)
  if (aberto) itens.unshift(['banco', 'i_semente', 'Banco Genético', `${curto(e.sementes)} sementes pra gastar`])
  return (
    <ul class="gavetas">
      <li class="gaveta-som"><button type="button" class="gaveta" onClick={(ev) => { soltar(ev); alternarMudo() }}><Sprite nome={mudo ? 'i_som_mudo' : 'i_som'} escala={2} /><span><strong>Som</strong><small>{mudo ? 'Desligado' : 'Ligado'}</small></span></button></li>
      {itens.map(([p, icone, nome, resumo]) => (
        <li key={p} class={`gaveta-${p}`}><button type="button" class="gaveta" data-item={p} onClick={(ev) => { soltar(ev); irPara('mais', p) }}><Sprite nome={icone} escala={2} /><span><strong>{nome}</strong><small>{resumo}</small></span></button></li>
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
  /** o gene em que a pessoa tocou uma vez. Semente gasta não volta: é o segundo toque que planta */
  const [quer, setQuer] = useState('')
  const vale = BONUS_POR_SEMENTE * (eco.temGene(e, 'dna') ? 2 : 1)
  return (
    <div class="banco">
      <p class="banco-saldo"><Sprite nome="i_semente" escala={2} /> <strong>{curto(e.sementes)}</strong> pra gastar</p>
      <p>Você já guardou {curto(e.sementesTotais)} sementes. Elas aumentam a produção em {curto(Math.round(e.sementesTotais * vale * 100))}%, mesmo depois de gastas.</p>
      <ul class="genes">
        {GENES.map((g) => {
          const tem = e.genes.includes(g.id)
          const pode = !tem && e.sementes >= g.custo
          const certeza = pode && quer === g.id
          const tocar = (): void => {
            setQuer(pode && !certeza ? g.id : '')
            if (pode && !certeza) app.som.efeito('aba')
            else if (!tem) app.jogo.comprarGene(g.id)
          }
          return (
            <li key={g.id}>
              <button type="button" class={tem ? 'gene gene-tem' : 'gene'} aria-disabled={!pode} onClick={(ev) => { soltar(ev); tocar() }}>
                <Sprite nome={g.icone} escala={Math.min(2, escalaDe(g.icone))} />
                <span><strong>{g.nome}</strong><small>{fala(g.faz)}.</small><i>{g.piada}</i></span>
                <span class={certeza ? 'preco plantar' : 'preco'}>{tem ? 'Seu' : certeza ? 'Plantar?' : <>{g.custo} <Sprite nome="i_semente" escala={1} /></>}</span>
              </button>
            </li>
          )
        })}
      </ul>
    </div>
  )
}

// ------------------------------------------------------------------ diário
const Rabiscado = ({ texto }: { texto: string }) => <>{rabiscos(texto).map(({ jeito, texto: t }, i) => (jeito === '~' ? <s key={i}>{t}</s> : jeito === '_' ? <ins key={i}>{t}</ins> : t))}</>

function Diario() {
  const e = app.jogo.e
  const folhas = folhasDoDiario(e)
  const [pagina, setP] = useState(() => paginaDaVez(e))
  useEffect(() => lerPagina(e, pagina), [pagina])
  const { texto, nota, pe, tinta } = paginaDoDiario(pagina, e.ciclo, paginasDoDiario(e))
  return (
    <div class="diario">
      {/* em cima, eles não descem quando a página cresce */}
      <nav class="passar" aria-label="Páginas do diário">
        <Botao tipo="claro" desligado={pagina === 0} aoClicar={() => { app.som.efeito('pagina'); setP(pagina - 1) }}>Anterior</Botao>
        <span>{pagina + 1} de {folhas}</span>
        <Botao tipo="claro" desligado={pagina + 1 >= folhas} aoClicar={() => { app.som.efeito('pagina'); setP(pagina + 1) }}>Próxima</Botao>
      </nav>
      <article class="pagina" style={{ '--caneta': marcaDe(tinta)[1] }}>
        <span class="pagina-numero">{pagina + 1}</span>
        <p><Rabiscado texto={texto} /></p>
        {nota && <p class="pagina-nota"><ins>{nota}</ins></p>}
        {pe && <p class="pagina-pe">{pe}</p>}
      </article>
      {folhas < DIARIO.length && <p>Cada região tomada rende uma página nova.</p>}
    </div>
  )
}

// ------------------------------------------------------------------ jornais
/** Uma por região tomada neste ciclo. A última cozinha não saiu em jornal nenhum. */
const edicoes = (e: Estado): number => Math.min(e.regioes, QTD_REGIOES - 1)
const nomeDaFolha = (): string => fala(revolucao(app.jogo.e.ciclo).jornal[atoDaRegiao(edicoes(app.jogo.e) - 1)].nome)

function Jornais() {
  const { jogo } = app
  const e = jogo.e
  return (
    <ul class="edicoes">
      {revolucao(e.ciclo).capas.slice(0, edicoes(e)).map((capa, r) => (
        <li key={r}>
          <button type="button" class="edicao" onClick={(ev) => { soltar(ev); jogo.abrirEdicao(r) }}>
            <Foto regiao={r} largura={120} altura={72} />
            <span><strong>{fala(capa.manchete)}</strong><small>Edição {r + 1}. {nomeDoChefe(r, e.ciclo)}{e.capas[r].tempo !== null && ` em\u00a0${e.capas[r].tempo}s`}</small></span>
          </button>
        </li>
      )).reverse()}
    </ul>
  )
}

// ------------------------------------------------------------------ cartão
function Cartao() {
  const ref = useRef<HTMLCanvasElement>(null)
  const e = app.jogo.e
  useEffect(() => {
    const t = montarCartao(app.jogo.e)
    const c = ref.current!
    c.width = t.width
    c.height = t.height
    c.getContext('2d')!.drawImage(t, 0, 0)
  }, [e.regioes, e.skin, e.ciclo])
  return (
    <div class="cartao">
      <MandarNoGrupo enviar={() => mandar(ref.current!, textoDoCartao(e), 'revolucao')} />
      <canvas ref={ref} role="img" aria-label="Prévia do cartão com a sua skin, as regiões tomadas e a produção" />
    </div>
  )
}

// ------------------------------------------------------------------ notinha
function Notinha() {
  const e = app.jogo.e
  const { partes, total } = notinha(e)
  const [abertas, setAbertas] = useState([partes[0]?.id])
  return (
    <div class="notinha">
      <p class="notinha-topo"><strong>{fala('Banca {da} {n}')}</strong> <span>Cupom não fiscal</span></p>
      <ul class="notinha-partes">
        {partes.map(({ id, nome, icone, soma, tambem, itens }) => {
          const aberta = abertas.includes(id)
          return (
            <li key={id}>
              <button type="button" class="notinha-parte" aria-expanded={aberta} onClick={(ev) => { soltar(ev); app.som.efeito('aba'); setAbertas(aberta ? abertas.filter((x) => x !== id) : [...abertas, id]) }}>
                <Sprite nome={icone} escala={1} />
                <strong>{fala(nome)}</strong><b>{soma}</b>
                <span class="notinha-itens"><i>{itens.length > 1 ? `${itens.length} itens` : '1 item'}</i> {tambem}</span>
              </button>
              {aberta && (
                <ol reversed>
                  {itens.map(({ m, faz, pagou }) => (
                    <li key={m.id}>
                      <strong>{fala(m.nome)}</strong> <b>{pagou === null ? 'brinde' : curto(pagou)}</b>
                      <span>{fala(faz)}. <i>{fala(m.piada)}</i></span>
                    </li>
                  ))}
                </ol>
              )}
            </li>
          )
        })}
      </ul>
      <p class="notinha-total"><strong>Total</strong> <b>{curto(total)}</b></p>
      <p class="notinha-pe">{eco.temRaposa(e) ? 'Segunda via. A primeira a raposa comeu.' : 'Volte sempre.'}</p>
    </div>
  )
}

// ------------------------------------------------------------------ números
function Numeros() {
  const e = app.jogo.e
  const c = e.contadores
  const f = eco.forca(e)
  // quem ainda não replantou não sabe o que é ciclo
  const denovo = e.ciclo > 1
  const linhas: [string, string][] = [
    [denovo ? 'Colhidas neste ciclo' : 'Colhidas', longo(e.colhidas)],
    ...(denovo ? [['Colhidas na vida', longo(e.colhidasSempre)] as [string, string]] : []),
    ['Melhor produção', `${curto(c.melhorProducao)} por segundo`],
    ['Um clique rende', curto(eco.valorClique(e, f))],
    ['A horta ataca com', `${curto(eco.danoFazenda(e, f))} por segundo`],
    ['Cliques', longo(c.cliques)],
    ['Cliques críticos', longo(c.criticos)],
    [fala('{Douradas} que você pegou'), curto(c.douradas)],
    [fala('{Douradas} que foram embora'), curto(c.douradasPerdidas)],
    ...(c.mel ? [[fala('{Douradas} que saíram da Colmeia'), curto(c.mel)] as [string, string]] : []),
    ['Batalhas vencidas', curto(c.vitorias)],
    ['Batalhas perdidas', curto(c.derrotas)],
    ...(eco.tampinhas(e) ? [['Tampinhas', `${eco.tampinhas(e)} de ${REVANCHES}`] as [string, string]] : []),
    ['Vezes que a frigideira fez TÓIN', curto(c.toins)],
    ...([['Bichos e boatos espantados', c.bichos], ['Negócios com o Juca', c.negocios], ['Golpes do Juca', c.golpes], ['Cafezinhos pagos', c.propinas]] as const)
      .flatMap(([nome, n]): [string, string][] => (n ? [[nome, curto(n)]] : [])),
    ['Construções', curto(e.construcoes.reduce((a, b) => a + b, 0))],
    ...(denovo ? [['Ciclo', `${e.ciclo}, com ${legumeDoCiclo(e.ciclo).varios} no poder`] as [string, string]] : []),
    ['Tempo de jogo', duracao(c.tempo)],
  ]
  return <dl class="numeros">{linhas.map(([a, b]) => <div key={a}><dt>{a}</dt><dd>{b}</dd></div>)}</dl>
}

// ------------------------------------------------------------------ opções
/** A pergunta antes do que não tem volta. Rola até ficar à vista, e a saída segura vem primeiro. */
function Certeza({ fica, vai, aoFicar, aoIr, children }: { fica: string; vai: string; aoFicar: () => void; aoIr: () => void; children: ComponentChildren }) {
  const ref = useRef<HTMLDivElement>(null)
  useEffect(() => {
    ref.current!.scrollIntoView({ block: 'nearest' })
    ui.pergunta = aoFicar
    return () => { ui.pergunta = null }
  }, [])
  return (
    <div class="certeza" ref={ref}>
      {children}
      <Botao tipo="claro" foco aoClicar={aoFicar}>{fica}</Botao>
      <Botao tipo="perigo" aoClicar={aoIr}>{vai}</Botao>
    </div>
  )
}

const TEXTO_RUIM = 'Esse texto não é um salvamento do jogo. Copie de novo, inteiro.'
const SEM_SALVAR = 'Este navegador não deixa salvar. Abra o jogo em outro e cole lá.'

/** Põe outra partida no lugar desta e recarrega. Devolve false se o navegador não deixou salvar. */
function trocarDePartida(e: Estado): boolean {
  const { jogo } = app
  const antes = jogo.e
  jogo.e = e
  if (!app.salvar()) {
    jogo.e = antes
    return false
  }
  // a partida que está na tela não pode ser salva na saída por cima da que acabou de entrar
  app.salvar = () => true
  location.reload()
  return true
}

function CaixaDoTexto({ codigo, aoMudar, foco = false }: { codigo: string; aoMudar: (s: string) => void; foco?: boolean }) {
  const ref = useRef<HTMLTextAreaElement>(null)
  // no celular o teclado subiria por cima da explicação
  useEffect(() => { if (foco && !matchMedia('(pointer: coarse)').matches) ref.current!.focus() }, [])
  return <label class="caixa">Texto do salvamento<textarea ref={ref} rows={3} value={codigo} spellcheck={false} onInput={(ev) => aoMudar(ev.currentTarget.value)} /></label>
}

/** Na capa de quem nunca jogou aqui: a partida do outro aparelho entra direto, sem ter que jogar até achar as Opções. */
export function Trazer() {
  const [codigo, setCodigo] = useState('')
  const [erro, setErro] = useState('')
  const sair = (): void => mudar({ trazendo: false })
  const trazer = (): void => {
    const e = decodificar(codigo)
    setErro(!e ? TEXTO_RUIM : trocarDePartida(e) ? '' : SEM_SALVAR)
  }
  return (
    <div class="cortina ausencia" role="dialog" aria-modal="true" aria-label="Trazer minha partida" onKeyDown={(ev) => { if (ev.key === 'Escape') sair() }}>
      <div class="bilhete">
        <h2>Trazer minha partida</h2>
        {/* o erro entra no lugar da explicação: embaixo da caixa, na tela pequena, ninguém veria */}
        <p class={erro && 'erro'} role="status">{erro || 'Onde você já joga, abra Mais, depois Opções, e copie o salvamento. É só mandar pra cá e colar aqui.'}</p>
        <CaixaDoTexto foco codigo={codigo} aoMudar={(s) => { setErro(''); setCodigo(s) }} />
        <div class="pe escolha">
          <Botao desligado={!codigo.trim()} aoClicar={trazer}>Trazer</Botao>
          <Botao tipo="claro" aoClicar={sair}>Voltar</Botao>
        </div>
      </div>
    </div>
  )
}

const NA_BALANCA: [string, (e: Estado) => number, (n: number) => string][] = [
  ['Ciclo', (e) => e.ciclo, String],
  ['Regiões', (e) => e.regioes, (n) => `${n} de ${QTD_REGIOES}`],
  ['Em caixa', (e) => e.berinjelas, curto],
  ['Gemas', (e) => e.gemas, curto],
  ['Skins', (e) => e.skins.length, String],
  ['Tempo de jogo', (e) => e.contadores.tempo, duracao],
]

/** O que cada partida tem, lado a lado: o que se perde na troca salta à vista. */
function Balanca({ agora, texto }: { agora: Estado; texto: Estado }) {
  // quem ainda não replantou não sabe o que é ciclo
  const linhas = NA_BALANCA.slice(Number(agora.ciclo === 1 && texto.ciclo === 1))
  return (
    <table class="balanca">
      <thead><tr><td /><th scope="col">A de agora</th><th scope="col">A do texto</th></tr></thead>
      <tbody>
        {linhas.map(([nome, conta, diz]) => {
          const [a, b] = [conta(agora), conta(texto)]
          return <tr key={nome}><th scope="row">{nome}</th><td class={a > b ? 'mais' : ''}>{diz(a)}</td><td class={b > a ? 'mais' : ''}>{diz(b)}</td></tr>
        })}
      </tbody>
    </table>
  )
}

/** Quem passou o dedo aqui pra rolar a página não queria mexer no som: o navegador toma o gesto pra ele, e o volume volta pra onde estava. */
function Volume({ nome, valor, aoMudar, aoSoltar }: { nome: string; valor: number; aoMudar: (v: number) => void; aoSoltar?: () => void }) {
  const antes = useRef(valor)
  return (
    <label>
      {nome}
      <input
        type="range" min={0} max={1} step={0.05} value={valor} onInput={(ev) => aoMudar(Number(ev.currentTarget.value))} onChange={aoSoltar}
        onPointerDown={() => { antes.current = valor }} onPointerCancel={() => aoMudar(antes.current)}
      />
    </label>
  )
}

function Opcoes() {
  const { jogo, som } = app
  const o = jogo.e.opcoes
  const [codigo, setCodigo] = useState('')
  const [certeza, setCerteza] = useState(false)
  /** a partida que veio no texto, esperando a pessoa confirmar */
  const [outra, setOutra] = useState<Estado | null>(null)
  /** o botão que abriu a última pergunta: quando ela fecha, ele volta já com o foco */
  const abriu = useRef<'trocar' | 'apagar' | null>(null)
  const [erro, setErro] = useState('')
  const mexer = (parte: Partial<typeof o>): void => {
    Object.assign(o, parte)
    som.volumes(o.musica, o.efeitos)
    atualizar()
  }
  const copiar = async (): Promise<void> => {
    marcarVisto(jogo.e, 'copia')
    const s = codificar(jogo.e)
    setCodigo(s)
    try {
      await navigator.clipboard.writeText(s)
      avisar({ tipo: 'sistema', titulo: 'Salvamento copiado', texto: 'Cole onde for continuar, ou guarde pra depois.', icone: 'i_certo' })
    } catch {
      avisar({ tipo: 'sistema', titulo: 'Não deu pra copiar sozinho', texto: 'Selecione o texto da caixa e copie.', icone: 'i_alerta' })
    }
  }
  const lerCodigo = (): void => {
    const e = decodificar(codigo)
    if (!e) return setErro(TEXTO_RUIM)
    abriu.current = 'trocar'
    setCerteza(false)
    setOutra(e)
  }
  const trocar = (e: Estado): void => {
    if (trocarDePartida(e)) return
    setOutra(null)
    setErro(SEM_SALVAR)
  }
  const zerar = (): void => {
    // nada de salvar na saída por cima do que acabou de ser apagado
    app.salvar = () => true
    apagar()
    location.reload()
  }
  return (
    <div class="opcoes">
      <Volume nome="Música" valor={o.musica} aoMudar={(musica) => mexer({ musica })} />
      <Volume nome="Efeitos" valor={o.efeitos} aoMudar={(efeitos) => mexer({ efeitos })} aoSoltar={() => som.efeito('comprar')} />
      <label class="marcar"><input type="checkbox" checked={letraGrande()} onChange={(ev) => mexer({ letraGrande: ev.currentTarget.checked })} />Letra grande</label>
      <label class="marcar"><input type="checkbox" checked={o.numeros} onChange={(ev) => mexer({ numeros: ev.currentTarget.checked })} />Mostrar quanto cada clique rendeu</label>
      <label class="marcar"><input type="checkbox" checked={o.tremer && !calmo()} disabled={calmo()} onChange={(ev) => mexer({ tremer: ev.currentTarget.checked })} />Tremer a tela nas pancadas{calmo() && '. Seu aparelho pediu menos movimento, então ela fica quieta.'}</label>
      <Botao tipo="claro" aoClicar={() => disfarcar(true)}>O chefe tá vindo</Botao>

      <h3>Salvamento</h3>
      <p>O jogo salva sozinho neste navegador, a cada dez segundos. Pra continuar em outro aparelho, copie daqui e carregue lá.</p>
      {esquece() && <p>Este navegador apaga a horta de quem passa uma semana sem abrir. {matchMedia('(pointer: coarse)').matches ? 'Pela tela de início isso não acontece: ponha o jogo lá, abra e cole a cópia.' : 'Antes de sumir, guarde uma cópia.'}</p>}
      <Botao tipo="claro" aoClicar={() => void copiar()}>Copiar salvamento</Botao>
      <CaixaDoTexto codigo={codigo} aoMudar={(s) => { abriu.current = null; setErro(''); setOutra(null); setCodigo(s) }} />
      {erro && <p class="erro" role="alert">{erro}</p>}
      {outra ? (
        <Certeza fica="Ficar com a de agora" vai="Trocar de partida" aoFicar={() => setOutra(null)} aoIr={() => trocar(outra)}>
          <Balanca agora={jogo.e} texto={outra} />
          <p>Trocando, a de agora some. Não tem volta.</p>
        </Certeza>
      ) : <Botao tipo="claro" foco={abriu.current === 'trocar'} desligado={!codigo.trim()} aoClicar={lerCodigo}>Carregar este salvamento</Botao>}

      <h3>Começar do zero</h3>
      {certeza ? (
        <Certeza fica="Deixa quieto" vai="Apagar tudo mesmo" aoFicar={() => setCerteza(false)} aoIr={zerar}>
          <p>Apaga tudo: regiões, skins{jogo.e.ciclo > 1 ? ', troféus e sementes' : ' e troféus'}. Não tem volta.</p>
        </Certeza>
      ) : <Botao tipo="perigo" foco={abriu.current === 'apagar'} aoClicar={() => { abriu.current = 'apagar'; setOutra(null); setCerteza(true) }}>Apagar meu jogo</Botao>}
    </div>
  )
}

function Teclado() {
  return (
    <dl class="teclas">
      <div><dt><kbd>Espaço</kbd></dt><dd>colhe e bate</dd></div>
      <div><dt><kbd>X</kbd></dt><dd>acerta o alvo da vez, na briga e na horta</dd></div>
      <div><dt><kbd>1</kbd> a <kbd>5</kbd></dt><dd>trocam de aba</dd></div>
      <div><dt><kbd>Tab</kbd></dt><dd>escolhe, e o <kbd>Enter</kbd> aperta</dd></div>
      <div><dt><kbd>Setas</kbd></dt><dd>rolam a página e andam entre as skins</dd></div>
      <div><dt><kbd>Esc</kbd></dt><dd>fecha, volta e foge</dd></div>
      <div><dt><kbd>M</kbd></dt><dd>liga e desliga o som</dd></div>
      <div><dt><kbd>P</kbd></dt><dd>esconde o jogo do seu chefe</dd></div>
    </dl>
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
      {noFim && <p>Foram {longo(total)} {de(total)}cliques em {duracao(e.contadores.tempo)}. Seu dedo quer conversar.</p>}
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
