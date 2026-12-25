// A capa da Folha numa imagem de 1080x1350, pra mandar no grupo: a manchete que a pessoa acabou de render e o tempo pra alguém bater.
import { ENDERECO, enderecoCom } from '../dados/desafio'
import { revolucao, legendaDaFoto } from '../dados/historia'
import { falar } from '../dados/legumes'
import { atoDaRegiao } from '../dados/regioes'
import type { Estado } from '../jogo/estado'
import { marca, novaTela, type Tela } from './atlas'
import { fotoDoJornal } from './foto'
import { caber, escrever, quebrar } from './imagem'

const W = 1080
const H = 1350
/** margem do papel */
const M = 60
const COLUNA = W - 2 * M
/** a foto, em pixels dela, e quanto cada um mede na imagem. O que sobra na linha é do classificado */
const FOTO = 120
const P = 5
const VAO = 24
/** altura da tarja do pé, onde mora o desafio */
const TARJA = 180

export function montarCapa(regiao: number, tempo: number | null, e: Estado): Tela {
  const ato = atoDaRegiao(regiao)
  const { capas, jornal } = revolucao(e.ciclo)
  const { manchete, linha, classificado } = capas[regiao]
  const { nome, lema, moderna } = jornal[ato]
  const fala = (s: string): string => falar(s, e.ciclo)
  const papel = moderna ? '#ffffff' : ato === 3 ? '#dccdf0' : '#f0e8d6'
  const tinta = ato === 3 ? '#1d1033' : '#231c28'
  const [escura, forte] = marca()
  const cor = ato === 3 ? escura : ato === 1 ? tinta : moderna ? forte : '#a01528'
  const [t, g] = novaTela(W, H)
  const caixa = (c: string, x: number, y: number, w: number, h: number): void => {
    g.fillStyle = c
    g.fillRect(x, y, w, h)
  }
  caixa(papel, 0, 0, W, H)

  if (moderna) {
    caixa(cor, 0, 0, W, 250)
    escrever(g, fala(nome), M, 148, caber(g, fala(nome), COLUNA, [150, 140, 130, 120, 110, 100]), '#ffffff', 'left')
  } else {
    g.font = '132px "Jacquard 12"'
    g.textAlign = 'center'
    g.fillStyle = ato === 3 ? cor : tinta
    g.fillText(fala(nome), W / 2, 152)
    caixa(tinta, M, 232, COLUNA, 6)
    caixa(tinta, M, 244, COLUNA, 6)
  }
  const noTopo = moderna ? '#ffffff' : tinta
  escrever(g, fala(lema), M, 212, 40, noTopo, 'left')
  escrever(g, `Edição ${regiao + 1}`, W - M, 212, 40, noTopo, 'right')

  // a manchete no maior tamanho que não come a altura da foto
  let y = 258
  const corpo = [200, 190, 180, 170, 160, 150, 140, 130, 120, 110].find((c) => quebrar(g, fala(manchete), c, COLUNA).length * c <= 320) ?? 100
  for (const l of quebrar(g, fala(manchete), corpo, COLUNA)) escrever(g, l, M, (y += corpo * 0.8), corpo, cor, 'left')
  y += corpo * 0.2
  for (const l of quebrar(g, fala(linha), 50, COLUNA)) escrever(g, l, M, (y += 46), 50, '#5a4d50', 'left')
  y = Math.round(y + 24)

  // a foto fica com a altura que sobrou
  const legenda = tempo === null ? '' : legendaDaFoto(regiao, e.ciclo, tempo)
  const fundo = H - TARJA - (legenda ? 72 : 30)
  const foto = fotoDoJornal(regiao, { skin: e.capas[regiao].skin, ciclo: e.ciclo }, FOTO, Math.floor((fundo - y) / P))
  const alta = foto.height * P
  g.drawImage(foto, M, y, FOTO * P, alta)

  // do lado, o classificado, na maior letra que couber
  const x = M + FOTO * P + VAO
  const larga = W - M - x
  caixa(tinta, x, y, larga, alta)
  caixa(papel, x + 6, y + 6, larga - 12, alta - 12)
  escrever(g, moderna ? 'Patrocinado' : 'Classificados', x + 24, y + 50, 40, '#5a4d50', 'left')
  const anuncio = fala(classificado)
  const cabe = (c: number): boolean => {
    const linhas = quebrar(g, anuncio, c, larga - 48)
    return linhas.length <= 5 && linhas.length * c <= alta - 90 && linhas.every((l) => g.measureText(l).width <= larga - 48)
  }
  const letra = [70, 64, 60, 56, 52, 48, 44].find(cabe) ?? 40
  const linhas = quebrar(g, anuncio, letra, larga - 48)
  const cima = y + 60 + (alta - 90 - linhas.length * letra) / 2
  linhas.forEach((l, i) => escrever(g, l, x + 24, cima + (i + 0.8) * letra, letra, tinta, 'left'))
  if (legenda) escrever(g, legenda, M, H - TARJA - 28, 40, tinta, 'left')

  caixa('#231c35', 0, H - TARJA, W, TARJA)
  const grito = tempo === null ? 'E você, já derrubou quem?' : `Quem faz em menos de ${tempo}s?`
  escrever(g, grito, W / 2, H - 92, caber(g, grito, COLUNA, [100, 90, 80, 70]), '#ffe14d')
  const onde = (tempo === null ? ENDERECO : enderecoCom({ regiao, segundos: tempo })).replace('https://', '')
  escrever(g, onde, W / 2, H - 34, caber(g, onde, COLUNA, [50, 40]), '#fff6dc')
  return t
}
