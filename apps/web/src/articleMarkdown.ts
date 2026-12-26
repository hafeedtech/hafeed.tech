// A deliberately small Markdown parser for the articles in src/articles/.
// It turns the subset the articles use into typed blocks that the view renders
// with the HTML builder, so article text never goes through innerHTML.
//
// Blocks: `##` / `###` headings, paragraphs, `-` and `1.` lists, `>` quotes,
// tables (`| a | b |`, then `| --- | --- |`, then the rows),
// fenced code (```language title="file name"), diagrams made of sticky
// notes (```diagram title="caption" alt="description"), plots of curves
// (```plot title="caption" alt="description", see src/plot.ts), neural
// networks (```network, same attributes, see src/network.ts) and formulas
// on their own lines, between two `$$`.
// Inline: `**strong**`, `*emphasis*`, `[text](url)`, `` `code` ``, a formula
// in LaTeX between two `$` (see src/math.ts) and a colour name written in
// the colour of a kind of note: `{event: orange}`.

import { Array, Option, pipe } from 'effect'

import { type MathNodes, parseMath } from './math'
import { type Network, parseNetwork } from './network'
import { type Plot, parsePlot } from './plot'

export type Inline =
  | Readonly<{ _tag: 'Text'; text: string }>
  | Readonly<{ _tag: 'Strong'; text: string }>
  | Readonly<{ _tag: 'Emphasis'; text: string }>
  | Readonly<{ _tag: 'Code'; text: string }>
  // A formula in a line of text. `text` is its LaTeX source.
  | Readonly<{ _tag: 'Math'; text: string; nodes: MathNodes }>
  // Words in the colour of a kind of sticky note, next to a dot of its paper.
  | Readonly<{ _tag: 'Swatch'; kind: NoteKind; text: string }>
  | Readonly<{ _tag: 'Link'; text: string; url: string }>

// What a diagram's note stands for. The first nine are the sticky notes of an
// Event Storming or Event Modeling wall, each with its own colour; the last
// four are drawn in outline.
export const NOTE_KINDS = [
  'event',
  'command',
  'actor',
  'policy',
  'info',
  'view',
  'system',
  'constraint',
  'hotspot',
  'screen',
  'state',
  'rejection',
  'box',
] as const

export type NoteKind = (typeof NOTE_KINDS)[number]

const isNoteKind = (kind: string): kind is NoteKind =>
  Array.contains(NOTE_KINDS, kind)

export type DiagramCell =
  | Readonly<{ _tag: 'Empty' }>
  | Readonly<{ _tag: 'Note'; kind: NoteKind; text: string }>
  // An arrow or a `+` between two notes.
  | Readonly<{ _tag: 'Connector'; text: string }>
  | Readonly<{ _tag: 'Label'; text: string }>

export type DiagramRow = Readonly<{
  // The name of the row, shown on its left. Empty when the row has none.
  lane: string
  cells: ReadonlyArray<DiagramCell>
}>

export type TableRow = ReadonlyArray<ReadonlyArray<Inline>>

export type Block =
  | Readonly<{
      _tag: 'Heading'
      level: 2 | 3
      inlines: ReadonlyArray<Inline>
    }>
  | Readonly<{ _tag: 'Paragraph'; inlines: ReadonlyArray<Inline> }>
  | Readonly<{
      _tag: 'List'
      ordered: boolean
      items: ReadonlyArray<ReadonlyArray<Inline>>
    }>
  | Readonly<{ _tag: 'Quote'; inlines: ReadonlyArray<Inline> }>
  // Every row has as many cells as the header.
  | Readonly<{
      _tag: 'Table'
      header: TableRow
      rows: ReadonlyArray<TableRow>
    }>
  | Readonly<{
      _tag: 'CodeBlock'
      // The fence's info string, lower-cased: 'typescript', 'text', or ''.
      language: string
      // The file the code belongs to, from `title="…"` on the fence.
      title: Option.Option<string>
      // Verbatim: indentation and blank lines are kept, no final newline.
      code: string
    }>
  | Readonly<{
      _tag: 'Diagram'
      // The caption, from `title="…"` on the fence.
      title: Option.Option<string>
      // What the diagram shows, for those who cannot see it: `alt="…"`.
      alt: Option.Option<string>
      // Every row has `columns` cells.
      columns: number
      rows: ReadonlyArray<DiagramRow>
    }>
  // A formula on its own lines. `source` is its LaTeX.
  | Readonly<{ _tag: 'Math'; source: string; nodes: MathNodes }>
  | Readonly<{
      _tag: 'Plot'
      title: Option.Option<string>
      alt: Option.Option<string>
      plot: Plot
    }>
  | Readonly<{
      _tag: 'Network'
      title: Option.Option<string>
      alt: Option.Option<string>
      network: Network
    }>

