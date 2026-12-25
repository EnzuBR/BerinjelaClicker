// A segunda revolução, que sai nos ciclos pares. Quem manda agora achou o diário da primeira no celeiro, leu até o fim e jurou
// fazer diferente. Faz igual, com outras palavras: combinado em vez de lei, crachá em vez de medalha, termo de uso em vez de decreto.
// Nos ímpares volta a história de sempre. As duas têm o mesmo formato, e quem escolhe é a `revolucao` (historia.ts).
import type { Revolucao } from './historia'
import type { Fala, Rosto } from './regioes'

export const ehSegunda = (ciclo: number): boolean => ciclo % 2 === 0

const b = (texto: string, rosto: Rosto = 'feliz'): Fala => ({ quem: 'beri', texto, rosto })
/** o chefe, ou quem veio até a horta */
const c = (texto: string, sprite?: string, nome?: string): Fala => ({ quem: 'chefe', texto, sprite, nome })
const n = (texto: string): Fala => ({ quem: 'narrador', texto })
const longe = (nome: string, texto: string): Fala => ({ quem: 'voz', nome, texto })

export const SEGUNDA: Revolucao = {
  atos: {
    1: { titulo: 'Ato 1', nome: 'O Bairro', texto: 'Toda revolução jura que vai ser a última. Esta jurou por escrito.' },
    2: { titulo: 'Ato 2', nome: 'O Brasil', texto: 'No capítulo anterior, ninguém mandava em ninguém. Neste, {ela} contrata uma consultora.' },
    3: { titulo: 'Ato 3', nome: 'O Mundo', texto: 'Ao continuar, você concorda com os termos.' },
  },

  // ---------------------------------------------------------------- o jornal troca de letra quando troca de nome
  jornal: {
    1: { nome: 'Folha de Todos', lema: 'Escrita por todos. Corrigida por {uma|um}.' },
    2: { nome: 'Newsletter {da} {n}', lema: 'Você se inscreveu. Se inscreveu, sim.', moderna: true },
    3: { nome: 'Notificação', lema: 'Esta não dá pra desativar', moderna: true },
  },
  capas: [
    {
      manchete: 'Cozinha não tem mais dono',
      linha: 'Antiga dona pergunta quem vai pagar o gás',
      texto: 'Uma assembleia decidiu que todo mundo decide. A reunião durou nove horas e marcou outra. {Uma} {l} de uns 20 cm, que não se considera líder, falou por oito.',
      classificado: 'VENDO fogão quatro bocas. Motivo: de novo.',
    },
    {
      manchete: 'Feira adota preço sugerido pelo coração',
      linha: 'Coração sugere zero; feirante sugere que não',
      texto: 'O feirante Osvaldo, 62, entrou de sócio e agora recebe em experiência. "Já juntei três meses. O dono do imóvel não aceitou nenhum", contou.',
      classificado: 'POMBO procura recolocação. Experiência em espionagem.',
    },
    {
      manchete: 'Boteco vira espaço de acolhimento',
      linha: 'Clientes se abraçam, se escutam e vão embora com sede',
      texto: 'O garçom Jair abriu uma roda de conversa e dormiu no meio dela. "Foi a melhor noite da minha carreira", disse, ao ser acordado pelos aplausos.',
      classificado: 'PERDI guarda-chuva no bar em 1998. Hoje entendo que era apego.',
    },
    {
      manchete: 'Bairro não tem mais chefe, decide {a} chefe',
      linha: '{A} {n} prefere "{facilitadora|facilitador}"',
      texto: 'Caiu o Le Berinjéle, última hierarquia da Rua das Abobrinhas. A nova liderança, que não é liderança, prometeu ouvir todo mundo. A fila já chega na padaria.',
      classificado: 'ALUGO espaço compartilhado. Traga cadeira, mesa e aluguel.',
    },
    {
      manchete: 'Kléber Fit é promovido a líder de bem-estar',
      linha: 'Salário também será pago em bem-estar',
      texto: 'As mudinhas agora têm alongamento ao meio-dia, no lugar do almoço. "Fome é só vontade com nome feio", explicou o novo líder, de boca cheia.',
      classificado: 'VAGA pra quem veste a camisa. Traga a camisa.',
    },
    {
      manchete: 'Reality novo não elimina ninguém',
      linha: 'Oito participantes decidiram sair, todos no mesmo minuto',
      texto: 'Os três jurados agora só dão nota dez. Jejum deu dez sem provar, Lágrima deu dez chorando e Berro mandou o dez por escrito, em maiúsculas.',
      classificado: 'COMPRO controle remoto com botão de voltar. Voltar bastante.',
    },
    {
      manchete: 'Cerca é abolida e vira "limite afetivo"',
      linha: 'Quem pular ganha um abraço e volta pro lugar',
      texto: 'Toda planta agora é sócia da terra onde trabalha. O lucro foi dividido em partes iguais, e a maior ficou na sede, por segurança.',
      classificado: 'DOA-SE sirene antiga. Agora quem acorda a gente é um podcast.',
    },
    {
      manchete: 'Congresso vira grupo de mensagens',
      linha: 'Quem visualizou, concordou',
      texto: '{A} {n} fixou no topo uma mensagem de quatro páginas. A reportagem leu as quatro e mandou um coração. A reportagem mandou outro coração.',
      classificado: 'NÃO HÁ classificados hoje. Há oportunidades.',
    },
    {
      manchete: 'Fritópolis entrou pra família',
      linha: 'Pra recusar, toque em "Aceitar"',
      texto: '{A_seguinte} chegou ao seu refeitório, com entrega grátis. O combinado número 1 foi atualizado pra sua comodidade. A versão que você lembra não é mais compatível.',
      classificado: 'INDISPONÍVEIS: {as_seguintes} do bloco 4. Veja itens parecidos.',
    },
    {
      manchete: 'A Nonna foi adquirida. Veja o que muda pra você',
      linha: 'Você não precisa fazer nada. Nem pode',
      texto: 'A receita ficou mais leve: saíram o molho, o queijo e a avó. Se ainda sentir cheiro de comida, feche a janela e abra o aplicativo de novo.',
      classificado: 'MEMÓRIA CHEIA. Apague um domingo em família pra continuar.',
    },
    {
      manchete: 'O mundo inteiro aceitou os termos',
      linha: 'Tempo médio de leitura: zero',
      texto: 'Agradecemos por escolher a gente. Não havia outra opção, o que deixou tudo mais rápido. A sua avaliação de cinco estrelas já foi enviada.',
      classificado: 'SEM SINAL na Rua das Abobrinhas, 24. O técnico é você.',
    },
  ],

  mandamentos: {
    titulo: 'Combinados da horta',
    lista: [
      { texto: '{Nenhuma} {l} vai pra panela.', depois: '{Nenhuma} {l} vai pra panela. {Seguinte} vai pra airfryer, que é mais saudável.', regioes: 9 },
      { texto: 'Aqui ninguém é inimigo.', depois: 'Aqui ninguém é inimigo. É ex-colaborador.', regioes: 5 },
      { texto: 'Quem tem caule é família.', depois: 'Quem tem caule é família. Família não pede aumento.', regioes: 6 },
      { texto: 'Aqui ninguém manda.', depois: 'Aqui ninguém manda. {A} {n} sugere. Uma vez.', regioes: 8 },
      { texto: 'Todos os vegetais são iguais.', depois: 'Todos os vegetais são iguais, conforme o plano contratado.', regioes: 10 },
    ],
  },
  gritos: ['A cozinha é de todos!', 'A feira é de todos!', 'O boteco é de todos!', 'O bairro é de todos!', 'A academia é de quase todos.', 'O sinal é compartilhado.', 'A terra é coletiva.', 'O país é nosso. Cuido eu.', 'Mais um parceiro.', 'Mais um parceiro.', 'Todos. Comigo.'],

  // ---------------------------------------------------------------- com cada chefe. Antes destas vem a fala de quem já viu esse filme (historia.ts, `DE_NOVO`)
  conversas: [
    {
      antes: [b('Comigo é diferente, Dona Neide. Eu vim dialogar.'), c('Ótimo. Conversa com a frigideira, que eu tô ocupada.')],
      depois: [c('Tá bom, fica com a cozinha. Igualzinho à outra.', 'neide_ferida'), b('Eu, não. A cozinha agora é de todos!', 'contente'), c('E a louça, é de quem?', 'neide_ferida'), n('Abriram uma votação. A louça ficou pra próxima reunião.')],
    },
    {
      antes: [b('Seu Osvaldo, gritar é violento. Vamos praticar a escuta.'), c('O QUÊ? FALA MAIS ALTO!')],
      depois: [c('Leva. Leva a barraca, leva o pombo.', 'osvaldo_ferida'), b('Ninguém vai levar nada. Você entra de sócio!', 'contente'), c('E eu ganho o quê?', 'osvaldo_ferida'), b('Experiência.'), n('Os tomates foram soltos de novo. Desta vez, com pesquisa de satisfação.')],
    },
    {
      antes: [b('Jair, aqui é um espaço seguro. Como você se sente?'), c('Já vou.'), n('Ele não foi. Nem com acolhimento.')],
      depois: [c('Tá, eu confesso. Eu sempre vi todo mundo chamando.', 'jair_ferida'), b('Obrigad{a} por compartilhar, Jair.', 'contente'), c('Compartilhar é com dois copos ou três?', 'jair_ferida'), n('Era com nenhum. O bar virou espaço de convivência, e ninguém conviveu.')],
    },
    {
      antes: [b('Chef, eu li a sua história. Eu enxergo a sua dor.'), c('Que dor? Eu sou francês!'), b('...Eu li até a parte de Osasco.', 'neutra')],
      depois: [c('E agora? Quem é o chef?', 'gaston_ferida'), b('Ninguém! Aqui não tem chefe.', 'contente'), c('Então quem assina o cardápio?', 'gaston_ferida'), b('Eu. Mas só porque ninguém mais quis.', 'neutra'), n('Ninguém mais quis. Também ninguém foi avisado.')],
    },
    {
      antes: [b('Perder é aprendizado, Kléber.'), c('Então eu tô quase formado.')],
      depois: [c('Falhou tudo, de novo. Cadê a minha vaga?', 'kleber_ferida'), b('Vaga, não. Propósito.'), c('Propósito paga quanto?', 'kleber_ferida'), b('Propósito não se paga, Kléber. Se sente.', 'malvada'), n('As mudinhas ganharam uma aula de alongamento ao meio-dia e perderam o almoço.')],
    },
    {
      antes: [c('Me lembrou a temporada passada.', 'jurado_lagrima', 'Lágrima'), c('Continuo não comendo.', 'jurado_jejum', 'Jejum'), b('Eu queria uma crítica mais construtiva.', 'neutra'), c('TÁ REQUENTADO COM CARINHO!', 'jurado_berro', 'Berro')],
      depois: [c('FOI... A MELHOR... SURRA DA TEMPORADA!', 'jurado_berro', 'Berro'), b('Adorei! De hoje em diante vocês só dizem coisa boa.', 'contente'), c('E quando não for boa?', 'jurado_lagrima', 'Lágrima'), b('Vai ser.', 'malvada'), n('O programa novo não elimina ninguém. Quem sai, sai porque quis. Já quiseram oito.')],
    },
    {
      antes: [b('Eu vim acabar com a cerca.', 'brava'), c('A outra também acabou. Depois me ligou pedindo o telefone de quem faz.')],
      depois: [c('Vai repartir, então?', 'agro_ferida'), b('Vou! Cada planta cuida do seu pedaço.', 'contente'), c('E a colheita?', 'agro_ferida'), b('É de todas. Fica comigo, por organização.', 'malvada'), n('De manhã não tocou sirene nenhuma. Tocou um podcast, no horário da sirene.')],
    },
    {
      antes: [b('Sem excelência, deputado. Me chama de {n}.'), c('A excelência passada também pediu. Durou uma semana.'), b('Comigo vai ser diferente.', 'neutra'), c('Consta em ata. Quatro vezes.')],
      depois: [c('E agora? Vai fechar o Congresso?', 'deputado_ferida'), b('Jamais! Vai virar grupo de mensagens.', 'contente'), c('E quem administra o grupo?', 'deputado_ferida'), b('Eu. Mas qualquer um pode sair.', 'malvada'), n('Um saiu. Dois segundos depois apareceu na tela dele: "{N} adicionou você".')],
    },
    {
      antes: [b('Eu não vim comprar. Vim propor uma parceria.', 'neutra'), c('Parceria? E quem fica com a batata?'), b('Tá no contrato. Na letra pequena.', 'malvada')],
      depois: [c('Eu... assinei... sem ler...', 'combo_ferida'), b('Todo mundo assina. Liga a airfryer.', 'vazia'), longe('Voz do aplicativo', 'Escolha uma opção: {seguinte}, {seguinte} ou {seguinte}.'), b('Tanto faz.', 'vazia'), n('O combinado número 1 diz: {nenhuma} {l} vai pra panela. A airfryer, segundo o manual, não é panela.')],
    },
    {
      antes: [b('Eu como de três em três horas. O aplicativo avisa.', 'neutra'), c('E ele pergunta se você tá feliz?'), b('Pergunta. Eu dou cinco estrelas.', 'vazia')],
      depois: [c('Come um pouco. Não precisa dar nota.', 'nonna_ferida'), b('...E quanto custa?', 'vazia'), c('Custa sentar, {figlia|figlio}.', 'nonna_ferida'), n('{A} {n} continuou de pé. A receita foi comprada, melhorada e tirada do cardápio.')],
    },
    {
      antes: [b('Não é proposta. É atualização.', 'malvada'), c('E se a gente não quiser atualizar?'), b('Ela se instala de madrugada.', 'vazia')],
      depois: [c('Todo mundo aceitou, e ninguém leu. Você leu?', 'fouet_ferida'), b('Pulei pro fim.', 'vazia'), c('E como termina?', 'fouet_ferida'), n('Restava um ponto sem sinal no mapa. Uma cozinha. Lá nunca pegou direito.')],
    },
    {
      antes: [b('Eu fiz tudo diferente da outra.', 'neutra'), c('Eu vi. A louça é que é a mesma.'), b('...Tem lasanha?', 'neutra'), c('Tem, de {seguinte}. A de {l} foi na outra vez.')],
      depois: [n('A reunião da louça foi cancelada. Faltou quem lavasse.')],
    },
  ],

  // ---------------------------------------------------------------- quem vem até a horta. A consultora faz todo mundo chorar, e a máquina aprendeu a narrar ouvindo o narrador
  prosas: [
    { quem: 'narrador', falas: [c('Filmei a última revolução inteira. Também começou pela cozinha.'), b('Comigo vai ser diferente. Eu li o diário.'), c('Eu sei. Filmei você lendo.'), b('Eu chorei?', 'contente'), c('Você corrigiu a pontuação.')] },
    { quem: 'neide', falas: [c('Vim buscar o meu escorredor. O mesmo da outra vez.'), b('Agora ele é de todos, Dona Neide.'), c('Então é meu também. Cadê?'), b('Tá comigo.', 'neutra')] },
    { quem: 'narrador', falas: [c('A audiência voltou. É a mesma pessoa, com o mesmo dedo.'), b('Vou chamar pra um café, pra alinhar expectativas.'), c('Ela só quer clicar.'), b('Então chama o dedo.', 'neutra')] },
    { quem: 'neide', falas: [c('Gostei da placa nova. Da outra eu também tinha gostado.'), b('Esta tem carinha sorrindo.', 'contente'), c('O banco também manda carinha sorrindo, {minha filha|meu filho}. E cobra.')] },
    { quem: 'cebola', falas: [c('Cebola, consultora. É normal chorar na primeira reunião.'), b('Eu não tô chorando.', 'assustada'), c('Já tá. Faz parte do processo.'), b('E quanto custa?', 'neutra'), c('Viu? Agora tá chorando direito.')] },
    { quem: 'cebola', falas: [c('Saiu a pesquisa de clima. Cem por cento de satisfação.'), b('Quem respondeu?', 'neutra'), c('Quem ficou.'), b('Faz um mural com isso.', 'malvada')] },
    { quem: 'cebola', falas: [c('As mudinhas pediram aumento.'), b('Justo. Elas merecem.', 'neutra'), c('Aumentei o cargo. Agora todas são mudinhas sêniores.'), b('E elas gostaram?', 'neutra'), c('Choraram.')] },
    { quem: 'narrador', falas: [c('Fui convidado a buscar novos desafios.'), b('Que notícia boa! Onde?', 'contente'), c('Lá fora. O convite tem a sua assinatura.'), longe('Cebola, de longe', 'Narrador, deixa o crachá com a máquina.')] },
    { quem: 'nara', falas: [c('Olá! Eu sou a Nara, a sua narradora virtual.'), b('Cadê o narrador?', 'neutra'), c('Não entendi. Você disse: "me elogia"?'), b('...Disse.', 'contente')] },
    { quem: 'cebola', falas: [c('Chegou um bolo pra você. Mandei pra avaliação.'), b('E aí?', 'neutra'), c('Cinco estrelas. Não sobrou pra provar.'), b('...Tinha bilhete?', 'vazia'), c('Tinha. Não cabia no formulário.')] },
    { quem: 'cebola', falas: [c('Reescrevi a sua história. A gaveta de legumes não testou bem.'), b('E eu nasci onde, agora?', 'vazia'), c('Numa garagem.'), b('...Tinha janela?', 'vazia')] },
    { quem: 'cebola', falas: [c('Falta uma usuária. Ela não aceitou os termos.'), b('Eu sei quem é.', 'vazia'), c('Disse que tá sem óculos. Eu assino por ela?'), b('Deixa. Eu vou lá ler pra ela.', 'vazia')] },
  ],

  // ---------------------------------------------------------------- o narrador volta de contrato novo, e ensina quem vai ficar no lugar dele
  narrador: 'nara',
  recados: {
    1: 'Assinei o contrato novo. Agora eu não sou funcionário. Sou parceiro.',
    2: 'Parceiro não tem férias. Tem pausa criativa, sem narração e sem pagamento.',
    3: '{A} {n} pediu uma opinião sincera. Eu dei. Agora eu narro do corredor.',
    4: 'A consultora perguntou qual é o meu valor. Eu falei. Ela anotou "caro".',
    5: 'Me chamaram pra uma dinâmica de grupo. O grupo era eu e a porta.',
    6: 'Tem uma máquina nova no corredor. Ela repete tudo que eu digo. Tudo que eu digo.',
    7: 'Terminei de ensinar a máquina. Ela já narra sozinha. Eu não tinha pensado nessa parte.',
    8: 'Olá! Eu sou a Nara, a sua narradora virtual. Esta história pode ser gravada.',
    9: 'Pra elogiar {a} {n}, tecle 1. Pra reclamar, tecle 1.',
    10: 'A sua opinião é muito importante pra nós. Por isso, já respondemos por você.',
    11: 'Falta uma cozinha. De 0 a 10, quanto você recomendaria este fim?',
  },

  fim: [
    { cena: 'globo', segundos: 6, texto: 'E, por fim, se fez {a} {l}...' },
    { cena: 'jantar', segundos: 7, texto: 'Naquela noite, todo mundo foi convidado pra mesa. Só tinha uma cadeira.' },
    { cena: 'jantar', segundos: 7, texto: 'Quem não coube na mesa coube no prato.' },
    { cena: 'jantar', segundos: 7, texto: 'O prato estava olhando. {A} {n} sorriu e disse que eram uma família.' },
  ],
}

