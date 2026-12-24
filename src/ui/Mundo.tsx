// O mapa da conquista, a próxima briga e o que já caiu.
import { useEffect, useRef } from 'preact/hooks'
import { ALTURA_MAPA, LARGURA_MAPA, pintarMapa, type VistaMapa } from '../cena/mapa'
import { chefeNaFrase, nomeDoChefe } from '../dados/historia'
import { atoDaRegiao, NOME_ATO, QTD_REGIOES, REGIOES, TEMPO_ESCARAMUCA } from '../dados/regioes'
import { caidos, cerco, PREMIO_REVANCHE, recompensaBatalha, revancheAberta, REVANCHES, sementesDoReplantio, vidaInimigo } from '../jogo/campanha'
import { forca, tampinhas, temGene } from '../jogo/economia'
import type { Estado } from '../jogo/estado'
import { curto, duracao } from '../jogo/numeros'
import { NIVEL, type Dificuldade } from '../jogo/palpite'
import { Botao, calmo, soltar, Sprite } from './pecas'
import { app, fala, irPara, useTique } from './vivo'

/** Mapa do ato em escala inteira. */
export function Mapa({ vista, rotulo }: { vista: (t: number) => VistaMapa; rotulo: string }) {
  const ref = useRef<HTMLCanvasElement>(null)
  const f = useRef(vista)
  f.current = vista
  useEffect(() => {
    const g = ref.current!.getContext('2d')!
    g.imageSmoothingEnabled = false
    let id = 0
    let inicio = 0
    let ultimo = -1
    const quadro = (agora: number): void => {
      id = requestAnimationFrame(quadro)
      inicio ||= agora
      const t = (agora - inicio) / 1000
      // vinte quadros por segundo bastam pra um mapa
      if (t - ultimo < 0.05) return
      ultimo = t
      pintarMapa(g, { ...f.current(t), calmo: calmo() })
    }
    id = requestAnimationFrame(quadro)
    return () => cancelAnimationFrame(id)
  }, [])
  return <canvas ref={ref} class="mapa" width={LARGURA_MAPA} height={ALTURA_MAPA} role="img" aria-label={rotulo} />
}

const VEREDITO: Record<Dificuldade, string> = {
  moleza: 'Pode ir de chinelo.',
  parelho: 'Dá, se você prestar atenção.',
  apertado: 'Dá pra ganhar. Dá pra perder também.',
  dificil: 'Só com milagre. Cresça mais um pouco.',
  suicidio: 'Volte pra horta e cresça.',
}

function Proxima({ e }: { e: Estado }) {
  const g = REGIOES[e.regioes]
  const chefe = e.etapa >= 3
  const inimigo = chefe ? null : g.inimigos[e.etapa]
  const { nivel } = app.jogo.veredito()
  const premio = recompensaBatalha(e, e.regioes, e.etapa)
  const curta = temGene(e, 'pular_novela')
  const emLuta = app.jogo.luta !== null && !app.jogo.resultado
  const cansou = Math.floor(cerco(e) * 100)
  return (
    <section class="proxima" aria-label="Próxima batalha">
      <div class="proxima-arte"><Sprite nome={inimigo ? `inimigo_${inimigo.id}` : g.chefe.sprite} escala={2} /></div>
      <div class="proxima-texto">
        <h3>{inimigo ? fala(inimigo.nome) : nomeDoChefe(e.regioes, e.ciclo)}</h3>
        <p>{chefe ? fala(g.chefe.titulo) : `Defende: ${fala(g.nome)}`}</p>
        <ol class="etapas" aria-label={`Etapa ${e.etapa + 1} de 4`}>
          {[0, 1, 2, 3].filter((i) => !curta || i === 0 || i === 3).map((i) => <li key={i} class={i < e.etapa ? 'feita' : i === e.etapa ? 'atual' : ''}>{i === 3 ? 'Chefe' : i + 1}</li>)}
        </ol>
      </div>
      <dl class="proxima-dados">
        <div><dt>Resistência</dt><dd>{curto(vidaInimigo(e, e.regioes, e.etapa))}{cansou > 0 && <small aria-label={`, ${cansou}% a menos com o cerco`}> -{cansou}%</small>}</dd></div>
        <div><dt>Tempo</dt><dd>{(chefe ? g.tempo : TEMPO_ESCARAMUCA) + forca(e).tempoLuta}s</dd></div>
        {chefe && e.desafio?.regiao === e.regioes && <div class="desafio"><dt>Desafio</dt><dd>{e.desafio.segundos}s</dd></div>}
        <div><dt>Prêmio</dt><dd>{curto(premio.berinjelas)} <Sprite nome="i_berinjela" escala={1} /></dd></div>
        <div><dt>Gemas</dt><dd>{curto(premio.gemas)} <Sprite nome="i_gema" escala={1} /></dd></div>
      </dl>
      <p class={`veredito veredito-${nivel}`}><strong>{NIVEL[nivel]}</strong> {VEREDITO[nivel]}</p>
      <Botao class="atacar" aoClicar={() => app.jogo.lutar()} desligado={emLuta}>{emLuta ? 'Lutando' : 'Lutar'}</Botao>
    </section>
  )
}

