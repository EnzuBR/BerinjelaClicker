// Quem aparece na horta entre uma briga e outra: praga pra espantar, gente com proposta e gente com assunto.
// Quanto cada um custa e rende fica em jogo/casos.ts.
import type { Fala, Rosto } from './regioes'

type PorAto<T> = Record<1 | 2 | 3, T>

/** `fala`: o que a protagonista grita na primeira de cada ato. `limpo`: a manchete de quem não deixou passar nenhum. `levaram`: a de quem deixou, com quantos do lado, e o que vem embaixo */
export const PRAGAS: PorAto<{ fala: string; limpo: string; levaram: [string, string] }> = {
  1: { fala: 'Formiga na horta! Espanta que ela larga.', limpo: 'Limpou!', levaram: ['Levaram', 'Vai fazer falta.'] },
  2: { fala: 'Gafanhoto! Veio pelo agro e ficou pela comida.', limpo: 'Limpou!', levaram: ['Exportaram', 'Sem nota fiscal.'] },
  3: { fala: 'Boato na rua. Desmente antes que vire verdade.', limpo: 'Desmentido!', levaram: ['Espalharam', 'Já virou verdade.'] },
}

// ------------------------------------------------------------------ o vendedor
export interface Negocio {
  id: string
  nome: string
  texto: string
  certo: string
  errado: string
}
const negocio = (id: string, nome: string, texto: string, certo: string, errado: string): Negocio => ({ id, nome, texto, certo, errado })

export const JUCA = {
  nome: 'Juca do Rolo',
  chamadas: ['Psiu! Tenho um negócio.', 'Só hoje. Amanhã eu mudo de rua.', 'É original. Original de onde, não me pergunta.', 'Pra você eu faço.'],
  /** a única conta que a pessoa precisa saber antes de aceitar */
  conta: 'O dinheiro volta quatro vezes maior, ou não volta.',
  aceitar: 'Fechado',
  recusar: 'Hoje não',
  recusado: 'Depois não diga que eu não ofereci.',
  /** quem enxerga vê a gota na testa dele */
  suando: 'Ele está suando.',
}
export const NEGOCIOS: PorAto<Negocio[]> = {
  1: [
    negocio('semente', 'Semente mágica', 'Se brotar, ninguém sabe o que é. Se não brotar, era alpiste.', 'Brotou. Ninguém sabe o quê, mas brotou.', 'Era alpiste. O pombo agradece.'),
    negocio('rifa', 'Rifa de geladeira', 'São dois números. O outro é meu.', 'Deu o seu número. Ele pediu pra conferir três vezes.', 'Deu o número dele. Que coincidência.'),
    negocio('adubo', 'Adubo importado', 'Veio de longe: da rua de baixo.', 'Funcionou. A rua de baixo quer de volta.', 'Era areia de gato. Usada.'),
    negocio('lua', 'Terreno na lua', 'Vista pra Terra. Não tem água, mas também não tem vizinho.', 'Apareceu um trouxa e pagou o quádruplo. Obrigado, trouxa.', 'Choveu e a lua sumiu. Ele disse que é fase.'),
    negocio('regador', 'Regador do Santos Dumont', 'Tem certificado. O certificado também é dele.', 'O museu comprou. O certificado eles não quiseram ver.', 'Santos Dumont nunca teve regador.'),
    negocio('galinha', 'Galinha dos ovos de ouro', 'Ainda não botou. Tá tímida.', 'Botou. Era de ouro mesmo, e ela pediu um advogado.', 'Era um galo.'),
  ],
  2: [
    negocio('piramide', 'Não é pirâmide', 'É triângulo. Com base, meio e você.', 'Você entrou no começo. Os outros mandam lembranças.', 'Você entrou no fim. O fim fica embaixo.'),
    negocio('curso', 'Curso de vender curso', 'São quatro módulos. O quarto é este.', 'Você vendeu o curso pra quatro pessoas. Elas já estão vendendo.', 'A aula única era: "venda este curso".'),
    negocio('boi', 'Boi na planta', 'Nasce em março. Por enquanto é só o lugar onde ele vai ficar.', 'Nasceram quatro. A vaca não tinha sido avisada.', 'Era um terreno com um desenho de boi.'),
    negocio('alface', 'AlfaceCoin', 'Valoriza até murchar.', 'Subiu. Ninguém sabe por quê, nem quem inventou.', 'Murchou. Era alface.'),
    negocio('emenda', 'Sobra de emenda', 'É dinheiro pra uma ponte. O rio a gente vê depois.', 'Fizeram a ponte. Cobra pedágio de quem for procurar o rio.', 'Levaram a ponte. Ficou o discurso.'),
    negocio('jatinho', 'Jatinho de segunda mão', 'Único dono. Ele tá preso, mas era cuidadoso.', 'Alugou pra quatro duplas sertanejas no mesmo dia.', 'Veio sem asa. Era opcional.'),
  ],
  3: [
    negocio('mapa', 'Mapa antigo', 'Ainda tem os países.', 'O museu pagou o quádruplo. O museu é seu.', 'Mapa é proibido. Quem proibiu foi você.'),
    negocio('livro', 'Livro proibido', 'Tem {prato} na página 12. Com foto.', 'Vendeu em segredo. Pra fila inteira.', 'Veio sem a página 12. Quem arrancou foi você, semana passada.'),
    negocio('retrato', 'O seu retrato', 'Edição limitada a quem tem parede.', 'Vendeu pra todo mundo. Era obrigatório.', 'Sobrou um. O nome de quem não comprou já tá anotado.'),
    negocio('estatua', 'Estátua de segunda mão', 'Era do último governo. É só trocar a cabeça.', 'Trocaram a cabeça. A praça aplaudiu as duas.', 'A cabeça não entrou. O corpo é de general.'),
    negocio('passaporte', 'Passaporte de {seguinte}', 'Caso um dia {a senhora|o senhor} precise sair com pressa.', 'Não precisou. Vendeu pro assessor.', 'Na foto é você de bigode.'),
    negocio('abaixo', 'Abaixo-assinado a favor', 'Já vem assinado.', 'Dez milhões de apoios. A letra é toda dele.', 'Dois dos que não existem reclamaram.'),
  ],
}

