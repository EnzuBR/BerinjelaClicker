// Melhorias: tudo que se compra uma vez só.
import { CONSTRUCOES, CRESCIMENTO, indiceDa, NIVEIS } from './construcoes'
import { bonito } from '../jogo/numeros'

export type Efeito =
  /** `horta`: por quanto o nível alto multiplica o resto também */
  | { tipo: 'construcao'; qual: number; vezes: number; horta: number }
  | { tipo: 'clique'; vezes: number }
  | { tipo: 'cliquePct'; soma: number }
  | { tipo: 'tudo'; vezes: number }
  | { tipo: 'sinergia'; ganha: number; por: number; soma: number }
  | { tipo: 'ataque'; vezes: number }
  | { tipo: 'tempoLuta'; soma: number }
  | { tipo: 'critico'; soma: number }
  | { tipo: 'cascaGrossa' }
  | { tipo: 'douradaFrequencia'; vezes: number }
  | { tipo: 'douradaDuracao'; vezes: number }
  /** toma conta da horta com o jogo fechado, por estas horas ou `ate` isto acontecer, que dá no mesmo */
  | { tipo: 'vigia'; horas: number; ate: string }
  // as da segunda horta
  /** cada Composteira, e cada Espantalho, vale por tantos */
  | { tipo: 'adubo'; vezes: number }
  | { tipo: 'presentes'; vezes: number }
  /** quanto dura a mais o que sai da Colmeia */
  | { tipo: 'propolis'; vezes: number }
  /** as abelhas não param quando o jogo fecha */
  | { tipo: 'abelhas' }
  | { tipo: 'luva' }
  /** quanto cada tampinha de revanche soma na produção */
  | { tipo: 'ima'; soma: number }

export interface Melhoria {
  id: string
  nome: string
  /** o que faz, em português claro */
  faz: string
  piada: string
  icone: string
  custo: number
  efeito: Efeito
  /** condições pra aparecer na loja */
  exige: { construcao?: [number, number]; regioes?: number; cliques?: number; melhoria?: string; ciclo?: number }
}

const NOME_NIVEL = ['I', 'II', 'III', 'IV', 'V']

const aumenta = (vezes: number): string => `Toda a produção aumenta ${Math.round((vezes - 1) * 100)}%`
/** O nível custa por oito unidades das que a pessoa está comprando. */
export const precoDoNivel = (custo: number, unidades: number): number => bonito(custo * 8 * CRESCIMENTO ** unidades)

const deConstrucao: Melhoria[] = CONSTRUCOES.flatMap((c, i) =>
  c.niveis.map(([nome, piada], n): Melhoria => {
    const { unidades, vezes, horta = 1 } = NIVEIS[n]
    return {
      id: `${c.id}_${n + 1}`,
      nome,
      faz: vezes === 1 ? aumenta(horta) : `${c.plural} rendem ${vezes === 2 ? 'o dobro' : `${vezes}x mais`}${horta > 1 ? `, e a horta inteira, +${Math.round((horta - 1) * 100)}%` : ''}`,
      piada,
      icone: c.sprite,
      custo: precoDoNivel(c.custo, unidades),
      efeito: { tipo: 'construcao', qual: i, vezes, horta },
      exige: { construcao: [i, unidades] },
    }
  }),
)

const clique = (id: string, nome: string, piada: string, custo: number, efeito: Efeito, exige: Melhoria['exige']): Melhoria => ({
  id, nome, piada, custo, efeito, exige,
  faz: efeito.tipo === 'cliquePct' ? `Cada clique também rende ${Math.round(efeito.soma * 1000) / 10}% da produção`.replace('.', ',') : 'Cliques rendem o dobro',
  icone: efeito.tipo === 'cliquePct' ? 'i_superclique' : 'i_clique',
})

const dobro: Efeito = { tipo: 'clique', vezes: 2 }
const pct = (soma: number): Efeito => ({ tipo: 'cliquePct', soma })

