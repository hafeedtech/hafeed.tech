// Page-wide input: keys, wheel, swipes, article scrolling, `#hash` changes
// and the visitor's stored preferences. Each listener decides from the DOM
// (the event's target, how far a panel can still scroll) whether it handles
// the event and whether to cancel the browser's default, which has to happen
// synchronously, while the event is dispatched. Hence one mount on the app's
// root element rather than Subscriptions, whose handlers only see plain
// payloads. Mounts never run on the server, so the prerender needs no guard.

import {
  Effect,
  Option,
  Queue,
  Schema,
  type Scope,
  Stream,
  String,
  pipe,
} from 'effect'
import { Mount } from 'effect/ui'

import { ANALYTICS_OPT_OUT_KEY } from './analytics'
import { Language } from './content'
import { isNavigationKey } from './grid'
import { Message } from './message'
import { KONAMI_SEQUENCE, konamiStep } from './terminal'
import { THEME_STORAGE_KEY, ThemePreference } from './theme'

export const LANGUAGE_STORAGE_KEY = 'hafeed.tech:language'

export const ACTIVE_PANEL_SCROLL_SELECTOR =
  '.panel[data-active="true"] [data-panel-scroll]'

const ACTIVE_READING_SELECTOR =
  '.panel[data-active="true"] [data-panel-scroll][data-reading]'

const PANEL_SCROLL_SELECTOR = '[data-panel-scroll]'

const CAROUSEL_SELECTOR = '[data-carousel]'

const CODE_SCROLL_SELECTOR = '[data-code-scroll]'

// Share of a panel's text scrolled through, 0 to 100 (100 when it fits).
export const scrollProgress = (element: Element): number => {
  const scrollable = element.scrollHeight - element.clientHeight
  return scrollable <= 1
    ? 100
    : Math.min(
        100,
        Math.max(0, Math.round((element.scrollTop / scrollable) * 100)),
      )
}

const scrollContainerOf = (
  target: EventTarget | null,
): Option.Option<Element> =>
  target instanceof Element
    ? Option.fromNullishOr(target.closest(PANEL_SCROLL_SELECTOR))
    : Option.none()

const canScrollUp = (element: Element): boolean => element.scrollTop > 1

const canScrollDown = (element: Element): boolean =>
  element.scrollTop + element.clientHeight < element.scrollHeight - 1

const SCROLL_KEYS_DOWN = ['ArrowDown', 'PageDown', 'End']
const SCROLL_KEYS_UP = ['ArrowUp', 'PageUp', 'Home']

// A vertical key scrolls the active panel's text while there is text left in
// that direction; only then does it move to the next or previous panel.
const isKeyAbsorbedByScroll = (document: Document, key: string): boolean =>
  Option.match(
    Option.fromNullishOr(document.querySelector(ACTIVE_PANEL_SCROLL_SELECTOR)),
    {
      onNone: () => false,
      onSome: element =>
        (SCROLL_KEYS_DOWN.includes(key) && canScrollDown(element)) ||
        (SCROLL_KEYS_UP.includes(key) && canScrollUp(element)),
    },
  )

const isInCarousel = (target: EventTarget | null): boolean =>
  target instanceof Element && target.closest(CAROUSEL_SELECTOR) !== null

// A code block of an article whose lines are wider than the column.
const isInWideCode = (target: EventTarget | null): boolean =>
  target instanceof Element &&
  Option.match(Option.fromNullishOr(target.closest(CODE_SCROLL_SELECTOR)), {
    onNone: () => false,
    onSome: element => element.scrollWidth > element.clientWidth + 1,
  })

// Carousels and wide code blocks scroll sideways on their own.
const isInHorizontalScroller = (target: EventTarget | null): boolean =>
  isInCarousel(target) || isInWideCode(target)

// With focus on a logo or on a wide code block, ←/→ scroll it natively
// instead of switching sections.
const isHorizontalKeyInScroller = (event: KeyboardEvent): boolean =>
  (event.key === 'ArrowLeft' || event.key === 'ArrowRight') &&
  isInHorizontalScroller(event.target)

