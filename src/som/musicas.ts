// As músicas. Todas originais, compostas pra v2 e escritas em MML (ver mml.ts).
// O tema da revolução aparece três vezes: baião no bairro, marcha no Brasil e arrastado, em menor, no mundo.
export type Voz = 'sanfona' | 'flauta' | 'corneta' | 'baixo' | 'caixinha' | 'fundo' | 'dedilhado'

export interface Canal {
  voz: Voz
  volume: number
  notas: string
}
export interface Musica {
  bpm: number
  canais: Canal[]
  bateria?: string[]
  /** semitons pra cima ou pra baixo */
  transpor?: number
}

export type NomeMusica = 'bairro' | 'brasil' | 'mundo' | 'batalha' | 'chefe' | 'brava' | 'ultima' | 'final'

// ------------------------------------------------------------------ ato 1: baião em sol, com o dó sustenido que ele merece
const BAIAO = 'T..T..t.T..T..t.'
const TRIANGULO = 'h.Hhh.Hhh.Hhh.Hh'
const bairro: Musica = {
  bpm: 112,
  canais: [
    {
      voz: 'sanfona', volume: 0.5, notas: `
      o4 l8 d g g16a16 b a g e d | g. a16 b >d< b4 r4 | f a >c< a f g a4 | g4 d d16e16 g4 r4 |
      d g g16a16 b a g e d | g. a16 b >c+ d4 e4 | f e d c< b a g a | g2 r4 d16e16g16a16 |
      b4. b16a16 g4 a4 | >c4. c16<b16 a4 g4 | b4. b16>c16 d4< b4 | a2 r8 d8 e8 g8 |
      b4. b16a16 g4 a4 | >c4 e4 d4 c4< | b8 a8 g8 a8 b8 >c+8 d4< | g2 r2 |`,
    },
    {
      voz: 'flauta', volume: 0.26, notas: `
      o3 l8 b >d d16f16 g f d c< b | >d. f16 g b g4 r4 | c f a f c e f4 | d4< b b16>c16 d4 r4 |
      <b >d d16f16 g f d c< b | >d. f16 g a b4 >c4 | d c< b a g f d f | d2 r2 |
      g4. g16f+16 e4 f+4 | e4. e16e16 e4 e4 | g4. g16a16 b4 g4 | f+2 r2 |
      g4. g16f+16 e4 f+4 | e4 g4 b4 a4 | g8 f+8 e8 f+8 g8 a8 b4 | d2 r2 |`,
    },
    {
      voz: 'baixo', volume: 0.62, notas: `
      o2 [g8.g8.>d8<]4 [f8.f8.>c8<]2 [g8.g8.>d8<]2
      [g8.g8.>d8<]4 f8.f8.>c8< d8.d8.a8 [g8.g8.>d8<]2
      [e8.e8.b8]2 [c8.c8.g8]2 [g8.g8.>d8<]2 [d8.d8.a8]2
      [e8.e8.b8]2 [c8.c8.g8]2 g8.g8.>d8< d8.d8.a8 g8.g8.>d8< g4 r4`,
    },
  ],
  bateria: [
    `[${BAIAO}]7 T..T..t.ttT.ttT. [${BAIAO}]7 T..T..t.T.t.tttt`,
    `[${TRIANGULO}]16`,
  ],
}

