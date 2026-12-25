// As doze construções de sempre e as quatro que só existem na segunda horta. As duas primeiras já vêm; cada chefe derrotado libera a seguinte.
// Custo e produção das doze saíram do simulador (npm run simular). Mexeu aqui, rode de novo.
import type { Forca } from '../jogo/economia'
import type { Estado } from '../jogo/estado'
import { curto } from '../jogo/numeros'
import { atoDaRegiao } from './regioes'
import { ehSegunda, NA_BANCA } from './segunda'

/** Só existe depois do primeiro replantio. Não colhe nada: mexe no que as outras fazem. */
export interface DaVolta {
  /** quantas regiões precisam ter caído no ciclo pra ela chegar */
  desde: number
  /** por quanto o preço multiplica a cada uma. O das outras é `CRESCIMENTO` */
  cresce: number
  maximo?: number
  /** o que `n` delas fazem, com as melhorias que a pessoa tem */
  faz: (n: number, f: Forca) => string
}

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
  /** nome e piada de cada um dos `NIVEIS` */
  niveis: [string, string][]
  volta?: DaVolta
}

/** Por quanto o preço multiplica a cada unidade. */
export const CRESCIMENTO = 1.15
/**
 * Quantas unidades cada nível pede, por quanto ele multiplica a construção, e por quanto a horta inteira.
 * O preço da unidade nunca para de subir, então o nível cresce junto. Só que dez vezes um pingo ainda é um pingo: do quarto em diante ele também empurra as outras, e insistir numa velha volta a valer a pena.
 */
export const NIVEIS: readonly { unidades: number; vezes: number; horta?: number }[] = [
  { unidades: 5, vezes: 2 }, { unidades: 20, vezes: 2 }, { unidades: 45, vezes: 4 }, { unidades: 75, vezes: 8, horta: 1.02 }, { unidades: 100, vezes: 10, horta: 1.03 }, { unidades: 125, vezes: 10, horta: 1.04 },
  { unidades: 150, vezes: 1, horta: 1.05 },
]

