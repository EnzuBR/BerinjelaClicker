// As datas que mudam a fazenda por uns dias. Vale o relógio de quem está jogando, e quem perdeu não perdeu nada.

/** 20261224: serve pra saber se já é outro dia */
export const diaDe = (d: Date): number => d.getFullYear() * 10000 + (d.getMonth() + 1) * 100 + d.getDate()

const dezembro = (d: Date): boolean => d.getMonth() === 11
/** De primeiro de dezembro ao dia 25: enfeite na fazenda e um panetone novo por dia. */
export const ehNatal = (d: Date): boolean => dezembro(d) && d.getDate() <= 25
export const vesperaDaVirada = (d: Date): boolean => dezembro(d) && d.getDate() === 31
export const ehAnoNovo = (d: Date): boolean => d.getMonth() === 0 && d.getDate() === 1
/** Os dias em que ninguém sabe que dia é. */
export const ehRessaca = (d: Date): boolean => dezembro(d) && d.getDate() > 25 && d.getDate() < 31
/** A noite dos fogos, em qualquer ato da história. */
export const noiteDaVirada = (d: Date): boolean => (vesperaDaVirada(d) && d.getHours() >= 19) || (ehAnoNovo(d) && d.getHours() < 5)

/** Segundos até o ano virar. */
export const faltaPraVirar = (d: Date): number => (new Date(d.getFullYear() + 1, 0, 1).getTime() - d.getTime()) / 1000
/** Segundos desde que ele virou. */
export const desdeAVirada = (d: Date): number => (d.getTime() - new Date(d.getFullYear(), 0, 1).getTime()) / 1000

/** Fatias de um panetone. No fundo do primeiro tem um brinde. */
export const FATIAS = 4

/** O que ela fala a cada fatia. O primeiro conjunto é de quem ainda não achou o brinde. */
export const FALAS_DO_PANETONE = {
  estreia: ['Panetone de {l}. É parente, mas distante.', 'Achei uma uva-passa. Já mandei prender.', 'Fruta cristalizada é fruta que viu demais.', 'Tinha um gorro embaixo. Agora é meu.'],
  depois: [
    ['Outro? O Natal é generoso.', 'Só mais uma fatia. Eu disse isso ontem.', 'Segunda-feira eu começo.'],
    ['Esse veio com chocolate. Perdoo tudo.', 'Guardei um pedaço pra raposa. Comi o pedaço da raposa.', 'Quem inventou a uva-passa não tinha amigos.'],
  ],
  acabou: 'Acabou. Amanhã tem outro.',
  acabouDeVez: 'Acabou. Agora, só ano que vem.',
  papel: 'Só sobrou o papel, e eu já lambi.',
}

/** `fatias`: quantas já foram, contando com esta, se ainda `tinha` alguma. `ganhou`: o brinde saiu agora. */
export function falaDoPanetone(fatias: number, tinha: boolean, ganhou: boolean, temBrinde: boolean, hoje: Date): string {
  const f = FALAS_DO_PANETONE
  if (!tinha) return f.papel
  if (ganhou || !temBrinde) return f.estreia[fatias - 1]
  if (fatias >= FATIAS) return hoje.getDate() >= 25 ? f.acabouDeVez : f.acabou
  return f.depois[hoje.getDate() % f.depois.length][fatias - 1]
}

/** Embaixo do "Feliz ano novo". */
export const VOTOS = 'Que seja bem {roxo}.'
