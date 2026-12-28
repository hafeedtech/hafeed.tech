import { Duration, Effect, Match, Option, Schema, Stream } from 'effect'
import { Command, Component, Head, Router, Subscription } from 'effect/ui'
import { Html, HtmlCommand, HtmlHead, HtmlSubscription } from 'effect/ui/html'

import { ANALYTICS_OPT_OUT_KEY } from './analytics'
import { articleAt } from './articles'
import { CAROUSEL_MANUAL_EVENT } from './carousel'
import { IDENTITY, Language } from './content'
import {
  type Direction,
  HOME,
  Position,
  isSamePosition,
  keyToDirection,
  keyToJump,
  move,
  swipeToDirection,
  wheelToDirection,
} from './grid'
import { LogoKind, SelectedLogo } from './logos'
import { Message } from './message'
import {
  ACTIVE_PANEL_SCROLL_SELECTOR,
  LANGUAGE_STORAGE_KEY,
  scrollProgress,
} from './pageInput'
import {
  AppRoute,
  legacyHashToPosition,
  positionToRoute,
  routeToPosition,
  urlToRoute,
} from './route'
import {
  type TerminalEffect,
  TerminalSession,
  browseHistory,
  complete,
  interrupt,
  openSession,
  runCommand,
} from './terminal'
import {
  THEME_STORAGE_KEY,
  Theme,
  ThemePreference,
  themeAttribute,
  toggledPreference,
} from './theme'
import { TerminalInput, canonicalUrl, documentTitle, view } from './view'

export { Message } from './message'

// MODEL

export const WheelGate = Schema.Literals(['Open', 'CoolingDown'])
export type WheelGate = typeof WheelGate.Type

export const TouchStart = Schema.Struct({
  x: Schema.Number,
  y: Schema.Number,
  canScrollUp: Schema.Boolean,
  canScrollDown: Schema.Boolean,
  isInHorizontalScroller: Schema.Boolean,
})
export type TouchStart = typeof TouchStart.Type

// What the Copy button of one code block says for a moment after a click.
export const CopyFeedback = Schema.Struct({
  // The code block, as `codeBlockId` (src/articles.ts) names it.
  id: Schema.String,
  outcome: Schema.Literals(['Copied', 'Failed']),
})
export type CopyFeedback = typeof CopyFeedback.Type

// What the privacy notice shows. 'Unsaved': the visitor refused the
// measurement but the browser could not keep the choice, so it goes on.
export const AudienceMeasurement = Schema.Literals([
  'Measured',
  'Refused',
  'Unsaved',
])
export type AudienceMeasurement = typeof AudienceMeasurement.Type

// 'NotFound' shows the 404 page for a URL that maps to no panel.
export const Page = Schema.Literals(['Grid', 'NotFound'])
export type Page = typeof Page.Type

export const Model = Schema.Struct({
  page: Page,
  position: Position,
  language: Language,
  wheelGate: WheelGate,
  maybeTouchStart: Schema.Option(TouchStart),
  themePreference: ThemePreference,
  systemTheme: Theme,
  maybeSelectedLogo: Schema.Option(SelectedLogo),
  // Easter egg: the read-only terminal (src/terminal.ts), when open.
  maybeTerminal: Schema.Option(TerminalSession),
  brandTypingCount: Schema.Number,
  // Share of the open article already scrolled through, 0 to 100.
  readingProgress: Schema.Number,
  // The articles left since the page was opened, by slug. An article is only
  // rendered in full while it is open, then for the rest of the visit: it
  // must not go blank as it slides out (`isArticleShown`, src/view.ts).
  visitedArticles: Schema.Array(Schema.String),
  // Logo carousels stopped by the visitor (WCAG 2.2.2 Pause, Stop, Hide).
  isCarouselPaused: Schema.Boolean,
  // The card behind the name on the home panel. Any move away closes it.
  isNameCardOpen: Schema.Boolean,
  // The code block just copied, or that could not be, for a short while.
  maybeCopyFeedback: Schema.Option(CopyFeedback),
  audienceMeasurement: AudienceMeasurement,
})
export type Model = typeof Model.Type

