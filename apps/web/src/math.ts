// A small LaTeX reader for the formulas of the articles: `$…$` in a line of
// text, `$$…$$` on lines of their own. It turns the subset below into a tree
// that the view draws with HTML elements and CSS (`mathView`, styles
// `.math*`), so a formula never goes through innerHTML and needs no library.
//
// Not MathML: the HTML builder creates HTML and SVG elements only, and a
// `<math>` element created in the browser would not be one.
//
// What is read:
// - letters (italic), digits, `+ - * / = < > , ; : ! ' ( ) [ ] |`;
// - Greek letters, the usual operators, relations and arrows (`SYMBOLS`);
// - `^` and `_`, `\frac` `\dfrac` `\tfrac` `\cfrac` `\binom`, `\sqrt`,
//   `\overline`, `\underset`;
// - `\sum` `\prod` `\int`…, with their limits above and below in a displayed
//   formula; `\lim` `\max`…; `\sin` `\ln`… and `\operatorname{…}`;
// - `\left` … `\right` with `( ) [ ] | \{ \} \lfloor \rfloor \lceil \rceil
//   \langle \rangle .`, which stretch to what they enclose;
// - `\text{…}`, `\mathrm{…}`, `\mathbb{…}` (C, H, N, P, Q, R, Z);
// - `\begin{cases}`, `\begin{aligned}`, `\begin{pmatrix}`, with `&` and `\\`;
// - spaces: `\,` `\:` `\;` `\!` `\ ` `~` `\quad` `\qquad`.
//
// A command or a character outside this list is an `Error` node, shown as
// it was written: a test reads every formula of every article and fails on
// the first one. The reader is not a TeX checker, though: a double script
// (`x^2^3`) or an `\end` that does not match its `\begin` is drawn as well
// as it can be.

import { Array, Option, Order, pipe } from 'effect'

import { entryOf } from './table'

export type Delimiter =
  | 'paren-open'
  | 'paren-close'
  | 'bracket-open'
  | 'bracket-close'
  | 'brace-open'
  | 'brace-close'
  | 'bar'
  | 'floor-open'
  | 'floor-close'
  | 'ceil-open'
  | 'ceil-close'
  | 'angle-open'
  | 'angle-close'

type TableKind = 'cases' | 'aligned' | 'pmatrix'

export type MathNodes = ReadonlyArray<MathNode>

export type MathNode =
  // Upright: digits, operators (with the spaces around them), function names.
  | Readonly<{ _tag: 'Text'; text: string }>
  // Variables.
  | Readonly<{ _tag: 'Italic'; text: string }>
  // `\text{…}`: words, in the font of the page.
  | Readonly<{ _tag: 'Words'; text: string }>
  // A large operator of a displayed formula: ∑, ∏.
  | Readonly<{ _tag: 'Big'; text: string }>
  // An integral sign: taller than a letter in a sentence, and about twice
  // as tall in a displayed formula.
  | Readonly<{ _tag: 'Integral'; text: string; isDisplay: boolean }>
  // One script on a base no taller than a letter.
  | Readonly<{ _tag: 'Sup'; nodes: MathNodes }>
  | Readonly<{ _tag: 'Sub'; nodes: MathNodes }>
  // Scripts on the side of a base, as tall as the base is.
  | Readonly<{
      _tag: 'Scripts'
      base: MathNodes
      sub: Option.Option<MathNodes>
      sup: Option.Option<MathNodes>
    }>
  // An operator with its limits above and below. A symbol (∑) is centred
  // on the line; a word (lim) sits on it, and so does a relation with what
  // `\underset` writes under it (∼ as n → +∞).
  | Readonly<{
      _tag: 'Limits'
      operator: MathNodes
      isWord: boolean
      lower: Option.Option<MathNodes>
      upper: Option.Option<MathNodes>
    }>
  | Readonly<{
      _tag: 'Fraction'
      numerator: MathNodes
      denominator: MathNodes
      // Full size, as in a displayed formula.
      isDisplay: boolean
      // `\binom` has none.
      hasBar: boolean
      // `\cfrac`: a floor of a continued fraction, whose denominator hangs
      // below without pushing the bar down.
      isContinued?: true
    }>
  | Readonly<{ _tag: 'Root'; radicand: MathNodes }>
  | Readonly<{ _tag: 'Overline'; nodes: MathNodes }>
  // `\left … \right`: either side may be missing (`.`).
  | Readonly<{
      _tag: 'Fenced'
      open: Option.Option<Delimiter>
      close: Option.Option<Delimiter>
      nodes: MathNodes
    }>
  // `cases`, `aligned` and `pmatrix`: every row has `columns` cells.
  | Readonly<{
      _tag: 'Table'
      kind: TableKind
      columns: number
      rows: ReadonlyArray<ReadonlyArray<MathNodes>>
    }>
  | Readonly<{ _tag: 'Error'; text: string }>

// SYMBOLS

// How an atom spaces itself from its neighbours, as in TeX.
type AtomClass =
  | 'ord'
  | 'op'
  | 'bin'
  | 'rel'
  | 'open'
  | 'close'
  | 'punct'
  | 'inner'

