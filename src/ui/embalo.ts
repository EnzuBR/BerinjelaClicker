// Quem está martelando a tela não aperta botão sem querer: nem o "Fugir" no meio da briga, nem o que
// surge embaixo do dedo quando a tela troca. Botão só volta a valer depois de uma pausa.

/** em milissegundos; martelando, um toque vem bem antes disso depois do outro */
const PAUSA = 400

export class Embalo {
  private antes = -Infinity
  /** a tela em que a última batida caiu: briga, conversa, jornal, horta... */
  private onde: string | boolean = false
  /** a última batida foi um ataque, ou veio emendada num */
  private quente = false
  private preso = false

  /** Dedo ou tecla desceu. Devolve se ainda é sobra da tela de antes. */
  bater(agora: number, onde: string | boolean, ataque: boolean): boolean {
    const emendada = agora - this.antes < PAUSA && (this.quente || onde !== this.onde)
    this.preso = emendada && !ataque
    this.quente = emendada || ataque
    this.onde = onde
    this.antes = agora
    return this.preso
  }

  /** Martelar a fazenda é jogar: dali pra um botão, com o outro dedo, ninguém espera. */
  colher(agora: number, onde: string): void {
    this.preso = this.quente = false
    this.onde = onde
    this.antes = agora
  }

  /** O clique que saiu dessa batida vale? Leitor de tela clica sem bater antes, e aí vale. */
  vale(agora: number): boolean {
    return !this.preso || agora - this.antes >= PAUSA
  }
}
