// A deliberately small Markdown parser for the articles in src/articles/.
// It turns the subset the articles use into typed blocks that the view renders
// with the HTML builder, so article text never goes through innerHTML.
//
// Blocks: `##` / `###` headings, paragraphs, `-` and `1.` lists, `>` quotes,
// fenced code (```language title="file name") and diagrams made of sticky
// notes (```diagram title="caption" alt="description").
// Inline: `**strong**`, `*emphasis*`, `[text](url)`, `` `code` `` and a
// colour name written in the colour of a kind of note: `{event: orange}`.

import { Array, Option, pipe } from 'effect'

export type Inline =
  | Readonly<{ _tag: 'Text'; text: string }>
  | Readonly<{ _tag: 'Strong'; text: string }>
  | Readonly<{ _tag: 'Emphasis'; text: string }>
  | Readonly<{ _tag: 'Code'; text: string }>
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

// INLINE

// Code spans come first: what sits between backticks is never emphasis.
const INLINE_PATTERN =
  /`([^`]+)`|\{([a-z]+):\s*([^{}]+)\}|\*\*([^*]+)\*\*|\*([^*\s][^*]*)\*|\[([^\]]+)\]\(([^)\s]+)\)/g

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
      swatchKind,
      swatchText,
      strong,
      emphasis,
      linkText,
      linkUrl,
    ] = match
    if (code !== undefined) {
      inlines.push({ _tag: 'Code', text: code })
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
  | Readonly<{ _tag: 'Fenced'; fence: Fence; lines: ReadonlyArray<string> }>

export const parseArticle = (source: string): ReadonlyArray<Block> => {
  // A heading always stands alone, even without a blank line after it, and
  // so does fenced code, whose lines are kept as they are written.
  const chunks: Array<Chunk> = []
  let current: Array<Line> = []
  let maybeFence: Option.Option<Fence> = Option.none()
  let fenced: Array<string> = []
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
    const opening = fenceOf(raw)
    if (Option.isSome(opening)) {
      flush()
      maybeFence = opening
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
  flush()
  return Array.flatMap(chunks, (chunk): ReadonlyArray<Block> =>
    chunk._tag === 'Lines'
      ? parseChunk(chunk.lines)
      : chunk.fence.language === DIAGRAM_LANGUAGE
        ? [parseDiagram(chunk.fence, chunk.lines)]
        : [
            {
              _tag: 'CodeBlock',
              language: chunk.fence.language,
              title: chunk.fence.title,
              code: Array.join(chunk.lines, '\n'),
            },
          ],
  )
}

// The article as plain Markdown, for readers that render no diagram (the
// Markdown versions of the pages, the word count): each diagram becomes its
// caption and its description, and a colour name is plain bold text.
export const withoutDiagrams = (
  source: string,
  describe: (title: string, alt: string) => string,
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
    if (Option.isSome(opening) && opening.value.language === DIAGRAM_LANGUAGE) {
      isInDiagram = true
      kept.push(
        describe(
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