const deClique: Melhoria[] = [
  clique('click_1', 'Click', 'O original, de 2023.', 50, dobro, {}),
  clique('click_2', 'Click de Novo', 'Igual ao outro, com mais convicção.', 400, dobro, { melhoria: 'click_1', cliques: 100 }),
  clique('super_1', 'Super Click', 'O dedo sentiu o chamado.', 5400, pct(0.02), { regioes: 1 }),
  clique('click_3', 'Dedo Calejado', 'Aposentou o hidratante.', 8000, dobro, { melhoria: 'click_2', cliques: 400 }),
  clique('super_2', 'Super Click Turbo', 'Vem com adesivo de chama.', 1e5, pct(0.02), { regioes: 2, melhoria: 'super_1' }),
  clique('click_4', 'Click com Dois Dedos', 'Tecnicamente permitido.', 1.1e6, pct(0.02), { melhoria: 'click_3', regioes: 3 }),
  clique('super_3', 'Mouse Gamer', 'Tem luzinha. Clica igual.', 1.1e7, pct(0.02), { regioes: 4, melhoria: 'super_2' }),
  clique('super_4', 'Super Click Mega Blaster', 'O nome custou mais que o clique.', 2.8e8, pct(0.02), { regioes: 5, melhoria: 'super_3' }),
  clique('super_5', 'Tendinite Estratégica', 'O corpo avisa. A gente ignora.', 6.8e9, pct(0.02), { regioes: 6, melhoria: 'super_4' }),
  clique('super_6', 'Click Constitucional', 'Direito de todos, dever do indicador.', 7.5e13, pct(0.02), { regioes: 8, melhoria: 'super_5' }),
  clique('super_7', 'Click Global', 'Um dedo, sete fusos.', 2.3e16, pct(0.02), { regioes: 9, melhoria: 'super_6' }),
  clique('super_8', 'Click Existencial', 'Você clica ou é clicado?', 4e21, pct(0.03), { regioes: 11, melhoria: 'super_7' }),
]

const pesticida = (n: number, piada: string, custo: number, regioes: number): Melhoria => ({
  id: `pesticida_${n}`,
  nome: n === 1 ? 'Pesticidas' : `Pesticidas ${NOME_NIVEL[n - 1]}`,
  faz: aumenta(1.15),
  piada, custo, icone: 'i_pesticida',
  efeito: { tipo: 'tudo', vezes: 1.15 },
  exige: { regioes, ...(n > 1 ? { melhoria: `pesticida_${n - 1}` } : {}) },
})

/** De barriga vazia a raposa vigia meia hora. O que ela leva pro turno faz ele render mais. */
const turno = (n: number, nome: string, piada: string, icone: string, horas: number, ate: string, custo: number, regioes: number): Melhoria => ({
  id: `turno_${n}`, nome, piada, icone, custo,
  faz: `A raposa passa a vigiar por ${horas}h`,
  efeito: { tipo: 'vigia', horas, ate },
  exige: { regioes, melhoria: n > 1 ? `turno_${n - 1}` : 'raposa' },
})

const daRaposa: Melhoria[] = [
  { id: 'raposa', nome: 'Raposa de guarda', faz: 'Com o jogo fechado, vigia por 30min', piada: 'De cada quatro {ls}, três ficam com ela e {uma} com você.', icone: 'raposa_dorme', custo: 1000, efeito: { tipo: 'vigia', horas: 0.5, ate: 'dar fome' }, exige: { construcao: [1, 1] } },
  turno(1, 'Marmita', 'Arroz, feijão e ovo. Ela chorou no ovo.', 'i_marmita', 1, 'a marmita acabar', 7300, 1),
  turno(2, 'Garrafa Térmica', 'O café é de ontem. Ela também.', 'i_garrafa', 2, 'o café esfriar', 1.6e6, 3),
  turno(3, 'Lanterna', 'Ela ilumina o próprio rosto por baixo e se assusta.', 'i_lanterna', 4, 'a lanterna apagar', 3.7e8, 5),
  turno(4, 'Radinho de Pilha', 'Passa a noite discordando do comentarista.', 'i_radinho', 8, 'o jogo do rádio acabar', 1.2e14, 8),
]

/** Com o gene Fotossíntese Noturna ela faz outro turno e outra partilha. */
export const RAPOSA_DA_LUA = { faz: 'Com o jogo fechado, vigia por 8h', piada: 'De cada quatro {ls}, {duas|dois} ficam com ela. A lua é testemunha.' }

