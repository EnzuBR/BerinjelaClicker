// As doze construções. A 1ª e a 2ª já vêm; cada chefe derrotado libera a seguinte.
// Custo e produção saíram do simulador (npm run simular). Mexeu aqui, rode de novo.

export interface Construcao {
  id: string
  nome: string
  plural: string
  sprite: string
  frase: string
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
    custo: 7100, producao: 24,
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
    custo: 1.2e5, producao: 260,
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
    custo: 1.7e6, producao: 2800,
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
    custo: 2e7, producao: 26000,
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
    custo: 3.5e8, producao: 3.9e5,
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
    custo: 7e9, producao: 6.6e6,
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
    custo: 2.6e11, producao: 2.1e8,
    niveis: [
      ['Elevador de serviço', '{As} {ls} vão no social.'],
      ['Reunião de condomínio', 'Durou nove horas. A pauta era a garagem.'],
      ['Cobertura com piscina', '{L} não nada. É status.'],
      ['Puxadinho no 81º', 'A prefeitura agora é nossa.'],
      ['Promoção do Wanderley', 'Agora são dois Wanderleys. Ninguém pergunta como.'],
    ],
  },
  {
    id: 'ministerio', nome: 'Ministério {da} {L}', plural: 'Ministérios {da} {L}', sprite: 'c_ministerio',
    frase: 'Cuida de tudo que é {roxo}. E agora tudo é {roxo}.',
    custo: 8.5e12, producao: 5.9e9,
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
    custo: 3.7e14, producao: 2.3e11,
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
    custo: 1.5e16, producao: 9.2e12,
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

/** Quantas regiões precisam ter caído pra construção `i` aparecer na loja. */
export const regiaoPraLiberar = (i: number): number => Math.max(0, i - 1)
