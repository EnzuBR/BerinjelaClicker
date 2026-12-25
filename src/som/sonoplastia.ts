// Liga o que acontece no jogo ao que se ouve.
import { ehNatal } from '../dados/datas'
import { PORTAS } from '../dados/missoes'
import { atoDaRegiao, naCasaDela } from '../dados/regioes'
import { ehSegunda } from '../dados/segunda'
import { SKIN } from '../dados/skins'
import type { EventoLuta } from '../jogo/luta'
import type { EventoJogo, Jogo } from '../jogo/motor'
import { DA_HORTA, type NomeMusica } from './musicas'
import type { Efeito, Som } from './som'

/** Qual música devia estar tocando agora. */
export function musicaDaVez(jogo: Jogo): NomeMusica | null {
  const e = jogo.e
  const daHorta = DA_HORTA[atoDaRegiao(e.regioes)][ehSegunda(e.ciclo) ? 1 : 0]
  const c = jogo.cena
  const l = jogo.luta
  if (l) {
    // na última cozinha a música para quando ela baixa a panela, e volta como caixinha
    if (l.truque === 'ultima' && l.fase >= 2) return l.fase === 2 ? null : 'ultima'
    // acabou: a vinheta toca sozinha, e a música da fazenda volta um pouco antes da pessoa
    const r = jogo.resultado
    if (l.fim) return r && r.total - r.resta > 3 ? daHorta : null
    return !l.chefe || l.truque === 'ultima' ? 'batalha' : l.jeito === 'bravo' ? 'brava' : 'chefe'
  }
  switch (c?.tipo) {
    case 'abertura': return 'ultima'
    case 'final': case 'replantio': return 'final'
    case 'dialogo': if (c.regiao === 11) return e.regioes > 11 ? 'ultima' : null; break
    case 'ato': return null
  }
  return daHorta
}

const DA_LUTA: Partial<Record<EventoLuta['tipo'], Efeito>> = {
  golpeEspecial: 'especial', cura: 'refresco', toin: 'toin', frigideira: 'frigideira', guardaAberta: 'agora', furia: 'furia', arremesso: 'arremesso', estouro: 'estouro', splat: 'splat', contaChegou: 'contaChegou',
  contaPaga: 'contaPaga', espumou: 'espuma', plop: 'plop', barraAlta: 'barraAlta', barraBaixa: 'barraBaixa', luzMudou: 'luz', reprovado: 'reprovado', aviaoVem: 'aviaoVem',
  aviaoHit: 'aviaoHit', aviaoCaiu: 'explosao', veneno: 'veneno', carimbo: 'carimbo', filaErrada: 'erro', imune: 'imune', imunidadeCaiu: 'livre', imunidadeVoltou: 'imune',
  camada: 'camada', mole: 'mole', refrescou: 'refresco', garfada: 'garfada', pratoLimpo: 'limpo', mangia: 'mangia', votacao: 'martelo', vetado: 'carimbo', sancao: 'erro',
  aprovado: 'aprovado', vetouBom: 'erro', baixouPanela: 'silencio', ultimoGolpe: 'silencio', finta: 'finta', caiuNaFinta: 'riso', barraMeio: 'esforco', falhou: 'barraBaixa', repete: 'martelo', fiado: 'contaChegou',
}

export function sonorizar(jogo: Jogo, som: Som): void {
  som.guizos = ehNatal(new Date())
  let segundo = 99
  const rojoes = (): void => { for (let i = 0; i < 14; i++) window.setTimeout(() => som.efeito('fogo'), 700 + i * 420 + Math.random() * 300) }
  jogo.ouvir((ev: EventoJogo) => {
    switch (ev.tipo) {
      case 'colheu':
        som.clique(SKIN.get(jogo.e.skin)?.som ?? 'pop')
        if (ev.critico) som.efeito('critico')
        break
      case 'cutucou': som.clique(SKIN.get(jogo.e.skin)?.som ?? 'pop'); break
      case 'comprou': som.efeito(ev.oque === 'construcao' ? 'comprar' : ev.oque === 'melhoria' ? 'melhoria' : ev.oque === 'gene' ? 'gene' : 'skin'); break
      case 'semSaldo': som.efeito('semSaldo'); break
      case 'missao': som.efeito('missao'); break
      case 'conquista': if (PORTAS.trofeus.aberta(jogo.e)) som.vinheta('conquista'); break
      case 'douradaPegou': som.vinheta('dourada'); break
      case 'douradaFoi': if (ev.guardou) som.efeito('abelhas'); break
      case 'presente': if (ev.primeiro) som.efeito('plop'); break
      case 'pingo': som.efeito('pingo'); break
      case 'bonusFim': som.efeito('bonusFim'); break
      case 'visita': som.efeito('visita'); break
      case 'lutaComecou': segundo = 99; som.efeito('inicioLuta'); break
      case 'luta': {
        const x = ev.ev
        if (x.tipo === 'golpe') {
          som.efeito(x.critico ? 'golpeCritico' : 'golpe')
          som.clique(SKIN.get(jogo.e.skin)?.som ?? 'pop')
        } else if (x.tipo === 'golpeEspecial' && x.seguidos) som.efeito('ponto', x.seguidos)
        else {
          const nome = DA_LUTA[x.tipo]
          if (nome) som.efeito(nome)
        }
        break
      }
      // na casa dela, ganhar é em silêncio
      case 'lutaDecidida': if (!naCasaDela(jogo.luta!.regiao)) som.vinheta(ev.resultado === 'vitoria' ? 'vitoria' : 'derrota'); break
      case 'raposa': som.efeito('raposa'); break
      case 'caso': som.efeito(ev.caso.tipo === 'vendedor' ? 'psiu' : ev.caso.tipo === 'fiscal' ? 'apito' : ev.caso.tipo === 'revanche' ? 'furia' : 'visita'); break
      case 'casoAbriu': som.efeito('abrir'); break
      case 'casoFim': som.efeito(ev.saldo.bom === null ? 'fechar' : !ev.saldo.bom ? 'erro' : ev.saldo.safra ? 'carimbo' : 'contaPaga'); break
      case 'praga': som.efeito('praga'); break
      case 'bicho': som.efeito('plop'); break
      case 'pragaFim': if (!ev.fugiram) som.efeito('limpo'); break
      case 'panetone': som.efeito(ev.ganhou ? 'skin' : ev.valor ? 'garfada' : 'mole'); break
      // a vinheta fica por conta do troféu que vem junto
      case 'zerouLoja': rojoes(); break
      case 'anoNovo': som.vinheta('regiao'); rojoes(); break
      case 'cena': {
        const c = jogo.cena
        if (c?.tipo === 'jornal') som.vinheta('plantao')
        else if (c?.tipo === 'conquista') som.vinheta('regiao')
        else if (c?.tipo === 'ato') som.vinheta('ato')
        else if (c?.tipo === 'placa') som.efeito('placa')
        else if (c) som.efeito('pagina')
        break
      }
    }
  })

  // tique nos cinco segundos finais da batalha. Com a conta na mesa o relógio dispara, e ele junto
  window.setInterval(() => {
    const l = jogo.luta
    if (!l || l.fim || !l.correndo || (l.tempo > 5 && !l.alvos.some((a) => a.tipo === 'conta'))) { segundo = 99; return }
    const s = Math.ceil(l.tempo)
    if (s !== segundo) som.efeito('tempoAcabando')
    segundo = s
  }, 100)
}
