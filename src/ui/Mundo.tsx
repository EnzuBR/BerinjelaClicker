// O mapa da conquista, a próxima briga e o que já caiu.
import { useEffect, useRef } from 'preact/hooks'
import { ALTURA_MAPA, LARGURA_MAPA, pintarMapa, type VistaMapa } from '../cena/mapa'
import { nomeDoChefe } from '../dados/historia'
import { atoDaRegiao, NOME_ATO, QTD_REGIOES, REGIOES } from '../dados/regioes'
import { recompensaBatalha, sementesDoReplantio, vidaInimigo } from '../jogo/campanha'
import { temGene } from '../jogo/economia'
import type { Estado } from '../jogo/estado'
import { curto, duracao } from '../jogo/numeros'
import { armas, palpite, type Dificuldade } from '../jogo/palpite'
import { Botao, calmo, Sprite } from './pecas'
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

const VEREDITO: Record<Dificuldade, [string, string]> = {
  moleza: ['Moleza', 'Pode ir de chinelo.'],
  parelho: ['Parelho', 'Dá, se você prestar atenção.'],
  dificil: ['Difícil', 'Mais umas compras ajudariam.'],
  suicidio: ['Nem tenta', 'Volte pra horta e cresça.'],
}

// o palpite joga a batalha seis vezes: refaz no máximo uma vez por segundo
let guardado: { quando: number; chave: string; d: Dificuldade } | null = null
export function dificuldade(e: Estado): Dificuldade {
  const chave = `${e.ciclo}|${e.regioes}|${e.etapa}`
  const agora = performance.now()
  if (guardado && guardado.chave === chave && agora - guardado.quando < 1500) return guardado.d
  const d = palpite(e.regioes, e.etapa, vidaInimigo(e, e.regioes, e.etapa), armas(e))
  guardado = { quando: agora, chave, d }
  return d
}

function Proxima({ e }: { e: Estado }) {
  const g = REGIOES[e.regioes]
  const chefe = e.etapa >= 3
  const inimigo = chefe ? null : g.inimigos[e.etapa]
  const d = dificuldade(e)
  const premio = recompensaBatalha(e, e.regioes, e.etapa)
  const curta = temGene(e, 'pular_novela')
  const emLuta = app.jogo.luta !== null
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
        <div><dt>Resistência</dt><dd>{curto(vidaInimigo(e, e.regioes, e.etapa))}</dd></div>
        <div><dt>Prêmio</dt><dd>{curto(premio.berinjelas)} <Sprite nome="i_berinjela" escala={1} /></dd></div>
        <div><dt>Gemas</dt><dd>{curto(premio.gemas)} <Sprite nome="i_gema" escala={1} /></dd></div>
      </dl>
      <p class={`veredito veredito-${d}`}><strong>{VEREDITO[d][0]}</strong> {VEREDITO[d][1]}</p>
      <Botao class="atacar" aoClicar={() => app.jogo.lutar()} desligado={emLuta}>{emLuta ? 'Brigando' : 'Atacar'}</Botao>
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

export function Mundo() {
  useTique('lento')
  const e = app.jogo.e
  const ato = atoDaRegiao(Math.min(e.regioes, QTD_REGIOES - 1))
  const tomadas = e.regioes - (ato - 1) * 4
  return (
    <div class="mundo">
      <figure class="moldura">
        <Mapa vista={(t) => ({ regioes: app.jogo.e.regioes, t })} rotulo={`Mapa: ${NOME_ATO[ato]}, ${tomadas} de 4 regiões tomadas`} />
        <figcaption><span>{NOME_ATO[ato]}</span><span>{tomadas} de 4</span></figcaption>
      </figure>
      {e.regioes >= QTD_REGIOES ? <Dominado e={e} /> : <Proxima e={e} />}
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
      <p class="recorde-legenda">O tempo ao lado é o do seu ciclo mais rápido até cada região.</p>
      <Botao tipo="claro" aoClicar={() => irPara('mais', 'cartao')}>Mandar o cartão no grupo</Botao>
    </div>
  )
}
