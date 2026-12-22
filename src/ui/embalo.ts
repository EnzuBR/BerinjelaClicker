// Quem está martelando a tela não aperta botão sem querer: nem o "Fugir" no meio da briga,
// nem o que surge embaixo do dedo quando ela começa ou acaba. Botão só volta a valer depois de uma pausa.

/** em milissegundos; martelando, um toque vem bem antes disso depois do outro */
const PAUSA = 400

export class Embalo {
  private antes = -Infinity
  private naBriga = false
  /** a última batida foi um ataque, ou veio emendada num */
  private quente = false
  private preso = false

  /** Dedo ou tecla desceu. Devolve se ainda é sobra da briga. */
  bater(agora: number, naBriga: boolean, ataque: boolean): boolean {
    const emendada = agora - this.antes < PAUSA && (this.quente || naBriga !== this.naBriga)
    this.preso = emendada && !ataque
    this.quente = emendada || ataque
    this.naBriga = naBriga
    this.antes = agora
    return this.preso
  }

  /** O clique que saiu dessa batida vale? Leitor de tela clica sem bater antes, e aí vale. */
  vale(agora: number): boolean {
    return !this.preso || agora - this.antes >= PAUSA
  }
}
