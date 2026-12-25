// Tudo que para o jogo pra contar história: abertura, conversas, conquista, jornal, placa, final e replantio.
import type { ComponentChildren, RefObject } from 'preact'
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'preact/hooks'
import { montarCapa } from '../cena/capa'
import { mandar } from '../cena/imagem'
import { digitoDaRegiao } from '../cena/mapa'
import * as quadrinhos from '../cena/quadrinhos'
import type { Ilustracao } from '../cena/quadrinhos'
import { VISITANTES } from '../dados/acontecimentos'
import { chegamCom } from '../dados/construcoes'
import { saldoDoDesafio, textoDaCapa } from '../dados/desafio'
import { abertura, chaveDaProsa, chefeNaFrase, FIM_EM_PAZ, revolucao, legendaDaFoto, nomeDoChefe, nomeNaProsa, ondeParou, placaDoCeleiro } from '../dados/historia'
import { legumeDoCiclo } from '../dados/legumes'
import { atoDaRegiao, REGIOES, type Fala } from '../dados/regioes'
import { SKIN } from '../dados/skins'
import { sementesDoReplantio } from '../jogo/campanha'
import * as eco from '../jogo/economia'
import { viu } from '../jogo/estado'
import type { Cena } from '../jogo/motor'
import { curto, de, duracao } from '../jogo/numeros'
import { Banco, Creditos } from './Mais'
import { Mapa } from './Mundo'
import { Botao, calmo, Digitado, Foto, Ilustra, MandarNoGrupo, Retrato, Sprite, useAvancar, useDigitar, useRolagem } from './pecas'
import { app, fala, useTique } from './vivo'

const avancar = (): void => app.jogo.avancarCena()

// cada cena nova é um componente novo, mesmo que venham duas do mesmo tipo seguidas
const chaves = new WeakMap<Cena, number>()
let ultimaChave = 0
function chaveDe(c: Cena): number {
  let k = chaves.get(c)
  if (!k) chaves.set(c, (k = ++ultimaChave))
  return k
}

export function CenaAtual() {
  useTique('rapido')
  const c = app.jogo.cena
  if (!c || app.jogo.noTitulo) return null
  const k = chaveDe(c)
  switch (c.tipo) {
    case 'abertura': return <Abertura key={k} />
    case 'ato': return <Ato key={k} ato={c.ato} />
    case 'dialogo': return <Dialogo key={k} cena={c} />
    case 'prosa': return <Prosa key={k} cena={c} />
    case 'conquista': return <Conquista key={k} cena={c} />
    case 'jornal': return <Jornal key={k} cena={c} />
    case 'placa': return <Placa key={k} />
    case 'ausencia': return <Ausencia key={k} cena={c} />
    case 'semVigia': return <SemVigia key={k} />
    case 'final': return <Final key={k} paz={c.paz} />
    case 'replantio': return <Replantio key={k} />
    case 'banco': return <BancoCheio key={k} comecando={c.comecando} />
  }
}

/** Cobre a tela inteira. O resto do jogo fica inerte enquanto ela estiver aberta. */
function Cortina({ rotulo, classe, aoTocar, sobe = false, children }: { rotulo: string; classe: string; aoTocar?: () => void; sobe?: boolean; children: ComponentChildren }) {
  const { rolo, trilho, medir } = useRolagem()
  useSubir(rolo, sobe)
  return (
    <>
      <div class={`cortina ${classe}`} ref={rolo} role="dialog" aria-modal="true" aria-label={rotulo} onClick={aoTocar} onScroll={medir}>{children}</div>
      <div class="rolagem rolagem-cena" ref={trilho} hidden aria-hidden="true"><i /></div>
    </>
  )
}

/** pixels por segundo, e quantos segundos ela espera pra começar */
const SUBIDA = 28
const RESPIRO = 1.6
/** Rola a cena sozinha, como letreiro de filme, até a pessoa pôr a mão. */
function useSubir(rolo: RefObject<HTMLDivElement | null>, sobe: boolean): void {
  useEffect(() => {
    if (!sobe || calmo()) return
    const c = rolo.current!
    let id = 0
    let inicio = 0
    const parar = (): void => cancelAnimationFrame(id)
    const quadro = (agora: number): void => {
      inicio ||= agora
      const y = ((agora - inicio) / 1000 - RESPIRO) * SUBIDA
      if (y > 0) c.scrollTop = y
      if (y < c.scrollHeight - c.clientHeight) id = requestAnimationFrame(quadro)
    }
    id = requestAnimationFrame(quadro)
    const gestos = ['wheel', 'pointerdown', 'touchstart', 'keydown'] as const
    for (const g of gestos) window.addEventListener(g, parar)
    return () => {
      parar()
      for (const g of gestos) window.removeEventListener(g, parar)
    }
  }, [sobe])
}

