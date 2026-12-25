// Conquistas. Cada uma rende +1% de produção pra sempre.
import { REVANCHES } from '../jogo/campanha'
import { producaoBase, tampinhas } from '../jogo/economia'
import { viu, type Estado } from '../jogo/estado'
import { QTD_DE_SEMPRE, quantas } from './construcoes'
import { chaveDaProsa } from './historia'
import { PROPOSITOS } from './missoes'
import { REFORMAS } from './reformas'
import { REGIOES } from './regioes'
import { SKINS } from './skins'

export interface Conquista {
  id: string
  nome: string
  descricao: string
  icone: string
  /** escondida: a estante só diz que é segredo até a pessoa conseguir */
  secreta?: boolean
  /** é da segunda horta: antes do primeiro replantio, também é segredo */
  volta?: boolean
  /** condição verificada sozinha; sem ela, o jogo entrega na hora certa */
  quando?: (e: Estado) => boolean
  /** as de contar: a estante mostra quanto já foi */
  conta?: (e: Estado) => number
  alvo?: number
}

const ate = (alvo: number, conta: (e: Estado) => number): Pick<Conquista, 'alvo' | 'conta' | 'quando'> => ({ alvo, conta, quando: (e) => conta(e) >= alvo })
const unidades = (id: string, n: number) => ate(n, (e) => quantas(e, id))
const chefe = (r: number) => (e: Estado): boolean => e.regioes > r || e.recordes[r] !== null
const total = (e: Estado): number => e.construcoes.reduce((a, b) => a + b, 0)

/** Grafias que contam pra conquista de todas. Mantém o mesmo número de `GRAFIAS` em nomes.ts. */
export const TOTAL_GRAFIAS = 12
const COMPRAVEIS = SKINS.filter((s) => s.preco).length