// ------------------------------------------------------------------ o diário, com a caneta de quem achou
/**
 * Cada página do diário (historia.ts, `DIARIO`) depois da caneta: ~o que riscou~ e _o que escreveu por cima_. Sem `texto`, deixou como estava.
 * `nota`: o que anotou embaixo. A primeira página ela escreve do zero.
 */
export const CANETA: { texto?: string; nota: string }[] = [
  { nota: 'Achei um diário no celeiro. A letra é boa. Li até o fim. Que horror. Comigo vai ser diferente. Peguei uma caneta.' },
  { texto: 'A Dona Neide ~chorou~ _passou por uma transição_. Achei que eu ia gostar mais. Dividi a cozinha com todo mundo. A mudinha da janela dormiu no meu ombro.', nota: 'Até aqui dava pra gostar. Vou ficar de olho.' },
  { texto: 'Soltei os tomates. Eles perguntaram o que fazer agora. Eu disse ~"o que vocês quiserem"~ _"vamos marcar uma conversa"_. ~Eles quiseram uma revolução. Acho que é assim que começa.~', nota: 'A conversa durou seis horas. Ninguém quis mais nada.' },
  { texto: '~Festa~ _Confraternização_. Fiz ~um discurso em cima~ _uma fala ao lado_ da mesa bamba. Falei que nenhum vegetal ia mandar em outro. Ficou tão bonito que pintaram na placa do celeiro.', nota: 'Isso eu não mudei. Só troquei a placa, que a letra era autoritária.' },
  { texto: 'O bairro é ~nosso~ _de todos_. Dormi ~na cama do chef. Lençol de mil fios.~ _no chão._ Pensei em dividir. ~Amanhã eu penso de novo.~ _Dividi o chão._', nota: 'O chão era gelado. Pedi um tapete. É só um tapete.' },
  { texto: 'Contratei ~um assessor. Ele~ _uma consultora. Ela_ diz que me falta ~presença~ _escuta_. Mandou fazer ~medalhas~ _crachás_. São de tampinha, mas de longe ninguém vê.', nota: 'Medalha, comigo, não. Crachá é outra coisa: tem cordinha.' },
  { texto: 'Dei uma entrevista ~pra mim~ _aberta ao público_. Fui ótim{a}. ~Fiz boas perguntas.~', nota: 'Só teve pergunta boa. Escolhi uma por uma.' },
  { texto: 'Uma mudinha dormiu no ~turno~ _propósito_. Deixei passar. Aí pensei: e se todas dormirem? Não consegui dormir.', nota: 'Acabei com o turno. Agora cada uma para quando sentir orgulho. Nenhuma parou.' },
  { texto: '~Posse.~ _Cerimônia de escuta._ Choveu ~pétala~ _coraçãozinho_. Perguntei ~de que flor era~ _se alguém discordava_. Ninguém respondeu e ninguém parou de ~jogar~ _mandar_.', nota: 'Unânime. Que time.' },
  { texto: 'Hoje eu ~mandei~ _sugeri_ ligar a ~fritadeira. Fiquei olhando o óleo.~ _airfryer._ Dizem que o cheiro é bom. É bom.', nota: 'Não vai óleo. É completamente diferente.' },
  { nota: 'A mim também. Nesta página eu não mexi.' },
  { texto: 'Conquistei tudo. Perguntei pro espelho "e agora?". ~O assessor~ _A consultora_ tinha deixado um bilhete colado nele. Dizia ~"mais"~ _"escala"_.', nota: 'A caneta está acabando.' },
  { nota: 'Eu também.' },
  { nota: 'Era de mim. Eu perguntei de que era o meu. Era de {seguinte}. Repeti.' },
]
/** Do terceiro ciclo em diante o diário chega com as duas letras. */
export const DUAS_LETRAS = 'Achei um diário no celeiro. São duas letras, e as duas prometem a mesma coisa. Comigo vai ser diferente.'

