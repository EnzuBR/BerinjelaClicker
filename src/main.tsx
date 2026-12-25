// um arquivo só por fonte: com o latin-ext junto, o Safari dá a fonte por carregada antes de baixar os números
import '@fontsource/jersey-10/latin-400.css'
import '@fontsource/tiny5/latin-400.css'
import '@fontsource/jacquard-12/latin-400.css'
import './estilos/base.css'
import './estilos/palco.css'
import './estilos/banca.css'
import './estilos/cenas.css'
import './estilos/letra.css'
import './estilos/planilha.css'
import { render } from 'preact'
import { carregarArte, pintarMundo } from './cena/atlas'
import { DOURADA } from './cena/palco'
import { FISCAL, JUCA, PRAGAS } from './dados/acontecimentos'
import { CONQUISTA } from './dados/conquistas'
import { lerDesafio } from './dados/desafio'
import { revolucao, nomeDoChefe, nomeDoInimigo, nomeNaProsa } from './dados/historia'
import { legumeDoCiclo } from './dados/legumes'
import { PORTAS } from './dados/missoes'
import { sortearGrafia } from './dados/nomes'
import { SKIN } from './dados/skins'
import { novoEstado, viu } from './jogo/estado'
import type { Caso } from './jogo/casos'
import { AUSENCIA, Jogo } from './jogo/motor'
import { curto, de } from './jogo/numeros'
import { carregar, CHAVE, entrada, salvar } from './jogo/salvar'
import { Som } from './som/som'
import { musicaDaVez, sonorizar } from './som/sonoplastia'
import { App } from './ui/App'
import { esquece } from './ui/pecas'
import { app, atualizar, avisar, bater, cumprir, fala, fazendaCoberta, mudar, naHorta, soltarAvisos, ui } from './ui/vivo'
import { vigiarVoltar } from './ui/volta'

function nomeDeQuemVeio(c: Caso, ciclo: number): string {
  switch (c.tipo) {
    case 'vendedor': return JUCA.nome
    case 'fiscal': return fala(FISCAL.nome[c.ato])
    case 'revanche': return nomeDoChefe(c.regiao, ciclo)
    case 'prosa': return nomeNaProsa(revolucao(ciclo).prosas[c.regiao].quem, ciclo)
  }
}

