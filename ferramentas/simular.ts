// Jogador robô: mede o ritmo da campanha e calibra a economia.
//   npm run simular               roda a campanha com os números atuais
//   npm run simular -- calibrar   recalcula custos e vidas pros tempos-alvo (com `gravar` junto, escreve em src/dados)
//   npm run simular -- vidas      o mesmo, só pras vidas: os preços ficam como estão
//   npm run simular -- voltas     o mesmo, só pros ciclos depois do primeiro
//   npm run simular -- ciclos     segue jogando depois do replantio
//   npm run simular -- inicio     linha do tempo dos primeiros minutos
import { readFileSync, writeFileSync } from 'node:fs'
import { CONSTRUCOES, QTD_DE_SEMPRE } from '../src/dados/construcoes'
import { MELHORIAS } from '../src/dados/melhorias'
import { DUREZA, REGIOES } from '../src/dados/regioes'
import { sementesDoReplantio } from '../src/jogo/campanha'
import { curto, duracao } from '../src/jogo/numeros'
import { ALVOS_MIN, calibrar, calibrarVoltas, guardaRoupa, replantarPlantando, simularCampanha, type Resultado } from '../src/jogo/robo'

const quer = (nome: string): boolean => process.argv.includes(nome)
const n = (v: number): string => (v < 1e5 ? String(v) : v.toExponential().replace('e+', 'e'))
const DE_SEMPRE = CONSTRUCOES.slice(0, QTD_DE_SEMPRE)
const DUREZA_NO_ARQUIVO = /(DUREZA: number\[\]\[\] = \[\n)[\s\S]*?(\n\]\n)/
/** Uma linha por ciclo, do jeito que fica no arquivo. */
const daDureza = (): string => DUREZA.map((linha) => `  [${linha.join(', ')}],`).join('\n')

if (quer('calibrar') || quer('vidas')) {
  calibrar(undefined, quer('calibrar'))
  console.log('construções')
  for (const c of DE_SEMPRE) console.log(`  ${c.id.padEnd(12)} custo: ${n(c.custo)}, producao: ${n(c.producao)},`)
  console.log('melhorias')
  for (const m of MELHORIAS) if (m.exige.regioes) console.log(`  ${m.id.padEnd(18)} ${n(m.custo)}`)
  console.log('regiões')
  for (const g of REGIOES) console.log(`  ${g.id.padEnd(12)} hp: [${g.hp.map(n).join(', ')}]`)
  console.log(`dureza dos ciclos\n${daDureza()}`)
  if (quer('gravar')) gravar()
}
if (quer('voltas')) {
  calibrarVoltas()
  console.log(`dureza dos ciclos\n${daDureza()}`)
  if (quer('gravar')) trocar('regioes.ts', [[DUREZA_NO_ARQUIVO, daDureza()]])
}

/** Troca só os números, sem mexer no resto do arquivo. */
function trocar(arquivo: string, trocas: [RegExp, string][]): void {
  const caminho = new URL(`../src/dados/${arquivo}`, import.meta.url)
  let texto = readFileSync(caminho, 'utf8')
  for (const [onde, valor] of trocas) {
    if (!onde.test(texto)) throw new Error(`não achei ${onde} em ${arquivo}`)
    texto = texto.replace(onde, `$1${valor}$2`)
  }
  writeFileSync(caminho, texto)
}

function gravar(): void {
  trocar('construcoes.ts', DE_SEMPRE.map((c) => [new RegExp(`(id: '${c.id}'[\\s\\S]*?custo: )[\\d.e]+, producao: [\\d.e]+(,)`), `${n(c.custo)}, producao: ${n(c.producao)}`]))
  trocar('regioes.ts', [
    ...REGIOES.map((g): [RegExp, string] => [new RegExp(`(id: '${g.id}', nome: '[^']*', lugar[\\s\\S]*?hp: \\[)[^\\]]*(\\])`), g.hp.map(n).join(', ')]),
    [DUREZA_NO_ARQUIVO, daDureza()],
  ])
  trocar('melhorias.ts', MELHORIAS.filter((m) => m.exige.regioes).map((m) => {
    const num = m.id.split('_')[1]
    if (m.id.startsWith('pesticida')) return [new RegExp(`(pesticida\\(${num}, '[^']*', )[\\d.e]+(, \\d+\\),)`), n(m.custo)]
    if (m.id.startsWith('turno')) return [new RegExp(`(turno\\(${num}, .*, )[\\d.e]+(, \\d+\\),)`), n(m.custo)]
    if (m.id.startsWith('sin_')) return [new RegExp(`(sinergia\\('${m.id}'.*, )[\\d.e]+(\\),)`), n(m.custo)]
    if (/^(click|super)_/.test(m.id)) return [new RegExp(`(clique\\('${m.id}', '[^']*', '[^']*', )[\\d.e]+(, )`), n(m.custo)]
    return [new RegExp(`(id: '${m.id}'.*?custo: )[\\d.e]+(,)`), n(m.custo)]
  }))
  console.log('gravado em src/dados')
}

function mostrar(r: Resultado): void {
  console.log('\nregião          alvo      chegou    prod/s       clique       chefe        apanhou  construções')
  r.regioes.forEach((t, i) => {
    console.log(
      `${String(i + 1).padStart(2)} ${REGIOES[i].id.padEnd(12)} ${duracao(ALVOS_MIN[i] * 60).padEnd(9)} ${duracao(t.tempo).padEnd(9)} ${curto(t.producao).padEnd(12)} ${curto(t.clique).padEnd(12)} ${curto(t.hp).padEnd(12)} ${String(r.derrotas[i]).padEnd(8)} ${t.construcoes.join(' ')}`,
    )
  })
  const e = r.estado
  console.log(`fim: ${duracao(e.tempoCiclo)}, colhidas ${curto(e.colhidas)} (${e.colhidas.toExponential(2)}), melhorias ${e.melhorias.length}/${MELHORIAS.length}`)
  console.log(`compras ${r.compras}, derrotas pra capanga ${r.tropecos}, maior espera na 1ª hora ${duracao(r.maiorEspera1h)}, depois ${duracao(r.maiorEsperaDepois)}`)
  console.log(`missões ${e.missao}, conquistas ${e.conquistas.length}, sementes ${sementesDoReplantio(e)}`)
  console.log(`gemas ${curto(r.gemas.reduce((a, [, n]) => a + n, 0))}, skins da loja aos ${guardaRoupa(r.gemas).map((t) => duracao(t)).join(', ')}`)
}

const relogio = (t: number, texto: string): void => { if (t < 960) console.log(`${duracao(t).padStart(9)}  ${texto}`) }

for (const semente of quer('ciclos') || quer('inicio') ? [7] : [7, 21, 99, 5, 6]) {
  let r = simularCampanha({ semente, contar: quer('inicio') ? relogio : undefined })
  mostrar(r)
  if (!quer('ciclos')) continue
  for (let c = 2; c <= 8; c++) {
    const n = replantarPlantando(r.estado)
    console.log(`\n===== ciclo ${c}: ${n.sementesTotais} sementes, genes ${n.genes.join(', ')}`)
    r = simularCampanha({ semente: semente + c, estado: n })
    mostrar(r)
  }
}
