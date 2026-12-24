// A tecla do chefe: P põe uma planilha na frente do jogo. Os números são os da horta de verdade, com nome de firma.
import * as eco from '../jogo/economia'
import type { Estado } from '../jogo/estado'
import { curto, longo } from '../jogo/numeros'
import { CONSTRUCOES } from './construcoes'
import { nomeDoInimigo } from './historia'
import { missaoAtual } from './missoes'
import { QTD_REGIOES } from './regioes'

/** O nome do arquivo, que também vai pra aba do navegador. */
export const arquivo = (ano: number): string => `Estoque ${ano} FINAL v3 (agora vai)`

/** Como cada construção entra no organograma, e o que anotaram do lado. */
export const SETORES: Record<string, [nome: string, nota: string]> = {
  mudinha: ['Estagiários', 'Pediram janela.'],
  fazendeiro: ['Operacional', 'Chega às 4h. Não bate ponto.'],
  barraca: ['Ponto de venda', 'Sem nota. Avisar o jurídico.'],
  kombi: ['Logística', 'Freio em análise.'],
  boteco: ['Relacionamento', 'Reunião sexta, das 18h às 2h.'],
  estufa: ['Pesquisa', 'Clima da equipe: 38 graus.'],
  robo: ['TI', 'Já tentou desligar e ligar?'],
  tv: ['Marketing', 'Jingle no ar. Ninguém dorme.'],
  predio: ['Patrimônio', 'A chave está com o Wanderley.'],
  ministerio: ['Compliance', 'Nada a declarar.'],
  satelite: ['Projetos especiais', 'Não mencionar em ata.'],
  planeta: ['Expansão', 'Só falta a escritura.'],
  composteira: ['Reaproveitamento', 'Ex-diretores, em geral.'],
  espantalho: ['Gerência', 'Impõe respeito. Só isso.'],
  colmeia: ['Parcerias', 'A rainha não responde e-mail.'],
  maozinha: ['Terceirizados', 'Só a mão foi contratada.'],
}

/** No celular só cabem as duas primeiras, e é na segunda que está a graça. */
export const COLUNAS = ['Setor', 'Observações', 'Equipe', 'Produção/h', 'Próxima contratação']
/** clicar numa célula destas contrata mais um. Nas outras, colhe */
export const CONTRATA = 4

export interface Linha {
  tipo?: 'titulos' | 'setor' | 'total' | 'conta'
  /** o que aparece em cada célula, e o que a barra de fórmula entrega de quem clica nela */
  celulas: [texto: string, formula?: string][]
  /** a construção que ela conta */
  qual?: number
  /** é onde o cursor começa */
  aqui?: true
}

const somar = (l: number[]): number => l.reduce((a, b) => a + b, 0)

/** A planilha do momento, de cima pra baixo. Só tem setor que a banca já vende. */
export function linhas(e: Estado): Linha[] {
  const porHora = eco.producaoPorConstrucao(e).map((p) => p * 3600)
  const setores = CONSTRUCOES.map((c, i) => ({ id: c.id, i })).filter(({ i }) => eco.construcaoLiberada(e, i))
  const ultima = setores.length + 1
  const { feito, alvo } = missaoAtual(e)
  const acabou = e.regioes >= QTD_REGIOES
  return [
    { tipo: 'titulos', celulas: COLUNAS.map((c) => [c]) },
    ...setores.map(({ id, i }, n): Linha => {
      const [nome, nota] = SETORES[id]
      return {
        tipo: 'setor',
        qual: i,
        celulas: [
          [nome], [nota],
          [curto(e.construcoes[i]), `=CONT.SE(${nome};"não pediu demissão")`],
          [curto(porHora[i]), `=C${n + 2}*HORA_EXTRA("sem pagar")`],
          [eco.cabem(e, i) > 0 ? curto(eco.custoConstrucao(e, i)) : 'Quadro completo', `=CONTRATAR(${nome})`],
        ],
      }
    }),
    { tipo: 'total', celulas: [['Total'], ['Fecha. Não mexer.'], [curto(somar(e.construcoes)), `=SOMA(C2:C${ultima})`], [curto(somar(porHora)), `=SOMA(D2:D${ultima})`]] },
    { celulas: [] },
    { tipo: 'conta', aqui: true, celulas: [['Estoque de {ls}'], [longo(e.berinjelas), '=SE(CHEFE_OLHANDO;"planilha";"{ls}")'], ['Perecível.']] },
    { tipo: 'conta', celulas: [['Caixa 2'], [curto(e.gemas), `=OCULTAR(B${ultima + 4})`], ['Não existe.']] },
    { tipo: 'conta', celulas: [['Meta do trimestre'], [`${Math.floor((feito / alvo) * 100)}%`, '=PRAZO("ontem")'], ['Ninguém lembra quem definiu.']] },
    {
      tipo: 'conta',
      celulas: [
        ['Concorrência'], [acabou ? 'Todos contratados' : nomeDoInimigo(e.regioes, e.etapa, e.ciclo), `=PROCV("ponto fraco";B${ultima + 6};FALSO)`],
        [acabou ? 'Comprada.' : e.apanhou > 1 ? `${e.apanhou} reuniões ruins.` : e.apanhou ? 'Uma reunião ruim.' : 'Em negociação.'],
      ],
    },
    { tipo: 'conta', celulas: [['Promoção'], ['#N/D', '=PROCV("promoção";Empresa;FALSO)'], ['Erro conhecido desde a admissão.']] },
  ]
}

const SO_LEITURA = 'Somente leitura desde a auditoria.'
/** Menu nenhum abre. Cada um responde lá embaixo, na barra de status. */
export const MENUS: [nome: string, responde: string][] = [
  ['Arquivo', 'Já foi salvo. Relaxa.'],
  ['Editar', SO_LEITURA],
  ['Exibir', 'Exibindo trabalho.'],
  ['Inserir', 'Inserir o quê? Já está bonito.'],
  ['Formatar', 'Formatar apaga tudo. Melhor não.'],
  ['Dados', 'Os dados estão aqui. Confia.'],
  ['Ajuda', 'Ninguém vem.'],
]
export const STATUS = {
  pronto: 'Pronto',
  digitou: SO_LEITURA,
  contratou: 'Contratado. Começa ontem.',
  semVerba: 'Sem verba. Faça hora extra.',
  completo: 'Quadro completo.',
}
/** As folhas lá embaixo. A última devolve o jogo. */
export const FOLHAS = ['Resumo', 'Folha 2', 'NÃO ABRIR']
export const FOLHA_2 = 'Se você está lendo isto, o chefe já foi embora.'
/** Perdida no meio do nada, onde nem monitor grande mostra sem rolar. Contando do zero */
export const PERDIDA = { l: 56, c: 8, texto: 'Ninguém rola até aqui.' }