// INLINE

// Code spans come first: what sits between backticks is never emphasis.
// Then formulas: a `$` opens one when a character follows it and closes it
// when a character precedes it, so that `5 $ or 6 $` stays text. What is
// between them is LaTeX, where `*`, `_` and `[` are not Markdown.
const INLINE_PATTERN =
  /`([^`]+)`|(?<![\w$\\])\$([^$\s](?:[^$]*[^$\s])?)\$(?![\w$])|\{([a-z]+):\s*([^{}]+)\}|\*\*([^*]+)\*\*|\*([^*\s][^*]*)\*|\[([^\]]+)\]\(([^)\s]+)\)/g

// The same colour name, alone: `{event: orange}`.
const SWATCH = /\{([a-z]+):\s*([^{}]+)\}/g

const isSafeUrl = (url: string): boolean =>
  // Absolute http(s), mailto, or a site path — not a protocol-relative //host.
  /^(https?:\/\/|mailto:|\/(?!\/))/.test(url)

export const parseInline = (text: string): ReadonlyArray<Inline> => {
  const inlines: Array<Inline> = []
  let cursor = 0
  for (const match of text.matchAll(INLINE_PATTERN)) {
    const index = match.index
    if (index > cursor) {
      inlines.push({ _tag: 'Text', text: text.slice(cursor, index) })
    }
    const [
      whole,
      code,
      math,
      swatchKind,
      swatchText,
      strong,
      emphasis,
      linkText,
      linkUrl,
    ] = match
    if (code !== undefined) {
      inlines.push({ _tag: 'Code', text: code })
    } else if (math !== undefined) {
      inlines.push({ _tag: 'Math', text: math, nodes: parseMath(math, false) })
    } else if (swatchKind !== undefined && swatchText !== undefined) {
      inlines.push(
        isNoteKind(swatchKind)
          ? { _tag: 'Swatch', kind: swatchKind, text: swatchText.trim() }
          : // Braces around anything else are just text.
            { _tag: 'Text', text: whole },
      )
    } else if (strong !== undefined) {
      inlines.push({ _tag: 'Strong', text: strong })
    } else if (emphasis !== undefined) {
      inlines.push({ _tag: 'Emphasis', text: emphasis })
    } else if (linkText !== undefined && linkUrl !== undefined) {
      inlines.push(
        isSafeUrl(linkUrl)
          ? { _tag: 'Link', text: linkText, url: linkUrl }
          : { _tag: 'Text', text: linkText },
      )
    }
    cursor = index + whole.length
  }
  if (cursor < text.length) {
    inlines.push({ _tag: 'Text', text: text.slice(cursor) })
  }
  return inlines
}

export const inlineText = (inlines: ReadonlyArray<Inline>): string =>
  pipe(
    inlines,
    Array.map(inline => inline.text),
    Array.join(''),
  )

// BLOCKS

const HEADING = /^(#{2,3})\s+(.*)$/
const UNORDERED_ITEM = /^[-*]\s+(.*)$/
const ORDERED_ITEM = /^\d+\.\s+(.*)$/
const QUOTE = /^>\s?(.*)$/

const TABLE_ROW = /^\|(.+)\|$/
const TABLE_RULE = /^\|(?:\s*-+\s*\|)+$/

// `| a | b |`: a cell cannot hold a bar, not even in a formula.
const tableCells = (line: string): ReadonlyArray<string> =>
  Array.map((TABLE_ROW.exec(line)?.[1] ?? '').split('|'), cell => cell.trim())

// A header, a rule and rows, all of the same width.
const parseTable = (lines: ReadonlyArray<string>): Option.Option<Block> => {
  const [header, rule, ...rows] = lines
  if (
    header === undefined ||
    rule === undefined ||
    !TABLE_RULE.test(rule) ||
    !Array.every(
      lines,
      line =>
        TABLE_ROW.test(line) &&
        tableCells(line).length === tableCells(header).length,
    )
  ) {
    return Option.none()
  }
  const parseRow = (line: string): TableRow =>
    Array.map(tableCells(line), parseInline)
  return Option.some({
    _tag: 'Table',
    header: parseRow(header),
    rows: Array.map(rows, parseRow),
  })
}

type Line = Readonly<{ text: string }>

const listItemText = (line: string, ordered: boolean): Option.Option<string> =>
  Option.fromNullishOr(
    (ordered ? ORDERED_ITEM : UNORDERED_ITEM).exec(line)?.[1],
  )

const parseChunk = (chunk: ReadonlyArray<Line>): ReadonlyArray<Block> => {
  const lines = Array.map(chunk, line => line.text.trim())
  const first = lines[0] ?? ''

  const heading = HEADING.exec(first)
  if (heading !== null && lines.length === 1) {
    return [
      {
        _tag: 'Heading',
        level: heading[1] === '##' ? 2 : 3,
        inlines: parseInline(heading[2] ?? ''),
      },
    ]
  }

  if (Array.every(lines, line => QUOTE.test(line))) {
    return [
      {
        _tag: 'Quote',
        inlines: parseInline(
          pipe(
            lines,
            Array.map(line => QUOTE.exec(line)?.[1] ?? ''),
            Array.join(' '),
          ),
        ),
      },
    ]
  }

  const maybeTable = parseTable(lines)
  if (Option.isSome(maybeTable)) {
    return [maybeTable.value]
  }

  const ordered = ORDERED_ITEM.test(first)
  if (ordered || UNORDERED_ITEM.test(first)) {
    const items = Array.getSomes(
      Array.map(lines, line => listItemText(line, ordered)),
    )
    if (items.length === lines.length) {
      return [
        {
          _tag: 'List',
          ordered,
          items: Array.map(items, parseInline),
        },
      ]
    }
  }

  return [{ _tag: 'Paragraph', inlines: parseInline(Array.join(lines, ' ')) }]
}

// A fence opens with three backticks, a language and optional `title="…"`
// and `alt="…"`, and closes with three backticks alone on a line.
const FENCE = /^```\s*([^\s`]*)\s*([^`]*)$/
const FENCE_TITLE = /\btitle="([^"]*)"/
const FENCE_ALT = /\balt="([^"]*)"/

