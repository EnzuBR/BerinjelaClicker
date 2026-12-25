// As doze regiões da conquista, com quem defende cada uma.
// `hp` = três escaramuças + chefe, calibrado por `npm run simular`.

export type TipoTruque =
  | 'frigideira' | 'tomates' | 'conta' | 'espuma' | 'halter' | 'jurados' | 'aviao' | 'formularios' | 'camadas' | 'mangia' | 'votos' | 'ultima'

export type Rosto = 'neutra' | 'feliz' | 'brava' | 'assustada' | 'malvada' | 'contente' | 'vazia' | 'dormindo' | 'ferida' | 'pisca'
/** quem fala: a protagonista, o chefe (ou um jurado), ou o narrador */
export type Fala = { quem: 'beri' | 'chefe' | 'narrador' | 'voz'; texto: string; rosto?: Rosto; sprite?: string; nome?: string }

export interface Inimigo {
  id: string
  nome: string
  fala: string
}

export interface Regiao {
  id: string
  nome: string
  lugar: string
  ato: 1 | 2 | 3
  cenario: string
  inimigos: [Inimigo, Inimigo, Inimigo]
  chefe: {
    nome: string
    /** pra falar dele no meio de uma frase: "a Dona Neide". Sem artigo, vai só o nome */
    artigo?: 'a' | 'o'
    titulo: string
    truque: TipoTruque
    sprite: string
    /** o truque em palavras, só pro leitor de tela: pra quem enxerga, quem ensina é o desenho */
    dica: string
    /** e o que muda nele quando o chefe já conhece a pessoa */
    torcida?: string
    antes: Fala[]
    depois: Fala[]
    /** por que ele quer revanche, e o que diz quando entra nela. A da última cozinha não quer */
    volta?: { chamada?: string; motivo: string; entrada: string }
    /** o que diz quando ganha de você */
    vence: string
    /** o que diz quando perde metade da vida e aperta o passo */
    furia?: string
    /** ele manda alguém até a fazenda chamar pra briga (historia.ts, `visitante`). Sem recado, ninguém vem */
    recado?: string
  }
  tempo: number
  hp: [number, number, number, number]
}

const b = (texto: string, rosto: Rosto = 'feliz'): Fala => ({ quem: 'beri', texto, rosto })
const c = (texto: string, sprite?: string, nome?: string): Fala => ({ quem: 'chefe', texto, sprite, nome })
const n = (texto: string): Fala => ({ quem: 'narrador', texto })

