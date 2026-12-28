// Markdown versions of every page, plus llms.txt / llms-full.txt, so LLMs and
// agents get each page's content without the full-grid HTML, the navigation
// and the carousels. Generated at build time by scripts/build-static-files.mjs.

import { Array, Match, Option, pipe } from 'effect'

import {
  articleAt,
  articleMarkdown,
  articleMeta,
  articlePosition,
} from './articles'
import {
  ARTICLES,
  type Article,
  CLIENTS,
  IDENTITY,
  type Language,
  type Localized,
  PUBLIC_SOCIAL_LINKS,
  ROLES,
  type Role,
  SECTIONS,
  SOURCE_CODE_URL,
  TECHNOLOGIES,
  localize,
} from './content'
import { UI } from './copy'
import {
  ARTICLES_COLUMN,
  CLIENTS_POSITION,
  COLUMN_SIZES,
  CONTACT_POSITION,
  EXPERTISE_COLUMN,
  EXPERTISE_POSITION,
  HOME,
  type Position,
  TECHNOLOGIES_POSITION,
  WRITING_POSITION,
  matchExpertiseRow,
  roleAt,
  rolePosition,
} from './grid'
import { SITE_ORIGIN, positionToPath } from './route'

// TEXT

const MD = {
  sector: { fr: 'Secteur', en: 'Sector' },
  website: { fr: 'Site', en: 'Website' },
  keywords: { fr: 'Mots-clés', en: 'Keywords' },
  pages: { fr: 'Pages', en: 'Pages' },
  areas: { fr: 'Domaines d’intervention', en: 'Areas' },
  contact: { fr: 'Contact', en: 'Contact' },
  email: { fr: 'E-mail', en: 'Email' },
  learnMore: { fr: 'En savoir plus', en: 'Learn more' },
  siteIndex: { fr: 'Index du site pour les LLM', en: 'Site index for LLMs' },
  fullContent: {
    fr: 'Tout le contenu du site en un seul fichier (français puis anglais)',
    en: 'The whole site content in a single file (French then English)',
  },
  languageNote: {
    fr: 'Site bilingue : les pages Markdown ci-dessous sont en français ; llms-full.txt contient tout le contenu en français puis en anglais.',
    en: 'Bilingual site: the Markdown pages are in French; llms-full.txt holds the full content in French, then in English.',
  },
} satisfies Record<string, Localized>

// PATHS

const markdownPathFor = (path: string): string => {
  const trimmed = path.replace(/\/+$/, '')
  return trimmed === '' ? '/index.md' : `${trimmed}.md`
}

export const pagePath = (position: Position): string =>
  markdownPathFor(positionToPath(position))

export const markdownPathForUrl = (url: string): string =>
  markdownPathFor(new URL(url).pathname)

const absolute = (path: string): string => `${SITE_ORIGIN}${path}`

export const ALL_POSITIONS: ReadonlyArray<Position> = Array.flatMap(
  COLUMN_SIZES,
  (size, column) => Array.makeBy(size, row => ({ column, row })),
)

// HELPERS

const contactLinks = (language: Language): ReadonlyArray<string> => [
  `- ${localize(language, MD.email)} : <mailto:${IDENTITY.email}>`,
  ...Array.map(PUBLIC_SOCIAL_LINKS, link => `- ${link.label} : <${link.url}>`),
  `- ${localize(language, UI.sourceCode)} : <${SOURCE_CODE_URL}>`,
]

// The title at the head of a page, its h1.
export const pageTitle = (position: Position, language: Language): string =>
  Match.value(position.column).pipe(
    Match.when(0, () => IDENTITY.domain),
    Match.when(EXPERTISE_COLUMN, () =>
      localize(
        language,
        matchExpertiseRow<Localized>(position.row, {
          onOverview: () => UI.rolesTitle,
          onRole: role => role.title,
          onTechnologies: () => UI.stackTitle,
          onClients: () => UI.clientsTitle,
        }),
      ),
    ),
    Match.when(ARTICLES_COLUMN, () =>
      Option.match(articleAt(position), {
        onNone: () => localize(language, UI.publicationsTitle),
        onSome: article => localize(language, article.title),
      }),
    ),
    Match.orElse(() => localize(language, UI.contactTitle)),
  )

// The name of a page of its own inside a section: a role, the technologies,
// the clients, an article.
const ownName = (position: Position): Option.Option<Localized> =>
  position.column === EXPERTISE_COLUMN
    ? matchExpertiseRow<Option.Option<Localized>>(position.row, {
        onOverview: () => Option.none(),
        onRole: role => Option.some(role.title),
        onTechnologies: () => Option.some(UI.stackEyebrow),
        onClients: () => Option.some(UI.clientsEyebrow),
      })
    : Option.map(articleAt(position), article => article.title)

// Short page name, as in the site navigation: the label of a panel, and what
// the title of its document starts with.
export const pageName = (position: Position, language: Language): string =>
  Option.match(ownName(position), {
    onNone: () => sectionLabel(position, language),
    onSome: name => localize(language, name),
  })