const gerais: Melhoria[] = [
  pesticida(1, 'Agora funciona de verdade.', 9700, 1),
  pesticida(2, 'Os bichos escreveram uma carta.', 1.8e7, 4),
  pesticida(3, 'A carta tinha pontos válidos.', 1.1e10, 6),
  pesticida(4, 'Paramos de ler as cartas.', 1.2e14, 8),

  { id: 'olho_clinico', nome: 'Olho Clínico', faz: '{Ls} {douradas} aparecem 30% mais', piada: 'Viu amarelo, clicou.', icone: 'dourada', custo: 1.5e5, efeito: { tipo: 'douradaFrequencia', vezes: 1.3 }, exige: { regioes: 2 } },
  { id: 'adubo_de_ouro', nome: 'Adubo de Ouro', faz: 'Efeitos dourados duram 50% mais', piada: 'É glitter. Mas não conta pra ninguém.', icone: 'dourada', custo: 3.7e8, efeito: { tipo: 'douradaDuracao', vezes: 1.5 }, exige: { regioes: 5 } },
  { id: 'sorte_de_feirante', nome: 'Sorte de Feirante', faz: '{Ls} {douradas} aparecem 30% mais', piada: 'Achou uma nota de dez no bolso do avental.', icone: 'dourada', custo: 6.2e11, efeito: { tipo: 'douradaFrequencia', vezes: 1.3 }, exige: { regioes: 7 } },

  { id: 'golpe_baixo', nome: 'Golpe Baixo', faz: '6% de chance de clique crítico, que vale por 7', piada: 'Mirou no joelho. Acertou na história.', icone: 'i_espada', custo: 83000, efeito: { tipo: 'critico', soma: 0.06 }, exige: { regioes: 2 } },
  { id: 'grito_de_guerra', nome: 'Grito de Guerra', faz: 'A horta ataca 25% mais forte', piada: 'É só "AAAAA". Funciona.', icone: 'i_espada', custo: 1.4e6, efeito: { tipo: 'ataque', vezes: 1.25 }, exige: { regioes: 3 } },
  { id: 'casca_grossa', nome: 'Casca Grossa', faz: 'Tontura e horta parada duram metade', piada: 'Já ouviu coisa pior no recreio.', icone: 'i_coracao', custo: 1.4e7, efeito: { tipo: 'cascaGrossa' }, exige: { regioes: 4 } },
  { id: 'acrescimos', nome: 'Acréscimos', faz: 'Mais 5 segundos em toda batalha', piada: 'O juiz é nosso primo.', icone: 'i_ampulheta', custo: 7.5e9, efeito: { tipo: 'tempoLuta', soma: 5 }, exige: { regioes: 6 } },
  { id: 'golpe_mais_baixo', nome: 'Golpe Mais Baixo', faz: 'Mais 6% de chance de crítico', piada: 'Fomos advertidos. Aplaudimos a advertência.', icone: 'i_espada', custo: 4.7e11, efeito: { tipo: 'critico', soma: 0.06 }, exige: { regioes: 7, melhoria: 'golpe_baixo' } },
  { id: 'fogos', nome: 'Fogos de Ano Novo', faz: 'A horta ataca 25% mais forte', piada: 'Os cachorros do bairro votaram contra.', icone: 'i_espada', custo: 2.3e16, efeito: { tipo: 'ataque', vezes: 1.25 }, exige: { regioes: 9 } },
  { id: 'decreto_final', nome: 'Decreto Final', faz: 'Toda a produção dobra', piada: 'Artigo único: tudo.', icone: 'c_ministerio', custo: 1.3e22, efeito: { tipo: 'tudo', vezes: 2 }, exige: { regioes: 11 } },
]

const sinergia = (id: string, nome: string, piada: string, ganha: number, por: number, soma: number, regioes: number, custo: number): Melhoria => ({
  id, nome, piada, custo,
  faz: `${CONSTRUCOES[ganha].plural} rendem +${String(Math.round(soma * 1000) / 10).replace('.', ',')}% por ${CONSTRUCOES[por].nome}`,
  icone: CONSTRUCOES[por].sprite,
  efeito: { tipo: 'sinergia', ganha, por, soma },
  exige: { regioes, construcao: [ganha, 1] },
})