// ------------------------------------------------------------------ quadrinhos com legenda
function Quadrinho({ pintar, texto, rotulo, aoAvancar, aoPular }: { pintar: Ilustracao; texto: string; rotulo: string; aoAvancar: () => void; aoPular?: () => void }) {
  const d = useDigitar(texto, 30, 220)
  const ir = (): void => (d.pronto ? aoAvancar() : d.apressar())
  useAvancar(ir)
  return (
    <Cortina rotulo={rotulo} classe="quadrinho" aoTocar={ir}>
      <Ilustra pintar={pintar} rotulo={rotulo} />
      <div class="legenda"><p><Digitado visto={d.visto} resto={d.resto} /></p><span class={d.pronto ? 'seguir seguir-pronto' : 'seguir'} aria-hidden="true" /></div>
      {aoPular && <button type="button" class="pular" onClick={(ev) => { ev.stopPropagation(); aoPular() }}>Pular</button>}
    </Cortina>
  )
}

const DA_ABERTURA: Record<'pratos' | 'cansada' | 'globo', [Ilustracao, string]> = {
  pratos: [quadrinhos.pratos, 'Quatro pratos feitos do mesmo legume, debaixo de holofotes'],
  cansada: [quadrinhos.cansada, 'Na gaveta da geladeira, todos dormem menos um'],
  globo: [quadrinhos.planeta, 'O planeta girando enquanto muda de cor'],
}

function Abertura() {
  const quadros = useMemo(() => abertura(app.jogo.e.ciclo), [])
  const [i, setI] = useState(0)
  const [pintar, rotulo] = DA_ABERTURA[quadros[i].arte]
  return <Quadrinho pintar={pintar} rotulo={rotulo} texto={quadros[i].texto} aoAvancar={() => (i < quadros.length - 1 ? setI(i + 1) : avancar())} aoPular={avancar} />
}

function Final({ paz }: { paz: boolean }) {
  const telas = paz ? FIM_EM_PAZ : revolucao(app.jogo.e.ciclo).fim
  const pintores = paz ? [quadrinhos.mesaPosta, quadrinhos.mesaPosta, quadrinhos.mesaPosta, quadrinhos.jantarVazio] : [quadrinhos.mundoTomado, quadrinhos.jantarSentada, quadrinhos.jantarComendo, quadrinhos.jantarOlhada]
  const [i, setI] = useState(0)
  if (i < telas.length) return <Quadrinho pintar={pintores[i]} rotulo={telas[i].cena} texto={fala(telas[i].texto)} aoAvancar={() => setI(i + 1)} />
  return (
    <Cortina rotulo="Créditos" classe="fim" sobe>
      <div class="fim-rolo">
        <h2>Fim</h2>
        <Creditos noFim />
      </div>
      <div class="pe"><Botao foco aoClicar={avancar}>E agora?</Botao></div>
    </Cortina>
  )
}

function Ato({ ato }: { ato: 1 | 2 | 3 }) {
  const a = revolucao(app.jogo.e.ciclo).atos[ato]
  const d = useDigitar(fala(a.texto), 34, ato === 3 ? 120 : 180)
  const ir = (): void => (d.pronto ? avancar() : d.apressar())
  useAvancar(ir)
  return (
    <Cortina rotulo={`${a.titulo}: ${a.nome}`} classe={`ato ato-${ato}`} aoTocar={ir}>
      <div class="ato-cartao">
        <p class="ato-numero">{a.titulo}</p>
        <h2>{a.nome}</h2>
        <p><Digitado visto={d.visto} resto={d.resto} /></p>
        <span class={d.pronto ? 'seguir seguir-pronto' : 'seguir'} aria-hidden="true" />
      </div>
    </Cortina>
  )
}

