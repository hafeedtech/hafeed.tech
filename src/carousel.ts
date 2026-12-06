import { Effect, Stream } from 'effect'
import { Component, Mount } from 'effect/ui'

// Dispatched on a carousel when it is scrolled with its ‹ › buttons.
export const CAROUSEL_MANUAL_EVENT = 'carousel:manual'

const AUTO_SPEED_PX_PER_SECOND = 32
const RESUME_DELAY_MS = 1000
const DRAG_THRESHOLD_PX = 5
const MAX_THROW_SPEED_PX_PER_SECOND = 3000
const EASE_TIME_CONSTANT_MS = 700
const DIRECTION_THRESHOLD_SPEED_PX_PER_SECOND = 60
const STALE_MOVE_MS = 100

type CarouselController = Readonly<{
  stop: () => void
}>

const isPanelActive = (element: Element): boolean =>
  element.closest('.panel')?.getAttribute('data-active') !== 'false'

// A mouse click focuses the logo button too; only keyboard focus should hold
// the carousel, otherwise it stays frozen after every grab or click. The
// input modality comes from `data-input`, set by THEME_BOOT_SCRIPT.
const hasKeyboardFocus = (element: HTMLElement): boolean =>
  element.ownerDocument.documentElement.getAttribute('data-input') ===
    'keyboard' && element.contains(element.ownerDocument.activeElement)

const startCarousel = (element: HTMLElement): CarouselController => {
  const view = element.ownerDocument.defaultView ?? window
  const reducedMotion = view.matchMedia('(prefers-reduced-motion: reduce)')
  const state = {
    isDragging: false,
    hasDragged: false,
    dragStartX: 0,
    dragStartScroll: 0,
    resumeAt: 0,
    isHoldRequested: false,
    lastFrame: 0,
    position: 1,
    frame: 0,
    // Signed scrollLeft speed in px/s; positive moves the logos to the left.
    velocity: 0,
    direction: 1,
    dragVelocity: 0,
    dragDistance: 0,
    lastMoveX: 0,
    lastMoveTime: 0,
  }

  const clamp = (value: number, limit: number): number =>
    Math.max(-limit, Math.min(limit, value))

  const halfWidth = (): number => element.scrollWidth / 2

  const wrap = (): void => {
    const half = halfWidth()
    if (half <= 0) {
      return
    }
    if (element.scrollLeft >= half) {
      element.scrollLeft -= half
    } else if (element.scrollLeft <= 0) {
      element.scrollLeft += half
    }
  }

  const holdAutoScroll = (): void => {
    state.isHoldRequested = true
  }

  const isPaused = (now: number): boolean =>
    state.isDragging ||
    now < state.resumeAt ||
    reducedMotion.matches ||
    element.getAttribute('data-paused') === 'true' ||
    hasKeyboardFocus(element) ||
    !isPanelActive(element)

  const tick = (now: number): void => {
    const elapsed =
      state.lastFrame === 0 ? 0 : Math.min(now - state.lastFrame, 64)
    state.lastFrame = now
    if (state.isHoldRequested) {
      state.isHoldRequested = false
      state.resumeAt = now + RESUME_DELAY_MS
    }
    if (isPaused(now)) {
      state.position = element.scrollLeft
      if (!state.isDragging) {
        state.velocity = 0
      }
    } else {
      // Ease towards cruising speed in the current direction: this brakes a
      // fast throw, turns around after a throw the other way, and ramps up
      // after a pause, all with the same frame-rate independent smoothing.
      const target = state.direction * AUTO_SPEED_PX_PER_SECOND
      state.velocity +=
        (target - state.velocity) *
        (1 - Math.exp(-elapsed / EASE_TIME_CONSTANT_MS))
      state.position += (state.velocity * elapsed) / 1000
      element.scrollLeft = state.position
      wrap()
      state.position = element.scrollLeft
    }
    state.frame = view.requestAnimationFrame(tick)
  }

  const onPointerDown = (event: PointerEvent): void => {
    state.hasDragged = false
    if (event.pointerType !== 'mouse' || event.button !== 0) {
      return
    }
    state.isDragging = true
    state.hasDragged = false
    state.dragStartX = event.clientX
    state.dragStartScroll = element.scrollLeft
    state.dragVelocity = 0
    state.dragDistance = 0
    state.lastMoveX = event.clientX
    state.lastMoveTime = event.timeStamp
  }
  const onPointerMove = (event: PointerEvent): void => {
    if (!state.isDragging) {
      return
    }
    const deltaX = event.clientX - state.dragStartX
    const moveTime = event.timeStamp - state.lastMoveTime
    if (moveTime > 0) {
      // Pointer moving right scrolls back, hence the minus sign.
      const instantVelocity =
        (-(event.clientX - state.lastMoveX) * 1000) / moveTime
      state.dragVelocity = 0.8 * instantVelocity + 0.2 * state.dragVelocity
    }
    state.lastMoveX = event.clientX
    state.lastMoveTime = event.timeStamp
    state.dragDistance = -deltaX
    if (Math.abs(deltaX) > DRAG_THRESHOLD_PX) {
      state.hasDragged = true
      element.classList.add('is-dragging')
    }
    if (state.hasDragged) {
      element.scrollLeft = state.dragStartScroll - deltaX
      wrap()
      state.dragStartScroll = element.scrollLeft + deltaX
    }
  }
  const throwFromDrag = (releaseTime: number): void => {
    const isStale = releaseTime - state.lastMoveTime > STALE_MOVE_MS
    state.velocity = isStale
      ? 0
      : clamp(state.dragVelocity, MAX_THROW_SPEED_PX_PER_SECOND)
    if (Math.abs(state.velocity) > DIRECTION_THRESHOLD_SPEED_PX_PER_SECOND) {
      state.direction = Math.sign(state.velocity)
    } else if (state.dragDistance !== 0) {
      state.direction = Math.sign(state.dragDistance)
    }
  }
  const onPointerUp = (event: PointerEvent): void => {
    if (!state.isDragging) {
      return
    }
    state.isDragging = false
    element.classList.remove('is-dragging')
    if (state.hasDragged) {
      // Auto-scroll resumes right away, carrying the momentum and direction
      // of the throw.
      throwFromDrag(event.timeStamp)
      view.setTimeout(() => {
        state.hasDragged = false
      }, 0)
    } else {
      holdAutoScroll()
    }
  }
  // On the window, in the capture phase: the app's own click handlers listen
  // on its container, which a listener on the carousel would come after.
  const onClickCapture = (event: MouseEvent): void => {
    if (
      state.hasDragged &&
      event.target instanceof Node &&
      element.contains(event.target)
    ) {
      event.preventDefault()
      event.stopPropagation()
      state.hasDragged = false
    }
  }
  const onManualScroll = (): void => {
    holdAutoScroll()
  }
  const onScroll = (): void => {
    wrap()
  }

  element.addEventListener('pointerdown', onPointerDown)
  view.addEventListener('pointermove', onPointerMove)
  view.addEventListener('pointerup', onPointerUp)
  view.addEventListener('click', onClickCapture, true)
  element.addEventListener('wheel', onManualScroll, { passive: true })
  element.addEventListener(CAROUSEL_MANUAL_EVENT, onManualScroll)
  element.addEventListener('touchstart', onManualScroll, { passive: true })
  element.addEventListener('scroll', onScroll, { passive: true })
  element.scrollLeft = 1
  state.frame = view.requestAnimationFrame(tick)

  return {
    stop: () => {
      view.cancelAnimationFrame(state.frame)
      element.removeEventListener('pointerdown', onPointerDown)
      view.removeEventListener('pointermove', onPointerMove)
      view.removeEventListener('pointerup', onPointerUp)
      view.removeEventListener('click', onClickCapture, true)
      element.removeEventListener('wheel', onManualScroll)
      element.removeEventListener(CAROUSEL_MANUAL_EVENT, onManualScroll)
      element.removeEventListener('touchstart', onManualScroll)
      element.removeEventListener('scroll', onScroll)
    },
  }
}