export const initialModel: Model = {
  page: 'Grid',
  position: HOME,
  language: 'fr',
  wheelGate: 'Open',
  maybeTouchStart: Option.none(),
  themePreference: 'System',
  systemTheme: 'Light',
  maybeSelectedLogo: Option.none(),
  maybeTerminal: Option.none(),
  brandTypingCount: 0,
  readingProgress: 0,
  visitedArticles: [],
  isCarouselPaused: false,
  isNameCardOpen: false,
  maybeCopyFeedback: Option.none(),
  audienceMeasurement: 'Measured',
}

// The root holds no route of its own: the grid position is the route, and
// a URL that maps to no panel is the 404 page.
export const modelForRoute = (route: AppRoute): Model =>
  Option.match(routeToPosition(route), {
    onNone: () => ({ ...initialModel, page: 'NotFound' }),
    onSome: position => ({ ...initialModel, position }),
  })

// COMMAND

const WHEEL_COOLDOWN = Duration.millis(850)
const COPY_FEEDBACK_DURATION = Duration.seconds(2)
const BRAND_REPLAY_INTERVAL = Duration.seconds(30)

// Commands run as soon as `update` returns, before the new view is committed
// to the DOM. Those that need the new view wait for the next frame.
const nextFrame = Effect.promise(
  () => new Promise<void>(resolve => requestAnimationFrame(() => resolve())),
)

const prefersReducedMotion = (): boolean =>
  window.matchMedia('(prefers-reduced-motion: reduce)').matches

// Every move in the grid replaces the current history entry, so Back leaves
// the site rather than replaying each step. The Router hears it, and its
// `ChangedRoute` finds the position already there.
export const replaceUrl = (route: AppRoute) =>
  Router.replace(AppRoute, route).pipe(Command.asNoop)

const ARROW_SCROLL_PX = 80
const PAGE_SCROLL_RATIO = 0.8

// Scrolls a long panel (an article, a role on a small screen) with the keyboard
// before the keys move to the next panel.
export const ScrollActivePanel = Command.make(
  'ScrollActivePanel',
  { args: { key: Schema.String } },
  ({ key }) =>
    Effect.sync(() => {
      const element = document.querySelector(ACTIVE_PANEL_SCROLL_SELECTOR)
      if (element instanceof HTMLElement) {
        const distance = key.startsWith('Page')
          ? element.clientHeight * PAGE_SCROLL_RATIO
          : ARROW_SCROLL_PX
        const delta =
          (key === 'ArrowUp' || key === 'PageUp' ? -1 : 1) * distance
        // Repeated keys add up: a new press continues from where the smooth
        // scroll still in progress is heading, instead of restarting from the
        // current position. The pending target only counts while the panel is
        // still on its way there (between the start and the target), so a
        // stale one — scroll finished or moved by the mouse — is ignored.
        const pendingTarget = globalThis.Number(element.dataset['scrollTarget'])
        const pendingFrom = globalThis.Number(element.dataset['scrollFrom'])
        const current = element.scrollTop
        const isOnTheWay =
          !globalThis.Number.isNaN(pendingTarget) &&
          !globalThis.Number.isNaN(pendingFrom) &&
          Math.abs(pendingTarget - current) > 1 &&
          current >= Math.min(pendingFrom, pendingTarget) - 1 &&
          current <= Math.max(pendingFrom, pendingTarget) + 1
        const isHeadingSameWay =
          isOnTheWay && Math.sign(pendingTarget - current) === Math.sign(delta)
        const maxTop = element.scrollHeight - element.clientHeight
        // Home and End go to the top or the bottom of the text in one step.
        const top =
          key === 'Home'
            ? 0
            : key === 'End'
              ? maxTop
              : Math.min(
                  maxTop,
                  Math.max(
                    0,
                    (isHeadingSameWay ? pendingTarget : element.scrollTop) +
                      delta,
                  ),
                )
        element.dataset['scrollTarget'] = globalThis.String(top)
        element.dataset['scrollFrom'] = globalThis.String(current)
        element.scrollTo({
          top,
          behavior: prefersReducedMotion() ? 'auto' : 'smooth',
        })
      }
    }).pipe(Effect.as(Component.noop)),
)

