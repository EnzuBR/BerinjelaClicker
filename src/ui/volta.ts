// Esc e o botão voltar do celular fecham o que está por cima, uma camada de cada vez. Na história que tem "Pular", é o que eles fazem.
import { app, avisar, disfarcar, fazendaCoberta, irPara, largarBriga, mudar, ui } from './vivo'

/** Só estas esperam o botão delas: o fim custou a campanha inteira, e o banco abre o ciclo. */
const FICAM: ReadonlySet<string> = new Set(['final', 'banco'])

/** Fecha a camada de cima. Devolve false quando só sobrou a fazenda. */
export function voltarUm(): boolean {
  const { jogo } = app
  if (ui.planilha) disfarcar(false)
  else if (jogo.cena) {
    if (!FICAM.has(jogo.cena.tipo)) jogo.avancarCena()
  } else if (ui.pergunta) ui.pergunta()
  else if (jogo.resultado) jogo.fecharResultado()
  else if (jogo.caso?.aberto && !fazendaCoberta()) jogo.fecharCaso()
  else if (ui.pagina !== 'menu') irPara(ui.aba)
  else if (ui.aba !== 'horta') irPara('horta')
  else return false
  return true
}

function camadas(): number {
  const { fila, cena, luta, caso } = app.jogo
  // a conversa de antes da briga vale por duas: quem pula cai na briga, e dela também se volta
  const desafio = cena?.tipo === 'dialogo' && cena.depois
  return fila.length + [ui.planilha, desafio, ui.pergunta, luta, caso?.aberto, ui.pagina !== 'menu', ui.aba !== 'horta'].filter(Boolean).length
}

/**
 * Sem isto o voltar do celular sai do site de qualquer lugar. Cada camada aberta deixa uma marca no histórico,
 * e mais uma pra fazenda. O navegador só respeita marca posta depois de um toque: por isso elas são acertadas a cada um.
 */
export function vigiarVoltar(): void {
  if (!matchMedia('(pointer: coarse)').matches) return
  const camadaDe = (estado: unknown): number => Number((estado as { camada?: number } | null)?.camada) || 0
  let marcas = camadaDe(history.state)
  const deixar = (quer: number): void => {
    while (marcas < quer) history.pushState({ camada: ++marcas }, '')
    const sobra = marcas - quer
    if (sobra) {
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
