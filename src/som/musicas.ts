// As músicas. Todas originais, compostas pra v2 e escritas em MML (ver mml.ts).
// O tema da revolução aparece três vezes: baião no bairro, marcha no Brasil e arrastado, em menor, no mundo.
// A segunda revolução toca o mesmo tema com outras palavras: roda de ukulele, vídeo institucional e música de espera.
export type Voz = 'sanfona' | 'flauta' | 'corneta' | 'baixo' | 'caixinha' | 'fundo' | 'dedilhado' | 'assobio' | 'ukulele'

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
  /** Quem toca em cada volta: os canais pelo número, as linhas da bateria pela letra. Sem isto tocam todos, sempre. */
  voltas?: string[]
}

export type NomeMusica = 'bairro' | 'brasil' | 'mundo' | 'bairro2' | 'brasil2' | 'mundo2' | 'batalha' | 'chefe' | 'brava' | 'ultima' | 'final'

// ------------------------------------------------------------------ ato 1: baião em sol, com o dó sustenido que ele merece
const BAIAO = 'T..T..t.T..T..t.'
const TRIANGULO = 'h.Hhh.Hhh.Hhh.Hh'
const TEMA = `
  l8 d g g16a16 b a g e d | g. a16 b >d< b4 r4 | f a >c< a f g a4 | g4 d d16e16 g4 r4 |
  d g g16a16 b a g e d | g. a16 b >c+ d4 e4 | f e d c< b a g a | g2 r4 d16e16g16a16 |
  b4. b16a16 g4 a4 | >c4. c16<b16 a4 g4 | b4. b16>c16 d4< b4 | a2 r8 d8 e8 g8 |
  b4. b16a16 g4 a4 | >c4 e4 d4 c4< | b8 a8 g8 a8 b8 >c+8 d4< | g2 r2 |`