// ------------------------------------------------------------------ o fiscal
/** `paga`: o botão e no que dá, sempre. `nega`: o botão, quando dá certo e quando não dá. `raposa`: só com ela contratada */
export interface Fiscalizacao {
  id: string
  nome: string
  texto: string
  paga: [botao: string, resposta: string]
  nega: [botao: string, certo: string, errado: string]
  raposa?: boolean
}
export const FISCAL: { chamada: string; nome: PorAto<string> } = { chamada: 'Boa tarde. Fiscalização.', nome: { 1: 'Fiscal da prefeitura', 2: 'Fiscal federal', 3: 'Fiscal {da} {n}' } }
export const FISCALIZACOES: PorAto<Fiscalizacao[]> = {
  1: [
    { id: 'alvara', nome: 'Cadê o alvará?', texto: 'Horta precisa de alvará. Ou de um cafezinho.', paga: ['Pagar o cafezinho', 'Achou na hora, no bolso dele.'], nega: ['Procurar o alvará', 'Era o cardápio do Jair, mas ele carimbou.', 'Não achou. Ele volta quando estiver com sede.'] },
    { id: 'cerca', nome: 'Essa cerca tá torta', texto: 'Passou dois centímetros do vizinho. O vizinho é primo dele.', paga: ['Acertar com ele', 'A trena encolheu.'], nega: ['Mostrar a planta', 'A planta se mexeu e deu tchau. Ele saiu correndo.', 'Ele disse que planta é o que não falta aqui.'] },
    { id: 'barulho', nome: 'Denúncia de barulho', texto: 'Alguém clica sem parar. O dia inteiro.', paga: ['Um cafezinho', 'Ele ficou surdo por um minuto.'], nega: ['Fazer silêncio', 'Vocês dois ficaram quietos. Ele anotou "horta normal".', 'Você clicou. Ele ouviu.'] },
    { id: 'vigilancia', raposa: true, nome: 'Vigilância sanitária', texto: 'Encontraram um bicho dormindo no serviço.', paga: ['Dar um jeitinho', 'Ele anotou "tapete".'], nega: ['Acordar a raposa', 'Ela acordou, latiu e dormiu. Passou na vistoria.', 'Ela não acordou. Ele deitou do lado.'] },
  ],
  2: [
    { id: 'federal', nome: 'Fiscalização federal', texto: 'Terno novo. O sapato é o mesmo.', paga: ['Pagar o cafezão', 'Achou tudo em ordem, inclusive o que não existe.'], nega: ['Perguntar do sapato', 'Ele ficou sem graça e liberou tudo.', 'Ele disse que o sapato é concursado.'] },
    { id: 'sombra', nome: 'Imposto sobre sombra', texto: 'A horta faz sombra. Sombra é serviço.', paga: ['Pagar a sombra', 'Ele levou a nota e deixou a sombra.'], nega: ['Esperar anoitecer', 'Escureceu. Sem sombra, sem imposto.', 'De noite ele cobra escuridão.'] },
    { id: 'licitacao', nome: 'Licitação do regador', texto: 'Abriram licitação pro seu regador. O cunhado dele ganhou.', paga: ['Comprar do cunhado', 'Chegou na hora. Era o seu regador.'], nega: ['Entrar na disputa', 'Você ganhou: o cunhado perdeu o prazo.', 'Perdeu por causa de uma vírgula. A vírgula era do cunhado.'] },
    { id: 'cadastro', nome: 'Cadastro de mudinha', texto: 'Cada mudinha precisa de CPF, foto e firma reconhecida.', paga: ['Dar um jeitinho', 'Registrou todas com o mesmo nome: Maria.'], nega: ['Fazer a fila', 'Saíram todas de olho fechado, mas valeu.', 'O sistema tá fora do ar desde 1998.'] },
    { id: 'cpi', nome: 'CPI da horta', texto: 'Querem saber de onde vem {tanta|tanto} {l}. Vem do chão.', paga: ['Chamar pra pizza', 'Acabou em pizza. Sem {l}, por respeito.'], nega: ['Depor', 'Você ficou em silêncio. Eles aplaudiram.', 'Convocaram a terra pra depor.'] },
  ],
  3: [
    { id: 'parte', nome: 'A sua parte', texto: 'Agora ele recolhe por você. Veio entregar.', paga: ['Aceitar', 'Nem contou. Contar é falta de confiança.'], nega: ['Devolver', 'Ele ficou ofendido e deixou o dobro.', 'Ele agradeceu e foi embora. Rápido.'] },
    { id: 'denuncia', nome: 'Denúncia anônima', texto: 'Alguém riu perto do seu retrato. Assinou e tudo.', paga: ['Multar quem riu', 'Multa paga. A rua inteira tinha rido.'], nega: ['Rir também', 'Todo mundo riu. Por via das dúvidas, pagaram.', 'Ninguém riu. Nem vai mais.'] },
    { id: 'seu_alvara', nome: 'O seu alvará', texto: 'Ele fez um alvará pra você. De tudo.', paga: ['Assinar', 'Vale pra terra, pro mar e pra fila do banco.'], nega: ['Ler antes', 'Na letra miúda, ainda te devem.', 'Eram quatro mil páginas. Ele assinou por você.'] },
    { id: 'cafezinho', nome: 'O cafezinho dele', texto: 'Ele trouxe café pra você. Com as duas mãos.', paga: ['Beber', 'Tava ótimo. O açúcar era imposto.'], nega: ['Mandar provar', 'Ele provou e sobreviveu. Deixou um troco pelo susto.', 'Ele desmaiou. De emoção, segundo o laudo.'] },
    { id: 'felicidade', nome: 'Relatório de felicidade', texto: 'Cento e dois por cento do povo tá feliz.', paga: ['Aprovar', 'Subiu pra cento e cinco.'], nega: ['Conferir', 'Faltava um. Acharam, e ele tá feliz agora.', 'Os dois por cento a mais eram ele.'] },
  ],
}