type Atom = Readonly<{
  class: AtomClass
  nodes: MathNodes
  // A large operator or a limit-like word: its scripts go above and below
  // in a displayed formula.
  limits?: 'symbol' | 'word'
  // `\,` or `\quad`: glue, which is no atom and joins the one before it.
  isSpace?: true
}>

type Style = 'display' | 'text' | 'script'

type SymbolEntry = readonly [text: string, atomClass: AtomClass]

const ITALIC_GREEK: Readonly<Record<string, string>> = {
  alpha: 'α',
  beta: 'β',
  gamma: 'γ',
  delta: 'δ',
  epsilon: 'ϵ',
  varepsilon: 'ε',
  zeta: 'ζ',
  eta: 'η',
  theta: 'θ',
  vartheta: 'ϑ',
  iota: 'ι',
  kappa: 'κ',
  lambda: 'λ',
  mu: 'μ',
  nu: 'ν',
  xi: 'ξ',
  pi: 'π',
  rho: 'ρ',
  sigma: 'σ',
  tau: 'τ',
  upsilon: 'υ',
  phi: 'ϕ',
  varphi: 'φ',
  chi: 'χ',
  psi: 'ψ',
  omega: 'ω',
  ell: 'ℓ',
}

// No arrow that iOS draws as a colour emoji (↔ ↕ ↖ ↗ ↘ ↙ ↩ ↪): see the
// test « no arrow that iOS draws as an emoji ».
const SYMBOLS: Readonly<Record<string, SymbolEntry>> = {
  Gamma: ['Γ', 'ord'],
  Delta: ['Δ', 'ord'],
  Theta: ['Θ', 'ord'],
  Lambda: ['Λ', 'ord'],
  Xi: ['Ξ', 'ord'],
  Pi: ['Π', 'ord'],
  Sigma: ['Σ', 'ord'],
  Phi: ['Φ', 'ord'],
  Psi: ['Ψ', 'ord'],
  Omega: ['Ω', 'ord'],
  infty: ['∞', 'ord'],
  partial: ['∂', 'ord'],
  nabla: ['∇', 'ord'],
  // The transpose of a matrix: `A^\top`.
  top: ['⊤', 'ord'],
  forall: ['∀', 'ord'],
  exists: ['∃', 'ord'],
  emptyset: ['∅', 'ord'],
  Re: ['ℜ', 'ord'],
  Im: ['ℑ', 'ord'],
  dots: ['…', 'inner'],
  ldots: ['…', 'inner'],
  cdots: ['⋯', 'inner'],
  ddots: ['⋱', 'inner'],
  times: ['×', 'bin'],
  cdot: ['⋅', 'bin'],
  pm: ['±', 'bin'],
  mp: ['∓', 'bin'],
  div: ['÷', 'bin'],
  circ: ['∘', 'bin'],
  cap: ['∩', 'bin'],
  cup: ['∪', 'bin'],
  setminus: ['∖', 'bin'],
  oplus: ['⊕', 'bin'],
  land: ['∧', 'bin'],
  lor: ['∨', 'bin'],
  lnot: ['¬', 'ord'],
  leq: ['≤', 'rel'],
  le: ['≤', 'rel'],
  geq: ['≥', 'rel'],
  ge: ['≥', 'rel'],
  neq: ['≠', 'rel'],
  ne: ['≠', 'rel'],
  approx: ['≈', 'rel'],
  sim: ['∼', 'rel'],
  simeq: ['≃', 'rel'],
  equiv: ['≡', 'rel'],
  propto: ['∝', 'rel'],
  ll: ['≪', 'rel'],
  gg: ['≫', 'rel'],
  to: ['→', 'rel'],
  rightarrow: ['→', 'rel'],
  leftarrow: ['←', 'rel'],
  mapsto: ['↦', 'rel'],
  Rightarrow: ['⇒', 'rel'],
  implies: ['⇒', 'rel'],
  Longrightarrow: ['⇒', 'rel'],
  Longleftrightarrow: ['⇔', 'rel'],
  Leftarrow: ['⇐', 'rel'],
  iff: ['⇔', 'rel'],
  Leftrightarrow: ['⇔', 'rel'],
  in: ['∈', 'rel'],
  notin: ['∉', 'rel'],
  subset: ['⊂', 'rel'],
  subseteq: ['⊆', 'rel'],
  mid: ['∣', 'rel'],
  lvert: ['|', 'open'],
  rvert: ['|', 'close'],
  lVert: ['‖', 'open'],
  rVert: ['‖', 'close'],
  lfloor: ['⌊', 'open'],
  rfloor: ['⌋', 'close'],
  lceil: ['⌈', 'open'],
  rceil: ['⌉', 'close'],
  langle: ['⟨', 'open'],
  rangle: ['⟩', 'close'],
  '{': ['{', 'open'],
  '}': ['}', 'close'],
  '%': ['%', 'ord'],
  '&': ['&', 'ord'],
  '#': ['#', 'ord'],
  _: ['_', 'ord'],
}