export const REGIOES: Regiao[] = [
  {
    id: 'cozinha', nome: 'Cozinha da Dona Neide', lugar: 'Rua das Abobrinhas, 24', ato: 1, cenario: 'cozinha',
    inimigos: [
      { id: 'garfo', nome: 'Garfo', fala: 'Eu furo primeiro e pergunto depois.' },
      { id: 'ralador', nome: 'Ralador', fala: 'Chega mais perto. Mais.' },
      { id: 'panela', nome: 'Panela de Pressão', fala: 'TSSSSS! Isso foi uma ameaça.' },
    ],
    chefe: {
      nome: 'Dona Neide', artigo: 'a', titulo: '43 anos de fogão', truque: 'frigideira', sprite: 'neide_normal',
      dica: 'Quando ela se cobrir com a frigideira, pare. Quando abrir a guarda, desconte rápido: vale o dobro.',
      torcida: 'Às vezes ela só finge que vai se cobrir. Se o ferro não bater, continue.',
      volta: { motivo: 'A louça continua na pia. Quem perder, lava.', entrada: 'Já sei a hora que você para.' },
      antes: [c('Uai. {A} {l} tá andando.'), b('Hoje não tem lasanha, Dona Neide.', 'brava'), c('Tem sim. Já até ralei o queijo.')],
      depois: [c('Tá bom, tá bom. Fica com a cozinha. Mas lava a louça depois.', 'neide_ferida'), b('Gente! A gente tem uma cozinha!', 'contente'), n('Naquela noite, pela primeira vez, ninguém virou jantar.')],
      vence: 'Volta quando aprender a desviar, {minha filha|meu filho}.',
      furia: 'Chega de banho-maria!',
      recado: 'A Dona Neide mandou te buscar. Traga azeite.',
    },
    tempo: 45, hp: [280, 800, 1050, 2500],
  },
  {
    id: 'feira', nome: 'Feira de Domingo', lugar: 'Do outro lado da rua', ato: 1, cenario: 'feira',
    inimigos: [
      { id: 'pombo', nome: 'Pombo', fala: 'Prru. (Ele trabalha pro Osvaldo.)' },
      { id: 'caixote', nome: 'Caixote', fala: 'Aqui só entra. Não sai.' },
      { id: 'carrinho', nome: 'Carrinho de Feira', fala: 'Minha roda trava. Meu ódio, não.' },
    ],
    chefe: {
      nome: 'Seu Osvaldo', artigo: 'o', titulo: 'Feirante de terceira geração', truque: 'tomates', sprite: 'osvaldo_normal',
      dica: 'Clique nas frutas que ele jogar antes que acertem {a} {n}. Elas voltam pro dono.',
      torcida: 'Agora vêm duas de cada vez, ou três.',
      volta: { motivo: 'Sobrou fruta da semana passada. Tá no ponto de jogar.', entrada: 'Hoje a feira é em dobro!' },
      antes: [c('Olha {a} {l}! Olha {a} {l} fresquinh{a}!'), b('Fresquinha é a sua barraca, seu Osvaldo.', 'brava'), c('{Ela} fala?! Então é dois por cinco!')],
      depois: [c('Leva tudo. Já era hora da xepa mesmo.', 'osvaldo_ferida'), b('Quem tem caule é amigo! Soltem os tomates também!', 'contente'), n('Os tomates choraram. Era só molho, mas valeu a intenção.')],
      vence: '{Freguesa brava é freguesa|Freguês bravo é freguês} que volta!',
      furia: 'Levou uma, leva duas!',
      recado: 'O Osvaldo quer te ver. Ele tá juntando fruta.',
    },
    tempo: 45, hp: [4300, 5400, 6800, 30000],
  },
  {
    id: 'boteco', nome: 'Boteco do Jair', lugar: 'Na esquina, desde sempre', ato: 1, cenario: 'boteco',
    inimigos: [
      { id: 'espetinho', nome: 'Espetinho', fala: 'Eu também já fui contra. Olha eu agora.' },
      { id: 'copo', nome: 'Chope', fala: 'Enche que eu conto tudo.' },
      { id: 'mesa', nome: 'Mesa Bamba', fala: 'Quem me calçou com guardanapo vai pagar.' },
    ],
    chefe: {
      nome: 'Garçom Jair', artigo: 'o', titulo: '15 anos fingindo que não viu', truque: 'conta', sprite: 'jair_normal',
      dica: 'Quando chegar a conta, o tempo voa. Clique 3 vezes nela pra pagar, e o troco vem em segundos.',
      torcida: 'Depois da conta vêm os 10%, em outro canto da mesa.',
      volta: { motivo: 'A sua conta ficou aberta. Com os juros, deu uma briga.', entrada: 'Dessa vez eu anotei tudo.' },
      antes: [b('Garçom! Ô, garçom! GARÇOM!', 'brava'), c('Já vou.'), n('Ele não foi.')],
      depois: [c('Saindo a saideira.', 'jair_ferida'), b('Põe na conta.', 'contente'), c('Que conta? ...Ah, maldita.', 'jair_ferida'), n('O bar passou a servir só água. A revolução bebeu mesmo assim.')],
      vence: 'Quer que embrulhe a derrota pra viagem?',
      furia: 'Faltou cobrar os 10%.',
      recado: 'O Jair vai te atender. É sério dessa vez.',
    },
    tempo: 45, hp: [34000, 68000, 94000, 2.2e5],
  },
  {
    id: 'restaurante', nome: 'Le Berinjéle', lugar: 'O último da rua, e o mais caro', ato: 1, cenario: 'restaurante',
    inimigos: [
      { id: 'taca', nome: 'Taça de Cristal', fala: 'Sinto notas de... petulância.' },
      { id: 'souschef', nome: 'Sous-chef', fala: 'Oui, chef! Oui, chef! Socorro, chef!' },
      { id: 'prato', nome: 'Prato Gigante', fala: 'A porção é pequena. Você é que não entendeu.' },
    ],
    chefe: {
      nome: 'Chef Gaston', artigo: 'o', titulo: 'Francês de Osasco', truque: 'espuma', sprite: 'gaston_normal',
      dica: 'A espuma amortece os golpes. Cada bolha estoura com 2 cliques.',
      torcida: 'E racha em duas menores, de 1 clique cada.',
      volta: { motivo: 'Fiz pós-graduação em espuma. Por correspondência, em Osasco.', entrada: 'Agora a espuma tem espuma.' },
      antes: [c('Mon Dieu! {Uma} {l} na frente do salão!'), b('Quatrocentos reais num prato com três de nós.', 'brava'), c('E ainda cobro a rolha.')],
      depois: [c('Eu... eu sou de Osasco.', 'gaston_ferida'), b('A gente sabe, Gastão.', 'feliz'), n('O bairro era {das} {ls}. E o bairro, como se sabe, é onde tudo começa a dar errado.')],
      vence: 'Non, non. Volte para o acompanhamento.',
      furia: 'Mais espuma! É conceitual!',
      recado: 'O chef te espera. Com reserva, claro.',
    },
    tempo: 50, hp: [2.3e5, 5.8e5, 1.7e6, 2.3e6],
  },
  {
    id: 'academia', nome: 'Academia Corpo & Marmita', lugar: 'Sul e Sudeste', ato: 2, cenario: 'academia',
    inimigos: [
      { id: 'whey', nome: 'Pote de Whey', fala: 'Baunilha é fraqueza.' },
      { id: 'halter', nome: 'Halter', fala: 'Quatro de doze. Comigo.' },
      { id: 'coach', nome: 'Coach', fala: 'Você já tentou não ser derrotado?' },
    ],
    chefe: {
      nome: 'Kléber Fit', titulo: '1,2 milhão de seguidores, zero carboidrato', truque: 'halter', sprite: 'kleber_alto',
      dica: 'Barra no alto, bata no peito: vale o triplo. Barra embaixo, só as pernas sentem.',
      torcida: 'Se a barra parar no peito, espere: ela pode descer de novo.',
      volta: { motivo: 'Treinei perna. Uma vez. Já dá pra ver.', entrada: 'Hoje tem peso novo na barra.' },
      antes: [c('Bora, família! Hoje é dia de picar legume!'), b('Você come a gente com frango há nove anos, Kléber.', 'brava'), c('Proteína não tem sentimento, guerreir{a}.', 'kleber_baixo')],
      depois: [c('Falhou o braço. Falhou tudo.', 'kleber_ferida'), b('Quer um emprego?', 'feliz'), c('Com carteira assinada?', 'kleber_ferida'), b('Claro que não.', 'malvada'), n('A primeira contratação do novo regime. Kléber seguiu comendo de marmita. Ninguém perguntou o que tinha dentro.')],
      vence: 'Descansa um minuto e volta. Eu conto.',
      furia: 'Só mais uma. Só mais uma. Só mais uma.',
      recado: 'O Kléber tá aquecendo. É o quarto aquecimento.',
    },
    tempo: 50, hp: [7.4e6, 2.4e7, 2.9e7, 1.4e8],
  },
  {
    id: 'estudio', nome: 'Reality Panela Quente', lugar: 'Nordeste, ao vivo', ato: 2, cenario: 'estudio',
    inimigos: [
      { id: 'camera', nome: 'Câmera 2', fala: 'Chora virada pra cá.' },
      { id: 'cronometro', nome: 'Cronômetro', fala: 'Faltam dez segundos. Faltavam.' },
      { id: 'eliminado', nome: 'Participante Eliminado', fala: 'Eu só queria mostrar a minha verdade.' },
    ],
    chefe: {
      nome: 'Os Três Jurados', titulo: 'Lágrima, Berro e Jejum', truque: 'jurados', sprite: 'jurado_berro',
      dica: 'Clique só no jurado com a luz acesa. No errado, você é REPROVAD{A} e eles se curam.',
      torcida: 'Quando a luz muda, dois deles trocam de cadeira.',
      volta: { chamada: 'QUEREMOS REVANCHE!', motivo: 'SEGUNDA TEMPORADA! O PÚBLICO PEDIU! O PÚBLICO SOMOS NÓS!', entrada: 'NINGUÉM FICA NA MESMA CADEIRA!' },
      antes: [c('Esse prato me lembrou a minha avó.', 'jurado_lagrima', 'Lágrima'), c('TÁ CRU! TÁ VIVO! TÁ FALANDO!', 'jurado_berro', 'Berro'), c('Eu não como.', 'jurado_jejum', 'Jejum'), b('Meu prato de hoje são vocês.', 'malvada')],
      depois: [c('VOCÊ... TEM... TÉCNICA!', 'jurado_berro', 'Berro'), b('Apaga a luz do palco. Agora só tem um canal.', 'malvada'), n('A audiência foi de 100%. As outras emissoras concordaram em fechar.')],
      vence: 'VOCÊ ESTÁ ELIMINAD{A}! Volta depois do comercial!',
      furia: 'TROCA A LUZ! TROCA! TROCA!',
      recado: 'Os jurados te chamaram. Leva lenço.',
    },
    tempo: 50, hp: [3.5e8, 5.8e8, 9e8, 2.8e9],
  },
  {
    id: 'agro', nome: 'Fazenda do Rei do Agro', lugar: 'Norte e Centro-Oeste', ato: 2, cenario: 'agro',
    inimigos: [
      { id: 'drone', nome: 'Drone', fala: 'Bzzz. Mão de obra localizada.' },
      { id: 'colheitadeira', nome: 'Colheitadeira', fala: 'Eu colho vocês de mil em mil.' },
      { id: 'dupla', nome: 'Dupla Sertaneja', fala: 'Essa é pra quem planta saudade.' },
    ],
    chefe: {
      nome: 'Rei do Agro', artigo: 'o', titulo: 'Dono até onde a vista cansa', truque: 'aviao', sprite: 'agro_normal',
      dica: 'Derrube o avião com 4 cliques. Se ele passar, você fica tont{a} e sua fazenda para de atacar.',
      torcida: 'Agora são dois, um de cada lado, e cada um cai com 3.',
      volta: { motivo: 'Vendi a cerca e comprei outro avião.', entrada: 'Um vai. O outro volta.' },
      antes: [c('Sabe quanto rende um hectare de {l}, moç{a}?'), b('Sei. Eu nasci num.', 'neutra'), c('Então sabe que quem manda é quem tem a terra.'), b('Sei. Por isso eu vim.', 'brava')],
      depois: [c('E o que você vai fazer com tudo isso?', 'agro_ferida'), b('A mesma coisa. Só que maior.', 'malvada'), n('As plantas comemoraram a noite toda. De manhã, a sirene tocou no horário de sempre.')],
      vence: 'Aqui, legume só levanta pra ir pro caminhão.',
      furia: 'Eu tenho outro avião. Tenho doze.',
      recado: 'O patrão vem aí. De avião, que é mais perto.',
    },
    tempo: 55, hp: [2.3e10, 8.6e10, 1.1e11, 5.1e11],
  },
  {
    id: 'brasilia', nome: 'CPI {da} {L}', lugar: 'Brasília', ato: 2, cenario: 'brasilia',
    inimigos: [
      { id: 'assessor', nome: 'Assessor do Assessor', fala: 'Vou estar verificando e retornando.' },
      { id: 'carro_oficial', nome: 'Carro Oficial', fala: 'Nem o motorista sabe quem vai atrás.' },
      { id: 'cafezinho', nome: 'Cafezinho', fala: 'Fraco e doce. É a base do governo.' },
    ],
    chefe: {
      nome: 'Deputado Alcatra', artigo: 'o', titulo: 'Relator, suplente e churrasqueiro', truque: 'formularios', sprite: 'deputado_normal',
      dica: 'Ele tem imunidade. Carimbe os formulários na ordem dos números pra derrubar.',
      torcida: 'A cada carimbo, os que faltam trocam de lugar.',
      volta: { motivo: 'Recorri da derrota. Quem julgou fui eu.', entrada: 'Mudei a papelada de lugar.' },
      antes: [c('Vossa Excelência {a} {l} está convocad{a}!'), b('Com que acusação?', 'neutra'), c('Formação de quadrilha. São hortaliças demais.')],
      depois: [c('Podemos conversar. Eu tenho uma emenda...', 'deputado_ferida'), b('Agora só existe uma legenda, deputado. A {roxa}.', 'malvada'), n('Na posse choveu pétala, teve desfile e um decreto de quatro páginas que ninguém leu em voz alta.')],
      vence: 'A sessão está encerrada. O\u00a0almoço, servido.',
      furia: 'Mudou a norma. Agora são quatro vias.',
      recado: 'O deputado vai te receber. Traga três vias.',
    },
    tempo: 60, hp: [1.9e12, 6.8e12, 8.5e12, 3.2e13],
  },
  {
    id: 'fritopolis', nome: 'Fritópolis', lugar: 'Estados Unidos', ato: 3, cenario: 'fritopolis',
    inimigos: [
      { id: 'batata', nome: 'Batata Frita', fala: 'Acompanha tudo. Não sente nada.' },
      { id: 'refri', nome: 'Refri de Dois Litros', fala: 'Refil infinito. Paciência, não.' },
      { id: 'torcedor', nome: 'Torcedor', fala: 'Eu nem sei que esporte é esse.' },
    ],
    chefe: {
      nome: 'Tio Combo', artigo: 'o', titulo: 'Número 1, sem picles', truque: 'camadas', sprite: 'combo_0',
      dica: 'Pão: só clique resolve. Salada: só a fazenda, e derrubar o refri dele dói. Carne: vale tudo.',
      torcida: 'Agora são dois pães e duas saladas antes da carne.',
      volta: { motivo: 'Por mais um real, a revanche vem em dobro.', entrada: 'Hoje eu vim de dois andares!' },
      antes: [c('Welcome! Quer aumentar o combo por mais um país?'), b('Quero.', 'neutra'), c('...Ninguém nunca respondeu só isso.')],
      depois: [c('Eu era... só... pão...', 'combo_ferida'), b('Liga a fritadeira.', 'vazia'), { quem: 'voz', nome: 'Voz do rádio', texto: 'Pra fritar o quê, chefe?' }, b('Tem {seguinte} sobrando.', 'vazia'), n('O primeiro mandamento diz: {nenhuma} {l} vai pra panela. Não falava nada {das outras|dos outros}. Agora fala.')],
      vence: 'Volte sempre! Sua senha é o número DOIS!',
      recado: 'O Tio Combo te chamou. Acho que é promoção.',
    },
    tempo: 60, hp: [4.4e14, 2.4e15, 5.4e15, 1.7e16],
  },
  {
    id: 'vilarejo', nome: 'Vilarejo da Nonna', lugar: 'Itália', ato: 3, cenario: 'vilarejo',
    inimigos: [
      { id: 'rolo', nome: 'Rolo de Macarrão', fala: 'Abro massa e abro caminho.' },
      { id: 'gesto', nome: 'O Gesto', fala: 'Ma che vuoi?' },
      { id: 'vespa', nome: 'Vespa de Entrega', fala: 'Trinta minutos ou nunca.' },
    ],
    chefe: {
      nome: 'La Nonna', titulo: 'Inventou a parmigiana. É pessoal.', truque: 'mangia', sprite: 'nonna_normal',
      dica: 'MANGIA! Limpe o prato (10 cliques) antes que ela fique orgulhosa e se cure.',
      torcida: 'Quem limpa ganha outro na mesma hora, de 6.',
      volta: { motivo: 'Você emagreceu desde aquele dia. Senta.', entrada: 'Hoje tem segundo prato.' },
      antes: [c('Você está magrinh{a}.'), b('Eu vim tomar o seu país.', 'neutra'), c('Primeiro come.')],
      depois: [c('Ninguém nunca ficou de pé depois da terceira porção.', 'nonna_ferida'), b('Queimem a receita.', 'vazia'), c('Está na minha cabeça, {figlia|figlio}.', 'nonna_ferida'), n('Foi a primeira vez que {a} {n} não soube o que responder. O jornal não publicou.')],
      vence: 'Viu? De barriga vazia não se faz guerra.',
      furia: 'Já limpou? Então repete.',
      recado: 'A Nonna mandou entrar. E mandou comer.',
    },
    tempo: 60, hp: [3.1e17, 8.9e17, 2.2e18, 6.2e18],
  },
  {
    id: 'cupula', nome: 'Cúpula Mundial dos Chefs', lugar: 'O resto do mundo', ato: 3, cenario: 'cupula',
    inimigos: [
      { id: 'tradutor', nome: 'Tradutora Simultânea', fala: 'Ela disse que... nossa. Não vou traduzir isso.' },
      { id: 'capacete', nome: 'Capacete Azul', fala: 'Viemos só observar.' },
      { id: 'critico', nome: 'Crítico Gastronômico', fala: 'Duas estrelas. Pra guerra inteira.' },
    ],
    chefe: {
      nome: 'Madame Fouet', titulo: 'Secretária-geral dos fogões', truque: 'votos', sprite: 'fouet_normal',
      dica: 'Leia a proposta. Vete as ruins a tempo. As boas, deixe passar.',
      torcida: 'Agora tem proposta escrita ao contrário: leia até o fim.',
      volta: { motivo: 'A votação foi anulada por excesso de resultado.', entrada: 'Leia até o fim. Fui eu que redigi.' },
      antes: [c('Está aberta a mesa das Nações Famintas.'), b('Abre espaço. Eu sento na ponta.', 'malvada'), c('E o que você quer, afinal?'), b('No começo eu sabia.', 'vazia')],
      depois: [c('Você venceu. Olhe em volta e me diga o que mudou.', 'fouet_ferida'), b('A cor.', 'vazia'), n('Restava um ponto aceso no mapa. Uma cozinha. O endereço parecia erro do sistema.')],
      vence: 'Rejeitada por unanimidade. E uma abstenção, por educação.',
      furia: 'Votação em regime de urgência.',
      recado: 'A Madame abriu a sessão. A pauta é você.',
    },
    tempo: 60, hp: [3.5e20, 9.1e20, 1.1e21, 4.2e21],
  },
  {
    id: 'ultima', nome: 'A Última Cozinha', lugar: 'Rua das Abobrinhas, 24', ato: 3, cenario: 'ultima_cozinha',
    inimigos: [
      { id: 'retrato', nome: 'Retrato de Família', fala: 'Faz tempo que ninguém olha pra cá.' },
      { id: 'relogio', nome: 'Relógio de Parede', fala: 'Parei faz uns anos. Ela dá corda mesmo assim.' },
      { id: 'croche', nome: 'Novelo', fala: 'Ela estava fazendo um cachecol. {Roxo}.' },
    ],
    chefe: {
      nome: 'Dona Neide', artigo: 'a', titulo: '43 anos de fogão. E mais alguns.', truque: 'ultima', sprite: 'neide_velha',
      dica: 'Você já conhece esse truque.',
      antes: [c('Entra, {minha filha|meu filho}. Tá aberta.'), b('...Dona Neide?', 'neutra'), c('Fiz lasanha. De {seguinte}. Achei que de {l} ia ser falta de educação.')],
      depois: [n('E, por fim, se fez {a} {l}.')],
      vence: 'Senta um pouco. Você tá cansad{a}.',
    },
    tempo: 60, hp: [4.8e21, 5.8e21, 7e21, 5.4e22],
  },
]

