import { Effect, Layer } from 'effect'
import { Router } from 'effect/ui'
import { HtmlLocator, ssr } from 'effect/ui/html/testing'
import { TestHost } from 'effect/ui/testing'

// @vitest-environment happy-dom
import { assert, layer } from '@effect/vitest'

import { App } from './main'
import { AppRoute } from './route'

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

  // iOS draws ↔ ↕ ↖ ↗ ↘ ↙ ↩ ↪ as colour emoji, whatever the font: arrows
  // are SVG icons (`arrowIcon`). Every panel is in the page, articles and
  // their diagrams included, so one render covers the whole site.
  it.effect('no arrow that iOS draws as an emoji', () =>
    Effect.gen(function* () {
      const result = yield* ssr(App, Router.props(AppRoute))
      const emojiArrow = /[\u2194-\u2199\u21A9\u21AA]/
      assert.include(result.html, 'diagram-connector')
      assert.include(result.html, 'new-tab-mark')
      assert.notMatch(result.html, emojiArrow)
      assert.notMatch(result.container.innerHTML, emojiArrow)
    }),
  )
})