const CHARACTERS: Readonly<Record<string, SymbolEntry>> = {
  '+': ['+', 'bin'],
  '-': ['−', 'bin'],
  '*': ['∗', 'bin'],
  '/': ['/', 'ord'],
  '=': ['=', 'rel'],
  '<': ['<', 'rel'],
  '>': ['>', 'rel'],
  ':': [':', 'rel'],
  ',': [',', 'punct'],
  ';': [';', 'punct'],
  '!': ['!', 'close'],
  '?': ['?', 'close'],
  '(': ['(', 'open'],
  ')': [')', 'close'],
  '[': ['[', 'open'],
  ']': [']', 'close'],
  '|': ['|', 'ord'],
  "'": ['′', 'ord'],
  '.': ['.', 'ord'],
}

const BIG_OPERATORS: Readonly<Record<string, string>> = {
  sum: '∑',
  prod: '∏',
  bigcup: '⋃',
  bigcap: '⋂',
}

// Their scripts stay on the side, even in a displayed formula.
const INTEGRALS: Readonly<Record<string, string>> = {
  int: '∫',
  oint: '∮',
}

const FUNCTIONS: ReadonlyArray<string> = [
  'sin',
  'cos',
  'tan',
  'cot',
  'sinh',
  'cosh',
  'tanh',
  'arcsin',
  'arccos',
  'arctan',
  'exp',
  'ln',
  'log',
  'arg',
  'deg',
  'det',
  'dim',
  'ker',
  'gcd',
]

// Functions whose subscript goes below them in a displayed formula.
const LIMIT_WORDS: Readonly<Record<string, string>> = {
  lim: 'lim',
  max: 'max',
  min: 'min',
  sup: 'sup',
  inf: 'inf',
  limsup: 'lim sup',
  liminf: 'lim inf',
}

const DOUBLE_STRUCK: Readonly<Record<string, string>> = {
  C: 'ℂ',
  H: 'ℍ',
  N: 'ℕ',
  P: 'ℙ',
  Q: 'ℚ',
  R: 'ℝ',
  Z: 'ℤ',
}

const SPACES: Readonly<Record<string, string>> = {
  ',': '\u2009',
  ':': '\u2005',
  '>': '\u2005',
  ';': '\u2004',
  ' ': '\u00a0',
  quad: '\u2003',
  qquad: '\u2003\u2003',
  // A negative space has no character: it only removes the space TeX would
  // have put there, which is none here.
  '!': '',
}

const DELIMITERS: Readonly<Record<string, Delimiter>> = {
  '(': 'paren-open',
  ')': 'paren-close',
  '[': 'bracket-open',
  ']': 'bracket-close',
  '\\{': 'brace-open',
  '\\}': 'brace-close',
  '|': 'bar',
  '\\lvert': 'bar',
  '\\rvert': 'bar',
  '\\lfloor': 'floor-open',
  '\\rfloor': 'floor-close',
  '\\lceil': 'ceil-open',
  '\\rceil': 'ceil-close',
  '\\langle': 'angle-open',
  '\\rangle': 'angle-close',
}

// SPACING

const THIN = '\u2009'
const MEDIUM = '\u2005'
const THICK = '\u2004'
// In the font, a letter followed by a parenthesis touches it: `f(`, `P(`,
// and above all the Greek letters, whose top leans over their right edge
// (`ζ(`, `Γ(`, `π(`). Hair spaces keep them apart: one after a Latin
// letter, two after a Greek one. A hair space is used nowhere else, so the
// spoken name of a formula can drop them all.
const HAIR = '\u200a'

const CLASS_INDEX: Readonly<Record<AtomClass, number>> = {
  ord: 0,
  op: 1,
  bin: 2,
  rel: 3,
  open: 4,
  close: 5,
  punct: 6,
  inner: 7,
}

// TeX's table of spaces between two atoms: 0 none, 1 thin; 2 medium and
// 3 thick, and the thin spaces in capitals, are dropped in a script.
const SPACING: ReadonlyArray<string> = [
  // Right-hand atom: ord op bin rel open close punct inner.
  '0123000A', // ord
  '1103000A', // op
  '22002002', // bin
  '33003003', // rel
  '00000000', // open
  '0123000A', // close
  'AA0AAAAA', // punct
  'A123A0AA', // inner
]

const spaceBetween = (
  left: AtomClass,
  right: AtomClass,
  style: Style,
): string => {
  const code = SPACING[CLASS_INDEX[left]]?.[CLASS_INDEX[right]] ?? '0'
  if (code === '1') {
    return THIN
  }
  if (style === 'script') {
    return ''
  }
  return code === 'A' ? THIN : code === '2' ? MEDIUM : code === '3' ? THICK : ''
}

// What separates a lone letter from the opening parenthesis after it.
const gapBeforeOpen = (atom: Atom): string => {
  const [node, ...others] = atom.nodes
  if (others.length > 0 || node === undefined) {
    return ''
  }
  if (
    (node._tag === 'Text' || node._tag === 'Italic') &&
    /^\p{Script=Greek}$/u.test(node.text)
  ) {
    return HAIR + HAIR
  }
  return node._tag === 'Italic' && /^\p{Script=Latin}$/u.test(node.text)
    ? HAIR
    : ''
}