// Reads where the reader stands in an article, e.g. when coming back to one
// already started.
// Once its body is in the page: without it the panel fits the screen, and an
// article just opened would show as finished.
export const MeasureReadingProgress = Command.make(
  'MeasureReadingProgress',
  { args: { slug: Schema.String } },
  ({ slug }) =>
    Effect.map(nextFrame, () =>
      Message.CompletedMeasureReadingProgress({
        progress: Option.match(
          Option.fromNullishOr(
            document.querySelector(`[data-reading="${slug}"]`),
          ),
          { onNone: () => 0, onSome: scrollProgress },
        ),
      }),
    ),
)

export const WaitForWheelCooldown = Command.make(
  'WaitForWheelCooldown',
  {},
  () =>
    Effect.sleep(WHEEL_COOLDOWN).pipe(
      Effect.as(Message.CompletedWaitForWheelCooldown()),
    ),
)

// Copies a code block of an article. `writeText` runs as the body starts,
// inside the click's listener, while the click still grants access to the
// clipboard. It fails where there is no clipboard (a page not served over
// HTTPS) or when the browser refuses.
export const CopyCode = Command.make(
  'CopyCode',
  { args: { id: Schema.String, code: Schema.String } },
  ({ id, code }) =>
    Effect.tryPromise(() => navigator.clipboard.writeText(code)).pipe(
      Effect.match({
        onSuccess: () => Message.SucceededCopyCode({ id }),
        onFailure: () => Message.FailedCopyCode({ id }),
      }),
    ),
)

export const WaitForCopyFeedback = Command.make(
  'WaitForCopyFeedback',
  { args: { id: Schema.String } },
  ({ id }) =>
    Effect.sleep(COPY_FEEDBACK_DURATION).pipe(
      Effect.as(Message.CompletedWaitForCopyFeedback({ id })),
    ),
)

// Storage can be unavailable (private mode, blocked cookies): the choice
// then lasts for the visit only.
const writeStorage = (write: () => void) =>
  Effect.try(write).pipe(
    Effect.catch(() => Effect.void),
    Effect.as(Component.noop),
  )

export const SaveLanguage = Command.make(
  'SaveLanguage',
  { args: { language: Language } },
  ({ language }) =>
    writeStorage(() =>
      window.localStorage.setItem(LANGUAGE_STORAGE_KEY, language),
    ),
)

export const ApplyTheme = Command.make(
  'ApplyTheme',
  { args: { themePreference: ThemePreference } },
  ({ themePreference }) =>
    Effect.sync(() => {
      const attribute = themeAttribute(themePreference)
      if (attribute === '') {
        document.documentElement.removeAttribute('data-theme')
      } else {
        document.documentElement.setAttribute('data-theme', attribute)
      }
    }).pipe(Effect.as(Component.noop)),
)

// Unlike a preference, a refusal must not be shown unless it is kept: the
// tracker reads it from the storage, so the result comes back as a message.
export const SaveAudienceMeasurement = Command.make(
  'SaveAudienceMeasurement',
  { args: { isRefused: Schema.Boolean } },
  ({ isRefused }) =>
    Effect.try(() =>
      isRefused
        ? window.localStorage.setItem(ANALYTICS_OPT_OUT_KEY, '1')
        : window.localStorage.removeItem(ANALYTICS_OPT_OUT_KEY),
    ).pipe(
      Effect.match({
        onSuccess: () =>
          Message.SucceededSaveAudienceMeasurement({ isRefused }),
        onFailure: () => Message.FailedSaveAudienceMeasurement({ isRefused }),
      }),
    ),
)

export const SaveThemePreference = Command.make(
  'SaveThemePreference',
  { args: { themePreference: ThemePreference } },
  ({ themePreference }) =>
    writeStorage(() =>
      themePreference === 'System'
        ? window.localStorage.removeItem(THEME_STORAGE_KEY)
        : window.localStorage.setItem(THEME_STORAGE_KEY, themePreference),
    ),
)

const focusWithoutScroll = (target: Element | null): void => {
  if (target instanceof HTMLElement) {
    target.focus({ preventScroll: true })
  }
}