// ------------------------------------------------------------------ o chefe que perdeu e não se conforma. O motivo de cada um está com ele, em regioes.ts
export const REVANCHE = {
  nome: 'Revanche',
  chamada: 'Quero revanche!',
  /** o que a pessoa precisa saber antes de aceitar */
  conta: 'Vem do seu tamanho, mais rápido e de truque novo. Perder não custa nada.',
  aceitar: 'Pode vir',
  recusar: 'Hoje não',
  recusada: 'Você sabe onde me achar: na aba Batalha.',
}

// ------------------------------------------------------------------ quem só veio conversar, uma vez por região, ali na horta mesmo
export type Visitante = 'narrador' | 'narrador_novo' | 'neide' | 'alho' | 'cebola' | 'nara'
/** `voz`: a altura do blá-blá-blá */
export const VISITANTES: Record<Visitante, { nome: string; voz: number }> = {
  narrador: { nome: 'Narrador', voz: 130 },
  narrador_novo: { nome: 'Narrador', voz: 110 },
  neide: { nome: 'Dona Neide', voz: 170 },
  alho: { nome: 'Alho', voz: 420 },
  cebola: { nome: 'Cebola', voz: 250 },
  nara: { nome: 'Nara', voz: 560 },
}

const b = (texto: string, rosto: Rosto = 'feliz'): Fala => ({ quem: 'beri', texto, rosto })
/** quem veio */
const v = (texto: string): Fala => ({ quem: 'chefe', texto })