export const CONQUISTAS: Conquista[] = [
  // cliques
  { id: 'c1', nome: 'Encostou, levou', descricao: 'Dê o primeiro clique', icone: 'i_clique', quando: (e) => e.contadores.cliques >= 1 },
  { id: 'c100', nome: 'Dedo quente', descricao: 'Dê 100 cliques', icone: 'i_clique', ...ate(100, (e) => e.contadores.cliques) },
  { id: 'c1000', nome: 'Dedo mole, pedra dura', descricao: 'Dê 1.000 cliques', icone: 'i_clique', ...ate(1000, (e) => e.contadores.cliques) },
  { id: 'c10000', nome: 'Tendinite', descricao: 'Dê 10.000 cliques', icone: 'i_superclique', ...ate(10000, (e) => e.contadores.cliques) },
  { id: 'c30000', nome: 'Fisioterapia', descricao: 'Dê 30.000 cliques', icone: 'i_superclique', ...ate(30000, (e) => e.contadores.cliques) },
  { id: 'c100000', nome: 'Atestado médico', descricao: 'Dê 100.000 cliques', icone: 'i_superclique', ...ate(100000, (e) => e.contadores.cliques) },
  { id: 'criticos', nome: 'Crítica construtiva', descricao: 'Acerte 100 cliques críticos', icone: 'i_espada', ...ate(100, (e) => e.contadores.criticos) },
  // produção
  { id: 'p10', nome: 'Horta de varanda', descricao: 'Produza 10 por segundo', icone: 'i_berinjela', ...ate(10, producaoBase) },
  { id: 'p1k', nome: 'Feirinha', descricao: 'Produza 1.000 por segundo', icone: 'i_berinjela', ...ate(1e3, producaoBase) },
  { id: 'p1m', nome: 'Safra recorde', descricao: 'Produza 1 milhão por segundo', icone: 'i_berinjela', ...ate(1e6, producaoBase) },
  { id: 'p1b', nome: 'Commodity', descricao: 'Produza 1 bilhão por segundo', icone: 'i_berinjela', ...ate(1e9, producaoBase) },
  { id: 'p1t', nome: 'Monocultura', descricao: 'Produza 1 trilhão por segundo', icone: 'i_berinjela', ...ate(1e12, producaoBase) },
  { id: 'p1q', nome: 'Solo esgotado', descricao: 'Produza 1 quatrilhão por segundo', icone: 'i_berinjela', ...ate(1e15, producaoBase) },
  { id: 't1m', nome: 'Um milhão de amigas', descricao: 'Colha 1 milhão no total', icone: 'i_berinjela', ...ate(1e6, (e) => e.colhidasSempre) },
  { id: 't1b', nome: 'Bilionária do campo', descricao: 'Colha 1 bilhão no total', icone: 'i_berinjela', ...ate(1e9, (e) => e.colhidasSempre) },
  { id: 't1t', nome: 'PIB', descricao: 'Colha 1 trilhão no total', icone: 'i_berinjela', ...ate(1e12, (e) => e.colhidasSempre) },
  { id: 't1q', nome: 'Cabe mais uma', descricao: 'Colha 1 quintilhão no total', icone: 'i_berinjela', ...ate(1e18, (e) => e.colhidasSempre) },
  // construções
  { id: 'b_mudinha', nome: 'Selva de apartamento', descricao: 'Tenha 100 Mudinhas', icone: 'c_mudinha', ...unidades('mudinha', 100) },
  { id: 'b_fazendeiro', nome: 'Êxodo urbano', descricao: 'Tenha 100 Fazendeiros', icone: 'c_fazendeiro', ...unidades('fazendeiro', 100) },
  { id: 'b_barraca', nome: 'Todo dia é domingo', descricao: 'Tenha 100 Barracas de Feira', icone: 'c_barraca', ...unidades('barraca', 100) },
  { id: 'b_kombi', nome: 'Trânsito na horta', descricao: 'Tenha 60 Kombis da Colheita', icone: 'c_kombi', ...unidades('kombi', 60) },
  { id: 'b_boteco', nome: 'Saideira infinita', descricao: 'Tenha 60 Botecos {Roxos}', icone: 'c_boteco', ...unidades('boteco', 60) },
  { id: 'b_estufa', nome: 'Efeito estufa', descricao: 'Tenha 60 Estufas Gourmet', icone: 'c_estufa', ...unidades('estufa', 60) },
  { id: 'b_robo', nome: 'Revolta das máquinas (adiada)', descricao: 'Tenha 50 Plantas Robotizadas', icone: 'c_robo', ...unidades('robo', 50) },
  { id: 'b_tv', nome: 'Horário nobre', descricao: 'Tenha 50 TVs {L}', icone: 'c_tv', ...unidades('tv', 50) },
  { id: 'b_predio', nome: 'Bom dia, Wanderley', descricao: 'Tenha 40 Latifúndios Verticais', icone: 'c_predio', ...unidades('predio', 40) },
  { id: 'b_ministerio', nome: 'Volte com duas vias', descricao: 'Tenha 40 Ministérios', icone: 'c_ministerio', ...unidades('ministerio', 40) },
  { id: 'b_satelite', nome: 'Oi, estamos te vendo', descricao: 'Tenha 30 Satélites', icone: 'c_satelite', ...unidades('satelite', 30) },
  { id: 'b_planeta', nome: 'Sistema solar próprio', descricao: 'Tenha 20 Planetas {L}', icone: 'c_planeta', ...unidades('planeta', 20) },
  { id: 'um_de_cada', nome: 'Coleção completa', descricao: 'Tenha pelo menos uma de cada construção', icone: 'c_planeta', ...ate(QTD_DE_SEMPRE, (e) => e.construcoes.slice(0, QTD_DE_SEMPRE).filter((n) => n > 0).length) },
  { id: 'b_composteira', nome: 'Cheiro de sucesso', descricao: 'Tenha 50 Composteiras', icone: 'c_composteira', volta: true, ...unidades('composteira', 50) },
  { id: 'b_espantalho', nome: 'Braços abertos sobre a horta', descricao: 'Tenha 10 Espantalhos', icone: 'c_espantalho', volta: true, ...unidades('espantalho', 10) },
  { id: 'b_colmeia', nome: 'Reserva de emergência', descricao: 'Junte 5 {ls} {douradas} na Colmeia', icone: 'c_colmeia', volta: true, ...ate(5, (e) => e.mel) },
  { id: 'b_maozinha', nome: 'Uma mão lava a outra', descricao: 'Tenha 5 Mãozinhas', icone: 'c_maozinha', volta: true, ...unidades('maozinha', 5) },
  { id: 'imperio', nome: 'Império', descricao: 'Tenha 500 construções', icone: 'c_predio', ...ate(500, total) },
  // chefes
  { id: 'r0', nome: 'Fora da lasanha', descricao: 'Derrote a Dona Neide', icone: 'neide_ferida', quando: chefe(0) },
  { id: 'r1', nome: 'Hora da xepa', descricao: 'Derrote o Seu Osvaldo', icone: 'osvaldo_ferida', quando: chefe(1) },
  { id: 'r2', nome: 'Sem gorjeta', descricao: 'Derrote o Garçom Jair', icone: 'jair_ferida', quando: chefe(2) },
  { id: 'r3', nome: 'Au revoir, Gastão', descricao: 'Derrote o Chef Gaston', icone: 'gaston_ferida', quando: chefe(3) },
  { id: 'r4', nome: 'Dia de perna', descricao: 'Derrote o Kléber Fit', icone: 'kleber_ferida', quando: chefe(4) },
  { id: 'r5', nome: 'Aprovada', descricao: 'Derrote os Três Jurados', icone: 'jurado_berro', quando: chefe(5) },
  { id: 'r6', nome: 'Reforma agrária', descricao: 'Derrote o Rei do Agro', icone: 'agro_ferida', quando: chefe(6) },
  { id: 'r7', nome: 'Quebra de decoro', descricao: 'Derrote o Deputado Alcatra', icone: 'deputado_ferida', quando: chefe(7) },
  { id: 'r8', nome: 'Sem refil', descricao: 'Derrote o Tio Combo', icone: 'combo_ferida', quando: chefe(8) },
  { id: 'r9', nome: 'Terceira porção', descricao: 'Derrote La Nonna', icone: 'nonna_ferida', quando: chefe(9) },
  { id: 'r10', nome: 'Veto ao veto', descricao: 'Derrote Madame Fouet', icone: 'fouet_ferida', quando: chefe(10) },
  { id: 'r11', nome: 'E, por fim', descricao: 'Termine a revolução', icone: 'neide_velha', secreta: true, quando: chefe(11) },
  // jeitos de lutar
  { id: 'toin', nome: 'TÓIN!', descricao: 'Clique 30 vezes na frigideira levantada', icone: 'neide_defesa', ...ate(30, (e) => e.contadores.toins) },
  { id: 'salada_frutas', nome: 'Salada de frutas', descricao: 'Estoure 30 frutas no ar', icone: 'tomate', ...ate(30, (e) => e.contadores.tomates) },
  { id: 'antiaerea', nome: 'Artilharia antiaérea', descricao: 'Derrube 10 aviões', icone: 'aviao', ...ate(10, (e) => e.contadores.avioes) },
  { id: 'fiado', nome: 'Fiado', descricao: 'Deixe a conta na mesa por 10 segundos seguidos', icone: 'conta', secreta: true, quando: (e) => e.contadores.contaPendurada >= 10 },
  { id: 'persistente', nome: 'Brasileira não desiste nunca', descricao: 'Perca 10 batalhas', icone: 'i_coracao', ...ate(10, (e) => e.contadores.derrotas) },
  { id: 'revanche', nome: 'Perdeu duas vezes', descricao: 'Ganhe uma revanche', icone: 'i_tampinha', quando: (e) => tampinhas(e) >= 1 },
  { id: 'tampinhas', nome: 'De longe ninguém vê', descricao: 'Junte as onze tampinhas', icone: 'i_tampinha', ...ate(REVANCHES, tampinhas) },
  { id: 'sem_suar', nome: 'Sem suar a casca', descricao: 'Derrote um chefe em menos da metade do tempo', icone: 'i_ampulheta' },
  // dourada
  { id: 'd1', nome: 'Amarelou', descricao: 'Pegue {uma} {l} {dourada}', icone: 'dourada', quando: (e) => e.contadores.douradas >= 1 },
  { id: 'd30', nome: 'Olho de feirante', descricao: 'Pegue 30 {ls} {douradas}', icone: 'dourada', ...ate(30, (e) => e.contadores.douradas) },
  { id: 'd100', nome: 'Febre do ouro', descricao: 'Pegue 100 {ls} {douradas}', icone: 'dourada', ...ate(100, (e) => e.contadores.douradas) },
  { id: 'distraida', nome: 'Nem reparei', descricao: 'Deixe 15 {ls} {douradas} irem embora', icone: 'nuvem_1', secreta: true, quando: (e) => e.contadores.douradasPerdidas >= 15 },
  { id: 'tudo_junto', nome: 'Tudo ao mesmo tempo agora', descricao: 'Junte Safra de Ouro, Dedo de Ouro e Hora da Xepa', icone: 'dourada', secreta: true, quando: (e) => new Set(e.bonus.map((b) => b.tipo)).size >= 3 },
  // quem aparece na horta
  { id: 'praga', nome: 'Dedetização', descricao: 'Não deixe escapar nenhum bicho de uma praga', icone: 'praga_0_0', quando: (e) => e.contadores.pragas >= 1 },
  { id: 'bichos', nome: 'Aqui não', descricao: 'Espante 100 bichos', icone: 'praga_1_0', ...ate(100, (e) => e.contadores.bichos) },
  { id: 'juca', nome: 'Cliente fiel', descricao: 'Feche 5 negócios com o Juca do Rolo', icone: 'visita_juca', ...ate(5, (e) => e.contadores.negocios) },
  { id: 'golpes', nome: 'Caí de novo', descricao: 'Caia em 5 golpes do Juca', icone: 'visita_juca', secreta: true, quando: (e) => e.contadores.golpes >= 5 },
  { id: 'suou', nome: 'Suou, perdeu', descricao: 'Diga não pro Juca quando ele estiver suando', icone: 'p_gota', secreta: true },
  { id: 'cafezinho', nome: 'Cafezinho', descricao: 'Pague 3 cafezinhos pro fiscal', icone: 'visita_fiscal_0', ...ate(3, (e) => e.contadores.propinas) },
  { id: 'ficha', nome: 'Ficha limpa', descricao: 'Tome o Brasil sem pagar nenhum cafezinho', icone: 'visita_fiscal_2', secreta: true, quando: (e) => e.regioes >= 8 && e.contadores.recusas >= 3 && !viu(e, 'ciclo:propina') },
  { id: 'prosa', nome: 'Papo de porteira', descricao: 'Converse com quem vier te ver em cada região', icone: 'visita_alho', ...ate(REGIOES.length, (e) => REGIOES.filter((_, r) => viu(e, chaveDaProsa(r, 1)) || viu(e, chaveDaProsa(r, 2))).length) },
  // skins e missões
  { id: 'pixel', nome: 'Um pixel de diferença', descricao: 'Compre a Beringuela', icone: 'p_dente', quando: (e) => e.skins.includes('beringuela') },
  { id: 's5', nome: 'Guarda-roupa', descricao: 'Tenha 5 skins', icone: 'i_camiseta', ...ate(5, (e) => e.skins.length) },
  { id: 's12', nome: 'Closet', descricao: 'Tenha 12 skins', icone: 'i_camiseta', ...ate(12, (e) => e.skins.length) },
  { id: 'todas_skins', nome: 'Semana de moda', descricao: 'Compre todas as skins da loja', icone: 'i_camiseta', ...ate(COMPRAVEIS, (e) => SKINS.filter((s) => s.preco && e.skins.includes(s.id)).length) },
  { id: 'reforma', nome: 'Tinta fresca', descricao: 'Compre uma reforma pra horta', icone: 'i_rolo', quando: (e) => e.reformas.length >= 1 },
  { id: 'reformas', nome: 'Obra não termina', descricao: 'Compre todas as reformas', icone: 'i_rolo', ...ate(REFORMAS.length, (e) => e.reformas.length) },
  { id: 'm10', nome: 'Estagiária', descricao: 'Complete 10 missões', icone: 'i_certo', ...ate(10, (e) => e.missao) },
  { id: 'm25', nome: 'Efetivada', descricao: 'Complete 25 missões', icone: 'i_certo', ...ate(25, (e) => e.missao) },
  { id: 'm40', nome: 'Funcionária do século', descricao: 'Complete as 40 missões da fila', icone: 'i_trofeu', ...ate(40, (e) => e.missao) },
  { id: 'propositos', nome: 'Realização pessoal', descricao: `Cumpra os ${PROPOSITOS.length} propósitos`, icone: 'i_coracao', volta: true, ...ate(PROPOSITOS.length, (e) => e.proposito) },
  // tempo, ciclos e achados
  { id: 'tempo', nome: 'Só mais cinco minutos', descricao: 'Jogue por 3 horas no total', icone: 'i_ampulheta', quando: (e) => e.contadores.tempo >= 3 * 3600 },
  { id: 'madrugada', nome: 'Vai dormir', descricao: 'Jogue entre 3h e 5h da manhã', icone: 'raposa_dorme', secreta: true },
  { id: 'voltou', nome: 'Cresceu enquanto você dormia', descricao: 'Volte depois de 8 horas fora', icone: 'i_lua' },
  { id: 'soletrando', nome: 'Soletrando', descricao: 'Veja o nome do jogo escrito de 4 jeitos', icone: 'i_jornal', ...ate(4, (e) => e.grafias.length) },
  { id: 'ortografia', nome: 'Reforma ortográfica', descricao: 'Veja todas as grafias do nome do jogo', icone: 'i_jornal', secreta: true, quando: (e) => e.grafias.length >= TOTAL_GRAFIAS },
  { id: 'placa', nome: 'Eu juro que não era assim', descricao: 'Releia a placa do celeiro depois que ela mudar', icone: 'celeiro_1', secreta: true },
  { id: 'raposa', nome: 'Quem me acordou?', descricao: 'Acorde quem está dormindo', icone: 'raposa_acorda', secreta: true, quando: (e) => e.skins.includes('raposa') },
  { id: 'planilha', nome: 'Reunião às 15h', descricao: 'Esconda a horta atrás de uma planilha', icone: 'i_planilha', secreta: true, quando: (e) => viu(e, 'planilha') },
  { id: 'grupo', nome: 'Mandou no grupo', descricao: 'Mande o jornal ou o cartão no grupo', icone: 'i_jornal', quando: (e) => e.contadores.compartilhou >= 1 },
  { id: 'paz', nome: 'Senta, esfria', descricao: 'Pare de clicar', icone: 'prato_lasanha_abobrinha', secreta: true, quando: (e) => e.contadores.pazes >= 1 },
  { id: 'ciclo2', nome: 'Agora vai ser diferente', descricao: 'Comece o ciclo 2', icone: 'i_semente', secreta: true, quando: (e) => e.ciclo >= 2 },
  { id: 'ciclo5', nome: 'Não foi diferente', descricao: 'Chegue ao ciclo 5', icone: 'i_semente', secreta: true, quando: (e) => e.ciclo >= 5 },
]

export const CONQUISTA: ReadonlyMap<string, Conquista> = new Map(CONQUISTAS.map((c) => [c.id, c]))