/** Traduz o que o jogo anuncia em aviso na tela. O que dá pra mostrar no lugar onde aconteceu não vira aviso. */
function anunciar(jogo: Jogo): void {
  const achou = (skin: string): void => {
    const s = SKIN.get(skin)!
    avisar({ tipo: 'sistema', titulo: fala(s.nome), texto: `Skin nova em Achados. ${s.achou}`, icone: 'i_camiseta' })
  }
  jogo.ouvir((ev) => {
    switch (ev.tipo) {
      case 'missao': cumprir({ nome: ev.nome, texto: ev.quantas > 1 ? 'Você fez antes de alguém pedir.' : fala(ev.texto), premio: ev.premio, quantas: ev.quantas }); break
      case 'conquista': {
        // quem está começando já tem no que prestar atenção: o troféu espera na estante, com o número na aba
        const c = CONQUISTA.get(ev.id)
        if (c && PORTAS.trofeus.aberta(jogo.e)) avisar({ tipo: 'conquista', titulo: fala(c.nome), detalhe: `${fala(c.descricao)}.`, texto: '+1% de produção', icone: 'i_trofeu' })
        break
      }
      case 'recado':
        if (ev.letreiro) ui.notas.push(`${ev.quem}: ${fala(ev.texto)}`)
        else avisar({ tipo: 'recado', titulo: ev.quem, texto: fala(ev.texto), oficial: ev.novoNarrador })
        break
      case 'douradaPegou': {
        const [titulo, efeito] = DOURADA[ev.efeito]
        ui.dito = `${titulo}: ${ev.efeito === 'achado' ? `mais ${curto(ev.valor)}` : efeito}.`
        break
      }
      case 'douradaFoi': if (ev.guardou) ui.dito = fala('As abelhas guardaram {a} {l} {dourada}. Aperte X pra pegar.'); break
      case 'visita': ui.dito = `${nomeDoInimigo(ev.regiao, ev.etapa, jogo.e.ciclo)} está te chamando pra briga.`; break
      case 'caso': ui.dito = `${nomeDeQuemVeio(ev.caso, jogo.e.ciclo)} apareceu na horta. Aperte X pra atender.`; break
      case 'praga': ui.dito = `${PRAGAS[ev.ato].fala} Aperte X pra espantar.`; break
      case 'pragaFim': {
        const { limpo, levaram } = PRAGAS[ev.ato]
        ui.dito = ev.fugiram ? `${levaram[0]} ${ev.fugiram}. ${levaram[1]}` : `${limpo} Mais ${curto(ev.valor)}.`
        break
      }
      case 'largou': avisar({ tipo: 'sistema', titulo: nomeDoInimigo(ev.regiao, ev.etapa, jogo.e.ciclo), texto: 'Você saiu no meio da briga, e ela recomeça do zero.', icone: 'i_espada' }); break
      case 'regiaoCaiu':
        // já tem o que perder: o navegador fica sabendo que não é pra jogar fora quando o aparelho encher. O Firefox perguntaria pra pessoa, então a ele não se pede
        if (!CSS.supports('-moz-appearance', 'none')) navigator.storage?.persist?.().catch(() => false)
        if (esquece() && [2, 8].includes(jogo.e.regioes) && !viu(jogo.e, 'copia')) avisar({ tipo: 'sistema', titulo: 'Este navegador esquece', texto: 'Uma semana fora e a horta some. Guarde uma cópia em Mais, Opções.', icone: 'i_alerta' })
        break
      case 'raposa': if (ev.ganhou) achou('raposa'); break
      case 'achou': achou(ev.skin); break
      case 'panetone':
        if (ev.ganhou) achou('noel')
        else if (ev.valor) ui.dito = `Fatia de panetone: mais ${curto(ev.valor)}.`
        break
      case 'anoNovo': ui.dito = `Feliz ${ev.ano}!`; break
      // comprar no meio da briga ajuda, e quando ela acaba é pra banca que se volta. Quem escolheu o chefe na grade da revanche volta pra ela
      case 'lutaComecou': mudar({ daGrade: ui.aba === 'batalha' && jogo.luta!.jeito === 'bravo', fugindo: false, aba: 'horta', pagina: 'menu' }); break
      case 'lutaFechou':
        if (ui.daGrade && naHorta()) {
          mudar({ aba: 'batalha' })
          requestAnimationFrame(() => document.querySelector('.revanches')?.scrollIntoView())
        }
        mudar({ daGrade: false, fugindo: false })
        break
      case 'luta': case 'colheu': case 'cutucou': case 'pingo': case 'bicho': case 'semSaldo': case 'maozinha': case 'presente': return
      case 'replantou':
        pintarMundo(ev.ciclo)
        batizar(jogo)
        mudar({ aba: 'horta', pagina: 'menu' })
        break
    }
    atualizar()
  })
}

/** Escolhe como o nome do jogo se escreve desta vez. */
function batizar(jogo: Jogo): void {
  const legume = legumeDoCiclo(jogo.e.ciclo)
  ui.grafia = sortearGrafia(legume.id, ui.grafia, Math.random, jogo.e.grafias)
  if (legume.id === 'berinjela' && !jogo.e.grafias.includes(ui.grafia)) jogo.e.grafias.push(ui.grafia)
}

/** Duas abas abertas salvariam uma por cima da outra: a mais nova fica, a antiga para. */
function vigiarAbas(): void {
  const eu = String(Math.random())
  const chave = `${CHAVE}:aba`
  try {
    localStorage.setItem(chave, eu)
  } catch {
    return
  }
  window.addEventListener('storage', (ev) => {
    if (ev.key === chave && ev.newValue && ev.newValue !== eu) mudar({ outraAba: true })
  })
}

