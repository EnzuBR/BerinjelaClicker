// A planilha que entra na frente do jogo quando o chefe passa. É a única tela fora do estilo da casa, e de propósito.
// Dá pra jogar por ela: clicar numa célula colhe, e clicar num preço contrata.
import { useEffect, useLayoutEffect, useRef, useState } from 'preact/hooks'
import { arquivo, CONTRATA, FOLHA_2, FOLHAS, linhas, MENUS, PERDIDA, STATUS, type Linha } from '../dados/planilha'
import * as eco from '../jogo/economia'
import { curto } from '../jogo/numeros'
import { app, disfarcar, fala, useTique } from './vivo'

const LETRAS = [...'ABCDEFGHIJKLMNOPQRSTUVWXYZ']
const ALTURA = 60
/** O ícone da aba do navegador também troca de roupa. */
const ICONE = `data:image/svg+xml,${encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 16 16"><path fill="#fff" stroke="#5f6b7a" d="M1.5 1.5h13v13h-13zM1.5 5.5h13M1.5 10.5h13M6.5 1.5v13"/></svg>')}`
const ANDA: Record<string, [l: number, c: number]> = { ArrowUp: [-1, 0], ArrowDown: [1, 0], Enter: [1, 0], ArrowLeft: [0, -1], ArrowRight: [0, 1], Tab: [0, 1] }

/** O navegador inteiro entra no disfarce: o nome e o ícone da aba também. Na volta, tudo e o foco estão onde estavam. */
function useDisfarce(nome: string): void {
  useLayoutEffect(() => {
    const icone = document.querySelector<HTMLLinkElement>('link[rel="icon"]')!
    const { href, type } = icone
    const { title } = document
    const foco = document.activeElement as HTMLElement | null
    document.title = nome
    Object.assign(icone, { type: 'image/svg+xml', href: ICONE })
    return () => {
      document.title = title
      Object.assign(icone, { type, href })
      foco?.focus?.({ preventScroll: true })
    }
  }, [])
}

/** Quanta gente tem em cada setor. É o que faz uma planilha parecer trabalho. */
function Grafico({ setores }: { setores: Linha[] }) {
  const { construcoes } = app.jogo.e
  const gente = setores.map(({ qual }) => construcoes[qual!])
  const mais = Math.max(1, ...gente)
  return (
    <figure class="planilha-grafico">
      <figcaption>Equipe por setor</figcaption>
      <dl>{setores.map(({ celulas }, i) => <div key={i}><dt>{celulas[0][0]}</dt><dd><i style={{ width: `${(gente[i] / mais) * 100}%` }} />{curto(gente[i])}</dd></div>)}</dl>
    </figure>
  )
}