const DE_SEMPRE: Construcao[] = [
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
      ['Broto influencer', 'Fez publi de terra. Com cupom.'],
      ['Continua mudinha', 'Tem oito metros. A avó não aceita outro nome.'],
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
      ['Galo aposentado', 'Agora quem canta é ele. Às 3h40.'],
      ['Férias na praia', 'Capinou a areia inteira.'],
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
      ['Xepa premium', 'É a mesma xepa, só que às oito da manhã.'],
      ['Feira 24 horas', 'De madrugada o grito é cochichado.'],
    ],
  },
  {
    id: 'kombi', nome: 'Kombi da Colheita', plural: 'Kombis da Colheita', sprite: 'c_kombi',
    frase: 'Freio é opinião.',
    viradas: [[2, 'Freio é opinião. Guarde a sua.'], [3, 'O freio foi abolido. A opinião também.']],
    custo: 1.5e5, producao: 330,
    niveis: [
      ['Motor que pega', 'Na segunda tentativa. Na descida.'],
      ['Alto-falante no teto', 'Olha {a} {l}, dona Maria!'],
      ['Cinto de barbante', 'Aprovado por quem amarrou.'],
      ['Rodízio de motorista', 'Cada um pisa num pedal.'],
      ['Kombi voadora', 'Foi só uma lombada. Mas foi lindo.'],
      ['Revisão em dia', 'O dia era uma terça de 1998.'],
      ['Freio de verdade', 'Veio na caixa. Ninguém quis instalar.'],
    ],
  },
  {
    id: 'boteco', nome: 'Boteco {Roxo}', plural: 'Botecos {Roxos}', sprite: 'c_boteco',
    frase: 'Fiado só amanhã.',
    viradas: [[2, 'Fiado só pra quem bate palma.'], [3, 'Só serve água. O brinde é obrigatório.']],
    custo: 2.1e6, producao: 3500,
    niveis: [
      ['Torresmo vegano', 'É {l}. Tudo é {l}.'],
      ['Mesa amarela', 'Bamba de fábrica.'],
      ['Happy hour o dia todo', 'Aí vira só "hour".'],
      ['Caipirinha de {l}', 'Ninguém pediu. Todo mundo repetiu.'],
      ['Karaokê', 'Dano psicológico em área.'],
      ['Sinuca torta', 'Toda bola cai na mesma caçapa. É tradição.'],
      ['Filial no Japão', 'Lá já é amanhã. O fiado quebrou a casa.'],
    ],
  },
  {
    id: 'estufa', nome: 'Estufa Gourmet', plural: 'Estufas Gourmet', sprite: 'c_estufa',
    frase: 'Aqui {a} {l} cresce ouvindo jazz.',
    viradas: [[2, 'Aqui {a} {l} cresce ouvindo discurso.'], [3, 'Aqui {a} {l} cresce ouvindo o hino. De pé.']],
    custo: 2.3e7, producao: 30000,
    niveis: [
      ['Adubo artesanal', 'É o mesmo. A embalagem é preta.'],
      ['Jazz ao vivo', 'O saxofonista recebe em {l}.'],
      ['Luz intimista', 'As mudinhas não enxergam nada.'],
      ['Selo de origem', 'Origem: ali atrás.'],
      ['Harmonização', 'Notas de terra, com final de terra.'],
      ['Menu degustação', 'Quinze etapas. Todas são {l}.'],
      ['Lista de espera', 'Até a semente precisa de reserva.'],
    ],
  },
  {
    id: 'robo', nome: 'Planta Robotizada', plural: 'Plantas Robotizadas', sprite: 'c_robo',
    frase: 'Metade planta, metade máquina, 100% sem férias.',
    viradas: [[3, 'Metade planta, metade máquina. A metade planta não fala mais.']],
    custo: 5.2e8, producao: 5.8e5,
    niveis: [
      ['Óleo vegetal', 'Ela acha de mau gosto.'],
      ['Atualização de folha', 'Reinicie a planta para concluir.'],
      ['Modo turbo', 'Faz barulho de liquidificador.'],
      ['Consciência própria', 'Pediu aumento. Voltamos a versão.'],
      ['Sindicato das máquinas', 'Reconhecido pelo Ministério. O nosso.'],
      ['Modo avião', 'Ela tentou voar. Foi até o muro.'],
      ['Não sou um robô', 'Marcou a caixinha e passou de primeira.'],
    ],
  },
  {
    id: 'tv', nome: 'TV {L}', plural: 'TVs {L}', sprite: 'c_tv',
    frase: 'Passa {l} 24 horas. De madrugada, reprise.',
    viradas: [[3, 'Passa {l} 24 horas. O botão de desligar era opcional.']],
    custo: 1.3e10, producao: 1.2e7,
    niveis: [
      ['Novela das nove', 'A vilã é um garfo.'],
      ['Merchan discreto', 'Compre {l}. Compre {l}.'],
      ['Repórter no local', 'O local é sempre a horta.'],
      ['Ibope de 100%', 'Os outros canais saíram do ar. Que pena.'],
      ['Horário eleitoral eterno', 'Só tem {uma candidata|um candidato}.'],
      ['Reality da horta', 'Ninguém é eliminado. Ninguém pode sair.'],
      ['Controle remoto novo', 'Só tem o botão de aumentar.'],
    ],
  },
  {
    id: 'predio', nome: 'Latifúndio Vertical', plural: 'Latifúndios Verticais', sprite: 'c_predio',
    frase: '80 andares de {l} e um porteiro, o Wanderley.',
    viradas: [[3, '80 andares de {l}. O Wanderley não desce desde a posse.']],
    custo: 8.1e11, producao: 6.6e8,
    niveis: [
      ['Elevador de serviço', '{As} {ls} vão no social.'],
      ['Assembleia geral', 'Durou nove horas. A pauta era a garagem.'],
      ['Cobertura com piscina', '{L} não nada. É status.'],
      ['Puxadinho no andar 81', 'A prefeitura agora é nossa.'],
      ['Promoção do Wanderley', 'Agora são dois Wanderleys. Ninguém pergunta como.'],
      ['Vaga de trator', 'Ficava entre duas colunas. Agora é entre uma.'],
      ['Subsolo 12', 'O botão existe. O elevador nega.'],
    ],
  },
  {
    id: 'ministerio', nome: 'Ministério {da} {L}', plural: 'Ministérios {da} {L}', sprite: 'c_ministerio',
    frase: 'Cuida de tudo que é {roxo}. E agora tudo é {roxo}.',
    custo: 1.3e14, producao: 9.3e10,
    niveis: [
      ['Carimbo duplo', 'Um pra aprovar, outro pra aprovar.'],
      ['Feriado da Colheita', 'Folga obrigatória. Trabalhando.'],
      ['Formulário B-3R1', 'Preencha pra pedir o formulário.'],
      ['Secretaria do Sorriso', 'Sorria. É lei.'],
      ['Arquivo secreto', 'Não tem nada aqui. Circulando.'],
      ['Fila da fila', 'Senha 4.012 pra pegar a senha.'],
      ['Ministério do Ministério', 'Fiscaliza este aqui. E vice-versa.'],
    ],
  },
  {
    id: 'satelite', nome: 'Satélite {Roxo}', plural: 'Satélites {Roxos}', sprite: 'c_satelite',
    frase: 'Fotossíntese em órbita. Também vê você.',
    custo: 3.4e16, producao: 2.1e13,
    niveis: [
      ['Antena de bombril', 'Pega até pensamento.'],
      ['Zoom de 400x', 'Dá pra ler o seu extrato.'],
      ['Sol particular', 'O outro ficou pra quem não colabora.'],
      ['Previsão do tempo', 'Amanhã: {roxo}.'],
      ['Constelação própria', 'As estrelas antigas foram realocadas.'],
      ['Zona azul em órbita', 'A Lua levou multa.'],
      ['Sinal de vida', 'Tem alguém lá fora. Já mandamos o boleto.'],
    ],
  },
  {
    id: 'planeta', nome: 'Planeta {L}', plural: 'Planetas {L}', sprite: 'c_planeta',
    frase: 'E, por fim, se fez {a} {l}.',
    custo: 1.1e19, producao: 6.9e15,
    niveis: [
      ['Gravidade local', 'Só puxa pra baixo quem discorda.'],
      ['Anel de casca', 'Descascado à mão. Muitas mãos.'],
      ['Duas luas', 'Uma sorri. A outra também.'],
      ['Fuso horário único', 'É sempre hora da colheita.'],
      ['Órbita própria', 'O Sol que se adapte.'],
      ['Mapa novo', 'Ficou fácil de pintar. É uma cor só.'],
      ['Big Bang 2', 'O primeiro não tinha patrocínio.'],
    ],
  },
]