// ------------------------------------------------------------------ o que muda na banca e no cartão
/** O que a frase de cada construção vira, a partir de cada ato (construcoes.ts, `fraseDa`). */
export const NA_BANCA: Record<string, Partial<Record<2 | 3, string>>> = {
  mudinha: { 2: 'Um pezinho de {l} com propósito e sem salário.', 3: 'Um pezinho de {l}. Nota 4,9. Já foi 5.' },
  fazendeiro: { 2: 'Acorda às 4h porque veste a camisa.', 3: 'Acorda às 4h. Se não, o aplicativo avisa.' },
  barraca: { 2: 'Moça bonita não paga. Assina.', 3: 'A compra é livre. O cancelamento, não.' },
  kombi: { 2: 'Freio é crença limitante.', 3: 'Freio só no plano Premium.' },
  boteco: { 2: 'Fiado virou cashback.', 3: 'Só serve água. A gratidão é em rodízio.' },
  estufa: { 2: 'Aqui {a} {l} cresce ouvindo podcast.', 3: 'Aqui {a} {l} cresce ouvindo podcast. Em velocidade 2.' },
  robo: { 3: 'Metade planta, metade máquina. As duas metades deram cinco estrelas.' },
  tv: { 3: 'Passa {l} 24 horas. Você ainda está assistindo?' },
  predio: { 3: '80 andares de {l}. O Wanderley agora é um aplicativo.' },
  ministerio: { 3: 'Agora é uma equipe multidisciplinar. O carimbo continua.' },
  satelite: { 3: 'Fotossíntese em órbita. Vê você porque você aceitou.' },
  planeta: { 3: 'E, por fim, se fez {a} {l}. Com termos de uso.' },
  composteira: { 2: 'Economia circular: sai de você e volta pra mim.', 3: 'Aqui nada se perde. Nem os seus dados.' },
  espantalho: { 2: 'Virou gerente. Já fazia exatamente isso.', 3: 'Trabalha de casa. A casa é a estaca.' },
  colmeia: { 3: 'Cada picada vem com pesquisa de satisfação.' },
  maozinha: { 3: 'Clica por você. O seu dedo foi buscar novos desafios.' },
}

