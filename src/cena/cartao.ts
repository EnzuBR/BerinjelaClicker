// O cartão da revolução: uma imagem de 1080x1350 pra mandar no grupo e provocar os outros.
import { falar } from '../dados/legumes'
import { patente } from '../dados/nomes'
import { comTinta } from '../dados/reformas'
import { atoDaRegiao, NOME_ATO, REGIOES } from '../dados/regioes'
import { producaoBase, temRaposa } from '../jogo/economia'
import type { Estado } from '../jogo/estado'
import { curto, de, duracao } from '../jogo/numeros'
import { cenario, noChao, novaTela, type Tela } from './atlas'
import { filtrar, heroi, MEIO, PE, skinAtual } from './heroi'
import { caber, escrever } from './imagem'
import { fundoDaHorta } from './janela'

/** tamanho em pixels do jogo, e quanto cada um mede na imagem */
const W = 108
const H = 135
const P = 10
/** linha da cena que vai no topo do cartão */
const TOPO = 76
/** onde começa o cartaz com os números */
const CARTAZ = 82
const TINTA = '#231c35'
const VERMELHO = '#c81e3a'

/** A fazenda do ato, com a protagonista do jeito que ela está vestida. Skin que pinta o mundo pinta aqui também. */
function cenaDoCartao(e: Estado, ato: number): Tela {
  const [t, g] = novaTela(W, H)
  const fundo = cenario(fundoDaHorta(e))
  const x = 160 - W / 2
  g.drawImage(fundo, x, TOPO, W, 180 - TOPO, 0, 0, W, 180 - TOPO)
  for (let y = 180 - TOPO; y < H; y += 15) g.drawImage(fundo, x, 165, W, 15, 0, y, W, 15)
  g.translate(W / 2, -TOPO)
  noChao(g, comTinta(`celeiro_${ato}`, e.tinta), 35, 122)
  for (const [i, px] of [[0, -46], [1, -32], [2, 26], [0, 45]]) noChao(g, `pe_${i}`, px, 138)
  const chao = TOPO + CARTAZ - 1
  if (temRaposa(e)) noChao(g, 'raposa_dorme', 38, chao)
  g.drawImage(heroi({ skin: e.skin, ciclo: e.ciclo }), -MEIO, chao - PE)
  const { filtro } = skinAtual(e.skin)
  if (filtro) {
    const im = g.getImageData(0, 0, W, H)
    filtrar(im.data, filtro)
    g.putImageData(im, 0, 0)
  }
  return t
}

export function montarCartao(e: Estado): Tela {
  const ato = atoDaRegiao(e.regioes)
  const [t, g] = novaTela(W * P, H * P)
  g.drawImage(cenaDoCartao(e, ato), 0, 0, W * P, H * P)
  const caixa = (cor: string, x: number, y: number, w: number, h: number): void => {
    g.fillStyle = cor
    g.fillRect(x * P, y * P, w * P, h * P)
  }

  // do jeito certo: quem recebe no grupo não sabe que o jogo troca de grafia, e acha que é erro
  const nome = falar('{L} Clicker', e.ciclo)
  escrever(g, nome, (W * P) / 2, 170, caber(g, nome, 960, [200, 150, 100]), '#ffffff', 'center', P)

  // cartaz de promoção, com os números de quem joga
  const alto = H - 9 - CARTAZ
  caixa(TINTA, 3, CARTAZ - 1, W - 6, alto + 2)
  caixa(TINTA, 2, CARTAZ, W - 4, alto)
  caixa('#ffe14d', 3, CARTAZ, W - 6, alto)
  caixa(VERMELHO, 3, CARTAZ, W - 6, 10)
  const titulo = falar(patente(e.regioes, e.ciclo), e.ciclo)
  escrever(g, titulo, (W * P) / 2, (CARTAZ + 8) * P, caber(g, titulo, 960, [100, 80, 60]), '#ffffff')

  const tomou = e.regioes >= REGIOES.length ? 'tudo tomado' : `${e.regioes} de ${REGIOES.length} regiões`
  const linhas: [string, string][] = [
    [NOME_ATO[ato], tomou],
    ['Produção', `${curto(producaoBase(e))}/s`],
    e.ciclo > 1 ? [`Ciclo ${e.ciclo}`, `${curto(e.contadores.cliques)} ${de(e.contadores.cliques)}cliques`] : ['Cliques', curto(e.contadores.cliques)],
  ]
  linhas.forEach(([a, b], i) => {
    const y = (CARTAZ + 19 + i * 8) * P
    escrever(g, a, 6 * P, y, 80, TINTA, 'left')
    escrever(g, b, (W - 6) * P, y, 80, VERMELHO, 'right')
  })
  escrever(g, `${duracao(e.contadores.tempo)} de revolução`, (W * P) / 2, (CARTAZ + 41) * P, 60, '#6b4a1e')
  caixa(TINTA, 0, H - 7, W, 7)
  escrever(g, 'enzubr.github.io/BerinjelaClicker', (W * P) / 2, (H - 2) * P, 50, '#ffe14d')
  return t
}
