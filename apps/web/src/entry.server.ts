/// <reference types="effect/ui/html/HtmlServerViteDocument" />
import { Option, pipe } from 'effect'
import type { HtmlServer } from 'effect/ui/html'
import { layerHttp } from 'effect/ui/html/HtmlServerHttp'
import { document } from 'virtual:effect/ui/document'

import { ANALYTICS } from './analytics'
import { FONT_STYLESHEETS } from './fonts'
import { App, type Model } from './main'
import { ALL_PATHS, AppRoute } from './route'
import { pageHead } from './seo'
import { THEME_BOOT_SCRIPT } from './theme'
import { documentTitle } from './view'

const FAVICON = `data:image/svg+xml,${encodeURIComponent(
  '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32"><rect width="32" height="32" fill="#0a0a0a"/><text x="5" y="22" font-family="Menlo,monospace" font-weight="600" font-size="17" fill="#ffffff">h</text><rect x="17" y="20" width="9" height="2.5" fill="#ffffff"/></svg>',
)}`

const HEAD = [
  `<script>${THEME_BOOT_SCRIPT}</script>`,
  '<meta name="theme-color" media="(prefers-color-scheme: light)" content="#ffffff">',
  '<meta name="theme-color" media="(prefers-color-scheme: dark)" content="#0a0a0a">',
  `<link rel="icon" href="${FAVICON}">`,
  '<link rel="preconnect" href="https://fonts.googleapis.com">',
  '<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>',
  '<link rel="preconnect" href="https://upload.wikimedia.org">',
  ...FONT_STYLESHEETS.map(url => `<link rel="stylesheet" href="${url}">`),
  ANALYTICS,
].join('')

const isNotFound = (maybeModel: Model | undefined): boolean =>
  maybeModel === undefined || maybeModel.page === 'NotFound'

// Per-page description, Open Graph, Markdown alternate and JSON-LD (src/seo.ts).
const pageMetadata = (maybeModel: Model | undefined): string =>
  pipe(
    Option.fromNullishOr(maybeModel),
    Option.filter(model => model.page === 'Grid'),
    Option.match({
      // No known page: the 404 document, kept out of search results.
      onNone: () => '<meta name="robots" content="noindex">',
      onSome: model => pageHead(model.position, documentTitle(model)),
    }),
  )

// The app's head (title, lang, canonical, og:url) comes first, then the
// static head and the page's metadata.
const page = (rendered: HtmlServer.Rendered<Model>): string =>
  document({
    ...rendered,
    head: rendered.head + HEAD + pageMetadata(rendered.model),
  })

// A path that maps to no panel, such as /expertise/unknown, renders the 404
// page and answers 404 even when the route itself matched.
export default layerHttp(App, {
  routes: AppRoute,
  document: page,
  status: (_route, rendered) => (isNotFound(rendered.model) ? 404 : 200),
})

// '/404' renders the NotFound page, which the Vite plugin writes to
// dist/client/404.html. It stays out of ALL_PATHS, hence out of the sitemap
// and the Markdown files.
export const NOT_FOUND_PATH = '/404'

export const prerender: ReadonlyArray<string> = [...ALL_PATHS, NOT_FOUND_PATH]
