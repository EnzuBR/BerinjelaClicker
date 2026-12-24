// O cartão de quem apareceu na horta com uma proposta. Ele cobre um pedaço da banca, do lado de onde a pessoa está, e a fazenda continua inteira à vista.
import { useEffect, useRef } from 'preact/hooks'
import { DOURADA } from '../cena/palco'
import { FISCAL, JUCA, REVANCHE } from '../dados/acontecimentos'
import { nomeDoChefe } from '../dados/historia'
import { REGIOES } from '../dados/regioes'
import { PREMIO_REVANCHE } from '../jogo/campanha'
import type { Caso, Saldo } from '../jogo/casos'
import { curto } from '../jogo/numeros'
import { Botao, Sprite } from './pecas'
import { app, fala, fazendaCoberta, useTique } from './vivo'

/** O que entrou, o que saiu ou o que ficou valendo. */
function Conta({ valor, safra }: Saldo) {
  if (!valor && !safra) return null
  return (
    <ul class="ganhos">
      {valor !== 0 && <li><Sprite nome="i_berinjela" escala={2} /><span>{valor > 0 && '+'}{curto(valor)}</span></li>}
      {safra && <li><Sprite nome="i_estrela" escala={2} /><span>{DOURADA.safra[0]} por {safra}s</span></li>}
    </ul>
  )
}

/** O que muda de um pra outro: quem é, o assunto, a proposta, o que a pessoa precisa saber antes de responder, e as respostas. */
function proposta(c: Exclude<Caso, { tipo: 'prosa' }>) {
  switch (c.tipo) {
    case 'vendedor': return { quem: JUCA.nome, assunto: c.item.nome, texto: c.item.texto, conta: JUCA.conta, sim: JUCA.aceitar, nao: JUCA.recusar }
    case 'fiscal': return { quem: FISCAL.nome[c.ato], assunto: c.item.nome, texto: c.item.texto, conta: '', sim: c.item.paga[0], nao: c.item.nega[0] }
    case 'revanche': return { quem: REVANCHE.nome, assunto: nomeDoChefe(c.regiao, app.jogo.e.ciclo), texto: REGIOES[c.regiao].chefe.volta!.motivo, conta: REVANCHE.conta, sim: REVANCHE.aceitar, nao: REVANCHE.recusar }
  }
}

export function CartaoDoCaso() {
  useTique('rapido')
  const { jogo } = app
  const c = jogo.caso
  const ref = useRef<HTMLElement>(null)
  const aberto = c !== null && c.aberto && !jogo.cena && !jogo.luta && !fazendaCoberta()
  // quem abriu pelo teclado chega no cartão, e não num botão: o espaço dele ainda está colhendo
  useEffect(() => { if (aberto && document.documentElement.dataset.entrada === 'tecla') ref.current?.focus({ preventScroll: true }) }, [aberto])
  if (!aberto || c.tipo === 'prosa') return null
  const { saldo, preco } = c
  const { quem, assunto, texto, conta, sim, nao } = proposta(c)
  const ler = (parado: boolean) => (ev: PointerEvent): void => { if (ev.pointerType === 'mouse') c.parado = parado }
  return (
    <section class="caso" ref={ref} tabIndex={-1} aria-label={fala(quem)} onPointerEnter={ler(true)} onPointerLeave={ler(false)}>
      <span class="desfecho-tempo" style={{ transform: `scaleX(${Math.max(0, c.resta / c.total)})` }} />
      <p class="caso-quem">{fala(quem)}</p>
      <h2>{fala(assunto)}</h2>
      <p role="status">{fala(saldo ? saldo.texto : texto)}</p>
      {saldo ? <Conta {...saldo} /> : (
        <>
          {conta && <p class="caso-conta">{conta}</p>}
          {c.tipo === 'vendedor' && c.suando && <p class="so-leitor">{JUCA.suando}</p>}
          <div class="caso-escolha">
            <Botao desligado={jogo.e.berinjelas < preco} aoClicar={() => jogo.responder(true)}>
              <span>{sim}</span>
              {preco > 0 && <span class="caso-preco"><Sprite nome="i_berinjela" escala={1} /> {curto(preco)}</span>}
              {c.tipo === 'revanche' && <span class="caso-preco">+{PREMIO_REVANCHE} <Sprite nome="i_gema" escala={1} /></span>}
            </Botao>
            <Botao tipo="claro" aoClicar={() => jogo.responder(false)}>{nao}</Botao>
          </div>
        </>
      )}
      <button type="button" class="fechar" aria-label="Fechar" onClick={() => jogo.fecharCaso()}><Sprite nome="i_xis" escala={2} /></button>
    </section>
  )
}
