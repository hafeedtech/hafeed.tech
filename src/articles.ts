// Article helpers shared by the view, the Markdown versions and the SEO
// metadata. Bodies are parsed once at module load, not on every render.

import { Array, Option } from 'effect'

import {
  type Block,
  parseArticle,
  readingMinutes,
  wordCount,
} from './articleMarkdown'
import { ARTICLES, type Article, type Language, localize } from './content'
import { UI } from './copy'
import { type Position } from './grid'

export const ARTICLES_COLUMN = 3

export const articleAt = (position: Position): Option.Option<Article> =>
  position.column === ARTICLES_COLUMN
    ? Array.get(ARTICLES, position.row - 1)
    : Option.none()

export const articlePosition = (index: number): Position => ({
  column: ARTICLES_COLUMN,
  row: index + 1,
})

const PARSED: ReadonlyMap<
  string,
  Readonly<Record<Language, ReadonlyArray<Block>>>
> = new Map(
  Array.map(ARTICLES, article => [
    article.slug,
    { fr: parseArticle(article.body.fr), en: parseArticle(article.body.en) },
  ]),
)

export const articleBlocks = (
  article: Article,
  language: Language,
): ReadonlyArray<Block> => PARSED.get(article.slug)?.[language] ?? []

export const articleWordCount = (
  article: Article,
  language: Language,
): number => wordCount(localize(language, article.body))

export const articleReadingMinutes = (
  article: Article,
  language: Language,
): number => readingMinutes(localize(language, article.body))

// Deterministic date formatting (identical on the server and in the browser).
const MONTHS: Record<Language, ReadonlyArray<string>> = {
  fr: [
    'janvier',
    'février',
    'mars',
    'avril',
    'mai',
    'juin',
    'juillet',
    'août',
    'septembre',
    'octobre',
    'novembre',
    'décembre',
  ],
  en: [
    'January',
    'February',
    'March',
    'April',
    'May',
    'June',
    'July',
    'August',
    'September',
    'October',
    'November',
    'December',
  ],
}

export const formatDate = (isoDate: string, language: Language): string => {
  const [year, month, day] = isoDate.split('-')
  const monthName = Array.get(MONTHS[language], globalThis.Number(month) - 1)
  return Option.match(monthName, {
    onNone: () => isoDate,
    onSome: name => `${globalThis.Number(day)} ${name} ${year}`,
  })
}

// Time left at a given reading progress (0 to 100), e.g. "2 min restantes".
export const remainingLabel = (
  article: Article,
  progress: number,
  language: Language,
): string => {
  const minutes = Math.ceil(
    articleReadingMinutes(article, language) * (1 - progress / 100),
  )
  return minutes <= 0
    ? localize(language, UI.finishedReading)
    : `${minutes} ${localize(language, minutes === 1 ? UI.minuteLeft : UI.minutesLeft)}`
}

export const articleMeta = (article: Article, language: Language): string =>
  `${formatDate(article.datePublished, language)} · ${articleReadingMinutes(article, language)} ${language === 'fr' ? 'min de lecture' : 'min read'}`
