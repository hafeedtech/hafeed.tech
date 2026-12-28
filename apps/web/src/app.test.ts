import { Effect, Layer } from 'effect'
import { Router } from 'effect/ui'
import { HtmlLocator, ssr } from 'effect/ui/html/testing'
import { TestHost } from 'effect/ui/testing'

// @vitest-environment happy-dom
import { assert, describe, it, layer } from '@effect/vitest'

import { ARTICLES } from './content'
import { App } from './main'
import { ALL_PATHS, AppRoute } from './route'

// What src/entry.ts gives the app, with the Router in memory: the whole app
// rendered as the prerender does, then hydrated in a fresh document.
const AppAt = (url: string) =>
  Router.memory({ routes: AppRoute, url }).pipe(
    Layer.provideMerge(TestHost.layer()),
  )

layer(AppAt('/'), { buildPerTest: true })('App', it => {
  it.effect('renders the home page on the server and hydrates it', () =>
    Effect.gen(function* () {
      // `ssr` fails when hydration doesn't adopt what the server rendered,
      // so a passing call is the main assertion.
      const result = yield* ssr(App, Router.props(AppRoute))
      assert.include(result.html, 'Hafid HAFIDI')
      assert.strictEqual(result.model?.page, 'Grid')
      assert.deepStrictEqual(result.model?.position, { column: 0, row: 0 })
      assert.strictEqual(
        result.head.title,
        'hafeed.tech — Direction technique, architecture & conception de produits numériques',
      )

      // The server renders the French page.
      assert.include(result.html, 'Découvrir mon accompagnement →')

      // The hydrated page, as a visitor finds it. Once in the document, the
      // app reads the visitor's language: happy-dom's browser speaks
      // English (navigator.language "en-US") and stores no choice.
      const page = result.container
      assert.isTrue(
        HtmlLocator.getByRole(page, 'heading', { name: 'hafeed.tech' })
          .isConnected,
      )
      assert.strictEqual(
        HtmlLocator.getByRole(page, 'link', {
          name: 'See how I can help →',
        }).getAttribute('href'),
        '/expertise',
      )
      assert.strictEqual(
        HtmlLocator.getByRole(page, 'link', { name: 'Home' }).getAttribute(
          'aria-current',
        ),
        'true',
      )
      assert.isTrue(
        HtmlLocator.getByRole(page, 'button', { name: 'Skip to content' })
          .isConnected,
      )
    }),
  )
})

describe('every page', () => {
  // The articles whose body a page holds, by slug.
  const bodiesOf = (page: ParentNode): ReadonlyArray<string | null> =>
    [...page.querySelectorAll('[data-reading]')]
      .filter(panel => panel.querySelector('.prose') !== null)
      .map(panel => panel.getAttribute('data-reading'))

  const parsed = (html: string): Document =>
    new DOMParser().parseFromString(html, 'text/html')

  // A page that carried every article would be a near copy of all the others
  // for a search engine. `ssr` also checks that each one hydrates.
  it.effect.each(ALL_PATHS)('%s carries no article but its own', path =>
    Effect.gen(function* () {
      const result = yield* ssr(App, Router.props(AppRoute))
      const own = ARTICLES.filter(
        article => path === `/writing/${article.slug}`,
      ).map(article => article.slug)
      const page = parsed(result.html)
      assert.deepStrictEqual(bodiesOf(page), own)
      assert.deepStrictEqual(bodiesOf(result.container), own)
      // The others keep their title.
      assert.strictEqual(
        page.querySelectorAll('[data-reading] h1').length,
        ARTICLES.length,
      )
    }).pipe(Effect.provide(AppAt(path))),
  )

  // iOS draws ↔ ↕ ↖ ↗ ↘ ↙ ↩ ↪ as colour emoji, whatever the font: arrows
  // are SVG icons (`arrowIcon`). An article is only in its own page, so all
  // of them are read, in French, then in English once hydrated.
  it.effect('no arrow that iOS draws as an emoji', () =>
    Effect.gen(function* () {
      const emojiArrow = /[\u2194-\u2199\u21A9\u21AA]/
      const pages = yield* Effect.forEach(ALL_PATHS, path =>
        ssr(App, Router.props(AppRoute)).pipe(
          Effect.map(result => result.html + result.container.innerHTML),
          Effect.provide(AppAt(path)),
        ),
      )
      const site = pages.join('')
      assert.include(site, 'diagram-connector')
      assert.include(site, 'new-tab-mark')
      assert.notMatch(site, emojiArrow)
    }),
  )
})