// A `+` or a `−` with nothing to its left to operate on is a sign.
const withSigns = (atoms: ReadonlyArray<Atom>): ReadonlyArray<Atom> =>
  Array.map(atoms, (atom, index) => {
    if (atom.class !== 'bin') {
      return atom
    }
    const before = atoms[index - 1]?.class
    const after = atoms[index + 1]?.class
    const isSign =
      before === undefined ||
      before === 'bin' ||
      before === 'op' ||
      before === 'rel' ||
      before === 'open' ||
      before === 'punct' ||
      after === undefined ||
      after === 'rel' ||
      after === 'close' ||
      after === 'punct'
    return isSign ? { ...atom, class: 'ord' as const } : atom
  })

// Atoms become nodes: the spaces between them are written into the text,
// and neighbouring runs of the same kind are joined.
const finish = (atoms: ReadonlyArray<Atom>, style: Style): MathNodes => {
  const nodes: Array<MathNode> = []
  const push = (node: MathNode): void => {
    const last = nodes[nodes.length - 1]
    if (
      last !== undefined &&
      (last._tag === 'Text' || last._tag === 'Italic') &&
      last._tag === node._tag
    ) {
      nodes[nodes.length - 1] = { _tag: last._tag, text: last.text + node.text }
    } else if (node._tag !== 'Text' || node.text !== '') {
      nodes.push(node)
    }
  }
  const signed = withSigns(atoms)
  signed.forEach((atom, index) => {
    const previous = signed[index - 1]
    if (previous !== undefined) {
      push({
        _tag: 'Text',
        text:
          spaceBetween(previous.class, atom.class, style) ||
          (atom.class === 'open' ? gapBeforeOpen(previous) : ''),
      })
    }
    atom.nodes.forEach(push)
  })
  return nodes
}

// PARSER

type Reader = { readonly source: string; position: number }

const errorAtom = (text: string): Atom => ({
  class: 'ord',
  nodes: [{ _tag: 'Error', text }],
})

const textAtom = (text: string, atomClass: AtomClass): Atom => ({
  class: atomClass,
  nodes: [{ _tag: 'Text', text }],
})

const skipSpaces = (reader: Reader): void => {
  while (/\s/.test(reader.source[reader.position] ?? '')) {
    reader.position += 1
  }
}

// The name after a backslash: letters, or one other character.
const readCommand = (reader: Reader): string => {
  const rest = reader.source.slice(reader.position + 1)
  const name = /^[a-zA-Z]+/.exec(rest)?.[0] ?? rest.slice(0, 1)
  reader.position += 1 + name.length
  return name
}

const peekCommand = (reader: Reader): string =>
  reader.source[reader.position] === '\\'
    ? readCommand({ source: reader.source, position: reader.position })
    : ''

// What ends a row: the end of a group, of a `\left`, of a cell or of a row
// of a table. The caller reads it.
const isRowEnd = (reader: Reader): boolean => {
  const character = reader.source[reader.position]
  if (character === undefined || character === '}' || character === '&') {
    return true
  }
  const command = peekCommand(reader)
  return command === 'right' || command === '\\' || command === 'end'
}

// The text between braces, as it is written: `\text{si }`.
const readBraced = (reader: Reader): Option.Option<string> => {
  skipSpaces(reader)
  if (reader.source[reader.position] !== '{') {
    return Option.none()
  }
  const end = reader.source.indexOf('}', reader.position)
  if (end === -1) {
    return Option.none()
  }
  const text = reader.source.slice(reader.position + 1, end)
  reader.position = end + 1
  return Option.some(text)
}

