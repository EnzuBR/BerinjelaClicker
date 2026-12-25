// O jogo tem uns quatrocentos textos e duzentos sprites. Aqui se garante que nenhum aponta pro vazio.
import { readdirSync, readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import atlas from '../src/arte/atlas.json'
import * as acontecimentos from '../src/dados/acontecimentos'
import { CONQUISTAS, TOTAL_GRAFIAS } from '../src/dados/conquistas'
import { CONSTRUCOES, fraseDa, PRIMEIRO_PRESENTE } from '../src/dados/construcoes'
import { FALAS_DO_PANETONE, falaDoPanetone, FATIAS, VOTOS } from '../src/dados/datas'
import { GENES } from '../src/dados/genetica'
import * as historia from '../src/dados/historia'
import { falar, LEGUMES } from '../src/dados/legumes'
import { MELHORIAS, RAPOSA_DA_LUA } from '../src/dados/melhorias'
import { MISSAO_GUERRA, MISSAO_SKIN, MISSOES, MISSOES_SEM_FIM, PORTAS, PROPOSITOS } from '../src/dados/missoes'
import { GRAFIAS, patente, sortearGrafia } from '../src/dados/nomes'
import { ESTREIA, NOTICIAS, proximaNoticia } from '../src/dados/noticias'
import * as planilha from '../src/dados/planilha'
import { OBRAS, REFORMAS, TINTA_FRESCA } from '../src/dados/reformas'
import { PROPOSTAS, REGIOES } from '../src/dados/regioes'
import * as segunda from '../src/dados/segunda'
import { daPraLevar, SKIN, SKIN_DA_REGIAO, SKINS, SKINS_DO_CICLO } from '../src/dados/skins'
import { recompensaBatalha } from '../src/jogo/campanha'
import { forca } from '../src/jogo/economia'
import { novoEstado, type Estado } from '../src/jogo/estado'
import { sorteador } from '../src/jogo/numeros'

const quadros = new Set(Object.keys(atlas))
const existe = (nome: string): void => expect(quadros.has(nome), `sprite "${nome}"`).toBe(true)
const unicos = (l: { id: string }[]): void => expect(new Set(l.map((x) => x.id)).size).toBe(l.length)
/** a dos ciclos ímpares e a dos pares */
const HISTORIAS = [historia.revolucao(1), historia.revolucao(2)]

/** Junta todo texto que existe dentro de um objeto. */
function textos(v: unknown, saida: string[] = []): string[] {
  if (typeof v === 'string') saida.push(v)
  else if (Array.isArray(v)) v.forEach((x) => textos(x, saida))
  else if (v && typeof v === 'object') Object.values(v).forEach((x) => textos(x, saida))
  return saida
}

describe('missões', () => {
  it('o que a missão pede existe na banca, com o mesmo nome', () => {
    const banca = new Map([...CONSTRUCOES, ...MELHORIAS].map((x) => [x.id, x]))
    const pedidos = [...MISSOES, ...PROPOSITOS].filter((m) => m.item)
    expect(pedidos.length).toBeGreaterThan(15)
    for (const m of pedidos) expect(banca.has(m.item!), m.texto).toBe(true)
    // quem manda comprar uma melhoria usa o nome que está no cartaz
    for (const m of pedidos.filter((o) => MELHORIAS.some((x) => x.id === o.item))) expect(m.texto).toContain(banca.get(m.item!)!.nome)
  })
  it('quem recebe a missão da skin já juntou gema pra mais barata, e só pra ela', () => {
    const juntou = MISSOES.slice(0, MISSAO_SKIN).reduce((a, m) => a + m.premio, 0) + recompensaBatalha(novoEstado(), 0, 0).gemas
    const primeira = daPraLevar(juntou, novoEstado().skins)
    expect(primeira).toBeDefined()
    expect(daPraLevar(juntou, [...novoEstado().skins, primeira!.id])).toBeUndefined()
  })
})

describe('portas trancadas', () => {
  it('no começo estão todas fechadas, e cada uma diz quando abre', () => {
    for (const p of Object.values(PORTAS)) {
      expect(p.aberta(novoEstado())).toBe(false)
      expect(p.quando(novoEstado())).toMatch(/^Abre (na missão|quando) /)
    }
  })
  it('a aba abre na missão que ela prometeu, nem antes nem depois', () => {
    for (const [porta, missao] of [[PORTAS.batalha, MISSAO_GUERRA], [PORTAS.skins, MISSAO_SKIN]] as const) {
      const e = { ...novoEstado(), missao: missao - 1 }
      expect(porta.aberta(e)).toBe(false)
      expect(porta.quando(e)).toBe(`Abre na missão ${missao + 1}. Você está na ${missao}.`)
      expect(porta.aberta({ ...e, missao })).toBe(true)
    }
  })
  it('a estante abre com a primeira chefe, e o banco só depois do fim', () => {
    const e = { ...novoEstado(), regioes: 1 }
    expect(PORTAS.trofeus.aberta(e)).toBe(true)
    expect(PORTAS.trofeus.quando(novoEstado())).toContain(historia.nomeDoChefe(0, 1))
    expect(PORTAS.banco.aberta({ ...e, regioes: REGIOES.length })).toBe(false)
    expect(PORTAS.banco.quando({ ...e, regioes: REGIOES.length })).toContain('replantar')
    expect(PORTAS.banco.aberta({ ...novoEstado(), ciclo: 2 })).toBe(true)
  })
})

describe('textos', () => {
  const tudo = textos([
    CONSTRUCOES, MELHORIAS, RAPOSA_DA_LUA, GENES, CONQUISTAS, MISSOES, MISSOES_SEM_FIM, PROPOSITOS, REGIOES, PROPOSTAS, SKINS, OBRAS, REFORMAS, TINTA_FRESCA, NOTICIAS, ESTREIA, FALAS_DO_PANETONE, VOTOS, HISTORIAS, historia.DIARIO,
    Object.values(planilha), planilha.linhas(novoEstado()), planilha.linhas({ ...novoEstado(), ciclo: 2, regioes: 12 }), planilha.arquivo(2027),
    PRIMEIRO_PRESENTE, CONSTRUCOES.map((c) => [1, 5, 10].map((n) => c.volta?.faz(n, forca(novoEstado())))),
    Object.values(acontecimentos), Object.values(segunda), historia.RECADOS, historia.FIM_EM_PAZ, historia.ULTIMA, historia.CREDITOS, historia.EQUIPE, historia.FIGURANTES,
    Array.from({ length: 13 }, (_, r) => patente(r, 1)),
    Array.from({ length: 6 }, (_, c) => [historia.abertura(c + 1), historia.tituloDoDiario(c + 1), REGIOES.map((_, r) => [historia.dialogo(r, 'antes', c + 1), historia.nomeDoChefe(r, c + 1)])]),
  ])

  it('nenhum marcador fica sem tradução em nenhum ciclo', () => {
    for (const t of tudo) for (let c = 1; c <= 6; c++) expect(falar(t, c)).not.toMatch(/[{}]/)
  })
  it('sem travessão, sem espaço dobrado, sem reticência colada errada', () => {
    for (const t of tudo) {
      expect(t).not.toMatch(/[—–]/)
      expect(t).not.toMatch(/ {2}/)
      expect(t).not.toMatch(/\s[,.!?](\s|$)/)
    }
  })
  it('sem letra que a fonte do jogo não desenha direito', () => {
    // o ordinal sai do tamanho de uma letra comum: "artigo 3o"
    for (const t of tudo) expect(t).not.toMatch(/[ºª°]/)
  })
  it('a roupa de quem está no poder fala do legume da vez, e só as dos depostos têm dono', () => {
    for (const s of SKINS.filter((x) => x.grupo !== 'legumes')) for (const t of textos([s.nome, s.frase, s.falas])) expect(falar(t, 2), s.id).not.toMatch(/berinjela|\bberi\b|lasanha|\broxa\b/i)
  })
  it('nenhuma skin leva o nome de outra, em ciclo nenhum', () => {
    for (let c = 1; c <= 6; c++) expect(new Set(SKINS.map((s) => falar(s.nome, c))).size, `ciclo ${c}`).toBe(SKINS.length)
  })
  it('a primeira partida ouve a abertura limpa, e cada ciclo depois dela emenda do seu jeito', () => {
    const emendas = [1, 2, 3, 4, 5, 6].map((c) => historia.abertura(c).map((q) => q.texto.replace(/^.*?(\.\.\.|mundo\.)/, '')).join('|'))
    expect(emendas[0]).toBe('||')
    expect(new Set(emendas).size).toBe(emendas.length)
  })
  it('cada skin tem assunto de sobra, e cada fala cabe no balão', () => {
    for (const s of SKINS) {
      expect(new Set(s.falas).size, s.id).toBe(s.falas.length)
      expect(s.falas.length, s.id).toBeGreaterThanOrEqual(8)
      for (const t of s.falas) for (const c of [1, 3]) expect(falar(t, c).length, t).toBeLessThanOrEqual(60)
    }
  })
  it('o chefe no meio da frase leva artigo, e quem não tem fica só com o nome', () => {
    const frases = REGIOES.map((_, r) => historia.chefeNaFrase(r, 1))
    expect(frases[0]).toBe('a Dona Neide')
    expect(frases[2]).toBe('o Garçom Jair')
    expect(frases[9]).toBe('La Nonna')
    expect(frases[5]).toBe('os Três Jurados')
    expect(historia.chefeNaFrase(5, 2)).toBe('os Três Jurados Roxos')
  })
  it('a banca muda de conversa com a melhoria comprada e com o ato', () => {
    const [mudinha] = CONSTRUCOES
    const diz = (regioes: number, melhorias: string[], ciclo = 1): string => fraseDa(mudinha, { ciclo, regioes, melhorias })
    const ditas = [diz(0, []), diz(0, ['mudinha_1']), diz(3, ['mudinha_1', 'mudinha_3']), diz(4, ['mudinha_1']), diz(12, ['mudinha_1'])]
    expect(new Set(ditas).size).toBe(ditas.length)
    expect(ditas[0]).toBe(mudinha.frase)
    // na segunda história o bairro fala igual, e cada ato diz outra coisa
    expect(diz(3, ['mudinha_1'], 2)).toBe(ditas[1])
    expect(new Set([...ditas, diz(4, ['mudinha_1'], 2), diz(12, ['mudinha_1'], 2)]).size).toBe(ditas.length + 2)
    expect(diz(12, ['mudinha_1'], 3)).toBe(ditas[4])
    expect(Object.keys(segunda.NA_BANCA).sort()).toEqual(CONSTRUCOES.map((c) => c.id).sort())
    // as melhorias citadas existem, e os atos vêm depois delas
    for (const c of CONSTRUCOES) for (const [quando] of c.viradas ?? []) if (typeof quando === 'string') expect(MELHORIAS.some((m) => m.id === quando), quando).toBe(true)
  })
  it('concorda com o legume no poder', () => {
    expect(falar('{A} {n} e {as} {ls} {roxas}', 1)).toBe('A Beri e as berinjelas roxas')
    expect(falar('{Nenhuma} {l} vai pra panela', 4)).toBe('Nenhum chuchu vai pra panela')
    expect(falar('{Uma} {l} {dourada}', 5)).toBe('Um jiló dourado')
    expect(falar('{A_seguinte} e {as_seguintes}', 5)).toBe('A berinjela e as berinjelas')
    expect(falar('Entra, {minha filha|meu filho}. REPROVAD{A}!', 1)).toBe('Entra, minha filha. REPROVADA!')
    expect(falar('Entra, {minha filha|meu filho}. REPROVAD{A}!', 4)).toBe('Entra, meu filho. REPROVADO!')
    expect([1, 2, 3, 4, 5].map((c) => falar('{roxos}', c))).toEqual(['roxos', 'verdes', 'carmim', 'verde-claros', 'laranja'])
  })
  it('ninguém chama o chuchu de minha filha', () => {
    const noFeminino = /minha filha|guerreira|moça\?|magrinha|figlia|tá cansada|freguesa brava|convocada|reprovada|eliminada|candidata|ótima|(a|à|da) ré( |$)|dona d[ao] (cozinha|terra|mundo)|rainha da/i
    for (const t of tudo) for (const c of [4, 5]) expect(falar(t, c)).not.toMatch(noFeminino)
  })
  it('notícia sempre cabe em duas linhas de celular', () => {
    for (const n of NOTICIAS) expect(falar(n.texto, 3).length, n.texto).toBeLessThanOrEqual(100)
  })
  it('sempre existe notícia nova pra dar, em qualquer ponto da história', () => {
    const r = sorteador(4)
    for (const ciclo of [1, 2]) for (const hoje of [new Date(2026, 5, 1), new Date(2026, 11, 24), new Date(2026, 11, 28), new Date(2026, 11, 31), new Date(2027, 0, 1)]) for (let regioes = 0; regioes <= 12; regioes++) {
      const e = { ...novoEstado(), ciclo, regioes }
      const recentes: string[] = []
      for (let i = 0; i < 15; i++) recentes.push(proximaNoticia(e, recentes, r, hoje))
      expect(new Set(recentes).size).toBe(15)
    }
  })
  it('notícia de fim de ano só sai no fim do ano', () => {
    const e = { ...novoEstado(), regioes: 9, melhorias: ['raposa'] }
    const cabem = (...d: [number, number, number]): string[] => NOTICIAS.filter((n) => n.quando?.(e, new Date(...d)) ?? true).map((n) => n.texto)
    const normal = new Set(cabem(2026, 5, 1))
    for (const t of normal) expect(t).not.toMatch(/natal|noel|panetone|ano novo/i)
    for (const dia of [[2026, 11, 1], [2026, 11, 25], [2026, 11, 28], [2026, 11, 31], [2027, 0, 1]] as [number, number, number][]) {
      expect(cabem(...dia).filter((t) => !normal.has(t)).length, dia.join('/')).toBeGreaterThanOrEqual(3)
    }
    expect(cabem(2027, 0, 2)).toHaveLength(normal.size)
  })
  it('cada fatia do panetone tem o que dizer, em qualquer dia', () => {
    for (let dia = 1; dia <= 25; dia++) for (let f = 1; f <= FATIAS; f++) for (const tem of [true, false]) {
      expect(falaDoPanetone(f, true, false, tem, new Date(2026, 11, dia)), `${dia}/${f}`).toBeTruthy()
    }
  })
  it('troféu de contar abre no número que ele promete', () => {
    const GRANDES: Record<string, number> = { milhão: 1e6, bilhão: 1e9, trilhão: 1e12, quatrilhão: 1e15, quintilhão: 1e18 }
    const deContar = CONQUISTAS.filter((c) => c.alvo)
    expect(deContar.length).toBeGreaterThan(40)
    for (const c of deContar) {
      const n = c.descricao.match(/([\d.]+)(?: (\S+lhão))?/)
      if (n) expect(Number(n[1].replaceAll('.', '')) * (GRANDES[n[2]] ?? 1), c.id).toBe(c.alvo)
      // quem ainda não fez nada não ganha, e vê que não fez
      expect(c.conta!(novoEstado()), c.id).toBeLessThan(c.alvo!)
    }
  })
  it('as grafias batem com a conquista e não se repetem em seguida', () => {
    expect(new Set(GRAFIAS).size).toBe(TOTAL_GRAFIAS)
    const r = sorteador(1)
    let ultima = ''
    for (let i = 0; i < 50; i++) {
      const g = sortearGrafia('berinjela', ultima, r)
      expect(g).not.toBe(ultima)
      ultima = g
    }
    for (const l of LEGUMES) expect(sortearGrafia(l.id, undefined, r)).toBeTruthy()
    // quem abre o jogo uma vez por grafia vê todas, sem precisar de sorte
    const vistas: string[] = []
    for (const _ of GRAFIAS) vistas.push(sortearGrafia('berinjela', vistas[vistas.length - 1], r, vistas))
    expect(new Set(vistas).size).toBe(GRAFIAS.length)
  })
  it('quem volta de longe lê o placar, se está perdendo, o começo da última página do diário ou o que tinha pra fazer', () => {
    const onde = (ciclo: number, regioes: number): string => historia.ondeParou({ ...novoEstado(), ciclo, regioes })
    expect(onde(1, 5)).toBe('Ela leu o seu diário. Parou em "Contratei um assessor."')
    expect(onde(2, 5)).toBe('Ela leu o seu diário. Parou em "Contratei uma consultora."')
    expect(onde(3, 5)).toBe('A sua lista dizia "Clique na Beta 10 vezes". Ela achou melhor esperar por você.')
    // a mesma pessoa, saindo e voltando sem mexer em nada: ela não repete assunto
    const e = { ...novoEstado(), regioes: 3, etapa: 3, apanhou: 2, missao: 24 }
    expect(Array.from({ length: 4 }, () => historia.ondeParou(e))).toEqual([
      'O placar ela deixou como estava: Chef Gaston 2, você 0.',
      'Ela leu o seu diário. Parou em "Festa. Fiz um discurso em cima da mesa bamba."',
      'A sua lista dizia "Derrote o Kléber Fit". Ela achou melhor esperar por você.',
      '',
    ])
    // apanhou de novo: o placar é outro
    e.apanhou++
    expect(historia.ondeParou(e)).toContain('Chef Gaston 3')
    for (const ciclo of [1, 2]) {
      const paginas = REGIOES.map((_, r) => onde(ciclo, r))
      expect(new Set(paginas).size).toBe(REGIOES.length)
      for (const p of paginas) expect(p, p).toMatch(/^Ela leu o seu diário\. Parou em "[A-Z][^~_]{10,60}[.?!]"$/)
    }
  })
  it('todo chefe manda alguém chamar pra briga, menos a da última cozinha', () => {
    REGIOES.forEach((_, r) => {
      const { id, fala } = historia.visitante(r, 3)
      expect(REGIOES[r].inimigos.some((i) => i.id === id)).toBe(true)
      expect(Boolean(fala)).toBe(r < REGIOES.length - 1)
    })
    expect(historia.visitante(4, 3, true).id).toBe(REGIOES[4].inimigos[0].id)
  })
  it('quem vem conversar abre a conversa, e tem assunto em cada região', () => {
    for (const { prosas } of HISTORIAS) {
      expect(prosas).toHaveLength(REGIOES.length)
      for (const { falas } of prosas) {
        expect(falas[0].quem).toBe('chefe')
        expect(falas.some((f) => f.quem === 'beri')).toBe(true)
        // quatro linhas de balão na tela mais estreita
        for (const f of falas) expect(falar(f.texto, 3).length, f.texto).toBeLessThanOrEqual(80)
      }
    }
  })
  it('o que se grita de longe sai do jeito que está escrito', () => {
    const revanches = REGIOES.flatMap(({ chefe }) => chefe.volta?.chamada ?? [])
    for (const t of [...acontecimentos.JUCA.chamadas, acontecimentos.FISCAL.chamada, acontecimentos.REVANCHE.chamada, ...revanches]) expect(t).not.toContain('{')
  })
  it('existe conversa pra cada chefe, capa e grito pra cada região que cai antes do fim, duas páginas de diário a mais e um emprego pra cada chefe', () => {
    for (const { capas, conversas, gritos, fim } of HISTORIAS) {
      expect(conversas).toHaveLength(REGIOES.length)
      expect(capas).toHaveLength(REGIOES.length - 1)
      expect(gritos).toHaveLength(REGIOES.length - 1)
      // a última cena tem um desenho pra cada tela
      expect(fim.map((t) => t.cena)).toEqual(['globo', 'jantar', 'jantar', 'jantar'])
    }
    expect(historia.DIARIO).toHaveLength(REGIOES.length + 2)
    expect(historia.EQUIPE).toHaveLength(REGIOES.length)
  })
})

describe('a planilha do chefe', () => {
  const linha = (e: Estado, nome: string): number => planilha.linhas(e).findIndex((l) => l.celulas[0]?.[0] === nome)
  it('toda construção tem um setor, e só aparece o que a banca já vende', () => {
    expect(Object.keys(planilha.SETORES).sort()).toEqual(CONSTRUCOES.map((c) => c.id).sort())
    const setores = (parte: Partial<Estado>): number => planilha.linhas({ ...novoEstado(), ...parte }).filter((l) => l.qual !== undefined).length
    expect([setores({}), setores({ regioes: 3 }), setores({ regioes: 12 }), setores({ regioes: 12, ciclo: 2 })]).toEqual([2, 5, 12, 16])
  })
  it('a soma fecha, e as fórmulas falam da linha em que estão', () => {
    const e = { ...novoEstado(), regioes: 3, berinjelas: 1234, gemas: 700 }
    ;[40, 30, 5, 2, 1].forEach((n, i) => { e.construcoes[i] = n })
    const l = planilha.linhas(e)
    const total = linha(e, 'Total')
    expect(l[total].celulas[2]).toEqual(['78', `=SOMA(C2:C${total})`])
    expect(l[total - 1].celulas[2][0]).toBe('1')
    const caixa = linha(e, 'Caixa 2')
    expect(l[caixa].celulas[1]).toEqual(['700', `=OCULTAR(B${caixa + 1})`])
    const concorrente = linha(e, 'Concorrência')
    expect(l[concorrente].celulas[1]).toEqual([historia.nomeDoInimigo(3, 0, 1), `=PROCV("ponto fraco";B${concorrente + 1};FALSO)`])
    l.forEach(({ qual, celulas }, i) => { if (qual !== undefined) expect(celulas[3][1]).toBe(`=C${i + 1}*HORA_EXTRA("sem pagar")`) })
    // o cursor começa na conta de verdade
    expect(l.filter((x) => x.aqui).map((x) => x.celulas[1][0])).toEqual(['1.234'])
  })
  it('a concorrência conta como andam as brigas', () => {
    const diz = (parte: Partial<Estado>): string[] => { const e = { ...novoEstado(), ...parte }; return planilha.linhas(e)[linha(e, 'Concorrência')].celulas.slice(1).map(([t]) => t) }
    expect(diz({})[1]).toBe('Em negociação.')
    expect(diz({ apanhou: 1 })[1]).toBe('Uma reunião ruim.')
    expect(diz({ apanhou: 3 })[1]).toBe('3 reuniões ruins.')
    expect(diz({ regioes: 12, apanhou: 3 })).toEqual(['Todos contratados', 'Comprada.'])
  })
})

describe('sprites', () => {
  it('ids não se repetem', () => {
    ;[CONSTRUCOES, MELHORIAS, GENES, CONQUISTAS, SKINS, REGIOES].forEach(unicos)
    // negócio e fiscalização dividem a mesma lista do que já se viu, com quem veio trazer
    unicos([...Object.values(acontecimentos.NEGOCIOS).flat(), ...Object.values(acontecimentos.FISCALIZACOES).flat(), ...['praga', 'vendedor', 'fiscal', 'prosa', 'revanche', ...REGIOES.map((_, r) => `volta_${r}`)].map((id) => ({ id }))])
  })
  it('todo ícone existe no atlas', () => {
    CONSTRUCOES.forEach((c) => existe(c.sprite))
    MELHORIAS.forEach((m) => existe(m.icone))
    GENES.forEach((g) => existe(g.icone))
    CONQUISTAS.forEach((c) => existe(c.icone))
    existe('i_gorro')
    for (let i = 0; i <= FATIAS; i++) existe(`panetone_${i}`)
  })
  it('todo ícone que a tela pede pelo nome existe', () => {
    const telas = readdirSync('src/ui').map((f) => readFileSync(`src/ui/${f}`, 'utf8')).join()
    const pedidos = new Set(telas.match(/(?<=')i_[a-z_0-9]+(?=')|(?<=nome=")[a-z_0-9]+(?=")/g))
    expect(pedidos.size).toBeGreaterThan(20)
    pedidos.forEach(existe)
  })
  it('todo inimigo e chefe existe, com a pose de derrota', () => {
    for (const g of REGIOES) {
      g.inimigos.forEach((i) => existe(`inimigo_${i.id}`))
      existe(g.chefe.sprite)
    }
    for (const { conversas } of HISTORIAS) for (const c of conversas) for (const f of [...c.antes, ...c.depois]) if (f.sprite) existe(f.sprite)
  })
  it('todo chefe tem uma pegadinha pra quem volta, menos a da última cozinha, e o que ela põe na tela existe', () => {
    for (const { chefe } of REGIOES) {
      expect(Boolean(chefe.torcida), chefe.nome).toBe(chefe.truque !== 'ultima')
      expect(Boolean(chefe.volta), chefe.nome).toBe(chefe.truque !== 'ultima')
    }
    ;['neide_finge', 'kleber_meio', 'conta_1', 'conta_2', 'espuminha', 'i_tampinha'].forEach(existe)
  })
  it('quem aparece na horta tem desenho', () => {
    for (const { prosas } of HISTORIAS) for (const { quem } of prosas) existe(`visita_${quem}`)
    ;['visita_juca', 'visita_fiscal_0', 'visita_fiscal_1', 'visita_fiscal_2', 'p_gota', 'i_clique', 'cadeira', 'cadeira_cachecol'].forEach(existe)
    for (const ato of [0, 1, 2]) for (const pose of [0, 1]) existe(`praga_${ato}_${pose}`)
  })
  it('toda skin tem corpo, fantasia, rosto e partícula', () => {
    for (const s of SKINS) {
      if (s.corpo) existe(`corpo_${s.corpo}_alegre`)
      if (s.fantasia) expect(quadros.has(`skin_${s.fantasia}_frente`) || quadros.has(`skin_${s.fantasia}_tras`), s.id).toBe(true)
      if (s.rosto) existe(`rosto_${s.rosto}`)
      s.particulas.forEach(existe)
      expect(s.preco !== null || s.como, s.id).toBeTruthy()
      // o que não se anuncia precisa dizer alguma coisa a quem achou
      expect(Boolean(s.achou), s.id).toBe(s.grupo === 'secretas')
    }
    for (const id of [...Object.values(SKIN_DA_REGIAO), ...Object.values(SKINS_DO_CICLO).flat()]) expect(SKIN.has(id)).toBe(true)
    for (const l of LEGUMES) existe(`corpo_${l.corpo}_alegre`)
  })
})