export function Planilha() {
  useTique('lento')
  const { jogo } = app
  const nome = arquivo(new Date(jogo.agora()).getFullYear())
  useDisfarce(nome)
  const grade = useRef<HTMLDivElement>(null)
  const [folha, setFolha] = useState(0)
  const cheias: Linha[] = folha ? [{ celulas: [[FOLHA_2]] }] : linhas(jogo.e)
  const [{ l, c }, setCursor] = useState(() => ({ l: cheias.findIndex((x) => x.aqui), c: 1 }))
  const [diz, setDiz] = useState(STATUS.pronto)
  const [extras, setExtras] = useState(0)

  const celula = (y: number, x: number): [string, string?] => (!folha && y === PERDIDA.l && x === PERDIDA.c ? [PERDIDA.texto] : cheias[y]?.celulas[x] ?? [''])
  const usar = (y: number, x: number): void => {
    setCursor({ l: y, c: x })
    const qual = x === CONTRATA ? cheias[y]?.qual : undefined
    // na capa, na briga e no meio da conversa ela é só fachada
    const vale = !jogo.noTitulo && !jogo.luta && !jogo.cena
    if (vale && qual !== undefined) return setDiz(eco.cabem(jogo.e, qual) <= 0 ? STATUS.completo : jogo.comprarConstrucao(qual, 1) ? STATUS.contratou : STATUS.semVerba)
    setDiz(STATUS.pronto)
    if (!vale) return
    jogo.clicar()
    setExtras(extras + 1)
  }
  const teclar = (ev: KeyboardEvent): void => {
    if (ev.ctrlKey || ev.metaKey || ev.altKey) return
    // o jogo está atrás e não pode ouvir nada
    ev.stopPropagation()
    const passo = ANDA[ev.key]
    if (passo) {
      const s = ev.shiftKey && (ev.key === 'Tab' || ev.key === 'Enter') ? -1 : 1
      const [y, x] = [Math.min(ALTURA - 1, Math.max(0, l + passo[0] * s)), Math.min(LETRAS.length - 1, Math.max(0, c + passo[1] * s))]
      setCursor({ l: y, c: x })
      grade.current!.querySelector('tbody')!.rows[y].cells[x + 1].scrollIntoView({ block: 'nearest', inline: 'nearest' })
    } else if (ev.key === 'Escape' || ev.key === 'p' || ev.key === 'P') {
      if (!ev.repeat) disfarcar(false)
    } else if (ev.key === ' ') {
      if (!ev.repeat) usar(l, c)
    } else if (ev.key.length === 1) setDiz(STATUS.digitou)
    else return
    ev.preventDefault()
  }
  const ouvir = useRef(teclar)
  ouvir.current = teclar
  useEffect(() => {
    grade.current!.focus()
    const tecla = (ev: KeyboardEvent): void => ouvir.current(ev)
    window.addEventListener('keydown', tecla, true)
    return () => window.removeEventListener('keydown', tecla, true)
  }, [])

  const [texto, formula] = celula(l, c)
  return (
    <div class="planilha" role="dialog" aria-modal="true" aria-label="Planilha de fachada. Aperte Esc pra voltar pro jogo.">
      <header><strong>{nome}</strong><button type="button" aria-label="Voltar pro jogo" onClick={() => disfarcar(false)}>×</button></header>
      <nav aria-label="Menus">{MENUS.map(([menu, responde]) => <button key={menu} type="button" onClick={() => setDiz(responde)}>{menu}</button>)}</nav>
      <p class="planilha-formula"><b>{LETRAS[c]}{l + 1}</b><i>fx</i><span>{fala(formula ?? texto)}</span></p>
      <div class="planilha-grade" ref={grade} tabIndex={-1}>
        <table
          onClick={(ev) => {
            const td = (ev.target as Element).closest('td')
            if (td) usar((td.parentElement as HTMLTableRowElement).rowIndex - 1, td.cellIndex - 1)
          }}
        >
          <thead><tr><th />{LETRAS.map((letra, x) => <th key={letra} class={x === c ? 'ali' : ''}>{letra}</th>)}</tr></thead>
          <tbody>
            {Array.from({ length: ALTURA }, (_, y) => (
              <tr key={y} class={cheias[y]?.tipo && `planilha-${cheias[y].tipo}`}>
                <th class={y === l ? 'ali' : ''}>{y + 1}</th>
                {LETRAS.map((letra, x) => {
                  const [t] = celula(y, x)
                  const qual = x === CONTRATA ? cheias[y]?.qual : undefined
                  const cabe = qual !== undefined && eco.cabem(jogo.e, qual) > 0 && jogo.e.berinjelas >= eco.custoConstrucao(jogo.e, qual)
                  return <td key={letra} class={[y === l && x === c && 'aqui', cabe && 'cabe', t.startsWith('#') && 'erro'].filter(Boolean).join(' ')}>{fala(t)}</td>
                })}
              </tr>
            ))}
          </tbody>
        </table>
        {!folha && <Grafico setores={cheias.filter((x) => x.qual !== undefined)} />}
      </div>
      <nav class="planilha-folhas" aria-label="Folhas">
        {FOLHAS.map((f, i) => (
          <button key={f} type="button" aria-current={i === folha ? 'page' : undefined} onClick={() => { if (i === FOLHAS.length - 1) return disfarcar(false); setFolha(i); setCursor({ l: 0, c: 0 }); setDiz(STATUS.pronto) }}>{f}</button>
        ))}
      </nav>
      <footer><span role="status">{diz}</span><span>Horas extras: {curto(extras)}</span></footer>
    </div>
  )
}