// ------------------------------------------------------------------ conversa, por cima do palco
const VOZ = { beri: 330, chefe: 170, narrador: 0, voz: 250 }

/** Uma fala de cada vez. O toque termina a que está saindo, e o seguinte passa pra próxima. */
function useFalas(falas: Fala[], altura: (f: Fala) => number) {
  const [i, setI] = useState(0)
  const f = falas[i]
  const d = useDigitar(fala(f.texto), 44, altura(f))
  // quem veio pelo teclado ainda está com o foco no "Lutar", atrás da conversa
  useEffect(() => { (document.activeElement as HTMLElement | null)?.blur() }, [])
  if (app.palco) {
    app.palco.passoFala = i
    app.palco.letras = d.visto.length
  }
  const ir = (): void => {
    if (!d.pronto) d.apressar()
    else if (i < falas.length - 1) setI(i + 1)
    else avancar()
  }
  useAvancar(ir)
  return { f, d, ir }
}

function Pular() {
  const ref = useRef<HTMLButtonElement>(null)
  // o palco não pendura placa atrás dele
  useLayoutEffect(() => {
    const el = ref.current
    if (el && app.palco) app.palco.canto = [el.offsetWidth + 16, el.offsetTop + el.offsetHeight]
  }, [innerWidth, innerHeight])
  return <button type="button" class="pular" ref={ref} onClick={(ev) => { ev.stopPropagation(); avancar() }}>Pular</button>
}

function Dialogo({ cena }: { cena: Extract<Cena, { tipo: 'dialogo' }> }) {
  const { f, d, ir } = useFalas(cena.falas, (x) => VOZ[x.quem])
  const e = app.jogo.e
  const nome = f.quem === 'beri' ? legumeDoCiclo(e.ciclo).nome : f.quem === 'chefe' ? f.nome ?? nomeDoChefe(cena.regiao, e.ciclo) : f.quem === 'voz' ? f.nome : ''
  return (
    <div class="conversa" role="dialog" aria-label="Conversa" onClick={ir}>
      <div class={`fala fala-${f.quem}`}>
        {nome && <strong class="fala-nome">{nome}</strong>}
        <p aria-live="polite"><Digitado visto={d.visto} resto={d.resto} /></p>
        <span class={d.pronto ? 'seguir seguir-pronto' : 'seguir'} aria-hidden="true" />
      </div>
      <Pular />
    </div>
  )
}

/** Conversa na horta mesmo. A fala sai em balão da boca de quem fala (cena/fazenda.ts): aqui ficam o toque, o "Pular" e o texto pro leitor de tela. */
function Prosa({ cena }: { cena: Extract<Cena, { tipo: 'prosa' }> }) {
  const { f, d, ir } = useFalas(cena.falas, (x) => (x.quem === 'chefe' ? VISITANTES[cena.quem].voz : VOZ[x.quem]))
  const { ciclo } = app.jogo.e
  return (
    <div class="conversa prosa" role="dialog" aria-label="Conversa na horta" onClick={ir}>
      <p class="so-leitor" aria-live="polite">{f.quem === 'beri' ? legumeDoCiclo(ciclo).nome : nomeNaProsa(cena.quem, ciclo, f)}: {d.visto + d.resto}</p>
      <Pular />
    </div>
  )
}

// ------------------------------------------------------------------ região tomada
/** A hora e o minuto não se separam na quebra de linha. */
const inteira = (s: number): string => duracao(s).replace(' ', '\u00a0')