// Runs a logo carousel for as long as its element lives: the Stream runs in
// the mount's Scope, which closes when the element goes and so stops the
// animation and removes the listeners. It sends nothing.
export const RunLogoCarousel = Mount.makeStream(
  'RunLogoCarousel',
  {},
  (element: HTMLElement) =>
    Stream.callback<never>(() =>
      Effect.acquireRelease(
        Effect.sync(() => startCarousel(element)),
        carousel => Effect.sync(() => carousel.stop()),
      ),
    ),
)

export const FocusOnMount = Mount.make(
  'FocusOnMount',
  {},
  (element: HTMLElement) =>
    Effect.sync(() => element.focus({ preventScroll: true })).pipe(
      Effect.as(Component.noop),
    ),
)

// Scrolls the bottom section list so the current section is centred. On
// phones the list is wider than the screen and the current item could sit
// out of view. Only the list scrolls, never the page. The list is keyed by
// the current section, so this runs again on every change of section.
export const CenterCurrentSection = Mount.make(
  'CenterCurrentSection',
  {},
  (element: HTMLElement) =>
    Effect.sync(() => {
      const current = element.querySelector('[aria-current="true"]')
      if (
        current instanceof HTMLElement &&
        element.scrollWidth > element.clientWidth
      ) {
        const left =
          current.offsetLeft - (element.clientWidth - current.offsetWidth) / 2
        element.scrollTo({ left: Math.max(0, left), behavior: 'auto' })
      }
    }).pipe(Effect.as(Component.noop)),
)