// Upright text is written as it is: a command, a script or a group in it
// would be shown as source.
const isPlainText = (text: string): boolean => !/[\\^_{]/.test(text)

// A style one step smaller, for numerators, denominators and scripts.
const smaller = (style: Style): Style =>
  style === 'display' ? 'text' : 'script'

const parseRow = (reader: Reader, style: Style): ReadonlyArray<Atom> => {
  const atoms: Array<Atom> = []
  for (;;) {
    skipSpaces(reader)
    if (isRowEnd(reader)) {
      return atoms
    }
    const character = reader.source[reader.position]
    if (character === '^' || character === '_') {
      const base = atoms.pop() ?? { class: 'ord', nodes: [] }
      atoms.push(parseScripts(reader, base, style))
      continue
    }
    const atom = parseAtom(reader, style)
    const previous = atoms[atoms.length - 1]
    if (atom.isSpace === true && previous !== undefined) {
      atoms[atoms.length - 1] = {
        ...previous,
        nodes: [...previous.nodes, ...atom.nodes],
      }
    } else {
      atoms.push(atom)
    }
  }
}

// One argument: a group between braces, or a single atom.
const parseArgument = (reader: Reader, style: Style): MathNodes => {
  skipSpaces(reader)
  if (reader.source[reader.position] === '{') {
    return parseGroup(reader, style)
  }
  if (isRowEnd(reader)) {
    return [{ _tag: 'Error', text: 'missing argument' }]
  }
  // `x^23` is x squared, then 3.
  const character = reader.source[reader.position] ?? ''
  if (/\d/.test(character)) {
    reader.position += 1
    return [{ _tag: 'Text', text: character }]
  }
  return finish([parseAtom(reader, style)], style)
}

const parseGroup = (reader: Reader, style: Style): MathNodes => {
  reader.position += 1
  const atoms = parseRow(reader, style)
  if (reader.source[reader.position] !== '}') {
    return [
      ...finish(atoms, style),
      { _tag: 'Error', text: 'missing }' } as const,
    ]
  }
  reader.position += 1
  return finish(atoms, style)
}

// The second argument of `\underset`, with its class: a relation under
// which something is written is still a relation.
const parseClassedArgument = (reader: Reader, style: Style): Atom => {
  skipSpaces(reader)
  if (isRowEnd(reader)) {
    return errorAtom('missing argument')
  }
  if (reader.source[reader.position] !== '{') {
    return parseAtom(reader, style)
  }
  reader.position += 1
  const atoms = withSigns(parseRow(reader, style))
  const [only, ...others] = atoms
  const atomClass =
    only !== undefined && others.length === 0 ? only.class : 'ord'
  if (reader.source[reader.position] !== '}') {
    return {
      class: atomClass,
      nodes: [...finish(atoms, style), { _tag: 'Error', text: 'missing }' }],
    }
  }
  reader.position += 1
  return { class: atomClass, nodes: finish(atoms, style) }
}

// A base no taller than a letter takes a plain raised or lowered script.
const isShort = (nodes: MathNodes): boolean =>
  nodes.length <= 1 &&
  Array.every(nodes, node => node._tag === 'Text' || node._tag === 'Italic')

const parseScripts = (reader: Reader, base: Atom, style: Style): Atom => {
  let sub: Option.Option<MathNodes> = Option.none()
  let sup: Option.Option<MathNodes> = Option.none()
  for (;;) {
    skipSpaces(reader)
    const character = reader.source[reader.position]
    if (character === '^' && Option.isNone(sup)) {
      reader.position += 1
      sup = Option.some(parseArgument(reader, 'script'))
    } else if (character === '_' && Option.isNone(sub)) {
      reader.position += 1
      sub = Option.some(parseArgument(reader, 'script'))
    } else {
      break
    }
  }
  if (base.limits !== undefined && style === 'display') {
    return {
      class: 'op',
      nodes: [
        {
          _tag: 'Limits',
          operator: base.nodes,
          isWord: base.limits === 'word',
          lower: sub,
          upper: sup,
        },
      ],
    }
  }
  if (isShort(base.nodes) && Option.isNone(sub) !== Option.isNone(sup)) {
    return {
      class: base.class,
      nodes: [
        ...base.nodes,
        ...Option.match(sup, {
          onNone: () => [],
          onSome: (nodes): MathNodes => [{ _tag: 'Sup', nodes }],
        }),
        ...Option.match(sub, {
          onNone: () => [],
          onSome: (nodes): MathNodes => [{ _tag: 'Sub', nodes }],
        }),
      ],
    }
  }
  return {
    class: base.class,
    nodes: [{ _tag: 'Scripts', base: base.nodes, sub, sup }],
  }
}

const readDelimiter = (
  reader: Reader,
): Option.Option<Option.Option<Delimiter>> => {
  skipSpaces(reader)
  const character = reader.source[reader.position] ?? ''
  if (character === '.') {
    reader.position += 1
    return Option.some(Option.none())
  }
  const name = character === '\\' ? `\\${readCommand(reader)}` : character
  if (character !== '\\') {
    reader.position += 1
  }
  return Option.map(Option.fromNullishOr(DELIMITERS[name]), Option.some)
}

const parseFenced = (reader: Reader, style: Style): Atom => {
  const open = readDelimiter(reader)
  const atoms = parseRow(reader, style)
  if (peekCommand(reader) !== 'right') {
    return errorAtom('\\left without \\right')
  }
  readCommand(reader)
  const close = readDelimiter(reader)
  if (Option.isNone(open) || Option.isNone(close)) {
    return errorAtom('unknown delimiter')
  }
  return {
    class: 'inner',
    nodes: [
      {
        _tag: 'Fenced',
        open: open.value,
        close: close.value,
        nodes: finish(atoms, style),
      },
    ],
  }
}

// What stands on each side of a table.
const TABLE_SIDES: Readonly<
  Record<TableKind, readonly [open?: Delimiter, close?: Delimiter]>
> = {
  cases: ['brace-open'],
  aligned: [],
  pmatrix: ['paren-open', 'paren-close'],
}

const isTableKind = (name: string): name is TableKind =>
  Object.hasOwn(TABLE_SIDES, name)

const parseTable = (reader: Reader, style: Style): Atom => {
  const maybeKind = readBraced(reader)
  const kind = Option.getOrElse(maybeKind, () => '')
  if (!isTableKind(kind)) {
    return errorAtom(`\\begin{${kind}}`)
  }
  // The cells of `aligned` keep the style; the others are set as text.
  const cellStyle = kind === 'aligned' ? style : 'text'
  const rows: Array<Array<MathNodes>> = [[]]
  for (;;) {
    const atoms = parseRow(reader, cellStyle)
    rows[rows.length - 1]?.push(finish(atoms, cellStyle))
    const character = reader.source[reader.position]
    const command = peekCommand(reader)
    if (character === '&') {
      reader.position += 1
    } else if (command === '\\') {
      readCommand(reader)
      rows.push([])
    } else if (command === 'end') {
      readCommand(reader)
      readBraced(reader)
      break
    } else {
      return errorAtom(`\\begin{${kind}} without \\end`)
    }
  }
  // A `\\` after the last row opens no row.
  const filled = Array.filter(
    rows,
    row => row.length > 1 || Array.some(row, cell => cell.length > 0),
  )
  const columns = Math.max(1, ...Array.map(filled, row => row.length))
  const table: MathNode = {
    _tag: 'Table',
    kind,
    columns,
    rows: Array.map(filled, row => Array.pad(row, columns, [])),
  }
  const [open, close] = TABLE_SIDES[kind]
  return {
    class: 'inner',
    nodes:
      open === undefined
        ? [table]
        : [
            {
              _tag: 'Fenced',
              open: Option.some(open),
              close: Option.fromUndefinedOr(close),
              nodes: [table],
            },
          ],
  }
}

const parseFraction = (
  reader: Reader,
  style: Style,
  hasBar: boolean,
): MathNode => {
  const numerator = parseArgument(reader, smaller(style))
  const denominator = parseArgument(reader, smaller(style))
  return {
    _tag: 'Fraction',
    numerator,
    denominator,
    isDisplay: style === 'display',
    hasBar,
  }
}

// `\cfrac`: every floor is set at full size, in a sentence as well.
const parseContinuedFraction = (reader: Reader): MathNode => {
  const numerator = parseArgument(reader, 'display')
  const denominator = parseArgument(reader, 'display')
  return {
    _tag: 'Fraction',
    numerator,
    denominator,
    isDisplay: true,
    hasBar: true,
    isContinued: true,
  }
}

const parseCommand = (reader: Reader, style: Style): Atom => {
  const name = readCommand(reader)
  const italic = entryOf(ITALIC_GREEK, name)
  if (italic !== undefined) {
    return { class: 'ord', nodes: [{ _tag: 'Italic', text: italic }] }
  }
  const symbol = entryOf(SYMBOLS, name)
  if (symbol !== undefined) {
    return textAtom(symbol[0], symbol[1])
  }
  const space = entryOf(SPACES, name)
  if (space !== undefined) {
    return { ...textAtom(space, 'ord'), isSpace: true }
  }
  const bigOperator = entryOf(BIG_OPERATORS, name)
  if (bigOperator !== undefined) {
    return {
      class: 'op',
      nodes: [
        style === 'display'
          ? { _tag: 'Big', text: bigOperator }
          : { _tag: 'Text', text: bigOperator },
      ],
      limits: 'symbol',
    }
  }
  const integral = entryOf(INTEGRALS, name)
  if (integral !== undefined) {
    return {
      class: 'op',
      nodes: [
        { _tag: 'Integral', text: integral, isDisplay: style === 'display' },
      ],
    }
  }
  if (Array.contains(FUNCTIONS, name)) {
    return textAtom(name, 'op')
  }
  const limitWord = entryOf(LIMIT_WORDS, name)
  if (limitWord !== undefined) {
    return { ...textAtom(limitWord, 'op'), limits: 'word' }
  }
  switch (name) {
    case 'frac':
      return { class: 'ord', nodes: [parseFraction(reader, style, true)] }
    case 'dfrac':
      return { class: 'ord', nodes: [parseFraction(reader, 'display', true)] }
    case 'tfrac':
      return { class: 'ord', nodes: [parseFraction(reader, 'text', true)] }
    case 'cfrac':
      skipSpaces(reader)
      // `\cfrac[l]{1}{2}`: the option would pass for the numerator.
      if (reader.source[reader.position] === '[') {
        return errorAtom('\\cfrac[')
      }
      return { class: 'ord', nodes: [parseContinuedFraction(reader)] }
    case 'binom':
      return {
        class: 'inner',
        nodes: [
          {
            _tag: 'Fenced',
            open: Option.some('paren-open'),
            close: Option.some('paren-close'),
            nodes: [parseFraction(reader, style, false)],
          },
        ],
      }
    case 'sqrt':
      skipSpaces(reader)
      // Only the square root is drawn: `\sqrt[3]{x}` must not pass for one.
      if (reader.source[reader.position] === '[') {
        return errorAtom('\\sqrt[')
      }
      return {
        class: 'ord',
        nodes: [{ _tag: 'Root', radicand: parseArgument(reader, style) }],
      }
    case 'underset': {
      const lower = parseArgument(reader, 'script')
      const base = parseClassedArgument(reader, style)
      return {
        class: base.class,
        nodes: [
          {
            _tag: 'Limits',
            operator: base.nodes,
            isWord: true,
            lower: Option.some(lower),
            upper: Option.none(),
          },
        ],
      }
    }
    case 'overline':
    case 'bar':
      return {
        class: 'ord',
        nodes: [{ _tag: 'Overline', nodes: parseArgument(reader, style) }],
      }
    case 'text':
      return Option.match(readBraced(reader), {
        onNone: () => errorAtom('\\text'),
        onSome: (text): Atom => ({
          class: 'ord',
          nodes: [{ _tag: 'Words', text }],
        }),
      })
    case 'mathrm':
      return Option.match(readBraced(reader), {
        onNone: () => errorAtom('\\mathrm'),
        onSome: text =>
          isPlainText(text)
            ? textAtom(text, 'ord')
            : errorAtom(`\\mathrm{${text}}`),
      })
    case 'operatorname':
      return Option.match(readBraced(reader), {
        onNone: () => errorAtom('\\operatorname'),
        onSome: text =>
          isPlainText(text)
            ? textAtom(text, 'op')
            : errorAtom(`\\operatorname{${text}}`),
      })
    case 'mathbb':
      return Option.match(
        Option.flatMap(readBraced(reader), letter =>
          Option.fromNullishOr(entryOf(DOUBLE_STRUCK, letter.trim())),
        ),
        {
          onNone: () => errorAtom('\\mathbb'),
          onSome: letter => textAtom(letter, 'ord'),
        },
      )
    case 'left':
      return parseFenced(reader, style)
    case 'begin':
      return parseTable(reader, style)
    default:
      return errorAtom(`\\${name}`)
  }
}

const parseAtom = (reader: Reader, style: Style): Atom => {
  const character = reader.source[reader.position] ?? ''
  if (character === '\\') {
    return parseCommand(reader, style)
  }
  if (character === '{') {
    return { class: 'ord', nodes: parseGroup(reader, style) }
  }
  if (character === '~') {
    reader.position += 1
    return { ...textAtom('\u00a0', 'ord'), isSpace: true }
  }
  // A decimal comma is written `3{,}14`: a bare comma separates.
  const number = /^\d+(?:\.\d+)?/.exec(
    reader.source.slice(reader.position),
  )?.[0]
  if (number !== undefined) {
    reader.position += number.length
    return textAtom(number, 'ord')
  }
  reader.position += character.length
  if (/[a-zA-Z]/.test(character)) {
    return { class: 'ord', nodes: [{ _tag: 'Italic', text: character }] }
  }
  const known = CHARACTERS[character]
  return known === undefined
    ? errorAtom(character)
    : textAtom(known[0], known[1])
}

// A formula as a tree. `isDisplay` is true for a formula on its own lines:
// fractions are full size and sums carry their limits above and below.
export const parseMath = (source: string, isDisplay: boolean): MathNodes => {
  const reader: Reader = { source, position: 0 }
  const style: Style = isDisplay ? 'display' : 'text'
  const atoms: Array<Atom> = [...parseRow(reader, style)]
  if (reader.position < source.length) {
    // Something closed what was never opened: `}`, `&`, `\right`, `\\`.
    atoms.push(errorAtom(source.slice(reader.position)))
  }
  return finish(atoms, style)
}

// Every part of the formula that was not understood, as it was written.
export const mathErrors = (nodes: MathNodes): ReadonlyArray<string> =>
  Array.flatMap(nodes, (node): ReadonlyArray<string> => {
    switch (node._tag) {
      case 'Error':
        return [node.text]
      case 'Sup':
      case 'Sub':
      case 'Overline':
      case 'Fenced':
        return mathErrors(node.nodes)
      case 'Root':
        return mathErrors(node.radicand)
      case 'Fraction':
        return [...mathErrors(node.numerator), ...mathErrors(node.denominator)]
      case 'Scripts':
        return [
          ...mathErrors(node.base),
          ...mathErrors(Option.getOrElse(node.sub, () => [])),
          ...mathErrors(Option.getOrElse(node.sup, () => [])),
        ]
      case 'Limits':
        return [
          ...mathErrors(node.operator),
          ...mathErrors(Option.getOrElse(node.lower, () => [])),
          ...mathErrors(Option.getOrElse(node.upper, () => [])),
        ]
      case 'Table':
        return Array.flatMap(node.rows, row => Array.flatMap(row, mathErrors))
      default:
        return []
    }
  })

// The shape of a formula without its words: what the French and English
// versions of an article must share for the page to hydrate.
export const mathShape = (nodes: MathNodes): unknown =>
  Array.map(nodes, (node): unknown => {
    switch (node._tag) {
      case 'Words':
        return node._tag
      case 'Text':
        // A number is the same with a decimal comma or a decimal point.
        return [node._tag, node.text.replace(/(\d),(?=\d)/g, '$1.')]
      case 'Sup':
      case 'Sub':
      case 'Overline':
        return [node._tag, mathShape(node.nodes)]
      case 'Fenced':
        return [node._tag, node.open, node.close, mathShape(node.nodes)]
      case 'Root':
        return [node._tag, mathShape(node.radicand)]
      case 'Fraction':
        return [
          node._tag,
          node.isDisplay,
          node.hasBar,
          node.isContinued === true,
          mathShape(node.numerator),
          mathShape(node.denominator),
        ]
      case 'Scripts':
        return [
          node._tag,
          mathShape(node.base),
          Option.map(node.sub, mathShape),
          Option.map(node.sup, mathShape),
        ]
      case 'Limits':
        return [
          node._tag,
          mathShape(node.operator),
          Option.map(node.lower, mathShape),
          Option.map(node.upper, mathShape),
        ]
      case 'Table':
        return [
          node._tag,
          node.kind,
          Array.map(node.rows, row => Array.map(row, mathShape)),
        ]
      default:
        return node
    }
  })

// THE NAME OF A FORMULA

const DELIMITER_TEXT: Readonly<Record<Delimiter, string>> = {
  'paren-open': '(',
  'paren-close': ')',
  'bracket-open': '[',
  'bracket-close': ']',
  'brace-open': '{',
  'brace-close': '}',
  bar: '|',
  'floor-open': '⌊',
  'floor-close': '⌋',
  'ceil-open': '⌈',
  'ceil-close': '⌉',
  'angle-open': '⟨',
  'angle-close': '⟩',
}

// One space where the formula has any, none inside brackets nor before a
// script or a punctuation mark.
const tidy = (text: string): string =>
  text
    .replaceAll(HAIR, '')
    .replace(/[\s  -  ]+/g, ' ')
    .replace(/ ([)\]},;.!^_])/g, '$1')
    .replace(/([([{]) /g, '$1')
    .trim()

// A product of letters and numbers reads as one thing: `2πn`, `n`, `3,14`.
const isProduct = (text: string): boolean => /^[\p{L}\p{N}∞⊤′.,]+$/u.test(text)

// One letter, one number.
const isSingle = (text: string): boolean =>
  /^(?:\p{L}|[\p{N}.,]+|∞)$/u.test(text)

const grouped = (nodes: MathNodes, isAlone = isProduct): string => {
  const text = mathText(nodes)
  return isAlone(text) ? text : `(${text})`
}

const scripted = (mark: string, maybeNodes: Option.Option<MathNodes>): string =>
  Option.match(maybeNodes, {
    onNone: () => '',
    onSome: nodes => `${mark}${grouped(nodes)}`,
  })

// The formula in plain characters, for whoever does not see it: `x^2`,
// `1/2`, `√π`, `∑_(n=1)^∞`. A screen reader names these characters in the
// language of its listener, where the LaTeX source would be spelled out,
// backslashes and braces included.
export const mathText = (nodes: MathNodes): string =>
  tidy(
    Array.map(nodes, (node): string => {
      switch (node._tag) {
        case 'Text':
        case 'Italic':
        case 'Big':
        case 'Integral':
        case 'Error':
          return node.text
        case 'Words':
          return ` ${node.text} `
        case 'Sup':
          return `^${grouped(node.nodes)} `
        case 'Sub':
          return `_${grouped(node.nodes)} `
        case 'Scripts':
          return `${mathText(node.base)}${scripted('_', node.sub)}${scripted('^', node.sup)} `
        case 'Limits':
          return `${mathText(node.operator)}${scripted('_', node.lower)}${scripted('^', node.upper)} `
        case 'Fraction':
          return node.hasBar
            ? `${grouped(node.numerator)}/${grouped(node.denominator)} `
            : `C(${mathText(node.numerator)}, ${mathText(node.denominator)}) `
        case 'Root':
          return `√${grouped(node.radicand, isSingle)} `
        case 'Overline':
          return `${grouped(node.nodes)}¯ `
        case 'Fenced':
          return `${Option.match(node.open, { onNone: () => '', onSome: open => DELIMITER_TEXT[open] })}${mathText(node.nodes)}${Option.match(node.close, { onNone: () => '', onSome: close => DELIMITER_TEXT[close] })}`
        case 'Table':
          return Array.map(node.rows, row =>
            Array.map(row, mathText).join(' '),
          ).join('; ')
      }
    }).join(''),
  )

// THE FONT

// Every character a formula can hold beyond plain letters and digits: the
// list asked of the maths font, which is too large to be loaded whole.
export const mathGlyphs: string = pipe(
  [
    ...Object.values(ITALIC_GREEK),
    ...Array.map(Object.values(SYMBOLS), ([glyph]) => glyph),
    ...Array.map(Object.values(CHARACTERS), ([glyph]) => glyph),
    ...Object.values(BIG_OPERATORS),
    ...Object.values(INTEGRALS),
    ...Object.values(DOUBLE_STRUCK),
    '√',
  ],
  Array.flatMap(text => Array.fromIterable(text)),
  Array.filter(glyph => !/[\x20-\x7e\s]/.test(glyph)),
  Array.dedupe,
  Array.sort(Order.String),
  Array.join(''),
)