/** As da primeira história. As da segunda estão com ela (segunda.ts) */
export const PROSAS: { quem: Visitante; falas: Fala[] }[] = [
  { quem: 'narrador', falas: [v('Boa tarde. O canal me mandou aqui filmar uma geladeira.'), v('Aí eu vi {uma} {l} dando uma surra num ralador, e mudei de assunto.'), b('Qual é o meu lado bom?', 'contente'), v('Por enquanto, o de fora.')] },
  { quem: 'neide', falas: [v('Vim buscar o meu escorredor. E ver se você lavou a louça.'), b('A revolução não tem pia.', 'neutra'), v('Toda casa tem pia, {minha filha|meu filho}. Quem manda é que finge que não viu.'), b('...Tem detergente?', 'assustada')] },
  { quem: 'narrador', falas: [v('Saiu a audiência: uma pessoa. Faz uma hora que ela não pisca.'), b('Eu sei quem é. É quem fica me cutucando.', 'neutra'), v('Ela pediu mais ação.'), b('Ela que venha carregar caixote.', 'brava')] },
  { quem: 'neide', falas: [v('Li a sua placa. Ficou bonita a letra.'), v('O síndico do meu prédio começou assim, com um cartaz bonito.'), b('E deu certo?', 'contente'), v('Deu. Pra ele.')] },
  { quem: 'alho', falas: [v('Alho, às ordens. Entro em todo prato, e só me notam no dia seguinte.'), b('E pra que serve um assessor?', 'neutra'), v('Pra explicar o que {a senhora|o senhor} quis dizer. O povo anda entendendo.'), b('Começa segunda.'), v('Comecei ontem.')] },
  { quem: 'alho', falas: [v('Encomendei o seu retrato. Quatro metros.'), b('Eu sou {baixinha|baixinho}.', 'neutra'), v('No retrato, não.'), b('Então faz de cinco.', 'malvada')] },
  { quem: 'alho', falas: [v('As mudinhas pediram folga aos domingos.'), b('Justo. No meu tempo de geladeira eu também queria.', 'neutra'), v('Domingo é o dia que mais rende.'), b('...Anota o nome da que pediu primeiro.', 'malvada')] },
  { quem: 'narrador', falas: [v('Vou falar rápido. Mudaram o meu texto de novo.'), b('Ficou ruim?', 'neutra'), v('Ficou lindo. Só que nada disso aconteceu.'), { quem: 'voz', nome: 'Alho, de longe', texto: 'Narrador, telefone pra você. Traz a mala.' }] },
  { quem: 'narrador_novo', falas: [v('Boa noite. Vim ver de perto o que eu sempre narrei.'), b('Cadê o outro?', 'neutra'), v('Que outro?'), b('Contratado.', 'contente')] },
  { quem: 'alho', falas: [v('Chegou um bolo sem remetente. O bilhete diz: "Tá se alimentando?"'), b('É de fubá?', 'neutra'), v('Era. Mandei incinerar. Norma de segurança.'), b('...Tava quente?', 'vazia')] },
  { quem: 'alho', falas: [v('Recolhi todas as fotos {da senhora|do senhor} na gaveta de legumes, como mandou.'), b('Eu mandei?', 'vazia'), v('Tá assinado aqui.'), b('...Essa letra é minha?', 'vazia')] },
  { quem: 'alho', falas: [v('Só sobrou uma pessoa de pé. Tá lavando louça.'), b('Eu sei quem é.', 'vazia'), v('Quantos eu mando com {a senhora|o senhor}?'), b('Nenhum. Ela não gosta de visita sem avisar.', 'vazia')] },
]