// As construções velhas empurram as novas: sempre tem motivo pra comprar mais uma mudinha.
const deSinergia: Melhoria[] = [
  sinergia('sin_kombi', 'Kombi na feira', 'Para em cima da calçada e chama de logística.', 3, 2, 0.02, 3, 2.7e6),
  sinergia('sin_remoto', 'Fazendeiro remoto', 'Acorda às 4h pra reunião.', 6, 1, 0.015, 6, 1.8e10),
  sinergia('sin_tv', 'Boteco com TV', 'Tá passando o jogo. O {da} {l}.', 7, 4, 0.02, 7, 1.2e12),
  sinergia('sin_andar', 'Estufa no andar 12', 'Cheiro de adubo no elevador social.', 8, 5, 0.02, 8, 2e14),
  sinergia('sin_nota', 'Nota Fiscal {Roxa}', 'A barraca agora tem CNPJ e saudade.', 9, 2, 0.015, 9, 5.4e16),
  sinergia('sin_espaco', 'Mudinha espacial', 'Cresce pra qualquer lado.', 10, 0, 0.015, 10, 1.9e19),
]

/** As da segunda horta. Quase todas pedem uma construção que só existe nela. */
const daVolta = (id: string, nome: string, faz: string, piada: string, custo: number, efeito: Efeito, dona: string, quantas: number): Melhoria => ({
  id, nome, faz, piada, custo, efeito, icone: `c_${dona}`, exige: { construcao: [indiceDa(dona), quantas] },
})
const adubo: Efeito = { tipo: 'adubo', vezes: 2 }
const presentes: Efeito = { tipo: 'presentes', vezes: 2 }
const deVolta: Melhoria[] = [
  daVolta('minhoca', 'Minhoca registrada', 'Composteiras rendem o dobro', 'Carteira assinada. Ela não tem bolso.', 3e4, adubo, 'composteira', 5),
  daVolta('borra', 'Borra de café', 'Composteiras rendem o dobro', 'É o café do Fazendeiro. Ele ainda estava tomando.', 4e7, adubo, 'composteira', 15),
  daVolta('chorume', 'Chorume gourmet', 'Composteiras rendem o dobro', 'Notas de casca, com final de arrependimento.', 1.5e11, adubo, 'composteira', 30),
  daVolta('cracha', 'Crachá de gerente', 'Espantalhos trabalham o dobro', 'Trabalhar é modo de dizer.', 1.5e9, presentes, 'espantalho', 2),
  daVolta('cadeira', 'Cadeira giratória', 'Espantalhos trabalham o dobro', 'Ele não senta. Mas gira.', 6e13, presentes, 'espantalho', 5),
  daVolta('abelhas', 'Turno da noite', 'Com o jogo fechado, a Colmeia guarda {uma} {dourada} por hora', 'A rainha assinou por todas.', 8e11, { tipo: 'abelhas' }, 'colmeia', 1),
  daVolta('propolis', 'Própolis', 'O que sai da Colmeia dura 50% mais', 'Arde. É assim que você sabe que funciona.', 1.5e17, { tipo: 'propolis', vezes: 1.5 }, 'colmeia', 3),
  daVolta('luva', 'Luva de Boxe', 'Mãozinhas também acertam crítico', 'O carinho mudou de categoria.', 1.5e19, { tipo: 'luva' }, 'maozinha', 2),
  { id: 'ima', nome: 'Ímã de geladeira', faz: 'Cada tampinha de revanche rende +3% de produção', piada: 'Segura as tampinhas, a conta de luz e a casa.', icone: 'i_tampinha', custo: 1.5e9, efeito: { tipo: 'ima', soma: 0.03 }, exige: { ciclo: 2, regioes: 4 } },
]

export const MELHORIAS: Melhoria[] = [...deClique, ...daRaposa, ...gerais, ...deSinergia, ...deVolta, ...deConstrucao]
export const MELHORIA: ReadonlyMap<string, Melhoria> = new Map(MELHORIAS.map((m) => [m.id, m]))

/** Com quantas de cada construção chega um cartaz dela. O que aparece logo na primeira não é degrau de nada. */
const DEGRAUS: number[][] = CONSTRUCOES.map((_, i) => MELHORIAS.flatMap(({ exige: { construcao } }) => (construcao?.[0] === i && construcao[1] > 1 ? [construcao[1]] : [])).sort((a, b) => a - b))
/** Quanto do caminho até o próximo cartaz quem tem `n` da construção `i` já andou, de 0 a 1, e com quantas ele chega. Nada se já vieram todos. */
export function subida(i: number, n: number): { quanto: number; ate: number } | null {
  const ate = DEGRAUS[i].find((d) => d > n)
  const de = DEGRAUS[i].findLast((d) => d <= n) ?? 0
  return ate === undefined ? null : { quanto: (n - de) / (ate - de), ate }
}