function Dominado({ e }: { e: Estado }) {
  return (
    <section class="proxima dominado" aria-label="Replantio">
      <div class="proxima-arte"><Sprite nome="i_semente" escala={4} /></div>
      <div class="proxima-texto">
        <h3>Não sobrou nada pra tomar</h3>
        <p>Replantar agora rende <strong>{sementesDoReplantio(e)} sementes</strong>. Quanto mais você colher neste ciclo, mais elas são.</p>
      </div>
      <Botao class="atacar" aoClicar={() => app.jogo.mostrar({ tipo: 'replantio' })}>Replantar</Botao>
    </section>
  )
}

/** Quem caiu e não se conformou: um toque e já é briga. */
function Revanches({ e }: { e: Estado }) {
  const quem = caidos(e)
  if (!revancheAberta(e) || !quem.length) return null
  const { jogo } = app
  const emLuta = jogo.luta !== null && !jogo.resultado
  const tenho = tampinhas(e)
  return (
    <section class="revanches" aria-label="Revanche">
      <h3 class="faixa"><span>Revanche</span><span>{tenho} de {REVANCHES}</span></h3>
      <p>{tenho < REVANCHES ? `Vêm do seu tamanho, mais rápidos e de truque novo. Quem perde paga ${PREMIO_REVANCHE} gemas e uma tampinha.` : 'As onze tampinhas são suas. Agora é contra o relógio.'}</p>
      <ul class="cabides">
        {quem.map((i) => {
          const marca = e.bravas[i]
          return (
            <li key={i}>
              <button
                type="button" class="cabide" aria-disabled={emLuta} aria-label={`Revanche com ${chefeNaFrase(i, e.ciclo)}. ${marca === null ? 'Ainda falta a tampinha.' : `Seu recorde: ${marca} segundos.`}`}
                onClick={(ev) => { soltar(ev); if (emLuta) app.som.efeito('semSaldo'); else jogo.revanche(i) }}
              >
                <Sprite nome={REGIOES[i].chefe.sprite} escala={1} />
                {marca === null ? <span class="etiqueta etiqueta-cabe">Lutar</span> : <span class="etiqueta etiqueta-tem"><Sprite nome="i_tampinha" escala={1} /> {marca}s</span>}
              </button>
            </li>
          )
        })}
      </ul>
    </section>
  )
}

export function Mundo() {
  useTique('lento')
  const e = app.jogo.e
  const ato = atoDaRegiao(Math.min(e.regioes, QTD_REGIOES - 1))
  const tomadas = e.regioes - (ato - 1) * 4
  return (
    <div class="mundo">
      {e.regioes >= QTD_REGIOES ? <Dominado e={e} /> : <Proxima e={e} />}
      <figure class="moldura">
        <Mapa vista={(t) => ({ regioes: app.jogo.e.regioes, t })} rotulo={`Mapa: ${NOME_ATO[ato]}, ${tomadas} de 4 regiões tomadas`} />
        <figcaption><span>{NOME_ATO[ato]}</span><span>{tomadas} de 4</span></figcaption>
      </figure>
      <Revanches e={e} />
      <ol class="regioes" aria-label="Regiões">
        {REGIOES.map((g, i) => {
          const minha = i < e.regioes
          const agora = i === e.regioes
          const visivel = minha || agora || i < 4
          const marca = e.recordes[i]
          return (
            <li key={g.id} class={minha ? 'minha' : agora ? 'agora' : ''}>
              <Sprite nome={minha ? 'pino_conquistada' : agora ? 'pino_alvo' : 'pino_trancada'} escala={1} />
              <span><strong>{visivel ? fala(g.nome) : 'Ainda não ouviu falar de você'}</strong><small>{visivel ? g.lugar : ''}</small></span>
              {marca !== null && <span class="recorde">{duracao(marca)}</span>}
            </li>
          )
        })}
      </ol>
      {e.recordes[0] !== null && <p class="recorde-legenda">O tempo ao lado é {e.ciclo > 1 ? 'o do seu ciclo mais rápido até' : 'quanto você levou até tomar'} cada região.</p>}
      <Botao tipo="claro" aoClicar={() => irPara('mais', 'cartao')}>Mandar o cartão no grupo</Botao>
    </div>
  )
}