const plural = (n: number, um: string, varios: string): string => `${curto(n)} ${n === 1 ? um : varios}`

const DA_VOLTA: Construcao[] = [
  {
    id: 'composteira', nome: 'Composteira', plural: 'Composteiras', sprite: 'c_composteira',
    frase: 'Come a horta velha e devolve a nova.',
    viradas: [[2, 'Aceita casca, borra de café e opinião contrária.'], [3, 'Tudo vira adubo. Todos também.']],
    custo: 500, producao: 0, niveis: [],
    volta: { desde: 0, cresce: 1.8, faz: (n, f) => `A horta inteira rende +${curto(n * f.adubo * 100)}%` },
  },
  {
    id: 'espantalho', nome: 'Espantalho', plural: 'Espantalhos', sprite: 'c_espantalho',
    frase: 'Veste a roupa do governo passado. Serviu certinho.',
    viradas: [[2, 'Fica de braços abertos. Chamam de liderança.'], [3, 'Não pisca. Foi escolhido por isso.']],
    custo: 8e5, producao: 0, niveis: [],
    volta: { desde: 2, cresce: 35, maximo: 10, faz: (n, f) => `${plural(n * f.presentes, 'construção', 'construções')} de graça por minuto` },
  },
  {
    id: 'colmeia', nome: 'Colmeia', plural: 'Colmeias', sprite: 'c_colmeia',
    frase: 'Guarda {dourada}, mel e mágoa.',
    viradas: [[3, 'Agora só tem {uma rainha|um rei}. Não é a abelha.']],
    custo: 3e10, producao: 0, niveis: [],
    volta: { desde: 5, cresce: 220, maximo: 5, faz: (n) => `Guarda ${n === 1 ? '{uma} {dourada} que você perder' : `até ${n} {douradas} que você perder`}` },
  },
  {
    id: 'maozinha', nome: 'Mãozinha', plural: 'Mãozinhas', sprite: 'c_maozinha',
    frase: 'Clica por você. Você virou plateia.',
    custo: 4e15, producao: 0, niveis: [],
    volta: { desde: 8, cresce: 60, maximo: 5, faz: (n) => `${plural(n, 'clique', 'cliques')} por segundo na horta` },
  },
]

/** O que ela diz quando o Espantalho dá a primeira. */
export const PRIMEIRO_PRESENTE = 'Ele me deu um presente. Não perguntei de onde.'

export const CONSTRUCOES: Construcao[] = [...DE_SEMPRE, ...DA_VOLTA]
export const QTD_CONSTRUCOES = CONSTRUCOES.length
export const QTD_DE_SEMPRE = DE_SEMPRE.length

const INDICE: ReadonlyMap<string, number> = new Map(CONSTRUCOES.map((c, i) => [c.id, i]))
export const indiceDa = (id: string): number => INDICE.get(id)!
export const quantas = (e: Pick<Estado, 'construcoes'>, id: string): number => e.construcoes[indiceDa(id)]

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
export const regiaoPraLiberar = (i: number): number => CONSTRUCOES[i].volta?.desde ?? Math.max(0, i - 1)
/** As que aparecem na banca na hora em que a conta de regiões tomadas chega a `regioes`. */
export const chegamCom = (regioes: number, ciclo: number): Construcao[] => CONSTRUCOES.filter((c, i) => regiaoPraLiberar(i) === regioes && (ciclo > 1 || !c.volta))
