// A deliberately small Markdown parser for the articles in src/articles/.
// It turns the subset the articles use into typed blocks that the view renders
// with the HTML builder, so article text never goes through innerHTML.
//
// Blocks: `##` / `###` headings, paragraphs, `-` and `1.` lists, `>` quotes.
// Inline: `**strong**`, `*emphasis*`, `[text](url)`.

import { Array, Option, pipe } from 'effect'

export type Inline =
  | Readonly<{ _tag: 'Text'; text: string }>
  | Readonly<{ _tag: 'Strong'; text: string }>
  | Readonly<{ _tag: 'Emphasis'; text: string }>
  | Readonly<{ _tag: 'Link'; text: string; url: string }>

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

// INLINE

const INLINE_PATTERN =
  /\*\*([^*]+)\*\*|\*([^*\s][^*]*)\*|\[([^\]]+)\]\(([^)\s]+)\)/g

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
    const [whole, strong, emphasis, linkText, linkUrl] = match
    if (strong !== undefined) {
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

export const parseArticle = (source: string): ReadonlyArray<Block> => {
  // A heading always stands alone, even without a blank line after it.
  const chunks: Array<Array<Line>> = []
  let current: Array<Line> = []
  const flush = (): void => {
    if (current.length > 0) {
      chunks.push(current)
      current = []
    }
  }
  for (const raw of source.replace(/\r\n/g, '\n').split('\n')) {
    const text = raw.trim()
    if (text === '') {
      flush()
    } else if (HEADING.test(text)) {
      flush()
      chunks.push([{ text }])
    } else {
      current.push({ text })
    }
  }
  flush()
  return Array.flatMap(chunks, parseChunk)
}

const WORDS_PER_MINUTE = 220

export const wordCount = (source: string): number =>
  source.split(/\s+/).filter(word => /[\p{L}\p{N}]/u.test(word)).length

export const readingMinutes = (source: string): number =>
  Math.max(1, Math.round(wordCount(source) / WORDS_PER_MINUTE))
