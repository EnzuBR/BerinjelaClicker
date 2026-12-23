// A entrada. A fazenda já está atrás, funcionando.
import { useEffect, useRef } from 'preact/hooks'
import { ehNatal } from '../dados/datas'
import { NOME_ATO, atoDaRegiao, QTD_REGIOES } from '../dados/regioes'
import { curto } from '../jogo/numeros'
import { alternarMudo } from './Mais'
import { Botao, soltar, Sprite } from './pecas'
import { app, ui, useTique } from './vivo'

export function Titulo() {
  useTique('lento')
  const { jogo, som } = app
  const e = jogo.e
  const nova = e.colhidasSempre === 0 && e.contadores.cliques === 0
  const mudo = e.opcoes.musica === 0 && e.opcoes.efeitos === 0
  const nome = useRef<HTMLHeadingElement>(null)
  const acoes = useRef<HTMLDivElement>(null)
  // a cena sobe e encolhe o bastante pro nome não tapar a Beri, nem o botão tapar a raposa
  useEffect(() => {
    const { palco } = app
    const capa = nome.current!.getBoundingClientRect().bottom + 8
    const rodape = innerHeight - acoes.current!.getBoundingClientRect().top
    if (!palco || (palco.capa === capa && palco.rodape === rodape)) return
    palco.capa = capa
    palco.rodape = rodape
    palco.medir()
  })
  const entrar = (): void => {
    som.ligar()
    som.efeito('abrir')
    jogo.noTitulo = false
    if (nova) jogo.mostrar({ tipo: 'abertura' }, { tipo: 'ato', ato: 1 })
    else jogo.retomar()
    app.salvar()
  }
  return (
    <div class="titulo">
      <h1 ref={nome}><span class="titulo-nome">{ui.grafia}</span><span class="titulo-clicker">Clicker</span></h1>
      <div class="titulo-acoes" ref={acoes}>
        <Botao foco aoClicar={entrar}>{nova ? 'Começar a revolução' : 'Continuar'}</Botao>
        {!nova && <p>{e.ciclo > 1 && `Ciclo ${e.ciclo}. `}{e.regioes >= QTD_REGIOES ? 'O mundo é seu' : `${NOME_ATO[atoDaRegiao(e.regioes)]}, ${e.regioes} de ${QTD_REGIOES} regiões`}, {curto(e.berinjelas)} em caixa.</p>}
      </div>
      <footer>
        <span class="estudio"><span class="estudio-raposa"><Sprite nome="raposa_dorme" escala={2} />{ehNatal(new Date(jogo.agora())) && <Sprite nome="i_gorro" escala={2} />}</span><span>Raposo Studios<br />2023 a 2026</span></span>
        <button type="button" class="som" aria-label={mudo ? 'Ligar o som' : 'Desligar o som'} onClick={(ev) => { soltar(ev); som.ligar(); alternarMudo() }}><Sprite nome={mudo ? 'i_som_mudo' : 'i_som'} escala={2} /></button>
      </footer>
    </div>
  )
}
