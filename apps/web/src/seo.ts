// Search and answer-engine metadata: a description per page, schema.org JSON-LD,
// sitemap.xml and robots.txt. Pure functions, used by the server entry for
// each prerendered page and by scripts/build-static-files.mjs.

import { Array, Match, Option, pipe } from 'effect'

import { articleAt, articlePosition, articleWordCount } from './articles'
import {
  ARTICLES,
  type Article,
  CLIENTS,
  IDENTITY,
  type Language,
  PUBLIC_SOCIAL_LINKS,
  ROLES,
  type Role,
  SECTIONS,
  TECHNOLOGIES,
  localize,
} from './content'
import { UI } from './copy'
import {
  ARTICLES_COLUMN,
  CONTACT_POSITION,
  EXPERTISE_COLUMN,
  EXPERTISE_POSITION,
  type Position,
  WRITING_POSITION,
  matchExpertiseRow,
  rolePosition,
} from './grid'
import { ALL_POSITIONS, pageName, pagePath } from './markdown'
import { OG_IMAGE_HEIGHT, OG_IMAGE_WIDTH, ogCard, ogImageAlt } from './ogImage'
import { ALL_PATHS, SITE_ORIGIN, positionToPath } from './route'

const DESCRIPTION_MAX_LENGTH = 160

const absolute = (path: string): string => `${SITE_ORIGIN}${path}`

const listOf = (items: ReadonlyArray<string>, language: Language): string =>
  pipe(
    Array.last(items),
    Option.match({
      onNone: () => '',
      onSome: last =>
        items.length === 1
          ? last
          : `${Array.join(Array.dropRight(items, 1), ', ')} ${language === 'fr' ? 'et' : 'and'} ${last}`,
    }),
  )

// PAGE LOOKUP

const pathnameOf = (url: string): string =>
  new URL(url).pathname.replace(/(.)\/+$/, '$1')

export const positionForUrl = (url: string): Option.Option<Position> =>
  Array.findFirst(
    ALL_POSITIONS,
    position => positionToPath(position) === pathnameOf(url),
  )

// DESCRIPTIONS

// Cuts on a word boundary so the description fits search snippets.
export const clipDescription = (text: string): string => {
  if (text.length <= DESCRIPTION_MAX_LENGTH) {
    return text
  }
  const cut = text.slice(0, DESCRIPTION_MAX_LENGTH - 1)
  const lastSpace = cut.lastIndexOf(' ')
  return `${cut.slice(0, lastSpace > 0 ? lastSpace : cut.length).replace(/[\s,;:.–—-]+$/, '')}…`
}

const rawDescription = (position: Position, language: Language): string =>
  Match.value(position.column).pipe(
    Match.when(0, () =>
      language === 'fr'
        ? `${IDENTITY.name} : ${localize(language, IDENTITY.headline).toLowerCase()}. Des idées aux produits numériques fiables, utilisés chaque jour.`
        : `${IDENTITY.name}: ${localize(language, IDENTITY.headline).toLowerCase()}. From ideas to dependable digital products, used every day.`,
    ),
    Match.when(EXPERTISE_COLUMN, () =>
      matchExpertiseRow(position.row, {
        onOverview: () =>
          `${localize(language, UI.rolesTitle)} ${listOf(
            Array.map(ROLES, role => localize(language, role.title)),
            language,
          )}.`,
        onRole: role =>
          `${localize(language, role.title)} — ${localize(language, role.promise)} ${IDENTITY.name}, ${IDENTITY.domain}.`,
        onTechnologies: () =>
          `${localize(language, UI.stackTitle)} ${listOf(
            pipe(
              TECHNOLOGIES,
              Array.take(6),
              Array.map(technology => technology.name),
            ),
            language,
          )}…`,
        onClients: () =>
          `${localize(language, UI.clientsTitle)} ${listOf(
            Array.map(CLIENTS, client => client.name),
            language,
          )}.`,
      }),
    ),
    Match.when(ARTICLES_COLUMN, () =>
      Option.match(articleAt(position), {
        onNone: () =>
          `${localize(language, UI.publicationsTitle)} ${listOf(
            Array.map(
              ARTICLES,
              article => `« ${localize(language, article.title)} »`,
            ),
            language,
          )}.`,
        onSome: article => localize(language, article.summary),
      }),
    ),
    Match.orElse(
      () => `${localize(language, UI.contactLead)} ${IDENTITY.email}`,
    ),
  )