// ------------------------------------------------------------------ ato 2: marcha de quem mandou fazer a própria estátua
const TARARA = 'K.s.S.s.K.ssS.s.'
const brasil: Musica = {
  bpm: 122,
  canais: [
    {
      voz: 'corneta', volume: 0.46, notas: `
      o4 g4 >c4 c8.d16 e4 | d8.c16 <b8 a8 g2 | a4 >d4 d8.e16 f4 | e8.d16 c8 <b8 >c2 |
      <g4 >c4 c8.d16 e4 | g8.f16 e8 d8 c2 | <a8 a8 >c8 <a8 g8 g8 >c8 <g8 | f+8 g8 a8 b8 >c4 r4 |
      <a4. a8 a8 b-8 >c8 <a8 | g4. g8 g8 a8 b-8 g8 | f4. f8 f8 g8 a8 f8 | e8 g8 >c8 e8 d4 c4 |
      <a4. a8 a8 b-8 >c8 d8 | e4 c4 <a4 g4 | f8 a8 >d8 c8 <b8 a8 g8 b8 | >c4 <g8 g8 >c4 r4 |`,
    },
    {
      voz: 'fundo', volume: 0.2, notas: `
      o4 [r4 (ceg)4]2 [r4 (<b>dg)4]2 [r4 (dfa)4]2 [r4 (ceg)4]2
      [r4 (ceg)4]2 [r4 (ceg)4]2 r4 (cfa)4 r4 (ceg)4 r4 (cf+a)4 r4 (ceg)4
      [r4 (cfa)4]2 [r4 (ceg)4]2 [r4 (<a>df)4]2 [r4 (ceg)4]2
      [r4 (cfa)4]2 r4 (ceg)4 r4 (cfa)4 r4 (<a>df)4 r4 (<b>dg)4 r4 (ceg)4 (ceg)4 r4`,
    },
    {
      voz: 'baixo', volume: 0.62, notas: `
      o2 l4 c r <g r> | <g r> d r | d r <a> r | c r <g> r |
      c r <g> r | c r e r | f r c r | d r <g8 g8> c |
      f r c r | c r <g> r | d r <a> r | c r <g8 a8 b8> r8 |
      f r c r | c r f r | d r <g> r | c <g8 g8> c r |`,
    },
  ],
  bateria: [
    `[${TARARA}]7 K.s.S.s.KsssSsss [${TARARA}]7 K.s.S.ssK.ssS...`,
    '[H...h...h...h...]16',
  ],
}

// ------------------------------------------------------------------ ato 3: o mesmo tema, sem ninguém rindo
const mundo: Musica = {
  bpm: 74,
  canais: [
    {
      voz: 'flauta', volume: 0.34, notas: `
      o4 d4 g4 g8 a-8 b-4 | a-4 g4 e-4 d4 | c4 f4 f8 g8 a-4 | g2. r4 |
      d4 g4 g8 a8 b-4 | >d4 c4 <b-4 a-4 | g8 f8 e-8 c8 d2 | g1 |
      r1 | r2 >d8 c8 <b-8 a-8 | g1 | r2 e-8 d8 c8 <b8> |
      c4 e-4 g4 >c4 | <b-4 a-4 g4 f4 | e-4 d4 c4 <a-4 | g1 |`,
    },
    {
      voz: 'dedilhado', volume: 0.17, notas: `
      o3 l16 [g b- >d <b-]4 [a- >c e- c<]2 [e- g b- g]2 [f a- >c <a-]4 [g b- >d <b-]4
      [g b- >d <b-]4 [b- >d f d<]2 [a- >c e- c<]2 [c e- g e-]2 [d f+ a f+]2 [g b- >d <b-]4
      [g b- >d <b-]4 [a- >c e- c<]4 [g b- >d <b-]4 [g b >d <b]4
      [c e- g e-]4 [a- >c e- c<]2 [f a- >c <a-]2 [c e- g e-]2 [a- >c e- c<]2 [g b- >d <b-]4`,
    },
    {
      voz: 'baixo', volume: 0.6, notas: `
      o2 g1 | a-2 e-2 | f1 | g1 | g1 | b-2 a-2 | c2 d2 | g1 |
      g1 | a-1 | g1 | g1 | c1 | a-2 f2 | c2 <a-2> | <g1> |`,
    },
  ],
  bateria: ['[K..K............]15 K..K....s.s.ssss'],
}