function Conquista({ cena }: { cena: Extract<Cena, { tipo: 'conquista' }> }) {
  const { regiao, skin, berinjelas, gemas, antes, tempo, desafio } = cena
  const { ciclo } = app.jogo.e
  const ato = atoDaRegiao(regiao)
  const grito = revolucao(ciclo).gritos[regiao]
  const s = skin ? SKIN.get(skin) : null
  useAvancar(avancar)
  return (
    <Cortina rotulo={grito} classe="conquista">
      <div class="conquista-cartao">
        <h2>{grito}</h2>
        <div class="moldura"><Mapa rotulo={`${fala(REGIOES[regiao].nome)} muda de cor no mapa`} vista={(t) => ({ regioes: regiao, ato, t, mancha: { regiao: digitoDaRegiao(regiao), k: calmo() ? 1 : Math.max(0, Math.min(1, (t - 0.5) / 1.8)) } })} /></div>
        <ul class="ganhos">
          <li><Sprite nome="i_berinjela" escala={2} /><span>+{curto(berinjelas)}</span></li>
          <li><Sprite nome="i_gema" escala={2} /><span>+{curto(gemas)} gemas</span></li>
          {chegamCom(regiao + 1, ciclo).map((c) => <li key={c.id} class="ganho-largo"><Sprite nome={c.sprite} escala={1} /><span>Chegou na horta: <strong>{fala(c.nome)}</strong></span></li>)}
          {s && <li class="ganho-largo"><Retrato skin={s.id} escala={1} /><span>Skin nova: <strong>{fala(s.nome)}</strong></span></li>}
          {antes !== null && <li class="ganho-largo"><Sprite nome="i_ampulheta" escala={2} /><span>Novo recorde: <strong>{inteira(app.jogo.e.recordes[regiao] ?? 0)}</strong>. Antes, {inteira(antes)}.</span></li>}
          {tempo !== null && desafio !== null && <li class="ganho-largo"><Sprite nome="i_espada" escala={2} /><span>Desafio {saldoDoDesafio(tempo, desafio)}: <strong>{tempo}s</strong>, contra {desafio}s.</span></li>}
        </ul>
        <Botao foco aoClicar={avancar}>Ver o jornal</Botao>
      </div>
    </Cortina>
  )
}

// ------------------------------------------------------------------ jornal
function Jornal({ cena }: { cena: Extract<Cena, { tipo: 'jornal' }> }) {
  const { regiao, tempo, desafio, arquivo } = cena
  const e = app.jogo.e
  const { capas, jornal } = revolucao(e.ciclo)
  const capa = capas[regiao]
  const ato = atoDaRegiao(regiao)
  const j = jornal[ato]
  useAvancar(avancar)
  return (
    <Cortina rotulo="Jornal" classe="banca-de-jornal">
      <article class={`jornal jornal-${ato}${j.moderna ? ' jornal-moderno' : ''}`}>
        <header>
          <h2>{fala(j.nome)}</h2>
          <p><span>{fala(j.lema)}</span><span>Edição {regiao + 1}</span></p>
        </header>
        <h3>{fala(capa.manchete)}</h3>
        <p class="jornal-linha">{fala(capa.linha)}</p>
        <div class="jornal-corpo">
          <figure>
            <Foto regiao={regiao} rotulo={`Foto: ${legumeDoCiclo(e.ciclo).nome} e ${chefeNaFrase(regiao, e.ciclo)}`} />
            {tempo !== null && <figcaption>{legendaDaFoto(regiao, e.ciclo, tempo)}</figcaption>}
          </figure>
          <p>{fala(capa.texto)}</p>
          <aside><strong>{j.moderna ? 'Patrocinado' : 'Classificados'}</strong> {fala(capa.classificado)}</aside>
        </div>
        {arquivo && (
          <p class="jornal-rever">
            <button type="button" onClick={() => app.jogo.reverConversa(regiao)}>Rever a conversa</button>
            {viu(e, chaveDaProsa(regiao, e.ciclo)) && <button type="button" onClick={() => app.jogo.reverProsa(regiao)}>Rever a visita</button>}
          </p>
        )}
        <footer class="pe">
          <Botao foco aoClicar={avancar}>Fechar</Botao>
          <MandarNoGrupo tipo="claro" enviar={() => mandar(montarCapa(regiao, tempo, e), textoDaCapa(regiao, e.ciclo, tempo, desafio), `folha-edicao-${regiao + 1}`)} />
        </footer>
      </article>
    </Cortina>
  )
}

// ------------------------------------------------------------------ avisos grandes
function Placa() {
  const { e } = app.jogo
  useAvancar(avancar)
  return (
    <Cortina rotulo="Placa do celeiro" classe="placa-fundo" aoTocar={avancar}>
      <div class="placa">
        <h2>{revolucao(e.ciclo).mandamentos.titulo}</h2>
        <ol>{placaDoCeleiro(e).map((m) => <li key={m}>{fala(m)}</li>)}</ol>
        <div class="pe"><Botao foco tipo="claro" aoClicar={avancar}>Voltar pra horta</Botao></div>
      </div>
    </Cortina>
  )
}