export const pageDescription = (
  position: Position,
  language: Language,
): string => clipDescription(rawDescription(position, language))

// JSON-LD

type JsonLd = Readonly<Record<string, unknown>>

const PERSON_ID = `${SITE_ORIGIN}/#person`
const SERVICE_ID = `${SITE_ORIGIN}/#service`
const WEBSITE_ID = `${SITE_ORIGIN}/#website`

const pageUrl = (position: Position): string =>
  absolute(positionToPath(position))

const imageUrl = (position: Position): string =>
  absolute(ogCard(position).image)

const roleServiceId = (role: Role): string =>
  `${absolute(positionToPath(EXPERTISE_POSITION))}/${role.id}#service`

const roleService = (role: Role, index: number): JsonLd => ({
  '@type': 'Service',
  '@id': roleServiceId(role),
  name: localize('fr', role.title),
  description: localize('fr', role.promise),
  url: pageUrl(rolePosition(index)),
  provider: { '@id': PERSON_ID },
})

const person: JsonLd = {
  '@type': 'Person',
  '@id': PERSON_ID,
  name: IDENTITY.name,
  url: absolute('/'),
  email: `mailto:${IDENTITY.email}`,
  jobTitle: localize('fr', IDENTITY.headline),
  description: localize('fr', IDENTITY.pitch),
  knowsAbout: [
    ...Array.map(ROLES, role => localize('fr', role.title)),
    ...Array.map(TECHNOLOGIES, technology => technology.name),
  ],
  knowsLanguage: ['fr', 'en'],
  sameAs: Array.map(PUBLIC_SOCIAL_LINKS, link => link.url),
}

const professionalService: JsonLd = {
  '@type': 'ProfessionalService',
  '@id': SERVICE_ID,
  name: IDENTITY.domain,
  url: absolute('/'),
  email: `mailto:${IDENTITY.email}`,
  description: localize('fr', IDENTITY.pitch),
  founder: { '@id': PERSON_ID },
  areaServed: { '@type': 'Country', name: 'France' },
  availableLanguage: ['fr', 'en'],
  hasOfferCatalog: {
    '@type': 'OfferCatalog',
    name: localize('fr', UI.rolesEyebrow),
    itemListElement: Array.map(ROLES, (role, index) => ({
      '@type': 'Offer',
      itemOffered: roleService(role, index),
    })),
  },
}

const website: JsonLd = {
  '@type': 'WebSite',
  '@id': WEBSITE_ID,
  name: IDENTITY.domain,
  url: absolute('/'),
  description: localize('fr', IDENTITY.headline),
  inLanguage: ['fr', 'en'],
  publisher: { '@id': PERSON_ID },
}

const sectionName = (column: number): string =>
  pipe(
    Array.get(SECTIONS, column),
    Option.map(section => localize('fr', section.label)),
    Option.getOrElse(() => IDENTITY.domain),
  )

const breadcrumb = (position: Position): Option.Option<JsonLd> => {
  if (position.column === 0) {
    return Option.none()
  }
  const sectionCrumb = {
    name: sectionName(position.column),
    url: pageUrl({ column: position.column, row: 0 }),
  }
  // A page inside a section (a role, the technologies, the clients, an
  // article) comes after the section it belongs to.
  const crumbs = [
    { name: sectionName(0), url: absolute('/') },
    sectionCrumb,
    ...(position.row === 0
      ? []
      : [{ name: pageName(position, 'fr'), url: pageUrl(position) }]),
  ]
  return Option.some({
    '@type': 'BreadcrumbList',
    itemListElement: Array.map(crumbs, (crumb, index) => ({
      '@type': 'ListItem',
      position: index + 1,
      name: crumb.name,
      item: crumb.url,
    })),
  })
}

