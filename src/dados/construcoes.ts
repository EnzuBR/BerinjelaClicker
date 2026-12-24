// As doze construções. As duas primeiras já vêm; cada chefe derrotado libera a seguinte.
// Custo e produção saíram do simulador (npm run simular). Mexeu aqui, rode de novo.
import type { Estado } from '../jogo/estado'
import { atoDaRegiao } from './regioes'
import { ehSegunda, NA_BANCA } from './segunda'

export interface Construcao {
  id: string
  nome: string
  plural: string
  sprite: string
  frase: string
  /**
   * O que a frase vira, depois de uma melhoria (o id dela) ou a partir de um ato (o número). Vale a última que já aconteceu.
   * É a história contada na beirada: quem só quer comprar não perde nada. Na segunda, o que os atos dizem está em `NA_BANCA`.
   */
  viradas?: [string | 2 | 3, string][]
  custo: number
  producao: number
  /** nome e piada de cada nível: 5, 20, 45, 75 e 110 unidades */
  niveis: [string, string][]
}

export const NIVEIS_EM = [5, 20, 45, 75, 110] as const
export const CRESCIMENTO = 1.15

export const CONSTRUCOES: Construcao[] = [
  {
    id: 'mudinha', nome: 'Mudinha', plural: 'Mudinhas', sprite: 'c_mudinha',
    frase: 'Um pezinho de {l} num copo de requeijão.',
    viradas: [
      ['mudinha_1', 'Um pezinho de {l} num copo sem requeijão.'],
      ['mudinha_3', 'Um pezinho de {l} num vaso. Subiu na vida.'],
      [2, 'Um pezinho de {l} com crachá e horário.'],
      [3, 'Um pezinho de {l}. Parou de fazer perguntas.'],
    ],
    custo: 15, producao: 0.2,
    niveis: [
      ['Copo lavado', 'Agora sem o requeijão.'],
      ['Conversa com planta', 'Ela prefere fofoca.'],
      ['Vaso de verdade', 'Ganhou no amigo secreto.'],
      ['Varanda gourmet', 'Bate sol das 14h às 14h15.'],
      ['Mudinha premiada', 'Saiu no jornal do bairro. A avó recortou.'],
    ],
  },
  {
    id: 'fazendeiro', nome: 'Fazendeiro', plural: 'Fazendeiros', sprite: 'c_fazendeiro',
    frase: 'Acorda às 4h. Ninguém pediu.',
    viradas: [[2, 'Acorda às 4h. Agora tem sirene.'], [3, 'Acorda às 4h. Já não lembra de ter dormido.']],
    custo: 100, producao: 1,
    niveis: [
      ['Chapéu de palha', '+10 de carisma, +100% de {l}.'],
      ['Café sem açúcar', 'Fica pronto às 3h50.'],
      ['Previsão do joelho', 'Dói quando vai chover. Nunca errou.'],
      ['Enxada ergonômica', 'Homologada pela coluna.'],
      ['Fazendeiro do mês', 'É sempre o mesmo. Só ele quer.'],
    ],
  },
  {
    id: 'barraca', nome: 'Barraca de Feira', plural: 'Barracas de Feira', sprite: 'c_barraca',
    frase: 'Moça bonita não paga, mas também não leva.',
    viradas: [[2, 'Moça bonita agora paga. Em três vias.'], [3, 'A fila é obrigatória. A compra também.']],
    custo: 7300, producao: 24,
    niveis: [
      ['Grito de feirante', 'Ouvido em três bairros e um sonho.'],
      ['Prova aí, freguesa', 'Ninguém prova {l} sem tempero duas vezes.'],
      ['Balança honesta', 'Estranharam no começo.'],
      ['Pastel e caldo de cana', 'O verdadeiro motivo de ir à feira.'],
      ['Barraca de esquina', 'Ponto nobre. Aluguel de shopping.'],
    ],
  },
  {
    id: 'kombi', nome: 'Kombi da Colheita', plural: 'Kombis da Colheita', sprite: 'c_kombi',
    frase: 'Freio é opinião.',
    viradas: [[2, 'Freio é opinião. Guarde a sua.'], [3, 'O freio foi abolido. A opinião também.']],
    custo: 1.4e5, producao: 320,
    niveis: [
      ['Motor que pega', 'Na segunda tentativa. Na descida.'],
      ['Alto-falante no teto', 'Olha {a} {l}, dona Maria!'],
      ['Cinto de barbante', 'Aprovado por quem amarrou.'],
      ['Rodízio de motorista', 'Cada um pisa num pedal.'],
      ['Kombi voadora', 'Foi só uma lombada. Mas foi lindo.'],
    ],
  },
  {
    id: 'boteco', nome: 'Boteco {Roxo}', plural: 'Botecos {Roxos}', sprite: 'c_boteco',
    frase: 'Fiado só amanhã.',
    viradas: [[2, 'Fiado só pra quem bate palma.'], [3, 'Só serve água. O brinde é obrigatório.']],
    custo: 1.3e6, producao: 2100,
    niveis: [
      ['Torresmo vegano', 'É {l}. Tudo é {l}.'],
      ['Mesa amarela', 'Bamba de fábrica.'],
      ['Happy hour o dia todo', 'Aí vira só "hour".'],
      ['Caipirinha de {l}', 'Ninguém pediu. Todo mundo repetiu.'],
      ['Karaokê', 'Dano psicológico em área.'],
    ],
  },
  {
    id: 'estufa', nome: 'Estufa Gourmet', plural: 'Estufas Gourmet', sprite: 'c_estufa',
    frase: 'Aqui {a} {l} cresce ouvindo jazz.',
    viradas: [[2, 'Aqui {a} {l} cresce ouvindo discurso.'], [3, 'Aqui {a} {l} cresce ouvindo o hino. De pé.']],
    custo: 1.3e7, producao: 18000,
    niveis: [
      ['Adubo artesanal', 'É o mesmo. A embalagem é preta.'],
      ['Jazz ao vivo', 'O saxofonista recebe em {l}.'],
      ['Luz intimista', 'As mudinhas não enxergam nada.'],
      ['Selo de origem', 'Origem: ali atrás.'],
      ['Harmonização', 'Notas de terra, com final de terra.'],
    ],
  },
  {
    id: 'robo', nome: 'Planta Robotizada', plural: 'Plantas Robotizadas', sprite: 'c_robo',
    frase: 'Metade planta, metade máquina, 100% sem férias.',
    viradas: [[3, 'Metade planta, metade máquina. A metade planta não fala mais.']],
    custo: 3.3e8, producao: 3.7e5,
    niveis: [
      ['Óleo vegetal', 'Ela acha de mau gosto.'],
      ['Atualização de folha', 'Reinicie a planta para concluir.'],
      ['Modo turbo', 'Faz barulho de liquidificador.'],
      ['Consciência própria', 'Pediu aumento. Voltamos a versão.'],
      ['Sindicato das máquinas', 'Reconhecido pelo Ministério. O nosso.'],
    ],
  },
  {
    id: 'tv', nome: 'TV {L}', plural: 'TVs {L}', sprite: 'c_tv',
    frase: 'Passa {l} 24 horas. De madrugada, reprise.',
    viradas: [[3, 'Passa {l} 24 horas. O botão de desligar era opcional.']],
    custo: 6.4e9, producao: 6.1e6,
    niveis: [
      ['Novela das nove', 'A vilã é um garfo.'],
      ['Merchan discreto', 'Compre {l}. Compre {l}.'],
      ['Repórter no local', 'O local é sempre a horta.'],
      ['Ibope de 100%', 'Os outros canais saíram do ar. Que pena.'],
      ['Horário eleitoral eterno', 'Só tem {uma candidata|um candidato}.'],
    ],
  },
  {
    id: 'predio', nome: 'Latifúndio Vertical', plural: 'Latifúndios Verticais', sprite: 'c_predio',
    frase: '80 andares de {l} e um porteiro, o Wanderley.',
    viradas: [[3, '80 andares de {l}. O Wanderley não desce desde a posse.']],
    custo: 2.8e11, producao: 2.3e8,
    niveis: [
      ['Elevador de serviço', '{As} {ls} vão no social.'],
      ['Assembleia geral', 'Durou nove horas. A pauta era a garagem.'],
      ['Cobertura com piscina', '{L} não nada. É status.'],
      ['Puxadinho no andar 81', 'A prefeitura agora é nossa.'],
      ['Promoção do Wanderley', 'Agora são dois Wanderleys. Ninguém pergunta como.'],
    ],
  },
  {
    id: 'ministerio', nome: 'Ministério {da} {L}', plural: 'Ministérios {da} {L}', sprite: 'c_ministerio',
    frase: 'Cuida de tudo que é {roxo}. E agora tudo é {roxo}.',
    custo: 9.7e12, producao: 6.8e9,
    niveis: [
      ['Carimbo duplo', 'Um pra aprovar, outro pra aprovar.'],
      ['Feriado da Colheita', 'Folga obrigatória. Trabalhando.'],
      ['Formulário B-3R1', 'Preencha pra pedir o formulário.'],
      ['Secretaria do Sorriso', 'Sorria. É lei.'],
      ['Arquivo secreto', 'Não tem nada aqui. Circulando.'],
    ],
  },
  {
    id: 'satelite', nome: 'Satélite {Roxo}', plural: 'Satélites {Roxos}', sprite: 'c_satelite',
    frase: 'Fotossíntese em órbita. Também vê você.',
    custo: 4.4e14, producao: 2.8e11,
    niveis: [
      ['Antena de bombril', 'Pega até pensamento.'],
      ['Zoom de 400x', 'Dá pra ler o seu extrato.'],
      ['Sol particular', 'O outro ficou pra quem não colabora.'],
      ['Previsão do tempo', 'Amanhã: {roxo}.'],
      ['Constelação própria', 'As estrelas antigas foram realocadas.'],
    ],
  },
  {
    id: 'planeta', nome: 'Planeta {L}', plural: 'Planetas {L}', sprite: 'c_planeta',
    frase: 'E, por fim, se fez {a} {l}.',
    custo: 1.8e16, producao: 1.1e13,
    niveis: [
      ['Gravidade local', 'Só puxa pra baixo quem discorda.'],
      ['Anel de casca', 'Descascado à mão. Muitas mãos.'],
      ['Duas luas', 'Uma sorri. A outra também.'],
      ['Fuso horário único', 'É sempre hora da colheita.'],
      ['Órbita própria', 'O Sol que se adapte.'],
    ],
  },
]

export const QTD_CONSTRUCOES = CONSTRUCOES.length

/** O que a banca diz de uma construção, no ponto da história em que a pessoa está. */
export function fraseDa(c: Construcao, { ciclo, regioes, melhorias }: Pick<Estado, 'ciclo' | 'regioes' | 'melhorias'>): string {
  const segunda = ehSegunda(ciclo)
  const ato = atoDaRegiao(regioes)
  let frase = c.frase
  for (const [quando, texto] of c.viradas ?? []) if (typeof quando === 'number' ? !segunda && ato >= quando : melhorias.includes(quando)) frase = texto
  if (segunda) for (const a of [2, 3] as const) if (ato >= a) frase = NA_BANCA[c.id][a] ?? frase
  return frase
}

/** Quantas regiões precisam ter caído pra construção `i` aparecer na loja. */
export const regiaoPraLiberar = (i: number): number => Math.max(0, i - 1)
