// Skins: mudam a cara, as partículas, o som do clique, as falas e o jeito de reagir. Nunca os números.
import type { Rosto } from './regioes'

export type SomClique =
  | 'pop' | 'dente' | 'manga' | 'zabumba' | 'sanfona' | 'apito' | 'corneta' | 'onda' | 'caixa' | 'clarim' | 'radio' | 'metal' | 'grave'
  | 'vento' | 'sino' | 'tecla' | 'portatil' | 'piano' | 'ganido' | 'agulha'
/** como as partículas se mexem */
export type Voo = 'salto' | 'queda' | 'sobe' | 'gira' | 'flutua'
/** como o corpo reage ao clique */
export type Reacao = 'amassa' | 'pula' | 'gira' | 'treme' | 'flutua' | 'danca'

export type GrupoSkin = 'classicas' | 'brasil' | 'vila' | 'nerd' | 'legumes' | 'secretas'

export interface Skin {
  id: string
  nome: string
  grupo: GrupoSkin
  /** em gemas; null = não se compra */
  preco: number | null
  /** como consegue, quando não se compra */
  como?: string
  /** o que o aviso diz a quem achou, nas que não se anunciam */
  achou?: string
  frase: string
  corpo?: string
  fantasia?: string
  banguela?: boolean
  filtro?: 'portatil' | 'cinema'
  rosto?: Rosto
  particulas: string[]
  voo: Voo
  som: SomClique
  reacao: Reacao
  falas: string[]
  /** fora dela, quem não tem nem fica sabendo que existe */
  epoca?: 'natal'
}

export const GRUPOS: { id: GrupoSkin; nome: string }[] = [
  { id: 'classicas', nome: 'As de 2023' },
  { id: 'brasil', nome: 'Brasil' },
  { id: 'vila', nome: 'Dominando o mundo' },
  { id: 'nerd', nome: 'Nerd e retrô' },
  { id: 'legumes', nome: 'Legumes do poder' },
  { id: 'secretas', nome: 'Achados' },
]