// One-line description of a page, for llms.txt.
const pageSummary = (position: Position, language: Language): string =>
  pipe(
    roleAt(position),
    Option.map(role => role.promise),
    Option.orElse(() =>
      Option.map(articleAt(position), article => article.summary),
    ),
    Option.match({
      onNone: () =>
        position.column === 0
          ? localize(language, IDENTITY.headline)
          : pageTitle(position, language),
      onSome: summary => localize(language, summary),
    }),
  )

const documentTitle = (position: Position, language: Language): string =>
  position.column === 0
    ? `${IDENTITY.domain} — ${IDENTITY.name}, ${localize(language, IDENTITY.headline)}`
    : `${pageName(position, language)} — ${IDENTITY.domain}`

export const sectionLabel = (position: Position, language: Language): string =>
  pipe(
    Array.get(SECTIONS, position.column),
    Option.map(section => localize(language, section.label)),
    Option.getOrElse(() => IDENTITY.domain),
  )

const frontMatter = (position: Position, language: Language): string =>
  [
    '---',
    `title: ${JSON.stringify(documentTitle(position, language))}`,
    `url: ${absolute(positionToPath(position))}`,
    `section: ${JSON.stringify(sectionLabel(position, language))}`,
    `author: ${JSON.stringify(IDENTITY.name)}`,
    ...Option.match(articleAt(position), {
      onNone: () => [],
      onSome: article => [`date: ${article.datePublished}`],
    }),
    `lang: ${language}`,
    '---',
  ].join('\n')

const footer = (language: Language): string =>
  [
    '---',
    '',
    `${IDENTITY.name} — ${localize(language, IDENTITY.headline)}.`,
    `${localize(language, MD.contact)} : <mailto:${IDENTITY.email}> · ${localize(language, MD.siteIndex)} : <${absolute('/llms.txt')}>`,
  ].join('\n')

const roleLink = (role: Role, index: number, language: Language): string =>
  `- [${localize(language, role.title)}](${absolute(pagePath(rolePosition(index)))}) : ${localize(language, role.promise)}`

const pageLink = (position: Position, language: Language): string =>
  `[${pageName(position, language)}](${absolute(pagePath(position))})`

// The pages that open or close a section: everything but the roles and the
// articles, which their own section lists.
const MAIN_PAGES: ReadonlyArray<Position> = [
  EXPERTISE_POSITION,
  TECHNOLOGIES_POSITION,
  CLIENTS_POSITION,
  WRITING_POSITION,
  CONTACT_POSITION,
]

// PAGE BODIES

const homeBody = (language: Language): ReadonlyArray<string> => [
  `# ${IDENTITY.domain}`,
  '',
  `**${IDENTITY.name}** — ${localize(language, IDENTITY.headline)}.`,
  '',
  localize(language, IDENTITY.pitch),
  '',
  `## ${localize(language, MD.areas)}`,
  '',
  ...Array.map(ROLES, (role, index) => roleLink(role, index, language)),
  '',
  `## ${localize(language, MD.pages)}`,
  '',
  ...Array.map(MAIN_PAGES, position => `- ${pageLink(position, language)}`),
  '',
  `## ${localize(language, MD.contact)}`,
  '',
  ...contactLinks(language),
]

const rolesBody = (language: Language): ReadonlyArray<string> => [
  `# ${localize(language, UI.rolesTitle)}`,
  '',
  localize(language, UI.rolesLead),
  '',
  ...Array.map(ROLES, (role, index) => roleLink(role, index, language)),
  '',
  `## ${localize(language, UI.seeAlso)}`,
  '',
  ...Array.map(
    [TECHNOLOGIES_POSITION, CLIENTS_POSITION],
    position =>
      `- ${pageLink(position, language)} : ${pageTitle(position, language)}`,
  ),
  '',
  `[${localize(language, UI.contactMe)}](${absolute(pagePath(CONTACT_POSITION))})`,
]

const roleBody = (role: Role, language: Language): ReadonlyArray<string> => [
  `# ${localize(language, role.title)}`,
  '',
  localize(language, role.promise),
  '',
  `## ${localize(language, UI.whatYouGet)}`,
  '',
  ...Array.map(role.benefits, benefit => `- ${localize(language, benefit)}`),
  '',
  `${localize(language, MD.keywords)} : ${pipe(
    role.keywords,
    Array.map(keyword => localize(language, keyword)),
    Array.join(', '),
  )}`,
  '',
  `[${localize(language, UI.contactMe)}](${absolute(pagePath(CONTACT_POSITION))})`,
]

const technologiesBody = (language: Language): ReadonlyArray<string> => [
  `# ${localize(language, UI.stackTitle)}`,
  '',
  localize(language, UI.stackLead),
  '',
  ...Array.flatMap(TECHNOLOGIES, technology => [
    `## ${technology.name}`,
    '',
    localize(language, technology.description),
    '',
    `${localize(language, MD.website)} : <${technology.url}>`,
    '',
  ]),
]