const pageExtras = (position: Position): JsonLd =>
  Match.value(position.column).pipe(
    Match.when(0, () => ({ mainEntity: { '@id': PERSON_ID } })),
    Match.when(EXPERTISE_COLUMN, () =>
      matchExpertiseRow<JsonLd>(position.row, {
        onOverview: () => ({ mainEntity: { '@id': SERVICE_ID } }),
        onRole: role => ({ mainEntity: { '@id': roleServiceId(role) } }),
        onTechnologies: () => ({}),
        onClients: () => ({
          mentions: Array.map(CLIENTS, client => ({
            '@type': 'Organization',
            name: client.name,
            url: client.url,
          })),
        }),
      }),
    ),
    Match.when(ARTICLES_COLUMN, () =>
      Option.match(articleAt(position), {
        onNone: () => ({
          mainEntity: {
            '@type': 'ItemList',
            itemListElement: Array.map(ARTICLES, (article, index) => ({
              '@type': 'ListItem',
              position: index + 1,
              url: pageUrl(articlePosition(index)),
              name: localize('fr', article.title),
            })),
          },
        }),
        onSome: article => ({ mainEntity: { '@id': blogPostingId(article) } }),
      }),
    ),
    Match.orElse(() => ({})),
  )

const webPage = (position: Position, title: string): JsonLd => ({
  '@type':
    position.column === CONTACT_POSITION.column ? 'ContactPage' : 'WebPage',
  '@id': `${pageUrl(position)}#webpage`,
  url: pageUrl(position),
  name: title,
  description: pageDescription(position, 'fr'),
  inLanguage: 'fr',
  isPartOf: { '@id': WEBSITE_ID },
  about: { '@id': position.column === 0 ? PERSON_ID : SERVICE_ID },
  author: { '@id': PERSON_ID },
  primaryImageOfPage: {
    '@type': 'ImageObject',
    url: imageUrl(position),
    width: OG_IMAGE_WIDTH,
    height: OG_IMAGE_HEIGHT,
    caption: ogImageAlt(ogCard(position)),
  },
  ...pageExtras(position),
})

const blogPostingId = (article: Article): string =>
  `${absolute(positionToPath(WRITING_POSITION))}/${article.slug}#article`

const blogPosting = (article: Article, position: Position): JsonLd => ({
  '@type': 'BlogPosting',
  '@id': blogPostingId(article),
  headline: localize('fr', article.title),
  description: localize('fr', article.summary),
  url: pageUrl(position),
  image: imageUrl(position),
  mainEntityOfPage: { '@id': `${pageUrl(position)}#webpage` },
  datePublished: article.datePublished,
  dateModified: article.datePublished,
  inLanguage: 'fr',
  wordCount: articleWordCount(article, 'fr'),
  author: { '@id': PERSON_ID },
  publisher: { '@id': PERSON_ID },
  isPartOf: { '@id': WEBSITE_ID },
})

export const structuredData = (position: Position, title: string): JsonLd => ({
  '@context': 'https://schema.org',
  '@graph': [
    person,
    professionalService,
    website,
    webPage(position, title),
    ...Option.toArray(
      Option.map(articleAt(position), article =>
        blogPosting(article, position),
      ),
    ),
    ...Option.toArray(breadcrumb(position)),
  ],
})

// Escapes `<` so no string value can close the script element.
export const jsonLdScript = (data: JsonLd): string =>
  `<script type="application/ld+json">${JSON.stringify(data).replace(/</g, '\\u003c')}</script>`

// HEAD

const escapeAttribute = (value: string): string =>
  value
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')

const meta = (attribute: 'name' | 'property', key: string, value: string) =>
  `<meta ${attribute}="${key}" content="${escapeAttribute(value)}">`

// `@handle` from an X profile URL such as https://x.com/handle.
export const xHandle = (url: string): Option.Option<string> =>
  pipe(
    Option.liftThrowable(() => new URL(url))(),
    Option.flatMap(parsed =>
      Array.head(Array.filter(parsed.pathname.split('/'), Boolean)),
    ),
    Option.map(handle => `@${handle.replace(/^@/, '')}`),
  )