type Fence = Readonly<{
  language: string
  title: Option.Option<string>
  alt: Option.Option<string>
}>

const fenceAttribute = (pattern: RegExp, info: string): Option.Option<string> =>
  pipe(
    Option.fromNullishOr(pattern.exec(info)?.[1]),
    Option.filter(value => value !== ''),
  )

const fenceOf = (line: string): Option.Option<Fence> =>
  pipe(
    Option.fromNullishOr(FENCE.exec(line.trim())),
    Option.map(match => ({
      language: (match[1] ?? '').toLowerCase(),
      title: fenceAttribute(FENCE_TITLE, match[2] ?? ''),
      alt: fenceAttribute(FENCE_ALT, match[2] ?? ''),
    })),
  )

// DIAGRAMS
//
// One line per row, cells separated by `|`. The first cell names the row
// (leave it empty for none); each other cell is a note (`event: Account
// opened`), an arrow, a few words, or nothing:
//
//   Events | event: Account opened | → | event: Money deposited

export const DIAGRAM_LANGUAGE = 'diagram'
export const PLOT_LANGUAGE = 'plot'
export const NETWORK_LANGUAGE = 'network'

// A formula on its own lines opens and closes with `$$`, alone on a line or
// around a formula that fits on one.
const MATH_FENCE = '$$'