export const QTD_REGIOES = REGIOES.length
/** Na última cozinha ninguém comemora vitória nenhuma. */
export const naCasaDela = (regiao: number): boolean => regiao === QTD_REGIOES - 1
/** Quanto a resistência de cada região engrossa em cada ciclo. Do 6º em diante é sempre igual. Também sai da calibração. */
export const DUREZA: number[][] = [
  [1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1],
  [7.8, 17, 75, 560, 1100, 18000, 16000, 210000, 80000, 380000, 130000, 220000],
  [19, 54, 280, 2200, 5900, 84000, 110000, 190000, 1400000, 1100000, 1100000, 230000],
  [570, 1800, 7900, 54000, 2800000, 880000, 7600000, 5000000, 1100000, 1600000, 120000, 230000],
  [84000, 2500000, 10000000, 510000000, 110000000, 99000000, 73000000, 32000000, 13000000, 2100000, 9700000, 1400000],
  [26000000, 63000000, 220000000, 1100000000, 240000000, 200000000, 140000000, 57000000, 22000000, 16000000, 19000000, 2600000],
]
export const TEMPO_ESCARAMUCA = 30

export const NOME_ATO: Record<1 | 2 | 3, string> = { 1: 'O Bairro', 2: 'O Brasil', 3: 'O Mundo' }
export const atoDaRegiao = (regioes: number): 1 | 2 | 3 => (regioes < 4 ? 1 : regioes < 8 ? 2 : 3)