// ` on QWERTY, ² on AZERTY PCs: the key left of 1, like Quake's console.
// Opens the terminal easter egg. On French AZERTY keyboards ` is a dead
// key: keydown only reports key "Dead" (Mac: the £/` key left of Enter,
// code Backslash; PC: AltGr+7, code Digit7).
export const isTerminalToggleKey = (
  event: Pick<KeyboardEvent, 'key' | 'code' | 'ctrlKey' | 'altKey' | 'metaKey'>,
): boolean =>
  !event.metaKey &&
  (event.key === '`' ||
    event.key === '²' ||
    (event.key === 'Dead' &&
      (event.code === 'Backslash' ||
        event.code === 'Backquote' ||
        event.code === 'Digit7')))

// The logo detail and the terminal scroll on their own: wheel and keys inside
// them must not be hijacked by the grid navigation.
const isInsideOverlay = (target: EventTarget | null): boolean =>
  target instanceof Element &&
  target.closest('#logo-overlay, #terminal') !== null

const isInTerminal = (target: EventTarget | null): boolean =>
  target instanceof Element && target.closest('#terminal') !== null

const isTypingTarget = (target: EventTarget | null): boolean =>
  target instanceof HTMLElement &&
  (target.isContentEditable ||
    ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName))

const isWheelAbsorbedByScroller = (event: WheelEvent): boolean =>
  Math.abs(event.deltaX) > Math.abs(event.deltaY) &&
  isInHorizontalScroller(event.target)

const isWheelAbsorbedByScroll = (event: WheelEvent): boolean =>
  isWheelAbsorbedByScroller(event) ||
  (Math.abs(event.deltaY) >= Math.abs(event.deltaX) &&
    Option.match(scrollContainerOf(event.target), {
      onNone: () => false,
      onSome: element =>
        event.deltaY > 0 ? canScrollDown(element) : canScrollUp(element),
    }))

// KEYS

const keyboardMessage = (
  document: Document,
  event: KeyboardEvent,
): Option.Option<Message> =>
  isTypingTarget(event.target)
    ? Option.none()
    : isInsideOverlay(event.target)
      ? // Keys scroll the overlay natively; Escape still closes the
        // terminal when its close button has focus.
        event.key === 'Escape' && isInTerminal(event.target)
        ? Option.some(Message.PressedKey({ key: 'Escape' }))
        : Option.none()
      : isTerminalToggleKey(event)
        ? Option.some(Message.PressedTerminalToggle())
        : event.altKey ||
            event.ctrlKey ||
            event.metaKey ||
            isHorizontalKeyInScroller(event) ||
            !isNavigationKey(event.key)
          ? Option.none()
          : isKeyAbsorbedByScroll(document, event.key)
            ? Option.some(Message.PressedScrollKey({ key: event.key }))
            : Option.some(Message.PressedKey({ key: event.key }))

const wheelMessage = (event: WheelEvent): Option.Option<Message> =>
  event.ctrlKey ||
  isInsideOverlay(event.target) ||
  isWheelAbsorbedByScroll(event)
    ? Option.none()
    : Option.some(
        Message.Wheeled({ deltaX: event.deltaX, deltaY: event.deltaY }),
      )

const touchStartMessage = (event: TouchEvent): Option.Option<Message> =>
  event.touches.length > 1
    ? Option.some(Message.CancelledTouch())
    : pipe(
        Option.fromNullishOr(event.touches.item(0)),
        Option.map(touch => {
          const maybeScroll = scrollContainerOf(event.target)
          return Message.StartedTouch({
            x: touch.clientX,
            y: touch.clientY,
            canScrollUp: Option.exists(maybeScroll, canScrollUp),
            canScrollDown: Option.exists(maybeScroll, canScrollDown),
            isInHorizontalScroller: isInHorizontalScroller(event.target),
          })
        }),
      )

const touchEndMessage = (event: TouchEvent): Option.Option<Message> =>
  pipe(
    Option.fromNullishOr(event.changedTouches.item(0)),
    Option.map(touch =>
      Message.EndedTouch({ x: touch.clientX, y: touch.clientY }),
    ),
  )

// STORED PREFERENCES

const readStorage = (view: Window, key: string): Option.Option<string> =>
  pipe(
    Option.liftThrowable(() => view.localStorage.getItem(key))(),
    Option.flatMap(Option.fromNullishOr),
  )

const preferredLanguage = (view: Window): Language =>
  pipe(
    readStorage(view, LANGUAGE_STORAGE_KEY),
    Option.flatMap(Schema.decodeUnknownOption(Language)),
    Option.getOrElse(() =>
      String.startsWith('en')(view.navigator.language) ? 'en' : 'fr',
    ),
  )

