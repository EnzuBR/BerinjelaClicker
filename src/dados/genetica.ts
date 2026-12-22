// Banco Genético: o que as Sementes compram e que sobrevive ao replantio.

export interface Gene {
  id: string
  nome: string
  faz: string
  piada: string
  icone: string
  custo: number
}

export const GENES: Gene[] = [
  { id: 'crioula', nome: 'Semente Crioula', faz: 'O ciclo começa com 10 Mudinhas e 5 Fazendeiros', piada: 'Já nasce devendo favor.', icone: 'c_mudinha', custo: 3 },
  { id: 'noturna', nome: 'Fotossíntese Noturna', faz: 'Com o jogo fechado, a raposa vigia por 8h e a horta rende o dobro', piada: 'A lua assinou o contrato.', icone: 'nuvem_0', custo: 3 },
  { id: 'raiz_forte', nome: 'Raiz Forte', faz: 'Cliques rendem o dobro', piada: 'É a raiz que segura o dedo.', icone: 'i_clique', custo: 4 },
  { id: 'enxerto', nome: 'Enxerto', faz: 'Construções custam 10% menos', piada: 'Fita crepe e fé.', icone: 'i_folha', custo: 5 },
  { id: 'casca_dura', nome: 'Casca Dura', faz: 'A fazenda ataca 50% mais forte', piada: 'Passou pelo grupo da família e sobreviveu.', icone: 'i_coracao', custo: 5 },
  { id: 'polinizacao', nome: 'Polinização', faz: '{Ls} {douradas} aparecem 2x mais', piada: 'As abelhas trabalham por comissão.', icone: 'dourada', custo: 6 },
  { id: 'pular_novela', nome: 'Pular a Novela', faz: 'Cada região tem só uma escaramuça antes do chefe', piada: 'Você já viu essa parte.', icone: 'i_espada', custo: 6 },
  { id: 'memoria', nome: 'Memória de Planta', faz: 'As melhorias de clique não se perdem no replantio', piada: 'O dedo lembra.', icone: 'i_superclique', custo: 7 },
  { id: 'rizoma', nome: 'Rizoma', faz: 'Um galho clica por você 3 vezes por segundo', piada: 'Não pergunte de quem é o galho.', icone: 'pe_0', custo: 8 },
  { id: 'transgenica', nome: 'Transgênica', faz: 'Toda a produção dobra', piada: 'Tem gosto de framboesa. Ninguém sabe por quê.', icone: 'i_berinjela', custo: 10 },
  { id: 'terra_roxa', nome: 'Terra Roxa', faz: 'Toda a produção triplica', piada: 'O nome já existia. Coincidência.', icone: 'c_planeta', custo: 18 },
  { id: 'dna', nome: 'DNA de Beri', faz: 'Cada semente vale o dobro', piada: 'O teste de paternidade deu a horta inteira.', icone: 'i_semente', custo: 30 },
]

/** Cada semente já colhida aumenta a produção pra sempre. */
export const BONUS_POR_SEMENTE = 0.1
