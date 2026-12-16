import { describe, expect, test } from '@effect/vitest'

import {
  ANALYTICS,
  ANALYTICS_BEFORE_SEND,
  type BeforeSend,
  type LandingView,
  type Payload,
  pinLanding,
} from './analytics'

// The address a card's QR code opens.
const SCANNED =
  'https://hafeed.tech/?utm_source=card&utm_medium=qr&utm_campaign=premium'
const HOME_TITLE = 'hafeed.tech — Direction technique'
const EXPERTISE_TITLE = 'Accompagnement — hafeed.tech'

// A page opened at `href`, with `pin` run as the inline script runs it.
const opened = (
  href: string,
  title: string,
  pin: (view: LandingView) => BeforeSend = view =>
    pinLanding(view, ANALYTICS_BEFORE_SEND),
) => {
  const view: LandingView = { location: { href }, document: { title } }
  return {
    view,
    beforeSend: pin(view),
    moveTo: (nextHref: string, nextTitle: string) => {
      view.location.href = nextHref
      view.document.title = nextTitle
    },
  }
}

// What the tracker hands to the hook: the address it read when it ran, and
// the title of the page when it sends.
const pageView = (url: string, title: string): Payload => ({
  website: 'id',
  url,
  title,
  referrer: '',
})

describe('the tracker tag', () => {
  const scripts = [...ANALYTICS.matchAll(/<script([^>]*)>(.*?)<\/script>/gs)]

  test('is one inline script, then the tracker limited to the production site', () => {
    expect(scripts).toHaveLength(2)
    const [inline, tracker] = scripts
    expect(inline?.[1]).toBe('')
    expect(tracker?.[1]).toContain(' defer ')
    expect(tracker?.[1]).toContain(
      'src="https://umami-cloud-free.fly.dev/script.js"',
    )
    expect(tracker?.[1]).toContain(
      'data-website-id="70d44077-898b-414f-9b67-f3519ad0a4d7"',
    )
    expect(tracker?.[1]).toContain('data-domains="hafeed.tech"')
    expect(tracker?.[1]).toContain('data-exclude-hash="true"')
    expect(tracker?.[1]).toContain(
      `data-before-send="${ANALYTICS_BEFORE_SEND}"`,
    )
  })

  test('is served by the self-hosted instance, no longer by Umami Cloud', () => {
    expect(ANALYTICS).not.toContain('cloud.umami.is')
  })

  test('the inline script, as written in the page, pins the landing', () => {
    // The inline source is evaluated as the browser would, `window` being
    // the only name it may reach for.
    const { view, moveTo, beforeSend } = opened(SCANNED, HOME_TITLE, view =>
      new Function('window', `return ${scripts[0]?.[2] ?? ''}`)(view),
    )
    expect(view[ANALYTICS_BEFORE_SEND]).toBe(beforeSend)
    moveTo('https://hafeed.tech/expertise', EXPERTISE_TITLE)
    expect(
      beforeSend(
        'event',
        pageView('https://hafeed.tech/expertise', EXPERTISE_TITLE),
      ),
    ).toMatchObject({ url: SCANNED, title: HOME_TITLE })
  })

  test('cannot close its own script element', () => {
    expect(scripts[0]?.[2]).not.toContain('</')
  })
})

describe('pinLanding', () => {
  test('leaves the first page view alone when the visitor has not moved', () => {
    const { beforeSend } = opened(SCANNED, HOME_TITLE)
    const payload = pageView(SCANNED, HOME_TITLE)
    expect(beforeSend('event', payload)).toBe(payload)
  })

  test('a move made before the tracker ran still reports the scanned address', () => {
    const { moveTo, beforeSend } = opened(SCANNED, HOME_TITLE)
    // The grid moved: the Router dropped the campaign parameters, and the
    // tracker, running late, read the new address.
    moveTo('https://hafeed.tech/expertise', EXPERTISE_TITLE)
    expect(
      beforeSend(
        'event',
        pageView('https://hafeed.tech/expertise', EXPERTISE_TITLE),
      ),
    ).toEqual({ website: 'id', url: SCANNED, title: HOME_TITLE, referrer: '' })
  })

  test('a move made after the tracker ran reports the landing title too', () => {
    const { moveTo, beforeSend } = opened(SCANNED, HOME_TITLE)
    moveTo('https://hafeed.tech/expertise', EXPERTISE_TITLE)
    // The tracker read the address in time, but sends once the page has
    // loaded, with the title of the panel the visitor is on by then.
    expect(
      beforeSend('event', pageView(SCANNED, EXPERTISE_TITLE)),
    ).toMatchObject({
      url: SCANNED,
      title: HOME_TITLE,
    })
  })

  test('only the first page view is pinned', () => {
    const { moveTo, beforeSend } = opened(SCANNED, HOME_TITLE)
    beforeSend('event', pageView(SCANNED, HOME_TITLE))
    moveTo('https://hafeed.tech/expertise', EXPERTISE_TITLE)
    const next = pageView('https://hafeed.tech/expertise', EXPERTISE_TITLE)
    expect(beforeSend('event', next)).toBe(next)
  })

  test('an inner page keeps its campaign across the trailing-slash redirect', () => {
    // The host answers /expertise?… with a redirect to /expertise/?…, which
    // the Router rewrites to /expertise, without the parameters.
    const { moveTo, beforeSend } = opened(
      'https://hafeed.tech/expertise/?utm_source=post',
      EXPERTISE_TITLE,
    )
    moveTo('https://hafeed.tech/expertise', EXPERTISE_TITLE)
    expect(
      beforeSend(
        'event',
        pageView('https://hafeed.tech/expertise', EXPERTISE_TITLE),
      ),
    ).toMatchObject({
      url: 'https://hafeed.tech/expertise?utm_source=post',
      title: EXPERTISE_TITLE,
    })
  })

  test('the #hash that opens the terminal is no part of the landing', () => {
    const { moveTo, beforeSend } = opened(`${SCANNED}#terminal`, HOME_TITLE)
    moveTo(SCANNED, HOME_TITLE)
    const payload = pageView(SCANNED, HOME_TITLE)
    expect(beforeSend('event', payload)).toBe(payload)
  })

  test('what is not a page view passes through and leaves the landing pinned', () => {
    const { moveTo, beforeSend } = opened(SCANNED, HOME_TITLE)
    moveTo('https://hafeed.tech/expertise', EXPERTISE_TITLE)
    const identify = { website: 'id', data: {} }
    expect(beforeSend('identify', identify)).toBe(identify)
    expect(
      beforeSend(
        'event',
        pageView('https://hafeed.tech/expertise', EXPERTISE_TITLE),
      ),
    ).toMatchObject({ url: SCANNED })
  })
})