// Once the overlay is gone and the page is no longer inert.
export const RestoreLogoFocus = Command.make(
  'RestoreLogoFocus',
  { args: { selector: Schema.String } },
  ({ selector }) =>
    nextFrame.pipe(
      Effect.andThen(
        Effect.sync(() => focusWithoutScroll(document.querySelector(selector))),
      ),
      Effect.as(Component.noop),
    ),
)

const CAROUSEL_STEP_RATIO = 0.7

// Scrolls a logo carousel by most of its visible width, for visitors who
// cannot or do not want to drag it (WCAG 2.5.7).
export const ScrollCarousel = Command.make(
  'ScrollCarousel',
  {
    args: {
      kind: LogoKind,
      direction: Schema.Literals(['Previous', 'Next']),
    },
  },
  ({ kind, direction }) =>
    Effect.sync(() => {
      const element = document.querySelector(
        `.panel[data-active="true"] [data-carousel="${kind}"]`,
      )
      if (element !== null) {
        element.dispatchEvent(new CustomEvent(CAROUSEL_MANUAL_EVENT))
        element.scrollBy({
          left:
            (direction === 'Next' ? 1 : -1) *
            element.clientWidth *
            CAROUSEL_STEP_RATIO,
          behavior: prefersReducedMotion() ? 'auto' : 'smooth',
        })
      }
    }).pipe(Effect.as(Component.noop)),
)

// After a move, focus would stay on a control in a panel that just became
// inert, i.e. be lost to <body>. When that is the case, move it to the new
// panel's heading so keyboard and screen reader users keep their place.
export const FocusActivePanel = Command.make('FocusActivePanel', {}, () =>
  Effect.gen(function* () {
    const wasInPanel = document.activeElement?.closest('.panel') != null
    if (wasInPanel) {
      yield* nextFrame
      yield* nextFrame
      focusWithoutScroll(
        document.querySelector(
          '.panel[data-active="true"] [data-panel-heading]',
        ),
      )
    }
    return Component.noop
  }),
)

// Skip link target: the active panel's heading, or the 404 heading. Also
// where focus goes back when the terminal closes, once the page is no
// longer inert.
export const FocusMainContent = Command.make('FocusMainContent', {}, () =>
  nextFrame.pipe(
    Effect.andThen(
      Effect.sync(() =>
        focusWithoutScroll(
          document.querySelector(
            '.panel[data-active="true"] [data-panel-heading]',
          ) ??
            document.querySelector('#not-found-title') ??
            document.querySelector('#content'),
        ),
      ),
    ),
    Effect.as(Component.noop),
  ),
)

// Keeps the latest terminal output in view, once the new lines are rendered.
export const ScrollTerminalToEnd = Command.make('ScrollTerminalToEnd', {}, () =>
  Effect.gen(function* () {
    yield* nextFrame
    yield* nextFrame
    const screen = document.querySelector('[data-terminal-screen]')
    if (screen !== null) {
      screen.scrollTop = screen.scrollHeight
    }
    return Component.noop
  }),
)

// The field's value follows the session's input (cleared after Enter,
// completed by Tab, recalled by ↑/↓); the caret goes to the end of it.
const placeCaretAtEnd = (value: string) =>
  HtmlCommand.select(TerminalInput, () => Component.noop, {
    start: value.length,
  })

const focusTerminalInput = HtmlCommand.focus(
  TerminalInput,
  () => Component.noop,
  { preventScroll: true },
)

// Drops the `#terminal` that opened the terminal from the address bar,
// keeping the rest of the URL: the panel's path, or the 404 page's unknown
// one.
export class RemoveUrlHash extends Command.Service<RemoveUrlHash>()(
  'hafeed/RemoveUrlHash',
) {
  static readonly layer = this.toLayer(
    Effect.map(
      Router.Router,
      router => () => router.navigate(router.location().url, { replace: true }),
    ),
  )
}

// The terminal's `mail` command: a full page load of the mailto: link, which
// opens the visitor's mail app and leaves the page as it is.
const openMail = Router.Load.make({ href: `mailto:${IDENTITY.email}` }).pipe(
  Command.asNoop,
)

// UPDATE

const AppDef = Html.component({
  name: 'App',
  props: Schema.Struct({ route: AppRoute }),
  model: Model,
  message: Message,
})

const readingCommands = (position: Position) =>
  Option.match(articleAt(position), {
    onNone: () => [],
    onSome: article => [MeasureReadingProgress.make({ slug: article.slug })],
  })