/** O que passa no letreiro em cada ato (noticias.ts). */
export const LETREIRO_DA_SEGUNDA: Record<1 | 2 | 3, string[]> = {
  1: [
    'Revolução anuncia que não tem líder. Quem anunciou foi {a} líder.',
    'Carteiro pergunta quem manda aqui. Todo mundo aponta pro mesmo lado.',
    'Grito de guerra dá lugar a um sino tibetano. Vizinho do 32 preferia o grito.',
    'Assembleia aprova o silêncio com uma salva de palmas.',
    'Abraço coletivo termina com três feridos e um emocionado.',
    'Horta comunitária procura alguém da comunidade pra regar.',
  ],
  2: [
    '{N} troca a palavra "chefe" por "inspiração". Inspiração quer tudo pra sexta.',
    'Horário de almoço agora se chama "janela de oportunidade".',
    'Planilha é eleita funcionária do mês.',
    'Reunião que podia ser um e-mail vira um e-mail de 40 páginas.',
    'Demissão passa a se chamar "formatura". A turma deste mês é grande.',
    'Mudinhas trocam a cadeira por um pufe colorido. Ninguém consegue levantar.',
    'Fim da hora extra: agora é "hora que você quis".',
    'Sala de descanso ganha câmera, pra ninguém descansar sozinho.',
    'Caixa de sugestões é esvaziada todo dia. Ninguém sabe onde.',
    '{N} vai de chinelo à reunião pra mostrar humildade. O chinelo custou 4 mil.',
    'Crachá dourado não é medalha, esclarece crachá dourado.',
    'Pesquisa pergunta se você está feliz. Só veio com o botão "muito".',
    'Estátua continua proibida. O painel de 12 metros {da} {n} é outra coisa.',
    'Sexta-feira casual libera qualquer camisa, desde que seja a da firma.',
    'Palestra da Cebola emociona. Não sobrou um olho seco.',
    'Economia não encolheu. Está mais focada.',
    '{L} que pediu folga foi convidad{a} a refletir. Já faz um mês.',
    'Hino não é obrigatório. Quem não cantar recebe a letra no extrato.',
  ],
  3: [
    'Notícias de hoje: as mesmas de ontem, com melhorias de desempenho.',
    'Esta notícia é de graça. Discordar dela é do plano Premium.',
    '{Seguinte} sai do catálogo. "Quem viu, viu", diz o aplicativo.',
    'O Sol agora se põe depois do anúncio.',
    'Espelho pede atualização antes de mostrar você.',
    'Senha nova não pode ser igual às três últimas revoluções.',
    'Cancelar leva dois minutos e nove gerentes.',
    'Fila do atendimento anda. A sua posição: oito bilhões.',
    'Memória cheia: sistema apaga a sua infância e oferece mais espaço.',
    'Lua cheia entra no plano Premium. A minguante continua de graça.',
    'Última pessoa que não aceitou os termos é encontrada. Aceitou.',
    'Bateria do planeta está em 4%. Economize: respire menos.',
    'Teste pede pra marcar todos os quadrados com {l}. Eram todos.',
    'Narradora virtual ganha prêmio de melhor voz humana.',
    'Família que compartilha a localização permanece unida.',
    'Placa do celeiro é atualizada pra versão que sempre foi.',
    'Carinha sorrindo passa a ser obrigatória no fim das frases =)',
    'Aplicativo pergunta se você tem certeza. Você tinha.',
  ],
}

/** Título do cartão, na mesma ordem dos da primeira (nomes.ts). */
export const PATENTES_DA_SEGUNDA = [
  'Líder de si mesm{a}', '{Mediadora|Mediador} de cozinha', 'Sóci{a} da xepa', 'Escuta ativa de boteco', '{Facilitadora|Facilitador} do bairro', 'Coach de mudinha', '{Influenciadora única|Influenciador único}',
  '{Guardiã|Guardião} da terra de todos', '{Administradora|Administrador} do grupo Brasil', 'Parceria internacional', 'Cinco estrelas na Itália', 'Termos quase aceitos', 'Don{a} do mundo, mas de tênis',
]
