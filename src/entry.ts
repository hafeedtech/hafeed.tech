import { Effect, Layer } from 'effect'
import { Router } from 'effect/ui'
import { BrowserRouter, HtmlHydrate } from 'effect/ui/html'

import { App } from './main'
import { AppRoute } from './route'
import './styles.css'

// The prerendered page holds the app in #root and the state the server
// rendered it with in #state (see index.html and src/entry.server.ts).
const root = document.getElementById('root')
const state = document.getElementById('state')

if (root === null || state === null) {
  throw new Error('The prerendered page has no #root or #state element.')
}

// The app keeps the page still and moves focus itself (FocusActivePanel,
// FocusMainContent): the Router neither scrolls, announces, moves focus nor
// restores state after a navigation.
const Main = HtmlHydrate.hydrate(
  App,
  Router.props(AppRoute),
  root,
  JSON.parse(state.textContent ?? '{}'),
).pipe(
  Layer.provide(
    BrowserRouter.layer({
      routes: AppRoute,
      scroll: false,
      announce: false,
      focus: false,
      restore: false,
    }),
  ),
)

Layer.launch(Main).pipe(Effect.runFork)