// ------------------------------------------------------------------ pancadaria
const RONCO = (n: string, oitavada = n): string => `${n}8${n}8>${oitavada}8<${n}8${n}8${n}8>${oitavada}8<${n}8`
const batalha: Musica = {
  bpm: 152,
  canais: [
    {
      voz: 'corneta', volume: 0.42, notas: `
      o5 e8 e16e16 d8 c8 <b8 >c8 d8 <b8 | a4. a16b16 >c8 <b8 a8 g8 | f8 f16g16 a8 >c8 <b8 a8 g8 f8 | e4 g+4 b4 r8 b8 |
      >e8 e16e16 d8 c8 <b8 >c8 d8 <b8 | >c4. c16d16 e8 d8 c8 <b8 | a8 b8 >c8 d8 e8 f8 d8 <b8 | >c4 <b4 a4 r4 |
      >a8. e16 a8 g8 f8 e8 d8 c8 | d4 f4 e4 d4 | g8. d16 g8 f8 e8 d8 c8 <b8 | >c4 e4 d4 c4 |
      <b8 b16b16 b8 >d8 c8 c16c16 c8 e8 | d8 d16d16 d8 f8 e8 e16e16 e8 g+8 | a4 e4 c4 <a4 | b4 g+4 e4 r4 |`,
    },
    {
      voz: 'dedilhado', volume: 0.2, notas: `
      o4 l16 [a >c e c<]4 [a >c e c<]4 [f a >c <a]4 [e g+ b g+]4
      [a >c e c<]4 [f a >c <a]4 [d f a f]2 [e g+ b g+]2 [a >c e c<]4
      [a >c e c<]4 [d f a f]4 [g b >d <b]4 [c e g e]4
      [g b >d <b]2 [a >c e c<]2 [d f a f]2 [e g+ b g+]2 [a >c e c<]4 [e g+ b g+]4`,
    },
    {
      voz: 'baixo', volume: 0.6, notas: `
      o2 ${RONCO('a')} ${RONCO('a')} ${RONCO('f')} ${RONCO('e')}
      ${RONCO('a')} ${RONCO('f')} d8d8>d8<d8e8e8>e8<e8 ${RONCO('a')}
      ${RONCO('a')} ${RONCO('d')} ${RONCO('g')} ${RONCO('c')}
      g8g8>g8<g8a8a8>a8<a8 d8d8>d8<d8e8e8>e8<e8 ${RONCO('a')} ${RONCO('e')}`,
    },
  ],
  bateria: ['[K...S...K.K.S...]7 K...S...S.S.SSSS [K...S...K.K.S...]7 K.K.S.S.SSSSSSSS', '[h.hhh.h.h.hhh.h.]16'],
}

const chefe: Musica = { ...batalha, bpm: 164, transpor: 3, bateria: ['[K.K.S...K.K.S..K]7 K.K.S.K.S.S.SSSS [K.K.S...K.K.S..K]7 KKK.SSS.KSKSSSSS', '[hhHhhhHhhhHhhhHh]16'] }

/** A revanche: a mesma briga, sem parar pra respirar. */
const brava: Musica = { ...chefe, bpm: 184, transpor: 5 }

// ------------------------------------------------------------------ a caixinha de música da cozinha
const CANTIGA = `
  o5 d4 g4 g8a8 b4 | a4 g4 e4 d4 | g4. a8 b4 >d4 | <b1 |
  >c4 <b4 a4 g4 | e4 g4 a4 b4 | a4 g4 e4 f+4 | g1 |
  b4. >c8 d4 <b4 | >c4. <b8 a4 g4 | a4. b8 >c4 <a4 | b2 a2 |
  d4 g4 g8a8 b4 | >c4 <b4 a4 g4 | e4 a4 g4 f+4 | g1 |`
const ultima: Musica = {
  bpm: 78,
  canais: [
    { voz: 'caixinha', volume: 0.5, notas: CANTIGA },
    {
      voz: 'caixinha', volume: 0.24, notas: `
      o3 l8 [g>dgb<]2 [c>ceg<]2 [g>dgb<]2 [g>dgb<]2
      [c>ceg<]2 [e>ebg<]2 [d>daf+<]2 [g>dgb<]2
      [g>dgb<]2 [c>ceg<]2 [a>ea>c<<]2 [d>daf+<]2
      [g>dgb<]2 [c>ceg<]2 [d>daf+<]2 g>dgb< (gb>dg)2`,
    },
  ],
}