const bairro: Musica = {
  bpm: 112,
  // todos juntos, o pífano na frente, um respiro, o trio pé de serra e a banda de pífano
  voltas: ['012ab', '342ab', '42ab', '0ab', '3ab'],
  canais: [
    { voz: 'sanfona', volume: 0.56, notas: `o4 ${TEMA}` },
    {
      voz: 'flauta', volume: 0.23, notas: `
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
    {
      voz: 'flauta', volume: 0.36, notas: `
      o5 l8 b b16>c16 d< b g a b g | a. b16 a g d4 r d | a a16b16 >c< a f g a f | g. a16 b a g4 r d |
      b b16>c+16 d< b g b >d f< | >e. d16< b >d e4 r d< | >c c16d16 c< a a f+ d f+ | g g16g16 g b g4 r4 |
      g4 b >e e. d16< b4 | >c4< g >c e. d16 c4 | d. c16< b >d g d< b4 | a4 f+ a d4 r d |
      e g b >e d.< b16 g4 | >c< g e g >c. d16 e4< | b >d c< b a b >c+ d< | g4 g16a16b g4 r4 |`,
    },
    {
      voz: 'sanfona', volume: 0.3, notas: `
      o3 l8 [r (gb>d)]8 [r (fa>c)]4 [r (gb>d)]4
      [r (gb>d)]8 [r (fa>c)]2 [r (f+a>d)]2 [r (gb>d)]4
      [r (gb>e)]4 [r (g>ce)]4 [r (gb>d)]4 [r (f+a>d)]4
      [r (gb>e)]4 [r (g>ce)]4 [r (gb>d)]2 [r (f+a>d)]2 [r (gb>d)]3 r4`,
    },
  ],
  bateria: [
    `[${BAIAO}]7 T..T..t.ttT.ttT. [${BAIAO}]7 T..T..t.T.t.tttt`,
    `[${TRIANGULO}]16`,
  ],
}

// ------------------------------------------------------------------ ato 2: marcha de quem mandou fazer a própria estátua
const TARARA = 'K.s.S.s.K.ssS.s.'
const MARCHA = `
  g4 >c4 c8.d16 e4 | d8.c16 <b8 a8 g2 | a4 >d4 d8.e16 f4 | e8.d16 c8 <b8 >c2 |
  <g4 >c4 c8.d16 e4 | g8.f16 e8 d8 c2 | <a8 a8 >c8 <a8 g8 g8 >c8 <g8 | f+8 g8 a8 b8 >c4 r4 |
  <a4. a8 a8 b-8 >c8 <a8 | g4. g8 g8 a8 b-8 g8 | f4. f8 f8 g8 a8 f8 | e8 g8 >c8 e8 d4 c4 |
  <a4. a8 a8 b-8 >c8 d8 | e4 c4 <a4 g4 | f8 a8 >d8 c8 <b8 a8 g8 b8 | >c4 <g8 g8 >c4 r4 |`
/** A parte em que a banda toca com saudade de casa. */
const TRIO = `
  o5 e2 g4. e8 | d2. r4 | f2 a4. f8 | e2. r4 | g2 >c4. <b8 | a4 g4 e2 | f4 a4 g4 e4 | f+4 a4 g4 r4 |
  >c2 <a4 f4 | g2. e4 | a2 f4 d4 | e2. r4 | >c2 d4 c4 | <b-4 g4 a2 | f4 a4 g4 f4 | e2. r4 |`
const brasil: Musica = {
  bpm: 122,
  voltas: ['012ab', '0123ab', '412b', '12ab', '0123ab', '42b'],
  canais: [
    { voz: 'corneta', volume: 0.46, notas: `o4 ${MARCHA}` },
    {
      voz: 'fundo', volume: 0.3, notas: `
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
    {
      voz: 'flauta', volume: 0.2, notas: `
      o6 r4 e16f16g8 r4 g8 e8 | r2 d16e16f16g16 f8 d8 | r4 f16g16a8 r4 a8 f8 | r2 g16a16g16f16 e8 c8 |
      r4 e16f16g8 r4 g8 e8 | r2 e16f16g16a16 g8 e8 | c8 f8 a8 f8 c8 e8 g8 e8 | <a8 b8 >c8 d8 e4 r4 |
      r4. c8 f8 g8 a8 f8 | r4. c8 e8 f8 g8 e8 | r4. <a8 >d8 e8 f8 d8 | r4 c8 e8 g4 e4 |
      r4. c8 f8 g8 a8 b-8 | g4 e4 f4 c4 | d8 f8 a8 f8 d8 f8 g8 d8 | e4 g8 g8 e4 r4 |`,
    },
    { voz: 'sanfona', volume: 0.4, notas: TRIO },
  ],
  bateria: [
    `[${TARARA}]7 K.s.S.s.KsssSsss [${TARARA}]7 K.s.S.ssK.ssS...`,
    '[H...h...h...h...]16',
  ],
}

// ------------------------------------------------------------------ ato 3: o mesmo tema, sem ninguém rindo
const ARRASTADO = `
  d4 g4 g8 a-8 b-4 | a-4 g4 e-4 d4 | c4 f4 f8 g8 a-4 | g2. r4 |
  d4 g4 g8 a8 b-4 | >d4 c4 <b-4 a-4 | g8 f8 e-8 c8 d2 | g1 |
  r1 | r2 >d8 c8 <b-8 a-8 | g1 | r2 e-8 d8 c8 <b8> |
  c4 e-4 g4 >c4 | <b-4 a-4 g4 f4 | e-4 d4 c4 <a-4 | g1 |`
const mundo: Musica = {
  bpm: 74,
  // a caixinha da última cozinha já toca aqui, de longe
  voltas: ['012a', '12a', '31', '012a', '32a', '12'],
  canais: [
    { voz: 'flauta', volume: 0.45, notas: `o4 ${ARRASTADO}` },
    {
      voz: 'dedilhado', volume: 0.32, notas: `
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
    { voz: 'caixinha', volume: 0.3, notas: `o5 ${ARRASTADO}` },
  ],
  bateria: ['[K..K............]15 K..K....s.s.ssss'],
}

// ------------------------------------------------------------------ pancadaria
const RONCO = (n: string, oitavada = n): string => `${n}8${n}8>${oitavada}8<${n}8${n}8${n}8>${oitavada}8<${n}8`
const PANCADA = `
  e8 e16e16 d8 c8 <b8 >c8 d8 <b8 | a4. a16b16 >c8 <b8 a8 g8 | f8 f16g16 a8 >c8 <b8 a8 g8 f8 | e4 g+4 b4 r8 b8 |
  >e8 e16e16 d8 c8 <b8 >c8 d8 <b8 | >c4. c16d16 e8 d8 c8 <b8 | a8 b8 >c8 d8 e8 f8 d8 <b8 | >c4 <b4 a4 r4 |
  >a8. e16 a8 g8 f8 e8 d8 c8 | d4 f4 e4 d4 | g8. d16 g8 f8 e8 d8 c8 <b8 | >c4 e4 d4 c4 |
  <b8 b16b16 b8 >d8 c8 c16c16 c8 e8 | d8 d16d16 d8 f8 e8 e16e16 e8 g+8 | a4 e4 c4 <a4 | b4 g+4 e4 r4 |`
const batalha: Musica = {
  bpm: 152,
  // na segunda volta alguém dobra a melodia: a briga já passou da metade
  voltas: ['012ab', '0123ab'],
  canais: [
    { voz: 'corneta', volume: 0.42, notas: `o5 ${PANCADA}` },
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
    { voz: 'flauta', volume: 0.12, notas: `o6 ${PANCADA}` },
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
    { voz: 'sanfona', volume: 0.3, notas: CANTIGA.replace('o5', 'o4') },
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

// ------------------------------------------------------------------ a segunda revolução, ato 1: roda na grama, com ukulele e palma
const batida = (acorde: string): string => `${acorde}8. ${acorde}16 r16 ${acorde}16 ${acorde}8`
const [SOL, FA, RE, MI, DO] = ['(gb>dg)', '(fa>cf)', '(f+a>df+)', '(gb>eg)', '(g>ceg)'].map(batida)
const bairro2: Musica = {
  bpm: 116,
  transpor: 5,
  voltas: ['012ab', '0123ab', '123b', '02b', '123ab'],
  canais: [
    { voz: 'assobio', volume: 0.33, notas: `o5 ${TEMA}` },
    {
      voz: 'ukulele', volume: 0.42, notas: `
      o3 [${SOL}]4 [${FA}]2 [${SOL}]2 | [${SOL}]4 ${FA} ${RE} [${SOL}]2 |
      [${MI}]2 [${DO}]2 [${SOL}]2 [${RE}]2 | [${MI}]2 [${DO}]2 ${SOL} ${RE} ${SOL} (gb>dg)4 r4`,
    },
    {
      voz: 'baixo', volume: 0.5, notas: `
      o2 [g4.>d8<]4 [f4.>c8<]2 [g4.>d8<]2 | [g4.>d8<]4 f4.>c8< d4.a8 [g4.>d8<]2 |
      [e4.b8]2 [c4.g8]2 [g4.>d8<]2 [d4.a8]2 | [e4.b8]2 [c4.g8]2 g4.>d8< d4.a8 g4.>d8< g4 r4`,
    },
    {
      voz: 'caixinha', volume: 0.24, notas: `
      o6 r1 | r2. d8 g8 | r1 | r2. g8 d8 | r1 | r1 | r1 | r2 g8 d8 r4 |
      g2 e2 | e2 c2 | d2 <b2> | f+2 d2 | g2 e2 | e2 c2 | r1 | r2 g8 b8 >d4 |`,
    },
  ],
  bateria: ['[K...P...K.K.P...]7 K...P...K.P.P.PP [K...P...K.K.P...]7 K...P...K.PPP...', '[h.hhh.hhh.hhh.hh]16'],
}

// ------------------------------------------------------------------ ato 2: vídeo institucional. Começa baixinho e termina todo mundo sorrindo
const brasil2: Musica = {
  bpm: 112,
  transpor: 2,
  voltas: ['1c', '12ac', '0123abc', '312ac', '0123abc', '012bc'],
  canais: [
    { voz: 'caixinha', volume: 0.42, notas: `o5 ${MARCHA.replaceAll('8.', '8').replaceAll('16', '8')}` },
    {
      voz: 'dedilhado', volume: 0.36, notas: `
      o4 l8 [cg>e<g]2 [<b>g>d<g]2 [da>f<a]2 [cg>e<g]2
      [cg>e<g]4 ca>f<a cg>e<g ca>f+<a cg>e<g
      [ca>f<a]2 [cg>e<g]2 [da>f<a]2 [cg>e<g]2
      [ca>f<a]2 cg>e<g ca>f<a da>f<a <b>g>d<g [cg>e<g]2`,
    },
    {
      voz: 'baixo', volume: 0.5, notas: `
      o2 l8 [c]8 [<g>]8 [d]8 [c]8 | [c]16 [f]4 [c]4 [d]4 <gg> cc |
      [f]8 [c]8 [d]8 [c]8 | [f]8 [c]4 [f]4 [d]4 [<g>]4 [c]6 r4`,
    },
    { voz: 'flauta', volume: 0.24, notas: TRIO },
  ],
  bateria: ['[K...K...K...K...]16', '[....P.......P...]15 ....P...P.P.PPPP', '[h.h.h.h.h.h.h.h.]16'],
}

// ------------------------------------------------------------------ ato 3: a cantiga da avó virou música de espera. A sua ligação é muito importante
const bossa = (acorde: string): string => `${acorde}8 r8 ${acorde}8 r4 ${acorde}8 r8 ${acorde}8`
const [G6, C6, E7, D9, A7] = ['(b>de)', '(a>eg)', '(b>dg)', '(>cea)', '(>ceg)'].map(bossa)
const mundo2: Musica = {
  bpm: 126,
  voltas: ['0123abc', '12abc', '012ac'],
  canais: [
    { voz: 'flauta', volume: 0.35, notas: CANTIGA },
    { voz: 'fundo', volume: 0.32, notas: `o3 ${[G6, C6, G6, G6, C6, E7, D9, G6, G6, C6, A7, D9, G6, C6, D9, G6].join(' ')}` },
    {
      voz: 'baixo', volume: 0.5, notas: `
      o2 g4.>d8d4.<g8 c4.g8g4.c8 [g4.>d8d4.<g8]2 | c4.g8g4.c8 e4.b8b4.e8 d4.a8a4.d8 g4.>d8d4.<g8 |
      g4.>d8d4.<g8 c4.g8g4.c8 <a4.>e8e4.<a8> d4.a8a4.d8 | g4.>d8d4.<g8 c4.g8g4.c8 d4.a8a4.d8 g4.>d8d4.<g8`,
    },
    { voz: 'caixinha', volume: 0.24, notas: 'o6 [r1]3 r4 g8 b8 >d2< [r1]3 r4 d8 g8 b2 [r1]7 r4 g8 d8 <b4 g4' },
  ],
  bateria: ['[t..t..t...t..t..]16', '[........T.......]16', '[h.hhh.hhh.hhh.hh]16'],
}

export const MUSICAS: Record<NomeMusica, Musica> = { bairro, brasil, mundo, bairro2, brasil2, mundo2, batalha, chefe, brava, ultima, final }
/** As da fazenda, por ato: a da revolução de sempre e a da segunda. */
export const DA_HORTA: Record<1 | 2 | 3, [NomeMusica, NomeMusica]> = { 1: ['bairro', 'bairro2'], 2: ['brasil', 'brasil2'], 3: ['mundo', 'mundo2'] }

// ------------------------------------------------------------------ vinhetas (tocam uma vez)
export type NomeVinheta = 'vitoria' | 'derrota' | 'conquista' | 'regiao' | 'plantao' | 'dourada' | 'ato'

export const VINHETAS: Record<NomeVinheta, Musica> = {
  vitoria: { bpm: 150, canais: [{ voz: 'corneta', volume: 0.2, notas: 'o5 c16e16g16>c16 <g8 >c4.' }, { voz: 'corneta', volume: 0.12, notas: 'o4 g16>c16e16g16 e8 g4.' }, { voz: 'baixo', volume: 0.6, notas: 'o3 c4 <g8 >c4.' }] },
  derrota: { bpm: 104, canais: [{ voz: 'corneta', volume: 0.18, notas: 'o4 g4 f+4 f4 e2.' }, { voz: 'baixo', volume: 0.6, notas: 'o2 e-4 d4 d-4 c2.' }] },
  conquista: { bpm: 168, canais: [{ voz: 'caixinha', volume: 0.24, notas: 'o5 e16g+16b16>e8.<b16>e4' }] },
  regiao: {
    bpm: 132,
    canais: [
      { voz: 'corneta', volume: 0.2, notas: 'o4 g8.g16 >c4 e8.e16 g4 | f8 e8 d8 f8 e4 c4 | <a8 >c8 f8 a8 g8 e8 c8 e8 | d4 <b4 >c2' },
      { voz: 'corneta', volume: 0.12, notas: 'o4 e8.e16 g4 >c8.c16 e4 | d8 c8 <b8 >d8 c4 <g4 | f8 a8 >c8 f8 e8 c8 <g8 >c8 | <b4 g4 g2' },
      { voz: 'baixo', volume: 0.6, notas: 'o2 c4 c4 c4 c4 | g4 g4 >c4 c4< | f4 f4 >c4 c4< | g4 g4 c2' },
    ],
    bateria: ['S.ssK...S.ssK...K.S.K.S.K...S...K.S.K.S.K.S.K.S.K.ssS.ssK.......'],
  },
  plantao: { bpm: 140, canais: [{ voz: 'corneta', volume: 0.18, notas: 'o5 l16 [cr]3 e-8 r8 <b8 >c4' }, { voz: 'baixo', volume: 0.6, notas: 'o3 l16 [cr]3 <a-8 r8 g8 >c4' }], bateria: ['h.h.h.K...K.S...'] },
  dourada: { bpm: 180, canais: [{ voz: 'caixinha', volume: 0.2, notas: 'o5 l16 g b >d g b >d8' }] },
  ato: { bpm: 72, canais: [{ voz: 'corneta', volume: 0.16, notas: 'o4 d4 g4 g8a8 b4' }, { voz: 'baixo', volume: 0.6, notas: 'o2 g1' }], bateria: ['K.......K.......'] },
}