const NOTE = /^([a-z]+):\s+(.+)$/
const CONNECTOR = /^[→←↑↓↗↘↖↙+=]$/

const parseDiagramCell = (text: string): DiagramCell => {
  if (text === '') {
    return { _tag: 'Empty' }
  }
  if (CONNECTOR.test(text)) {
    return { _tag: 'Connector', text }
  }
  const note = NOTE.exec(text)
  const kind = note?.[1] ?? ''
  return note !== null && isNoteKind(kind)
    ? { _tag: 'Note', kind, text: note[2] ?? '' }
    : { _tag: 'Label', text }
}

const parseDiagram = (
  fence: Fence,
  lines: ReadonlyArray<string>,
): Extract<Block, { _tag: 'Diagram' }> => {
  const rows = pipe(
    lines,
    Array.filter(line => line.trim() !== ''),
    Array.map(line => {
      const [lane = '', ...cells] = Array.map(line.split('|'), cell =>
        cell.trim(),
      )
      return { lane, cells: Array.map(cells, parseDiagramCell) }
    }),
  )
  const columns = Math.max(0, ...Array.map(rows, row => row.cells.length))
  return {
    _tag: 'Diagram',
    title: fence.title,
    alt: fence.alt,
    columns,
    rows: Array.map(rows, row => ({
      lane: row.lane,
      cells: Array.pad(row.cells, columns, { _tag: 'Empty' }),
    })),
  }
}

type Chunk =
  | Readonly<{ _tag: 'Lines'; lines: ReadonlyArray<Line> }>
  | Readonly<{ _tag: 'Math'; source: string }>
  | Readonly<{ _tag: 'Fenced'; fence: Fence; lines: ReadonlyArray<string> }>

export const parseArticle = (source: string): ReadonlyArray<Block> => {
  // A heading always stands alone, even without a blank line after it, and
  // so does fenced code, whose lines are kept as they are written.
  const chunks: Array<Chunk> = []
  let current: Array<Line> = []
  let maybeFence: Option.Option<Fence> = Option.none()
  let fenced: Array<string> = []
  let maybeFormula: Option.Option<Array<string>> = Option.none()
  const flush = (): void => {
    if (current.length > 0) {
      chunks.push({ _tag: 'Lines', lines: current })
      current = []
    }
  }
  const closeFence = (fence: Fence): void => {
    chunks.push({ _tag: 'Fenced', fence, lines: fenced })
    maybeFence = Option.none()
    fenced = []
  }
  for (const raw of source.replace(/\r\n/g, '\n').split('\n')) {
    const text = raw.trim()
    if (Option.isSome(maybeFence)) {
      if (text === '```') {
        closeFence(maybeFence.value)
      } else {
        fenced.push(raw.trimEnd())
      }
      continue
    }
    if (Option.isSome(maybeFormula)) {
      if (text === MATH_FENCE) {
        chunks.push({
          _tag: 'Math',
          source: Array.join(maybeFormula.value, ' '),
        })
        maybeFormula = Option.none()
      } else {
        maybeFormula.value.push(text)
      }
      continue
    }
    const opening = fenceOf(raw)
    if (Option.isSome(opening)) {
      flush()
      maybeFence = opening
    } else if (text === MATH_FENCE) {
      flush()
      maybeFormula = Option.some([])
    } else if (
      text.length > 2 * MATH_FENCE.length &&
      text.startsWith(MATH_FENCE) &&
      text.endsWith(MATH_FENCE)
    ) {
      flush()
      chunks.push({
        _tag: 'Math',
        source: text.slice(MATH_FENCE.length, -MATH_FENCE.length).trim(),
      })
    } else if (text === '') {
      flush()
    } else if (HEADING.test(text)) {
      flush()
      chunks.push({ _tag: 'Lines', lines: [{ text }] })
    } else {
      current.push({ text })
    }
  }
  // A fence left open runs to the end of the text.
  if (Option.isSome(maybeFence)) {
    closeFence(maybeFence.value)
  }
  if (Option.isSome(maybeFormula)) {
    chunks.push({ _tag: 'Math', source: Array.join(maybeFormula.value, ' ') })
  }
  flush()
  return Array.flatMap(chunks, (chunk): ReadonlyArray<Block> => {
    if (chunk._tag === 'Lines') {
      return parseChunk(chunk.lines)
    }
    if (chunk._tag === 'Math') {
      return [
        {
          _tag: 'Math',
          source: chunk.source,
          nodes: parseMath(chunk.source, true),
        },
      ]
    }
    if (chunk.fence.language === DIAGRAM_LANGUAGE) {
      return [parseDiagram(chunk.fence, chunk.lines)]
    }
    if (chunk.fence.language === NETWORK_LANGUAGE) {
      return [
        {
          _tag: 'Network',
          title: chunk.fence.title,
          alt: chunk.fence.alt,
          network: parseNetwork(chunk.lines),
        },
      ]
    }
    if (chunk.fence.language === PLOT_LANGUAGE) {
      return [
        {
          _tag: 'Plot',
          title: chunk.fence.title,
          alt: chunk.fence.alt,
          plot: parsePlot(chunk.lines),
        },
      ]
    }
    return [
      {
        _tag: 'CodeBlock',
        language: chunk.fence.language,
        title: chunk.fence.title,
        code: Array.join(chunk.lines, '\n'),
      },
    ]
  })
}

