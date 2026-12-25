// Esc e o botão voltar do celular fecham o que está por cima, uma camada de cada vez.
import { app, avisar, disfarcar, fazendaCoberta, irPara, largarBriga, mudar, ui } from './vivo'

/** As janelas que dá pra fechar. A história passa com toque, e quem não quer ver tem o "Pular". */
const FECHAM: ReadonlySet<string> = new Set(['placa', 'jornal', 'ausencia', 'semVigia', 'conquista', 'replantio'])

/** Fecha a camada de cima. Devolve false quando só sobrou a fazenda. */
export function voltarUm(): boolean {
  const { jogo } = app
  if (ui.planilha) disfarcar(false)
  else if (jogo.cena) {
    if (FECHAM.has(jogo.cena.tipo)) jogo.avancarCena()
  } else if (jogo.resultado) jogo.fecharResultado()
  else if (jogo.caso?.aberto && !fazendaCoberta()) jogo.fecharCaso()
  else if (ui.pagina !== 'menu') irPara(ui.aba)
  else if (ui.aba !== 'horta') irPara('horta')
  else return false
  return true
}

const camadas = (): number => [ui.planilha, app.jogo.cena, app.jogo.luta, app.jogo.caso?.aberto, ui.pagina !== 'menu', ui.aba !== 'horta'].filter(Boolean).length

/**
 * Sem isto o voltar do celular sai do site de qualquer lugar. Cada camada aberta deixa uma marca no histórico,
 * e mais uma pra fazenda. O navegador só respeita marca posta depois de um toque: por isso elas são acertadas a cada um.
 */
export function vigiarVoltar(): void {
  if (!matchMedia('(pointer: coarse)').matches) return
  const camadaDe = (estado: unknown): number => Number((estado as { camada?: number } | null)?.camada) || 0
  let marcas = camadaDe(history.state)
  const deixar = (quer: number): void => {
    const sobra = marcas - quer
    if (sobra < 0) history.pushState({ camada: ++marcas }, '')
    else if (sobra > 0) {
      marcas = quer
      history.go(-sobra)
    }
  }
  const acertar = (): number => window.setTimeout(() => deixar(ui.outraAba ? 0 : app.jogo.noTitulo ? Number(ui.trazendo) : camadas() + 1))
  // bater na fazenda e na briga não vira clique no iPhone
  for (const ev of ['pointerup', 'click']) window.addEventListener(ev, acertar)
  window.addEventListener('popstate', (ev) => {
    const foi = camadaDe(ev.state)
    const voltou = foi < marcas
    marcas = foi
    const { jogo } = app
    if (!voltou) return
    if (jogo.noTitulo) return mudar({ trazendo: false })
    if (voltarUm()) return
    if (jogo.luta) return largarBriga()
    deixar(0)
    app.salvar()
    avisar({ tipo: 'sistema', titulo: 'Já vai?', texto: 'Volte de novo pra sair. Tá tudo salvo.', icone: 'i_voltar' })
  })
}