const twitterHandleMeta = (): ReadonlyArray<string> =>
  pipe(
    Array.findFirst(PUBLIC_SOCIAL_LINKS, link => link.id === 'x'),
    Option.flatMap(link => xHandle(link.url)),
    Option.match({
      onNone: () => [],
      onSome: handle => [
        meta('name', 'twitter:site', handle),
        meta('name', 'twitter:creator', handle),
      ],
    }),
  )

const imageMeta = (position: Position): ReadonlyArray<string> => {
  const url = imageUrl(position)
  const alt = ogImageAlt(ogCard(position))
  return [
    meta('property', 'og:image', url),
    meta('property', 'og:image:type', 'image/png'),
    meta('property', 'og:image:width', `${OG_IMAGE_WIDTH}`),
    meta('property', 'og:image:height', `${OG_IMAGE_HEIGHT}`),
    meta('property', 'og:image:alt', alt),
    meta('name', 'twitter:card', 'summary_large_image'),
    meta('name', 'twitter:image', url),
    meta('name', 'twitter:image:alt', alt),
  ]
}

export const pageHead = (position: Position, title: string): string =>
  [
    // Search engines may show the image of the page large.
    meta('name', 'robots', 'max-image-preview:large'),
    meta('name', 'description', pageDescription(position, 'fr')),
    meta(
      'property',
      'og:type',
      Option.isSome(articleAt(position)) ? 'article' : 'website',
    ),
    ...Option.match(articleAt(position), {
      onNone: () => [],
      onSome: article => [
        meta('property', 'article:published_time', article.datePublished),
        meta('property', 'article:author', IDENTITY.name),
      ],
    }),
    meta('property', 'og:site_name', IDENTITY.domain),
    meta('property', 'og:locale', 'fr_FR'),
    meta('property', 'og:locale:alternate', 'en_GB'),
    meta('property', 'og:title', title),
    meta('property', 'og:description', pageDescription(position, 'fr')),
    ...imageMeta(position),
    ...twitterHandleMeta(),
    `<link rel="alternate" type="text/markdown" href="${escapeAttribute(pagePath(position))}">`,
    jsonLdScript(structuredData(position, title)),
  ].join('')

// SITEMAP & ROBOTS

// lastmod only where a real date is known (the articles): a build date on
// every URL would claim changes that did not happen, and search engines
// learn to ignore an unreliable lastmod.
const lastmodFor = (path: string): Option.Option<string> =>
  pipe(
    ARTICLES,
    Array.findFirst(
      article => path === `${positionToPath(WRITING_POSITION)}/${article.slug}`,
    ),
    Option.map(article => article.datePublished),
  )

export const sitemapXml = (): string =>
  [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
    ...Array.map(ALL_PATHS, path =>
      [
        '  <url>',
        `    <loc>${absolute(path)}</loc>`,
        ...Option.match(lastmodFor(path), {
          onNone: () => [],
          onSome: date => [`    <lastmod>${date}</lastmod>`],
        }),
        `    <priority>${path === '/' ? '1.0' : '0.8'}</priority>`,
        '  </url>',
      ].join('\n'),
    ),
    '</urlset>',
    '',
  ].join('\n')

// Search, answer and training crawlers of the main AI providers, explicitly
// welcomed (they are also covered by the catch-all group).
export const AI_CRAWLERS: ReadonlyArray<string> = [
  'GPTBot',
  'OAI-SearchBot',
  'ChatGPT-User',
  'ClaudeBot',
  'Claude-SearchBot',
  'Claude-User',
  'anthropic-ai',
  'PerplexityBot',
  'Perplexity-User',
  'Google-Extended',
  'Applebot-Extended',
  'CCBot',
  'Meta-ExternalAgent',
  'MistralAI-User',
  'DuckAssistBot',
]

export const robotsTxt = (): string =>
  [
    `# ${IDENTITY.domain} — search engines and AI crawlers are welcome.`,
    `# Markdown versions of every page for LLMs: ${absolute('/llms.txt')}`,
    '',
    'User-agent: *',
    'Allow: /',
    '',
    ...Array.map(AI_CRAWLERS, crawler => `User-agent: ${crawler}`),
    'Allow: /',
    '',
    `Sitemap: ${absolute('/sitemap.xml')}`,
    '',
  ].join('\n')