const withArticleLeft = (
  position: Position,
  visited: ReadonlyArray<string>,
): ReadonlyArray<string> =>
  Option.match(articleAt(position), {
    onNone: () => visited,
    onSome: ({ slug }) =>
      visited.includes(slug) ? visited : [...visited, slug],
  })

// The only place where the position changes, whatever asks for it: the
// article left stays in the page, and what belonged to the panel left goes.
const placeAt = (position: Position, page: Page = 'Grid') =>
  AppDef.update($ =>
    $.evolve({
      page,
      position,
      visitedArticles: visited => withArticleLeft($.model.position, visited),
      maybeSelectedLogo: Option.none(),
      isNameCardOpen: false,
      readingProgress: 0,
    }),
  )

// A move to `position`: the URL follows, focus stays in the page, and an
// article measures how far it was already read.
const moveTo = (position: Position) =>
  AppDef.update($ =>
    $.combine(placeAt(position)).run(
      replaceUrl(positionToRoute(position)),
      FocusActivePanel.make(),
      ...readingCommands(position),
    ),
  )

const navigateTo = (position: Position) =>
  AppDef.update($ =>
    $.model.page === 'Grid' && isSamePosition($.model.position, position)
      ? $.model
      : $.combine(moveTo(position)),
  )

// Moving through the grid makes no sense from the 404 page; its links do.
const navigateToward = (direction: Direction) =>
  AppDef.update($ =>
    $.model.page === 'NotFound'
      ? $.model
      : $.combine(navigateTo(move($.model.position, direction))),
  )

const showNotFound = placeAt(HOME, 'NotFound')

const isLogoOverlayOpen = (model: Model): boolean =>
  Option.isSome(model.maybeSelectedLogo)

const isTerminalOpen = (model: Model): boolean =>
  Option.isSome(model.maybeTerminal)

const isOverlayOpen = (model: Model): boolean =>
  isLogoOverlayOpen(model) || isTerminalOpen(model)

// TERMINAL

const openTerminal = AppDef.update($ =>
  isTerminalOpen($.model)
    ? $.model
    : $.evolve({
        maybeSelectedLogo: Option.none(),
        isNameCardOpen: false,
        maybeTerminal: Option.some(openSession($.model.language)),
      }),
)

const closeTerminal = AppDef.update($ =>
  $.evolve({ maybeTerminal: Option.none() }).run(FocusMainContent.make()),
)

const withTerminal = (session: TerminalSession) =>
  AppDef.update($ =>
    $.evolve({ maybeTerminal: Option.some(session) }).run(
      placeCaretAtEnd(session.input),
      ScrollTerminalToEnd.make(),
    ),
  )

const toggleLanguage = AppDef.update($ => {
  const language: Language = $.model.language === 'fr' ? 'en' : 'fr'
  return $.evolve({ language }).run(SaveLanguage.make({ language }))
})

const toggleTheme = AppDef.update($ => {
  const themePreference = toggledPreference(
    $.model.themePreference,
    $.model.systemTheme,
  )
  return $.evolve({ themePreference }).run(
    ApplyTheme.make({ themePreference }),
    SaveThemePreference.make({ themePreference }),
  )
})

const applyTerminalEffect = (effect: TerminalEffect) =>
  AppDef.update($ =>
    Match.value(effect).pipe(
      Match.tag('None', () => $.model),
      Match.tag('Close', () => $.combine(closeTerminal)),
      Match.tag('Navigate', ({ path }) =>
        Option.match(routeToPosition(urlToRoute(path)), {
          onNone: () => $.combine(closeTerminal),
          onSome: position => $.combine(closeTerminal, navigateTo(position)),
        }),
      ),
      Match.tag('ToggleTheme', () => $.combine(toggleTheme)),
      Match.tag('ToggleLanguage', () => $.combine(toggleLanguage)),
      Match.tag('OpenMail', () => $.run(openMail)),
      Match.exhaustive,
    ),
  )