const storedThemePreference = (view: Window): ThemePreference =>
  pipe(
    readStorage(view, THEME_STORAGE_KEY),
    Option.flatMap(Schema.decodeUnknownOption(ThemePreference)),
    Option.getOrElse((): ThemePreference => 'System'),
  )

// As the tracker reads it: any value but an empty one refuses the measurement.
const isAudienceMeasurementRefused = (view: Window): boolean =>
  pipe(
    readStorage(view, ANALYTICS_OPT_OUT_KEY),
    Option.exists(value => value !== ''),
  )

// MOUNT

type Listener<E extends Event> = (event: E) => void

const listen = <K extends keyof DocumentEventMap>(
  target: Document,
  type: K,
  listener: Listener<DocumentEventMap[K]>,
  options: AddEventListenerOptions,
): Effect.Effect<void, never, Scope.Scope> =>
  Effect.acquireRelease(
    Effect.sync(() => target.addEventListener(type, listener, options)),
    () =>
      Effect.sync(() => target.removeEventListener(type, listener, options)),
  )

const listenOnWindow = <K extends keyof WindowEventMap>(
  target: Window,
  type: K,
  listener: Listener<WindowEventMap[K]>,
): Effect.Effect<void, never, Scope.Scope> =>
  Effect.acquireRelease(
    Effect.sync(() => target.addEventListener(type, listener)),
    () => Effect.sync(() => target.removeEventListener(type, listener)),
  )

// Sends what the visitor does anywhere on the page, from the moment the app's
// root element is in the document until it goes. Starts with the stored
// preferences and the `#hash` the page was opened with.
export const ListenForPageInput = Mount.makeStream(
  'ListenForPageInput',
  {},
  (root: HTMLElement) =>
    Stream.callback<Message>(queue =>
      Effect.gen(function* () {
        const document = root.ownerDocument
        const view = document.defaultView
        const send = (message: Message): void => {
          Queue.offerUnsafe(queue, message)
        }
        const sendSome = (maybeMessage: Option.Option<Message>): void => {
          if (Option.isSome(maybeMessage)) {
            send(maybeMessage.value)
          }
        }
        // A handled key or wheel step is the site's: the browser must not
        // also scroll or move the caret.
        const preventAndSend = (
          event: Event,
          maybeMessage: Option.Option<Message>,
        ): void => {
          if (Option.isSome(maybeMessage)) {
            event.preventDefault()
            send(maybeMessage.value)
          }
        }

        if (view !== null) {
          send(
            Message.LoadedBrowserState({
              hash: view.location.hash,
              language: preferredLanguage(view),
              themePreference: storedThemePreference(view),
              isAudienceMeasurementRefused: isAudienceMeasurementRefused(view),
            }),
          )
          yield* listenOnWindow(view, 'hashchange', () =>
            send(Message.ChangedHash({ hash: view.location.hash })),
          )
        }

        yield* listen(
          document,
          'keydown',
          event => preventAndSend(event, keyboardMessage(document, event)),
          { passive: false },
        )

        // Konami code (↑ ↑ ↓ ↓ ← → ← → B A) opens the terminal. Listens
        // without preventing anything: the arrows still move through the site.
        let konami = 0
        yield* listen(
          document,
          'keydown',
          event => {
            if (isTypingTarget(event.target)) {
              return
            }
            konami = konamiStep(konami, event.key)
            if (konami === KONAMI_SEQUENCE.length) {
              send(Message.EnteredKonamiCode())
            }
          },
          {},
        )

        yield* listen(
          document,
          'wheel',
          event => preventAndSend(event, wheelMessage(event)),
          { passive: false },
        )

        // `scroll` does not bubble, hence the capture listener on the document.
        let lastProgress: Option.Option<number> = Option.none()
        yield* listen(
          document,
          'scroll',
          event => {
            if (
              event.target instanceof Element &&
              event.target.matches(ACTIVE_READING_SELECTOR)
            ) {
              const progress = scrollProgress(event.target)
              if (!Option.contains(lastProgress, progress)) {
                lastProgress = Option.some(progress)
                send(Message.ScrolledArticle({ progress }))
              }
            }
          },
          { capture: true, passive: true },
        )

        yield* listen(
          document,
          'touchstart',
          event => sendSome(touchStartMessage(event)),
          { passive: true },
        )
        yield* listen(
          document,
          'touchend',
          event => sendSome(touchEndMessage(event)),
          { passive: true },
        )
      }),
    ),
)