export const SKINS: Skin[] = [
  // ------------------------------------------------ as três da v1
  {
    id: 'beri', nome: '{N}', grupo: 'classicas', preco: 0, frase: '{A original|O original}. Cansou de ser {prato}.',
    particulas: ['projetil_0', 'projetil_1', 'projetil_3'], voo: 'salto', som: 'pop', reacao: 'amassa',
    falas: [
      'Mais uma!', 'Isso, continua.', 'Hoje não tem {prato}.', 'Cuidado com a unha.', 'A horta agradece.',
      'De novo? Tá bom.', 'Faz cócega.', 'Do outro lado também, faz favor.', 'Se parar, eu percebo.', 'Já pensou em trocar de dedo?',
    ],
  },
  {
    id: 'beringuela', nome: 'Beringuela', grupo: 'classicas', preco: 5000, frase: '1 pixel de diferença. 5.000 gemas.',
    banguela: true, particulas: ['projetil_0', 'p_dente'], voo: 'salto', som: 'dente', reacao: 'amassa',
    falas: [
      'Fou eu mefmo.', 'Ninguém reparou no meu forrifo novo?', 'Valeu cada gema.', 'Achou o pixel?', 'Dentifta é caro.',
      'Perdi o dente num torrefmo.', 'A fada do dente me deu finco reais.', 'Agora eu affobio fem querer.', 'Não ria que é contagiofo.', 'Fopa, fó de canudo.',
    ],
  },
  {
    id: 'zedamanga', nome: 'Zé da Manga', grupo: 'classicas', preco: 15000, frase: 'Fruta infiltrada na causa. Esqueceu a etiqueta.',
    corpo: 'zedamanga', fantasia: 'disfarce', particulas: ['p_manga', 'p_folha'], voo: 'salto', som: 'manga', reacao: 'pula',
    falas: [
      'Eu sou fruta, mas apoio.', 'Com leite não, hein.', 'Fiapo no dente é carinho.', 'Meu primo é do Osvaldo. Não falo mais com ele.', 'Manga curta, visão longa.',
      'Caí do pé e já entrei na luta.', 'Sou manga-espada. Já vim com a arma.', 'Arregacei as mangas. Eram minhas primas.', 'Nunca fui salada de fruta. Nem vou ser.', 'O caroço ninguém encara.',
    ],
  },
  // ------------------------------------------------ Brasil
  {
    id: 'praia', nome: 'Vendedora de Mate', grupo: 'brasil', preco: 1500, frase: 'Mate, limão e sublevação.',
    fantasia: 'praia', particulas: ['p_gota', 'p_sol'], voo: 'queda', som: 'onda', reacao: 'danca',
    falas: [
      'Olha o maaate!', 'Biscoito, só amanhã.', 'Tá quente ou é a revolução?', 'Passa protetor na casca.', 'Vai um gole?',
      'Aceito pix, dinheiro e gema.', 'Andei de Copacabana até a sua tela.', 'Guarda a minha canga?', 'Meio mate, meio limão, todo o poder.', 'Areia na casca é esfoliação grátis.',
    ],
  },
  {
    id: 'junina', nome: 'Festa Junina', grupo: 'brasil', preco: 3000, frase: 'Anarriê. Alavantú. Às armas.',
    fantasia: 'junina', particulas: ['p_bandeirinha_0', 'p_bandeirinha_1', 'p_bandeirinha_2', 'p_bandeirinha_3'], voo: 'flutua', som: 'sanfona', reacao: 'danca',
    falas: [
      'Olha a cobra! É mentira!', 'Olha a chuva! É clique!', 'O noivo fugiu. Sorte a dele.', 'Tem quentão?', 'Pula a fogueira, não a missão.',
      'A ponte quebrou! Já tem pedágio!', 'Caminho da roça! A roça é aqui.', 'Essas sardas são de carvão.', 'Fui na pescaria e ganhei {uma} {l}.', 'Correio elegante: "para de me cutucar".',
    ],
  },
  {
    id: 'torcedora', nome: 'Camisa 10', grupo: 'brasil', preco: 3500, frase: 'Foi pênalti. Foi sim.',
    fantasia: 'torcedora', particulas: ['p_bola', 'p_confete_1', 'p_confete_3'], voo: 'salto', som: 'corneta', reacao: 'pula',
    falas: [
      'É GOL DA HORTA!', 'Juiz ladrão!', 'Tá impedido? Tá nada!', 'Dessa vez vem.', 'Bola na área, clique na rede.',
      'Chama o VAR! O VAR sou eu.', 'Essa camisa não lava desde a final.', 'Se eu fosse o técnico... Eu sou o técnico.', 'Ganhar, não ganhei. Mas gritei.', 'Faltam três pontos e vergonha na cara.',
    ],
  },
  {
    id: 'cangaceira', nome: 'Cangaceira', grupo: 'brasil', preco: 4000, frase: 'Couro, estrela e caule quente.',
    fantasia: 'cangaceira', rosto: 'brava', particulas: ['p_sol', 'p_estrela'], voo: 'salto', som: 'zabumba', reacao: 'treme',
    falas: [
      'Oxente!', 'Arreda que eu tô passando.', 'Sertão ensina, visse?', 'Quem tem medo de panela não sai do canteiro.', 'Eita, bixiga!',
      'Meu chapéu tem mais estrela que hotel.', 'Vixe, lá vem panela.', 'Fogão? Eu vim do sol.', 'Tô com sede e com razão.', 'Bala aqui, só de coco.',
    ],
  },
  {
    id: 'carnaval', nome: 'Rainha de Bateria', grupo: 'brasil', preco: 6000, frase: 'Harmonia: 10. Evolução: revolução.',
    fantasia: 'carnaval', particulas: ['p_confete_0', 'p_confete_1', 'p_confete_2', 'p_serpentina'], voo: 'flutua', som: 'apito', reacao: 'danca',
    falas: [
      'Nota... DEZ!', 'Quarta-feira não existe.', 'Segura a ala das hortaliças!', 'O enredo sou eu.', 'Tira o pé do chão!',
      'A pluma é alugada. Cuidado.', 'Estourei o tempo, mas valeu a pena.', 'Minha ala tem uma pessoa só. É você.', 'Jurado que tirar ponto vira adubo.', 'O confete só sai em agosto.',
    ],
  },
  // ------------------------------------------------ vilã
  {
    id: 'general', nome: 'General Caule', grupo: 'vila', preco: null, como: 'Derrote o Kléber Fit', frase: 'As medalhas são de tampinha.',
    fantasia: 'general', rosto: 'brava', particulas: ['p_medalha', 'p_estrela'], voo: 'salto', som: 'caixa', reacao: 'treme',
    falas: [
      'Coluna por um!', 'Quem mandou parar de clicar?', 'Bater continência com o dedo.', 'Sentido!', 'Eu já fui salada, soldado.',
      'Descansar! Já descansou.', 'O plano é esse aí. Continua.', 'Esta medalha é de guaraná.', 'A trincheira é um vaso.', 'Recuar nunca. Só pra regar.',
    ],
  },
  {
    id: 'mecha', nome: 'Mecha-{N}', grupo: 'vila', preco: null, como: 'Derrote o Rei do Agro', frase: 'Aço, fibra e antioxidantes.',
    fantasia: 'mecha', particulas: ['p_parafuso', 'p_faisca'], voo: 'gira', som: 'metal', reacao: 'treme',
    falas: [
      'Bip. Humanos: 0.', 'Lubrificar com azeite.', 'Alvo: almoço.', 'Bateria em 3%. Sempre em 3%.', 'Não sou um robô. Marquei a caixinha.',
      'Modo silencioso ativado. BIP!', 'Sinto cócega. Vou abrir um chamado.', 'A garantia não cobre mordida.', 'Calculando... Dá pra clicar mais.', 'Meu primo é uma batedeira.',
    ],
  },
  {
    id: 'imperatriz', nome: 'Imperatriz {Roxa}', grupo: 'vila', preco: null, como: 'Derrote o Deputado Alcatra', frase: 'Humildemente, tudo.',
    fantasia: 'imperatriz', particulas: ['p_moeda', 'p_petala'], voo: 'salto', som: 'clarim', reacao: 'amassa',
    falas: [
      'Podem levantar. Mentira, não podem.', 'O povo sou eu.', 'Coroa pesada, consciência leve.', 'Quem é essa horta sem mim?', 'Tragam uvas. Sem ofensa às uvas.',
      'Cortem... nada. Ninguém corta nada aqui.', 'Assinei um decreto. Esqueci qual.', 'Tá clicando com a mão limpa?', 'Alguém reclamou? Foi o vento, né?', 'O trono é um balde virado. Respeitem o balde.',
    ],
  },
  {
    id: 'astronauta', nome: 'Astronauta', grupo: 'vila', preco: null, como: 'Derrote o Tio Combo', frase: 'Um pequeno clique pra {uma} {l}.',
    fantasia: 'astronauta', particulas: ['p_estrela', 'p_brilho'], voo: 'sobe', som: 'radio', reacao: 'flutua',
    falas: [
      'Daqui o Brasil é uma uva.', 'Houston, temos um legume.', 'No espaço ninguém ouve você refogar.', 'Cadê a gravidade desta firma?', 'Câmbio.',
      'Será que eu tranquei a estufa?', 'Aqui em cima não tem frigideira. Vou ficar.', 'Plantei uma bandeira. Não brotou.', 'Um pequeno passo. Não tenho joelho pra mais.', 'Comida de astronauta vem em sachê. Eu vim de capacete.',
    ],
  },
  {
    id: 'sombria', nome: 'Forma Final', grupo: 'vila', preco: null, como: 'Derrote Madame Fouet', frase: 'Ninguém mais ri do emoji.',
    fantasia: 'sombria', rosto: 'malvada', particulas: ['p_chama'], voo: 'sobe', som: 'grave', reacao: 'flutua',
    falas: [
      'Mais.', 'Ainda mais.', 'Eu era só um acompanhamento.', 'Você também me obedece. Olha o seu dedo.', 'Quem sobrou?',
      'Eu ouvi você pensar em parar.', 'Ninguém mais tem fome. Tem medo.', 'O mundo cabe numa gaveta.', 'Eu sei onde fica a sua geladeira.', 'Continua. Não foi um pedido.',
    ],
  },
  // ------------------------------------------------ nerd e retrô
  {
    id: 'ninja', nome: 'Ninja da Horta', grupo: 'nerd', preco: 6000, frase: 'Silenciosa como um legume.',
    fantasia: 'ninja', rosto: 'brava', particulas: ['p_shuriken', 'p_fumaca'], voo: 'gira', som: 'vento', reacao: 'gira',
    falas: [
      '...', 'Você não me viu.', 'Técnica do Corte Invisível!', 'O silêncio também refoga.', 'Atrás de você.',
      'Bomba de fumaça! ...Cof.', 'Treinei dez anos num vaso.', 'A faca é que tem medo de mim.', 'Meu mestre era um nabo. Duro, mas justo.', 'Shhh. A panela tá dormindo.',
    ],
  },
  {
    id: 'maga', nome: 'Maga Refogada', grupo: 'nerd', preco: 8000, frase: 'Você não vai pra panela.',
    fantasia: 'maga', particulas: ['p_runa_0', 'p_runa_1', 'p_runa_2', 'p_brilho'], voo: 'sobe', som: 'sino', reacao: 'flutua',
    falas: [
      'Você não vai jantar!', 'Rola um d20 aí.', '{Uma} {l} nunca se atrasa.', 'Conjuro: Azeite Extravirgem.', 'Tirei 1. De novo.',
      'Colher de pau conjura melhor que cajado.', 'Bola de fogo não. Eu refogo fácil.', 'Profecia: você vai clicar mais uma vez.', 'O feitiço dura até o próximo clique.', 'Três séculos de estudo e ainda erro o arroz.',
    ],
  },
  {
    id: 'hacker', nome: 'Hacker', grupo: 'nerd', preco: 8000, frase: 'Entrou no sistema de irrigação.',
    fantasia: 'hacker', particulas: ['p_zero', 'p_um'], voo: 'queda', som: 'tecla', reacao: 'treme',
    falas: [
      'Entrei.', 'sudo colher --tudo', 'A senha era "{l}123".', 'Compila que eu garanto.', 'Funciona na minha horta.',
      'Não é bug, é adubo.', 'Apaguei a produção. Brincadeira. Apaguei?', 'Já tentou desligar a horta e ligar de novo?', 'Tô usando o wi-fi do vizinho.', 'Meu antivírus é um espantalho.',
    ],
  },
  {
    id: 'portatil', nome: '{N} de Bolso', grupo: 'nerd', preco: 10000, frase: 'Quatro tons de verde e quatro pilhas. Pinta a horta toda.',
    filtro: 'portatil', particulas: ['p_mais'], voo: 'salto', som: 'portatil', reacao: 'pula',
    falas: [
      'Assopra o cartucho.', 'Cadê a luz de leitura?', '{Uma} {N} selvagem apareceu!', 'Não desligue enquanto salva.', 'Tá sem pilha. Tira do controle.',
      'Perdi o cabo pra jogar de dois.', 'Joga perto do abajur.', 'A fase da água é a pior.', 'A tampa da pilha é de fita crepe.', 'Só mais uma fase. Palavra.',
    ],
  },
  {
    id: 'pretoebranco', nome: 'Cinema Mudo', grupo: 'nerd', preco: 10000, frase: '1923. {A} {n} não falava, e a horta não tinha cor.',
    fantasia: 'mudo', filtro: 'cinema', particulas: ['p_nota', 'p_brilho'], voo: 'sobe', som: 'piano', reacao: 'danca',
    falas: [
      '(gesticula)', '(aponta pra panela, em pânico)', '(cai de propósito)', '(o pianista erra uma nota)', '(FIM? Não.)',
      '(escorrega numa casca de parente)', '(foge de um trem bem devagar)', '(tira o chapéu; tem outro embaixo)', '(desmaia com elegância)', '(corre mais rápido que o filme)',
    ],
  },
  // ------------------------------------------------ corpos de cada ciclo. Quem está no poder já é a primeira da loja, só com o nome: aqui vai também o cargo
  {
    id: 'berinjela', nome: 'Berinjela Deposta', grupo: 'legumes', preco: null, como: 'Comece o ciclo 2', frase: 'Já mandou em tudo. Hoje vende curso.',
    corpo: 'berinjela', fantasia: 'deposta', particulas: ['projetil_0', 'projetil_2'], voo: 'salto', som: 'pop', reacao: 'amassa',
    falas: [
      'No meu tempo era roxo.', 'Eu avisei. Mentira, não avisei.', 'Saudade do desfile.', 'Me chamaram de volta?',
      'Meu curso tá em promoção.', 'A estátua ficou. Alguém pôs um cone nela.', 'Agora sou conselheira. Ninguém pergunta.', 'Eu só queria sair da gaveta.',
    ],
  },
  {
    id: 'abobrinha', nome: 'Brinha Eleita', grupo: 'legumes', preco: null, como: 'Comece o ciclo 2', frase: 'Foi recheada uma vez. Uma.',
    corpo: 'abobrinha', fantasia: 'faixa', particulas: ['p_rodela_0'], voo: 'salto', som: 'pop', reacao: 'amassa',
    falas: [
      'Agora é a minha vez.', 'Eu li a placa. Eu li tudo.', 'Falar abobrinha é cultura.', 'Comigo vai ser diferente.',
      'Não sou pepino. Olha direito.', 'Vamos alinhar isso numa reunião.', 'Recheada, nunca mais.', 'Fiz um mural com os nossos valores.',
    ],
  },
  {
    id: 'beterraba', nome: 'Beta Permanente', grupo: 'legumes', preco: null, como: 'Comece o ciclo 3', frase: 'Mancha tudo que toca.',
    corpo: 'beterraba', fantasia: 'faixa', particulas: ['p_rodela_1'], voo: 'salto', som: 'pop', reacao: 'pula',
    falas: [
      'Não é sangue. Desta vez.', 'Eu mancho a história.', 'Ninguém me pede no rodízio.', 'Comigo vai ser diferente.',
      'Encostou, manchou. Agora é da causa.', 'Eu tenho gosto de terra e orgulho disso.', 'Na salada eu ficava por baixo.', 'Lava com água fria. Não sai, mas lava.',
    ],
  },
  {
    id: 'chuchu', nome: 'Chu Interino', grupo: 'legumes', preco: null, como: 'Comece o ciclo 4', frase: 'Ninguém viu ele chegando. Nem sentiu o gosto.',
    corpo: 'chuchu', fantasia: 'faixa', particulas: ['p_rodela_2'], voo: 'salto', som: 'pop', reacao: 'amassa',
    falas: [
      'Oi. Eu existo.', 'Dei na cerca e tomei o poder.', 'Pra chuchu!', 'Comigo vai ser diferente.',
      'Reclamaram de mim. Fiquei emocionado.', 'Tô aqui desde cedo.', 'Sabor é opinião.', 'Confundiram meu discurso com silêncio.',
    ],
  },
  {
    id: 'jilo', nome: 'Ló Vitalício', grupo: 'legumes', preco: null, como: 'Comece o ciclo 5', frase: 'Amargurado com razão.',
    corpo: 'jilo', fantasia: 'faixa', particulas: ['p_rodela_3'], voo: 'salto', som: 'grave', reacao: 'treme',
    falas: [
      'Provaram uma vez e já opinaram.', 'O amargor é da vida.', 'Agora vocês vão me engolir.', 'Comigo vai ser diferente.',
      'Com cachaça todo mundo me ama.', 'Quem faz careta são vocês.', 'Guardei o nome de quem cuspiu.', 'Doce era a beterraba. Olha no que deu.',
    ],
  },
  // ------------------------------------------------ secretas
  {
    id: 'raposa', nome: 'Raposa Raposo', grupo: 'secretas', preco: null, como: 'Alguém dorme toda vez que você joga', achou: 'Ela nem viu você levando.', frase: 'Ela só queria dormir desde 2023.',
    fantasia: 'raposa', rosto: 'contente', particulas: ['p_pata', 'p_z'], voo: 'sobe', som: 'ganido', reacao: 'pula',
    falas: [
      'zzz...', 'Cinco minutinhos.', 'Raposo Studios apresenta: uma soneca.', 'Quem me acordou?', 'Eu fiz o logo sozinha.',
      'Vigiei tudo. De olho fechado.', 'Sonhei com galinha. Era gente boa.', 'Esse clique tá alto. Baixa um pouco.', 'A cauda também é cobertor.', 'Tô de plantão. zzz...',
    ],
  },
  {
    id: 'noel', nome: '{N} Noel', grupo: 'secretas', preco: null, como: 'Tem coisa no fundo do panetone', achou: 'Não inclui ar-condicionado.', epoca: 'natal', frase: 'Casaco de lã, trinta e oito graus.',
    fantasia: 'noel', particulas: ['p_presente_0', 'p_presente_1', 'p_estrela'], voo: 'salto', som: 'sino', reacao: 'pula',
    falas: [
      'Ho ho ho. Com sotaque de horta.', 'Carvão eu só dou pra quem faz churrasco.', 'Tô suando desde outubro.', 'A chaminé era de um restaurante. Saí correndo.', 'Uva-passa? Retiro o presente.',
      'Você se comportou? Comigo, não.', 'Amigo secreto: tirei você.', 'A rena é a raposa. Ela não levanta.', 'Esse saco era de adubo. Dá pra notar?', 'Pavê, sim. Sem piadinha.', 'Guarda um prato pra mim. Um vazio.',
    ],
  },
  {
    id: 'cinturao', nome: 'Peso-Pesto', grupo: 'secretas', preco: null, como: 'Junte as onze tampinhas', achou: 'Onze tampinhas, um cinturão.', frase: 'Onze tampinhas, um cinturão e nenhuma modéstia.',
    fantasia: 'cinturao', rosto: 'brava', particulas: ['p_tampinha', 'p_estrela'], voo: 'salto', som: 'sino', reacao: 'pula',
    falas: [
      'Quem é o próximo?', 'No canto esquerdo, eu. No direito, o almoço.', 'Pesei hoje: trezentos gramas de respeito.', 'O juiz contou até dez. Eu, até onze.', 'Esse cinturão gruda na geladeira.',
      'Treino com saco de batata. Ela reclama.', 'Não tenho queixo. É a minha defesa.', 'Soou o gongo! Era a panela da Neide.', 'Autógrafo só em tampinha.', 'Abri uma vaga de adversário.',
    ],
  },
  {
    id: 'cachecol', nome: '{Neta|Neto} da Neide', grupo: 'secretas', preco: null, como: 'A Dona Neide ainda não arrematou', achou: 'Estava na cadeira do jantar.', frase: 'Tricô de quem já tentou te refogar.',
    fantasia: 'cachecol', particulas: ['p_novelo', 'p_coracao'], voo: 'salto', som: 'agulha', reacao: 'amassa',
    falas: [
      'Ela mediu o meu pescoço. Eu não tenho pescoço.', 'Ficou comprido. Ela disse que eu ainda cresço.', 'Tá trinta graus. Não tiro.', 'Coça um pouco. Ela não pode saber.', 'Ela perguntou se eu já comi. Nunca tinham me perguntado.',
      'Levei três potes. Tenho que devolver os três.', 'Ela ainda me chama pelo nome da samambaia.', 'Liga quando chegar, ela falou. Cheguei ontem.', 'Cheira a naftalina e bolo de fubá.', 'Ela disse que a porta fica encostada.',
    ],
  },
]

/** A mais barata que ainda falta e já cabe no bolso. */
export const daPraLevar = (gemas: number, minhas: string[]): Skin | undefined =>
  SKINS.filter((s) => s.preco && s.preco <= gemas && !minhas.includes(s.id)).sort((a, b) => a.preco! - b.preco!)[0]

/** O que o jogo grita quando não sobra mais nada pra vender. */
export const SEM_CABIDE = 'Não sobrou nem o cabide.'

export const SKIN: ReadonlyMap<string, Skin> = new Map(SKINS.map((s) => [s.id, s]))

/** Skins que a história dá de presente quando a região cai. */
export const SKIN_DA_REGIAO: Record<number, string> = { 4: 'general', 6: 'mecha', 7: 'imperatriz', 8: 'astronauta', 10: 'sombria' }
/** A de quem ganhou todas as revanches. */
export const SKIN_DAS_TAMPINHAS = 'cinturao'
/** E a de quem parou de bater. */
export const SKIN_DA_PAZ = 'cachecol'
/** Skins que cada ciclo libera ao começar. */
export const SKINS_DO_CICLO: Record<number, string[]> = { 2: ['berinjela', 'abobrinha'], 3: ['beterraba'], 4: ['chuchu'], 5: ['jilo'] }