const pressTerminalKey = (
  session: TerminalSession,
  key: string,
  ctrlKey: boolean,
) =>
  AppDef.update($ => {
    if (key === 'Escape') {
      return $.combine(closeTerminal)
    }
    if (ctrlKey && key.toLowerCase() === 'c') {
      return $.combine(withTerminal(interrupt(session)))
    }
    if (ctrlKey && key.toLowerCase() === 'l') {
      return $.combine(withTerminal({ ...session, lines: [] }))
    }
    if (key === 'ArrowUp' || key === 'ArrowDown') {
      return $.combine(
        withTerminal(
          browseHistory(session, key === 'ArrowUp' ? 'Previous' : 'Next'),
        ),
      )
    }
    if (key === 'Tab') {
      return $.combine(withTerminal(complete(session, $.model.language)))
    }
    if (key === 'Enter') {
      const { session: next, effect } = runCommand(
        session,
        session.input,
        $.model.language,
      )
      return $.combine(withTerminal(next), applyTerminalEffect(effect))
    }
    return $.model
  })

const closeLogoOverlay = AppDef.update($ =>
  Option.match($.model.maybeSelectedLogo, {
    onNone: () => $.model,
    onSome: selected =>
      $.evolve({ maybeSelectedLogo: Option.none() }).run(
        RestoreLogoFocus.make({
          selector: `[data-logo-tile="${selected.kind}-${selected.id}"]`,
        }),
      ),
  }),
)

const showCopyFeedback = (id: string, outcome: CopyFeedback['outcome']) =>
  AppDef.update($ =>
    $.evolve({ maybeCopyFeedback: Option.some({ id, outcome }) }).run(
      WaitForCopyFeedback.make({ id }),
    ),
  )

const isVerticalBlockedByScroll = (
  touchStart: TouchStart,
  direction: Direction,
): boolean =>
  (direction === 'Down' && touchStart.canScrollDown) ||
  (direction === 'Up' && touchStart.canScrollUp)

// `#terminal` in the address bar opens the terminal, and the hash goes.
const openTerminalFromHash = AppDef.update($ =>
  $.combine(openTerminal).run(RemoveUrlHash.make()),
)

// SUBSCRIPTION

// The route the Model stands for. On the 404 page that is whatever unknown
// URL the page was opened at.
const heldRoute = (model: Model, opened: AppRoute): AppRoute =>
  model.page === 'NotFound' ? opened : positionToRoute(model.position)

// APP

