// A loja: escolhe embaixo, experimenta em cima. De um lado o que ela veste, do outro o que o pintor faz na horta.
import type { ComponentChildren } from 'preact'
import { useEffect, useState } from 'preact/hooks'
import { desenhar, noChao, type Pincel } from '../cena/atlas'
import { LADO } from '../cena/heroi'
import { ehNatal } from '../dados/datas'
import { missaoAtual } from '../dados/missoes'
import { comTinta, OBRAS, REFORMAS, reformaPraLevar, reformasAbertas, toldo, type Obra } from '../dados/reformas'
import { atoDaRegiao } from '../dados/regioes'
import { daPraLevar, GRUPOS, SKINS, type Skin } from '../dados/skins'
import { marcarVisto, viu } from '../jogo/estado'
import { curto } from '../jogo/numeros'
import { Botao, Estampa, Retrato, soltar, Sprite } from './pecas'
import { app, fala, irPara, ui, useTique, type Pagina } from './vivo'

interface Peca {
  id: string
  nome: string
  frase: string
  /** em gemas; sem ele, não se compra */
  preco: number | null
  /** e aí é assim que se consegue */
  como?: string
  tem: boolean
  uso: boolean
  /** o nome no cabide de quem ainda não pode saber o que é */
  rotulo?: string
  desenho: (escala: number) => ComponentChildren
  /** compra ou põe em uso, conforme a pessoa já tenha ou não */
  levar: () => void
}

/** Os botões que trocam de loja, na mesma linha da primeira arara. */
function Lojas() {
  const nova = !viu(app.jogo.e, 'reformas')
  const loja = (pagina: Pagina, nome: string, chama = false) => (
    <button type="button" class={chama ? 'loja-nova' : undefined} aria-current={ui.pagina === pagina ? 'page' : undefined} onClick={(ev) => { soltar(ev); irPara('skins', pagina) }}>{nome}</button>
  )
  return <nav class="lojas" aria-label="Lojas">{loja('menu', 'Skins')}{loja('reformas', 'Reformas', nova)}</nav>
}

/** Quem escolheu pelo teclado cai no botão de levar. O que não se compra não tem botão. */
const irProProvador = (): void => document.querySelector<HTMLElement>('.provador .botao')?.focus()

/** `chega`: a peça que já está no provador quando a pessoa entra. `verbo`: o que se faz com o que é seu, e como fica depois. */
function Loja({ araras, chega, verbo: [usar, emUso], nota, obra = false }: { araras: { nome: string; pecas: Peca[] }[]; chega: () => string; verbo: [string, string]; nota?: string; obra?: boolean }) {
  const { e } = app.jogo
  const [id, setId] = useState(chega)
  const pecas = araras.flatMap((a) => a.pecas)
  const p = pecas.find((x) => x.id === id) ?? pecas[0]
  const falta = !p.tem && p.preco ? p.preco - e.gemas : 0
  /** nome da arara, e quantas dali a pessoa tem */
  const faixa = (nome: string, delas: Peca[]) => <h3 class="faixa"><span>{nome}</span><span class={delas.every((x) => x.tem) ? 'completa' : undefined}>{delas.filter((x) => x.tem).length} de {delas.length}</span></h3>
  return (
    <div class="skins">
      <section class={obra ? 'provador provador-obra' : 'provador'} aria-label="Provador">
        <div class="provador-palco">{p.desenho(4)}</div>
        <div class="provador-texto">
          <h3>{p.nome}</h3>
          <p>{p.frase}</p>
          {p.tem ? <Botao aoClicar={p.levar} desligado={p.uso}>{p.uso ? emUso : usar}</Botao>
            : p.preco ? <Botao aoClicar={p.levar} desligado={falta > 0}>Comprar por {curto(p.preco)} <Sprite nome="i_gema" escala={1} /></Botao>
              : <p class="provador-como">{p.como}</p>}
          {falta > 0 && <p class="provador-como">Faltam {curto(falta)} gemas. Quem paga bem é chefe.</p>}
        </div>
      </section>
      {reformasAbertas(e) ? <Lojas /> : <p class="provador-nota">{nota}</p>}
      {araras.map((a) => a.pecas.length > 0 && (
        <section key={a.nome} aria-label={a.nome}>
          {faixa(a.nome, a.pecas)}
          <ul class="cabides">
            {a.pecas.map((x) => (
              <li key={x.id}>
                <button type="button" class="cabide" aria-pressed={x === p} aria-label={x.rotulo ?? x.nome} onClick={(ev) => { soltar(ev); app.som.efeito('aba'); setId(x.id); if (!ev.detail) requestAnimationFrame(irProProvador) }}>
                  {x.desenho(1.5)}
                  <span class={`etiqueta etiqueta-${x.uso ? 'uso' : x.tem ? 'tem' : !x.preco ? 'tranca' : e.gemas >= x.preco ? 'cabe' : 'cara'}`}>
                    {x.uso ? emUso : x.tem ? 'Sua' : x.preco ? <>{curto(x.preco)} <Sprite nome="i_gema" escala={1} /></> : <Sprite nome="i_cadeado" escala={2} />}
                  </span>
                </button>
              </li>
            ))}
          </ul>
        </section>
      ))}
      <section class="ao-todo" aria-label="Ao todo">{faixa('Ao todo', pecas)}</section>
    </div>
  )
}