function Ausencia({ cena }: { cena: Extract<Cena, { tipo: 'ausencia' }> }) {
  useAvancar(avancar)
  const { e } = app.jogo
  const onde = cena.longe && ondeParou(e)
  const tempo = duracao(cena.segundos)
  const parte = eco.parteDaPessoa(e)
  return (
    <Cortina rotulo="Enquanto você esteve fora" classe="ausencia" aoTocar={avancar}>
      <div class="bilhete">
        <Sprite nome={cena.dormiu ? 'raposa_dorme' : 'raposa_acorda'} escala={3} />
        <h2>A raposa cuidou da horta</h2>
        <p>{cena.dormiu ? `Ela vigiou por ${tempo}, até ${eco.turnoDaRaposa(e).ate}.` : `Você ficou ${tempo} fora.`} Colheu {curto(cena.ganho / parte)} e {parte < 0.5 ? 'ficou com três de cada quatro' : 'rachou no meio com você'}.</p>
        <p>A sua parte: <strong>{curto(cena.ganho)} {de(cena.ganho)}{fala('{ls}')}</strong>.</p>
        {cena.mel > 0 && <p>{fala(`As abelhas guardaram ${cena.mel > 1 ? `${cena.mel} {douradas}` : '{uma} {dourada}'}.`)}</p>}
        {onde && <p>{onde}</p>}
        <div class="pe"><Botao foco aoClicar={avancar}>Pegar minha parte</Botao></div>
      </div>
    </Cortina>
  )
}

/** Quem sai sem ter contratado a raposa volta de mãos vazias. Aparece uma vez, pra explicar. */
function SemVigia() {
  useAvancar(avancar)
  return (
    <Cortina rotulo="Enquanto você esteve fora" classe="ausencia" aoTocar={avancar}>
      <div class="bilhete">
        <Sprite nome="raposa_dorme" escala={3} />
        <h2>A horta parou sem você</h2>
        <p>Ninguém ficou vigiando. Contrate a <strong>Raposa de guarda</strong> na banca, e ela colhe enquanto você estiver fora.</p>
        <div class="pe"><Botao foco aoClicar={avancar}>Entendi</Botao></div>
      </div>
    </Cortina>
  )
}

function Replantio() {
  const { jogo } = app
  const e = jogo.e
  const proximo = legumeDoCiclo(e.ciclo + 1)
  const n = sementesDoReplantio(e)
  return (
    <Cortina rotulo="Replantar" classe="replantio">
      <div class="bilhete">
        <Sprite nome="i_semente" escala={4} />
        <h2>{fala('O\u00a0mundo\u00a0é\u00a0{roxo}. E\u00a0agora?')}</h2>
        <p>Na lasanha, {proximo.feminino ? 'uma' : 'um'} {proximo.um} aprendeu direitinho como se faz. Se você replantar, é {proximo.feminino ? 'ela' : 'ele'} quem começa a próxima revolução.</p>
        <dl class="troca">
          <div><dt>Você ganha</dt><dd><strong>{n} sementes</strong>. Cada uma aumenta a produção em 10% pra sempre e compra genes no Banco Genético.</dd></div>
          {e.ciclo === 1 && <div><dt>Vem junto</dt><dd>Quatro construções que esta horta nunca viu.</dd></div>}
          <div><dt>Fica com você</dt><dd>Gemas, skins, reformas, troféus, missões, genes e a raposa.</dd></div>
          <div><dt>Fica pra trás</dt><dd>{fala('{Ls}')}, construções, melhorias e as doze regiões.</dd></div>
        </dl>
        <div class="pe escolha">
          <Botao aoClicar={() => jogo.replantar()}>Replantar</Botao>
          <Botao tipo="claro" foco aoClicar={avancar}>Ficar mais um pouco</Botao>
        </div>
      </div>
    </Cortina>
  )
}

function BancoCheio({ comecando }: { comecando: boolean }) {
  return (
    <Cortina rotulo="Banco Genético" classe="banco-fundo">
      <div class="bilhete bilhete-largo">
        <h2>Banco Genético</h2>
        <Banco />
        <div class="pe"><Botao aoClicar={avancar}>{comecando ? `Começar o ciclo ${app.jogo.e.ciclo}` : 'Fechar'}</Botao></div>
      </div>
    </Cortina>
  )
}