export type FigureKind =
  | typeof DIAGRAM_LANGUAGE
  | typeof PLOT_LANGUAGE
  | typeof NETWORK_LANGUAGE

const figureKind = (language: string): Option.Option<FigureKind> =>
  language === DIAGRAM_LANGUAGE ||
  language === PLOT_LANGUAGE ||
  language === NETWORK_LANGUAGE
    ? Option.some(language)
    : Option.none()

// The article as plain Markdown, for readers that draw nothing (the
// Markdown versions of the pages, the word count): each diagram, plot
// or network becomes its caption and its description, and a colour name is plain
// bold text. Formulas stay in LaTeX, which is how they are written anyway.
export const withoutFigures = (
  source: string,
  describe: (kind: FigureKind, title: string, alt: string) => string,
): string => {
  const kept: Array<string> = []
  let isInDiagram = false
  let isInCode = false
  for (const raw of source.replace(/\r\n/g, '\n').split('\n')) {
    const text = raw.trim()
    if (isInDiagram) {
      isInDiagram = text !== '```'
      continue
    }
    if (isInCode) {
      isInCode = text !== '```'
      kept.push(raw)
      continue
    }
    const opening = fenceOf(raw)
    const maybeKind = Option.flatMap(opening, fence =>
      figureKind(fence.language),
    )
    if (Option.isSome(opening) && Option.isSome(maybeKind)) {
      isInDiagram = true
      kept.push(
        describe(
          maybeKind.value,
          Option.getOrElse(opening.value.title, () => ''),
          Option.getOrElse(opening.value.alt, () => ''),
        ),
      )
      continue
    }
    isInCode = Option.isSome(opening)
    kept.push(
      isInCode
        ? raw
        : raw.replace(SWATCH, (whole, kind: string, words: string) =>
            isNoteKind(kind) ? `**${words.trim()}**` : whole,
          ),
    )
  }
  return Array.join(kept, '\n')
}

export const codeLines = (code: string): ReadonlyArray<string> =>
  code.split('\n')

const WORDS_PER_MINUTE = 220

export const wordCount = (source: string): number =>
  source.split(/\s+/).filter(word => /[\p{L}\p{N}]/u.test(word)).length

export const readingMinutes = (source: string): number =>
  Math.max(1, Math.round(wordCount(source) / WORDS_PER_MINUTE))
