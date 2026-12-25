// O que cada tecla faz, e onde o foco entra quando a página troca.
import { useEffect } from 'preact/hooks'
import { alternarMudo } from './Mais'
import { app, disfarcar, largarBriga, ui } from './vivo'
import { voltarUm } from './volta'

/** Onde o espaço tem outro serviço. No resto da tela ele é da horta e da briga, mesmo com um botão em foco: esse se aperta com o Enter. */
const COM_SERVICO = 'input, textarea, .desfecho button, .caso button'

/** Esta tecla aperta o que está em foco? */
export const aperta = (ev: KeyboardEvent): boolean => ev.key === 'Enter' || (ev.key === ' ' && (ev.target as Element).closest(COM_SERVICO) !== null)

/** Entra na página pelo primeiro item dela. Onde não tem o que apertar o foco fica na própria página, e as setas rolam. */
export function focarPagina(): void {
  const pagina = document.querySelector<HTMLElement>('.conteudo')
  if (!pagina) return
  const primeiro = pagina.querySelector<HTMLElement>('.cartaz, button.item') ?? [...pagina.querySelectorAll<HTMLElement>('button, input')].find((el) => el.offsetParent)
  ;(primeiro ?? pagina).focus()
}

/** Nas araras a seta anda de peça em peça. Da primeira fila ela sobe pro provador, e de lá desce pra peça que está nele. */
function vizinha(el: HTMLElement, seta: string): HTMLElement | null {
  const pecas = [...document.querySelectorAll<HTMLElement>('.cabide')]
  const i = pecas.indexOf(el)
  if (i < 0) return seta === 'ArrowDown' ? document.querySelector('.cabide[aria-pressed=true]') : null
  if (seta === 'ArrowLeft' || seta === 'ArrowRight') return pecas[seta === 'ArrowLeft' ? i - 1 : i + 1] ?? null
  const { x, y } = el.getBoundingClientRect()
  let perto = Infinity
  let melhor = seta === 'ArrowUp' ? document.querySelector<HTMLElement>('.provador .botao') : null
  for (const c of pecas) {
    const r = c.getBoundingClientRect()
    const dy = seta === 'ArrowUp' ? y - r.y : r.y - y
    const d = dy * 100 + Math.abs(r.x - x)
    if (dy < 4 || d >= perto) continue
    perto = d
    melhor = c
  }
  return melhor
}

/** Atalhos que valem em qualquer lugar, menos dentro de campo de texto. `abrirAba` devolve false se ela ainda está trancada. */
export function useTeclado(abrirAba: (n: number) => boolean): void {
  useEffect(() => {
    const desceu = (ev: KeyboardEvent): void => {
      const { jogo } = app
      const alvo = ev.target as HTMLElement
      if (ev.ctrlKey || ev.metaKey || ev.altKey || ui.outraAba) return
      const tecla = ev.key.toLowerCase()
      // o chefe não espera: esta vale na capa, no meio da briga e no meio da conversa
      if (tecla === 'p' && !ev.repeat && !alvo.closest('textarea')) return disfarcar(true)
      if (jogo.noTitulo) return
      if (tecla === 'escape') {
        if (voltarUm()) return
        // sem nada aberto, solta a banca. No meio da briga, com a banca já solta, é o "Fugir"
        if (jogo.luta && !jogo.luta.fim && !alvo.closest('button, a, input')) largarBriga()
        else alvo.blur()
        return
      }
      if (jogo.cena || alvo.closest('textarea')) return
      if (tecla === ' ') {
        if (aperta(ev)) return
        ev.preventDefault()
        if (!ev.repeat) jogo.clicar()
      } else if (tecla === 'x') { if (!ev.repeat) jogo.clicarAlvo() } else if (tecla === 'm') alternarMudo()
      else if (tecla >= '1' && tecla <= '5') { if (abrirAba(Number(tecla) - 1)) requestAnimationFrame(focarPagina) } else if (tecla.startsWith('arrow') && alvo.matches('.cabide, .provador .botao')) {
        const outra = vizinha(alvo, ev.key)
        if (!outra) return
        ev.preventDefault()
        outra.focus()
      }
    }
    // o Firefox só aperta o botão quando a tecla sobe
    const subiu = (ev: KeyboardEvent): void => { if (ev.key === ' ' && !ui.outraAba && !app.jogo.noTitulo && !app.jogo.cena && !aperta(ev)) ev.preventDefault() }
    window.addEventListener('keydown', desceu)
    window.addEventListener('keyup', subiu)
    return () => {
      window.removeEventListener('keydown', desceu)
      window.removeEventListener('keyup', subiu)
    }
  }, [])
}