const publicationsBody = (language: Language): ReadonlyArray<string> => [
  `# ${localize(language, UI.publicationsTitle)}`,
  '',
  localize(language, UI.publicationsLead),
  '',
  ...Array.flatMap(ARTICLES, (article, index) => [
    `## [${localize(language, article.title)}](${absolute(pagePath(articlePosition(index)))})`,
    '',
    localize(language, article.summary),
    '',
    `*${articleMeta(article, language)}*`,
    '',
  ]),
]

const articleBody = (
  article: Article,
  language: Language,
): ReadonlyArray<string> => [
  `# ${localize(language, article.title)}`,
  '',
  `*${articleMeta(article, language)} — ${IDENTITY.name}*`,
  '',
  `> ${localize(language, article.summary)}`,
  '',
  articleMarkdown(article, language).trim(),
  '',
  `[${localize(language, UI.allArticles)}](${absolute(pagePath(WRITING_POSITION))}) · [${localize(language, UI.contactMe)}](${absolute(pagePath(CONTACT_POSITION))})`,
]

const clientsBody = (language: Language): ReadonlyArray<string> => [
  `# ${localize(language, UI.clientsTitle)}`,
  '',
  localize(language, UI.clientsLead),
  '',
  ...Array.flatMap(CLIENTS, client => [
    `## ${client.name}`,
    '',
    `${localize(language, MD.sector)} : ${localize(language, client.sector)}`,
    '',
    localize(language, client.description),
    '',
    `${localize(language, MD.website)} : <${client.url}>`,
    '',
  ]),
]

const contactBody = (language: Language): ReadonlyArray<string> => [
  `# ${localize(language, UI.contactTitle)}`,
  '',
  localize(language, UI.contactLead),
  '',
  ...contactLinks(language),
]

const pageBody = (
  position: Position,
  language: Language,
): ReadonlyArray<string> =>
  Match.value(position.column).pipe(
    Match.when(0, () => homeBody(language)),
    Match.when(EXPERTISE_COLUMN, () =>
      matchExpertiseRow(position.row, {
        onOverview: () => rolesBody(language),
        onRole: role => roleBody(role, language),
        onTechnologies: () => technologiesBody(language),
        onClients: () => clientsBody(language),
      }),
    ),
    Match.when(ARTICLES_COLUMN, () =>
      Option.match(articleAt(position), {
        onNone: () => publicationsBody(language),
        onSome: article => articleBody(article, language),
      }),
    ),
    Match.orElse(() => contactBody(language)),
  )

const trimTrailingBlankLines = (
  lines: ReadonlyArray<string>,
): ReadonlyArray<string> =>
  pipe(
    Array.findLastIndex(lines, line => line !== ''),
    Option.match({
      onNone: () => [],
      onSome: last => Array.take(lines, last + 1),
    }),
  )

// PUBLIC

export const pageMarkdown = (position: Position, language: Language): string =>
  [
    frontMatter(position, language),
    '',
    ...trimTrailingBlankLines(pageBody(position, language)),
    '',
    footer(language),
    '',
  ].join('\n')

export const llmsTxt = (): string =>
  [
    `# ${IDENTITY.domain}`,
    '',
    `> ${IDENTITY.name} — ${localize('fr', IDENTITY.headline)}. ${localize('fr', IDENTITY.pitch)}`,
    '',
    localize('fr', MD.languageNote),
    '',
    `> EN — ${IDENTITY.name}: ${localize('en', IDENTITY.headline)}. ${localize('en', IDENTITY.pitch)}`,
    '',
    `${localize('fr', MD.contact)} : <mailto:${IDENTITY.email}>`,
    '',
    `## ${localize('fr', MD.pages)}`,
    '',
    ...Array.map(
      ALL_POSITIONS,
      position =>
        `- [${pageName(position, 'fr')}](${absolute(pagePath(position))}) : ${pageSummary(position, 'fr')}`,
    ),
    '',
    '## Optional',
    '',
    `- [Terminal](${absolute('/#terminal')}) : easter egg, un terminal en lecture seule pour parcourir ces fichiers .md (\`ls\`, \`cat\`, \`grep\`…). Aussi avec la touche \` ou ² sur le site.`,
    `- [llms-full.txt](${absolute('/llms-full.txt')}) : ${localize('fr', MD.fullContent)}`,
    '',
  ].join('\n')

export const llmsFullTxt = (): string =>
  pipe(
    ['fr', 'en'] as const,
    Array.flatMap(language =>
      Array.map(ALL_POSITIONS, position => pageMarkdown(position, language)),
    ),
    Array.join('\n'),
  )

export type MarkdownFile = Readonly<{ path: string; content: string }>

export const markdownFiles = (): ReadonlyArray<MarkdownFile> => [
  ...Array.map(ALL_POSITIONS, position => ({
    path: pagePath(position),
    content: pageMarkdown(position, 'fr'),
  })),
  // Alias of /index.md, so the "URL + .md" convention also works for "/".
  { path: '/.md', content: pageMarkdown(HOME, 'fr') },
  { path: '/llms.txt', content: llmsTxt() },
  { path: '/llms-full.txt', content: llmsFullTxt() },
]