// The root, as defined: it requires `RemoveUrlHash` and the Router's
// services, so a test can run it over its own Layers.
export const AppNoDeps = AppDef.make({
  init: $ => $.set(modelForRoute($.props.route)),

  update: {
    PressedKey: ($, { key }) =>
      key === 'Escape'
        ? isTerminalOpen($.model)
          ? $.combine(closeTerminal)
          : $.combine(closeLogoOverlay)
        : isOverlayOpen($.model)
          ? $.model
          : Option.match(keyToDirection(key), {
              onSome: direction => $.combine(navigateToward(direction)),
              onNone: () =>
                Option.match(keyToJump(key), {
                  onSome: position => $.combine(navigateTo(position)),
                  onNone: () => $.model,
                }),
            }),

    ScrolledArticle: ($, { progress }) =>
      progress === $.model.readingProgress
        ? $.model
        : $.evolve({ readingProgress: progress }),

    CompletedMeasureReadingProgress: ($, { progress }) =>
      $.evolve({ readingProgress: progress }),

    PressedScrollKey: ($, { key }) =>
      isOverlayOpen($.model) ? $.model : $.run(ScrollActivePanel.make({ key })),

    Wheeled: ($, { deltaX, deltaY }) =>
      $.model.wheelGate === 'CoolingDown' ||
      isOverlayOpen($.model) ||
      $.model.page === 'NotFound'
        ? $.model
        : Option.match(wheelToDirection(deltaX, deltaY), {
            onNone: () => $.model,
            onSome: direction => {
              const target = move($.model.position, direction)
              return isSamePosition(target, $.model.position)
                ? $.model
                : $.combine(placeAt(target))
                    .evolve({ wheelGate: 'CoolingDown' })
                    .run(
                      replaceUrl(positionToRoute(target)),
                      WaitForWheelCooldown.make(),
                      FocusActivePanel.make(),
                      ...readingCommands(target),
                    )
            },
          }),

    CompletedWaitForWheelCooldown: $ => $.evolve({ wheelGate: 'Open' }),

    StartedTouch: ($, touchStart) =>
      $.evolve({
        maybeTouchStart: Option.some({
          x: touchStart.x,
          y: touchStart.y,
          canScrollUp: touchStart.canScrollUp,
          canScrollDown: touchStart.canScrollDown,
          isInHorizontalScroller: touchStart.isInHorizontalScroller,
        }),
      }),

    CancelledTouch: $ => $.evolve({ maybeTouchStart: Option.none() }),

    EndedTouch: ($, { x, y }) => {
      const touchStart = $.model.maybeTouchStart
      const cleared = AppDef.update($ =>
        $.evolve({ maybeTouchStart: Option.none() }),
      )
      return Option.match(touchStart, {
        onNone: () => $.combine(cleared),
        onSome: start =>
          Option.match(swipeToDirection(x - start.x, y - start.y), {
            onNone: () => $.combine(cleared),
            onSome: direction =>
              isOverlayOpen($.model) ||
              isVerticalBlockedByScroll(start, direction) ||
              (start.isInHorizontalScroller &&
                (direction === 'Left' || direction === 'Right'))
                ? $.combine(cleared)
                : $.combine(cleared, navigateToward(direction)),
          }),
      })
    },

    ClickedArrow: ($, { direction }) =>
      isOverlayOpen($.model) ? $.model : $.combine(navigateToward(direction)),

    ClickedBrand: $ =>
      isOverlayOpen($.model)
        ? $.model
        : $.combine(
            AppDef.update($ =>
              $.evolve({ brandTypingCount: count => count + 1 }),
            ),
            navigateTo(HOME),
          ),

    ElapsedBrandReplayInterval: $ =>
      $.evolve({ brandTypingCount: count => count + 1 }),

    RequestedOpenNameCard: $ => $.evolve({ isNameCardOpen: true }),

    RequestedCloseNameCard: $ => $.evolve({ isNameCardOpen: false }),

    ClickedLogo: ($, { kind, id }) =>
      $.evolve({ maybeSelectedLogo: Option.some({ kind, id }) }),

    ClickedCloseLogoDetail: $ => $.combine(closeLogoOverlay),

    ClickedCarouselPause: $ =>
      $.evolve({ isCarouselPaused: paused => !paused }),

    ClickedCarouselStep: ($, { kind, direction }) =>
      $.run(ScrollCarousel.make({ kind, direction })),

    ClickedSkipToContent: $ => $.run(FocusMainContent.make()),

    ClickedCopyCode: ($, { id, code }) => $.run(CopyCode.make({ id, code })),

    SucceededCopyCode: ($, { id }) => $.combine(showCopyFeedback(id, 'Copied')),

    FailedCopyCode: ($, { id }) => $.combine(showCopyFeedback(id, 'Failed')),

    // A later click on another block has its own wait: only the feedback
    // this wait was started for goes.
    CompletedWaitForCopyFeedback: ($, { id }) =>
      Option.exists($.model.maybeCopyFeedback, feedback => feedback.id === id)
        ? $.evolve({ maybeCopyFeedback: Option.none() })
        : $.model,

    PressedTerminalToggle: $ =>
      isTerminalOpen($.model)
        ? $.combine(closeTerminal)
        : $.combine(openTerminal),

    EnteredKonamiCode: $ => $.combine(openTerminal),

    ChangedTerminalInput: ($, { value }) =>
      Option.match($.model.maybeTerminal, {
        onNone: () => $.model,
        onSome: session =>
          $.evolve({
            maybeTerminal: Option.some({ ...session, input: value }),
          }),
      }),

    PressedTerminalKey: ($, { key, ctrlKey }) =>
      Option.match($.model.maybeTerminal, {
        onNone: () => $.model,
        onSome: session => $.combine(pressTerminalKey(session, key, ctrlKey)),
      }),

    ClickedTerminalClose: $ => $.combine(closeTerminal),

    ClickedTerminalScreen: $ => $.run(focusTerminalInput),

    ClickedLanguageToggle: $ => $.combine(toggleLanguage),

    ClickedThemeToggle: $ => $.combine(toggleTheme),

    ChangedSystemTheme: ($, { theme }) => $.evolve({ systemTheme: theme }),

    ClickedLink: ($, { route }) =>
      isOverlayOpen($.model)
        ? $.model
        : Option.match(routeToPosition(route), {
            onSome: position => $.combine(navigateTo(position)),
            onNone: () => $.combine(showNotFound).run(replaceUrl(route)),
          }),

    // Back/forward: close the logo detail like any move.
    ChangedRoute: ($, { route }) =>
      Option.match(routeToPosition(route), {
        onNone: () => $.combine(showNotFound),
        onSome: position =>
          $.model.page === 'Grid' && isSamePosition(position, $.model.position)
            ? $.model
            : $.combine(placeAt(position)).run(...readingCommands(position)),
      }),

    // `#terminal` typed in the address bar of an open page.
    ChangedHash: ($, { hash }) =>
      hash === '#terminal' ? $.combine(openTerminalFromHash) : $.model,

    ClickedAudienceMeasurementToggle: $ =>
      $.run(
        SaveAudienceMeasurement.make({
          isRefused: $.model.audienceMeasurement !== 'Refused',
        }),
      ),

    SucceededSaveAudienceMeasurement: ($, { isRefused }) =>
      $.evolve({ audienceMeasurement: isRefused ? 'Refused' : 'Measured' }),

    // A refusal that could not be kept is said so; an acceptance that could
    // not be written leaves the refusal where it is.
    FailedSaveAudienceMeasurement: ($, { isRefused }) =>
      isRefused ? $.evolve({ audienceMeasurement: 'Unsaved' }) : $.model,

    LoadedBrowserState: (
      $,
      { hash, language, themePreference, isAudienceMeasurementRefused },
    ) => {
      const withPreferences = AppDef.update($ =>
        $.evolve({
          language,
          themePreference,
          audienceMeasurement: isAudienceMeasurementRefused
            ? 'Refused'
            : 'Measured',
        }),
      )
      if (hash === '#terminal') {
        // On the 404 page the position is only a background: keep the URL.
        return $.model.page === 'NotFound'
          ? $.combine(withPreferences, openTerminal)
          : $.combine(withPreferences, openTerminalFromHash)
      }
      return Option.match(legacyHashToPosition(hash), {
        onNone: () => $.combine(withPreferences),
        onSome: position =>
          $.combine(withPreferences, placeAt(position)).run(
            replaceUrl(positionToRoute(position)),
          ),
      })
    },
  },

  subscriptions: ({ model, props }) => [
    Router.subscription(AppRoute, heldRoute(model, props.route), route =>
      Message.ChangedRoute({ route }),
    ),
    // Escape closes the logo detail wherever focus is.
    isLogoOverlayOpen(model) &&
      HtmlSubscription.onDocument(
        'keydown',
        ({ key }) =>
          key === 'Escape' ? Message.PressedKey({ key: 'Escape' }) : undefined,
        { preventDefault: true },
      ),
    HtmlSubscription.onMediaQuery('(prefers-color-scheme: dark)', isDark =>
      Message.ChangedSystemTheme({ theme: isDark ? 'Dark' : 'Light' }),
    ),
    Subscription.make(
      'brandReplay',
      Stream.tick(BRAND_REPLAY_INTERVAL).pipe(
        Stream.drop(1),
        Stream.map(() => Message.ElapsedBrandReplayInterval()),
      ),
    ),
  ],

  // The title, `lang`, canonical URL and og:url follow the page. The rest of
  // the head (description, Open Graph, JSON-LD) is written once by the server
  // entry (src/entry.server.ts) for the page that was loaded.
  head: ({ model }) => [
    Head.title(documentTitle(model)),
    HtmlHead.lang(model.language),
    ...Option.match(canonicalUrl(model), {
      onNone: () => [],
      onSome: href => [
        HtmlHead.link({ rel: 'canonical', href }),
        HtmlHead.meta({ property: 'og:url', content: href }),
      ],
    }),
  ],

  view,
})

// The root the app mounts. Only the Router is left for the entry modules to
// provide: `BrowserRouter.layer` in the browser, the server's static Router
// when prerendering.
export const App = AppNoDeps.pipe(Component.provide(RemoveUrlHash.layer))