/** Propostas em votação na Cúpula. `boa` = deixe passar. `torcida`: só na volta, quando a pessoa já decorou as outras e a redação passou por um advogado. */
export const PROPOSTAS: { texto: string; boa: boolean; torcida?: true }[] = [
  { texto: 'Confiscar o relógio {da ré|do réu}', boa: false },
  { texto: 'Cortar 5 segundos da defesa', boa: false },
  { texto: 'Declarar jiló patrimônio e perder tempo com isso', boa: false },
  { texto: 'Pausa pro cafezinho, descontada do tempo {da ré|do réu}', boa: false },
  { texto: 'Ler a ata inteira em voz alta', boa: false },
  { texto: 'Minuto de silêncio pelo último nhoque', boa: false },
  { texto: 'Dar mais 4 segundos {à ré|ao réu}', boa: true },
  { texto: 'Aplaudir {a ré|o réu} de pé', boa: true },
  { texto: 'Servir a sobremesa {à ré|ao réu} primeiro', boa: true },
  { texto: 'Devolver o relógio {da ré|do réu}', boa: true, torcida: true },
  { texto: 'Rejeitar o corte de 5 segundos da defesa', boa: true, torcida: true },
  { texto: 'Proibir a leitura da ata', boa: true, torcida: true },
  { texto: 'Desmarcar a pausa pro cafezinho', boa: true, torcida: true },
  { texto: 'Cancelar os 4 segundos {da ré|do réu}', boa: false, torcida: true },
  { texto: 'Revogar o aplauso de pé', boa: false, torcida: true },
  { texto: 'Esquecer de servir a sobremesa {à ré|ao réu}', boa: false, torcida: true },
  { texto: 'Pular o minuto de silêncio pelo nhoque', boa: true, torcida: true },
]