/** Os legumes de ciclos futuros não aparecem antes da hora, nem a de Natal em agosto. */
function aparece(s: Skin, ciclo: number, tem: string[]): boolean {
  if (tem.includes(s.id)) return true
  if (s.grupo === 'legumes') return ciclo >= 2
  return s.epoca !== 'natal' || ehNatal(new Date(app.jogo.agora()))
}

export function Skins() {
  useTique('lento')
  const { jogo } = app
  const e = jogo.e
  const peca = (s: Skin): Peca => {
    const tem = e.skins.includes(s.id)
    const secreta = !tem && s.grupo === 'secretas'
    return {
      id: s.id, preco: s.preco, como: s.como, tem, uso: e.skin === s.id,
      nome: secreta ? '???' : fala(s.nome), rotulo: secreta ? 'Skin secreta' : undefined, frase: secreta ? 'Ninguém sabe o que é.' : fala(s.frase),
      desenho: (escala) => <Retrato skin={s.id} escala={escala} apagado={secreta} />,
      levar: () => { if (tem) jogo.usarSkin(s.id); else jogo.comprarSkin(s.id) },
    }
  }
  return (
    <Loja
      araras={GRUPOS.map((g) => ({ nome: g.nome, pecas: SKINS.filter((s) => s.grupo === g.id && aparece(s, e.ciclo, e.skins)).map(peca) }))}
      // quem chega pela missão já encontra no provador uma que dá pra levar
      chega={() => (missaoAtual(e).aba === 'skins' && daPraLevar(e.gemas, e.skins)?.id) || e.skin}
      verbo={['Vestir', 'Vestida']}
      nota="Muda a cara, o som e as falas. Os números continuam iguais."
    />
  )
}

/** Cinco listras de toldo: ele começa e acaba na mesma cor, e nenhuma sai pela metade. */
const PANO = 40
/** A obra do jeito que vai ficar. Na da banca vão os dois panos que trocam juntos: o de cima da loja e o da barraca lá da horta. */
function amostra(g: Pincel, obra: Obra, id: string | null, ato: number): void {
  const tinta = { [obra]: id }
  if (obra === 'kombi') noChao(g, comTinta('c_kombi', tinta), LADO / 2, 40)
  else if (obra === 'celeiro') noChao(g, comTinta(`celeiro_${ato}`, tinta), LADO / 2, LADO)
  else {
    noChao(g, comTinta('c_barraca', tinta), LADO / 2, LADO)
    const beira = (LADO - PANO + 1) / 2
    g.save()
    g.beginPath()
    g.rect(beira, 0, PANO, 16)
    g.clip()
    for (let x = 0; x < PANO; x += 16) desenhar(g, toldo(ato, tinta), beira + x, 0)
    g.restore()
  }
}

export function Reformas() {
  useTique('lento')
  const { jogo } = app
  const { ciclo, regioes, reformas, tinta } = jogo.e
  const ato = atoDaRegiao(regioes)
  useEffect(() => { marcarVisto(jogo.e, 'reformas') }, [])
  const desenho = (obra: Obra, id: string | null): Peca['desenho'] => (escala) => <Estampa escala={escala} de={[obra, id, ato, ciclo]} pintar={(g) => amostra(g, obra, id, ato)} />
  return (
    <Loja
      araras={OBRAS.map(({ id: obra, nome, original, frase }) => ({
        nome,
        pecas: [
          { id: obra, nome: original, frase, preco: null, tem: true, uso: tinta[obra] === null, desenho: desenho(obra, null), levar: () => jogo.pintar(obra, null) },
          ...REFORMAS.filter((r) => r.obra === obra).map((r): Peca => {
            const tem = reformas.includes(r.id)
            return { ...r, tem, uso: tinta[obra] === r.id, desenho: desenho(obra, r.id), levar: () => { if (tem) jogo.pintar(obra, r.id); else jogo.comprarReforma(r.id) } }
          }),
        ],
      }))}
      chega={() => reformaPraLevar(jogo.e)?.id ?? tinta.kombi ?? 'kombi'}
      verbo={['Usar', 'Em uso']}
      obra
    />
  )
}