async function iniciar(): Promise<void> {
  const raiz = document.getElementById('app')!
  await carregarArte()
  const jogo = new Jogo(carregar() ?? novoEstado(Date.now()))
  const som = new Som()
  app.jogo = jogo
  app.som = som
  app.palco = null
  ui.desafio = lerDesafio(location.search)
  if (ui.desafio) jogo.desafiar(ui.desafio)
  app.salvar = () => {
    if (ui.outraAba) return false
    const ok = salvar(jogo.e, Date.now())
    if (!ok && !ui.semSalvar) mudar({ semSalvar: true })
    return ok
  }
  pintarMundo(jogo.e.ciclo)
  batizar(jogo)
  som.volumes(jogo.e.opcoes.musica, jogo.e.opcoes.efeitos)
  sonorizar(jogo, som)
  anunciar(jogo)
  // quem joga no teclado já encontra o botão da capa marcado
  const { dataset } = document.documentElement
  dataset.entrada = entrada() ?? 'ponteiro'
  raiz.replaceChildren() // o Preact 11 monta ao lado do que já existe: sem isto o aviso de carregando fica escondido embaixo
  render(<App />, raiz)
  vigiarAbas()
  vigiarVoltar()

  // o navegador só deixa tocar som depois do primeiro gesto, e com o dedo o gesto é soltar
  for (const ev of ['pointerdown', 'pointerup', 'keydown']) {
    window.addEventListener(ev, () => {
      som.ligar()
      const nova = ev === 'keydown' ? 'tecla' : 'ponteiro'
      if (dataset.entrada !== nova) dataset.entrada = entrada(nova)!
    }, { capture: true })
  }

  let antes = performance.now()
  let rapido = 0
  let lento = 0
  let salvou = 0
  const passar = (agora: number, visivel: boolean): void => {
    const dt = (agora - antes) / 1000
    antes = agora
    jogo.olhando = !fazendaCoberta() && !ui.planilha
    if (ui.outraAba) return
    if (dt > 90) {
      // na capa ninguém voltou ainda: o "Continuar" faz a conta desde a última saída
      if (jogo.noTitulo) return
      // o aparelho dormiu com o jogo aberto: conta como ausência, não como jogo
      jogo.e.salvoEm = Date.now() - dt * 1000
      jogo.voltar()
      jogo.retomarLuta()
    } else jogo.tick(dt, visivel)
    salvou += dt
    if (salvou >= 10 && !jogo.noTitulo) {
      salvou = 0
      app.salvar()
    }
  }
  const quadro = (agora: number): void => {
    requestAnimationFrame(quadro)
    const dt = Math.min(0.1, Math.max(0, (agora - antes) / 1000))
    passar(agora, !ui.planilha)
    app.palco?.quadro(dt)
    rapido += dt
    lento += dt
    if (rapido >= 0.08) { rapido = 0; bater('rapido') }
    if (lento >= 0.25) {
      lento = 0
      soltarAvisos(agora)
      bater('lento')
      som.musica(musicaDaVez(jogo))
      if (!ui.planilha) document.title = jogo.noTitulo ? `${ui.grafia} Clicker` : `${curto(jogo.e.berinjelas)} | ${ui.grafia} Clicker`
    }
  }
  requestAnimationFrame(quadro)
  window.setInterval(() => { if (document.hidden) passar(performance.now(), false) }, 1000)
  const guardar = (): void => {
    if (jogo.noTitulo) return
    jogo.encerrarChefe()
    app.salvar()
  }
  let escondeu = { quando: Infinity, colhidas: 0 }
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
      guardar()
      escondeu = { quando: Date.now(), colhidas: jogo.e.colhidasSempre }
      return
    }
    const { quando, colhidas } = escondeu
    jogo.retomarLuta()
    // um quadro depois: se o aparelho dormiu, quem conta é o bilhete da raposa
    requestAnimationFrame(() => {
      const mais = jogo.e.colhidasSempre - colhidas
      if (Date.now() - quando < AUSENCIA * 1000 || mais < 1 || jogo.noTitulo || jogo.cena || jogo.luta || ui.outraAba) return
      avisar({ tipo: 'sistema', titulo: 'A horta não parou', texto: `Enquanto você fingia trabalhar, entraram mais ${curto(mais)} ${de(mais)}${fala('{ls}')}.`, icone: 'i_berinjela' })
    })
  })
  window.addEventListener('pagehide', guardar)
  jogo.ouvir((ev) => { if (ev.tipo === 'regiaoCaiu' || ev.tipo === 'replantou' || (ev.tipo === 'comprou' && ev.oque !== 'construcao')) guardar() })
  if (import.meta.env.DEV) Object.assign(window, { jogo, app, ui })
}

iniciar().catch((erro: unknown) => {
  console.error(erro)
  document.getElementById('app')!.innerHTML = '<p class="falhou">A horta não carregou. Confira a internet e recarregue a página.</p>'
})
