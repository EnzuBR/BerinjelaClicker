// O pintor da horta: cara nova pra Kombi, pra banca e pro celeiro. Paga em gema, fica de um ciclo pro outro e não rende nada.
// Quando a loja das skins esvazia, é aqui que a gema continua servindo.
import type { Estado } from '../jogo/estado'
import { quantas, type Construcao } from './construcoes'

export type Obra = 'kombi' | 'banca' | 'celeiro'
/** O que está em uso em cada obra. Sem nada, é a de sempre. */
export type Tinta = Record<Obra, string | null>

export interface Reforma {
  id: string
  obra: Obra
  nome: string
  /** em gemas */
  preco: number
  frase: string
  /** o que o letreiro comenta enquanto ela está em uso */
  noticia: string
}

/** Na ordem da loja, com o nome e a frase do que já estava lá. */
export const OBRAS: { id: Obra; nome: string; original: string; frase: string }[] = [
  { id: 'kombi', nome: 'Kombi', original: 'De Fábrica', frase: 'Único dono. Sete motores.' },
  { id: 'banca', nome: 'Toldo da banca', original: 'O da Casa', frase: 'Muda quando o regime muda.' },
  { id: 'celeiro', nome: 'Celeiro', original: 'De Sempre', frase: 'Madeira, prego e uma placa que ninguém viu mudar.' },
]

export const REFORMAS: Reforma[] = [
  { id: 'ovo', obra: 'kombi', nome: 'Carro do Ovo', preco: 2000, frase: 'Sete da manhã de domingo, na sua janela.', noticia: 'Carro do ovo passa três vezes na mesma rua. Rua compra pra ele ir embora.' },
  { id: 'escolar', obra: 'kombi', nome: 'Perua Escolar', preco: 3500, frase: 'A mudinha vai muda e volta perguntando.', noticia: 'Perua escolar chega com doze mudinhas. Saiu com dez.' },
  { id: 'hippie', obra: 'kombi', nome: 'Paz e Amor', preco: 5000, frase: 'Zero a cem em outra vida.', noticia: 'Kombi Paz e Amor é ultrapassada por um carrinho de feira e agradece a companhia.' },
  { id: 'rebaixada', obra: 'kombi', nome: 'Rebaixada', preco: 8000, frase: 'Não passa em lombada. Passa vergonha.', noticia: 'Kombi rebaixada atola numa faixa de pedestre.' },

  { id: 'xadrez', obra: 'banca', nome: 'Xadrez de Cantina', preco: 2500, frase: 'A Nonna quer saber quem autorizou.', noticia: 'Dois aposentados jogam damas no toldo da banca. Pedem que ninguém mexa.' },
  { id: 'chita', obra: 'banca', nome: 'Chita', preco: 4000, frase: 'A flor é grande porque o pano é barato.', noticia: 'Abelha passa a tarde no toldo de chita e registra queixa no Procon.' },
  { id: 'circo', obra: 'banca', nome: 'Lona de Circo', preco: 6000, frase: 'Já tinha palhaço. Só faltava a lona.', noticia: 'Palhaço pede emprego embaixo da lona. Vaga já tinha dono.' },
  { id: 'gourmet', obra: 'banca', nome: 'Gourmet', preco: 10000, frase: 'A mesma banana, agora com sobrenome.', noticia: 'Banca gourmet serve alface numa pedra. Cliente come a pedra por educação.' },

  { id: 'puxadinho', obra: 'celeiro', nome: 'Puxadinho', preco: 3000, frase: 'Só falta o reboco. Falta desde 1998.', noticia: 'Puxadinho do celeiro ganha terceiro andar. O segundo sai mês que vem.' },
  { id: 'vo', obra: 'celeiro', nome: 'Casa de Vó', preco: 4500, frase: 'O sofá tem capa. A capa tem capa.', noticia: 'Fiscal entra no celeiro e sai com um pote de doce e duas horas de atraso.' },
  { id: 'barracao', obra: 'celeiro', nome: 'Barracão de Samba', preco: 7000, frase: 'O carro fica pronto na quarta-feira.', noticia: 'Carro alegórico não passa na porta do barracão. Fica pro ano que vem, de novo.' },
  { id: 'loft', obra: 'celeiro', nome: 'Loft', preco: 12000, frase: 'Cimento queimado e nenhum lugar pra sentar.', noticia: 'Loft da horta tem banheiro sem parede. "É o conceito", diz o corretor.' },
]
export const REFORMA: ReadonlyMap<string, Reforma> = new Map(REFORMAS.map((r) => [r.id, r]))

/** O que ela diz quando o pintor acaba. */
export const TINTA_FRESCA = 'Tinta fresca. Ninguém encosta.'
/** E o que o jogo grita quando não sobra mais nada pra pintar. */
export const SEM_PAREDE = 'O pintor já pode se aposentar.'

/** O pintor chega com a primeira Kombi, e quem já terminou uma vez não espera por ela. */
export const reformasAbertas = (e: Pick<Estado, 'ciclo' | 'construcoes'>): boolean => e.ciclo > 1 || quantas(e, 'kombi') > 0

/** A mais barata que as gemas pagam agora. */
export const reformaPraLevar = ({ gemas, reformas }: Pick<Estado, 'gemas' | 'reformas'>): Reforma | undefined =>
  REFORMAS.filter((r) => r.preco <= gemas && !reformas.includes(r.id)).sort((a, b) => a.preco - b.preco)[0]

const DA_OBRA: Record<string, Obra> = { c_kombi: 'kombi', c_barraca: 'banca', celeiro_1: 'celeiro', celeiro_2: 'celeiro', celeiro_3: 'celeiro' }
/** O nome do desenho com a tinta em uso. O que não se reforma continua como está. */
export function comTinta(desenho: string, tinta: Partial<Tinta>): string {
  const cor = desenho in DA_OBRA && tinta[DA_OBRA[desenho]]
  return cor ? `${desenho}_${cor}` : desenho
}
/** O desenho de uma construção agora: com a tinta em uso e, se for Mudinha que ganhou vaso, fora do copo. */
export const desenhoDa = ({ id, sprite }: Construcao, { tinta, melhorias }: Pick<Estado, 'tinta' | 'melhorias'>): string =>
  (id === 'mudinha' && melhorias.includes('mudinha_3') ? 'c_mudinha_vaso' : comTinta(sprite, tinta))
/** O pano em cima da banca: o da casa troca com o ato, os outros ficam. */
export const toldo = (ato: number, { banca }: Partial<Tinta>): string => `toldo_${banca ?? ato}`