const final: Musica = {
  bpm: 88,
  canais: [
    { voz: 'sanfona', volume: 0.36, notas: CANTIGA.replace('o5', 'o4') },
    ...ultima.canais.map((c) => ({ ...c, volume: c.volume * 0.7 })),
    {
      voz: 'baixo', volume: 0.55, notas: `
      o2 [g8.g8.>d8<]2 [c8.c8.g8]2 [g8.g8.>d8<]2 [g8.g8.>d8<]2
      [c8.c8.g8]2 [e8.e8.b8]2 [d8.d8.a8]2 [g8.g8.>d8<]2
      [g8.g8.>d8<]2 [c8.c8.g8]2 [a8.a8.>e8<]2 [d8.d8.a8]2
      [g8.g8.>d8<]2 [c8.c8.g8]2 [d8.d8.a8]2 [g8.g8.>d8<]2`,
    },
  ],
  bateria: ['[................]8 [T..T..t.T..T..t.]8', '[................]4 [h.Hhh.Hhh.Hhh.Hh]12'],
}

export const MUSICAS: Record<NomeMusica, Musica> = { bairro, brasil, mundo, batalha, chefe, brava, ultima, final }

// ------------------------------------------------------------------ vinhetas (tocam uma vez)
export type NomeVinheta = 'vitoria' | 'derrota' | 'conquista' | 'regiao' | 'plantao' | 'dourada' | 'ato'

export const VINHETAS: Record<NomeVinheta, Musica> = {
  vitoria: { bpm: 150, canais: [{ voz: 'corneta', volume: 0.46, notas: 'o5 c16e16g16>c16 <g8 >c4.' }, { voz: 'corneta', volume: 0.26, notas: 'o4 g16>c16e16g16 e8 g4.' }, { voz: 'baixo', volume: 0.6, notas: 'o3 c4 <g8 >c4.' }] },
  derrota: { bpm: 104, canais: [{ voz: 'corneta', volume: 0.36, notas: 'o4 g4 f+4 f4 e2.' }, { voz: 'baixo', volume: 0.6, notas: 'o2 e-4 d4 d-4 c2.' }] },
  conquista: { bpm: 168, canais: [{ voz: 'caixinha', volume: 0.5, notas: 'o5 e16g+16b16>e8.<b16>e4' }] },
  regiao: {
    bpm: 132,
    canais: [
      { voz: 'corneta', volume: 0.46, notas: 'o4 g8.g16 >c4 e8.e16 g4 | f8 e8 d8 f8 e4 c4 | <a8 >c8 f8 a8 g8 e8 c8 e8 | d4 <b4 >c2' },
      { voz: 'corneta', volume: 0.26, notas: 'o4 e8.e16 g4 >c8.c16 e4 | d8 c8 <b8 >d8 c4 <g4 | f8 a8 >c8 f8 e8 c8 <g8 >c8 | <b4 g4 g2' },
      { voz: 'baixo', volume: 0.6, notas: 'o2 c4 c4 c4 c4 | g4 g4 >c4 c4< | f4 f4 >c4 c4< | g4 g4 c2' },
    ],
    bateria: ['S.ssK...S.ssK...K.S.K.S.K...S...K.S.K.S.K.S.K.S.K.ssS.ssK.......'],
  },
  plantao: { bpm: 140, canais: [{ voz: 'corneta', volume: 0.4, notas: 'o5 l16 [cr]3 e-8 r8 <b8 >c4' }, { voz: 'baixo', volume: 0.6, notas: 'o3 l16 [cr]3 <a-8 r8 g8 >c4' }], bateria: ['h.h.h.K...K.S...'] },
  dourada: { bpm: 180, canais: [{ voz: 'caixinha', volume: 0.44, notas: 'o5 l16 g b >d g b >d8' }] },
  ato: { bpm: 72, canais: [{ voz: 'corneta', volume: 0.34, notas: 'o4 d4 g4 g8a8 b4' }, { voz: 'baixo', volume: 0.6, notas: 'o2 g1' }], bateria: ['K.......K.......'] },
}
