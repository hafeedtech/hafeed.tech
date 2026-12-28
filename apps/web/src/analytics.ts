// Audience measurement with Umami, added to the head of every prerendered
// page (src/entry.server.ts). The tracker comes from a self-hosted instance
// (`TRACKER`) and sends what it measures back to it. It sets no cookie and
// writes nothing in the browser. The privacy notice of the contact panel says
// what it collects, where it goes, and lets the visitor refuse it.
//
// It sends a page view once the page has loaded, then one at each move in
// the grid (a `history.replaceState`). The `utm_*` parameters of the address
// tell a visit that started on a card's QR code from the others:
// `/?utm_source=card&utm_medium=qr&utm_campaign=<series>`.
//
// - `data-domains` limits the measurement to the production site: elsewhere
//   (`vite dev`, `vite preview`, the host's preview addresses) the script is
//   still downloaded, but it sends nothing.
// - `data-exclude-hash` leaves `#terminal` out, which is no page of its own.
// - `data-before-send` names the function `pinLanding` installs.

const TRACKER = 'https://umami-cloud-free.fly.dev/script.js'
const WEBSITE_ID = '70d44077-898b-414f-9b67-f3519ad0a4d7'
const PRODUCTION_HOST = 'hafeed.tech'

export const ANALYTICS_BEFORE_SEND = 'hafeedBeforeSend'

// The tracker sends nothing while the browser's storage holds a value under
// this key: the way Umami documents to leave a browser out, which the privacy
// notice offers to every visitor. It is the only thing the measurement ever
// writes in the browser, and only for a visitor who refuses it.
export const ANALYTICS_OPT_OUT_KEY = 'umami.disabled'

// What the tracker is about to send: the fields `pinLanding` rewrites, among
// others it passes on untouched.
export type Payload = Readonly<Record<string, unknown>>

// The function the tracker calls with each thing it is about to send, and
// whose result it sends instead.
export type BeforeSend = (type: string, payload: Payload) => Payload

// The part of `window` that `pinLanding` reads and writes.
export type LandingView = {
  location: { href: string }
  document: { title: string }
  [name: string]: unknown
}

// The tracker runs after the app, and only sends its first page view once
// everything has loaded. A visitor who moves in the grid before that has
// already lost the campaign parameters, which `Router.replace` removes from
// the address, and the first page view would report the panel moved to,
// without them: the scan would not be counted as one.
//
// So the address and the title of the opened page are noted before any other
// script runs, and the first page view is given them back if the address has
// changed since. The tracker calls the function with each thing it is about
// to send and sends what the function returns (`data-before-send`).
//
// NOTE: The function goes into the page as its own source (`ANALYTICS`): it
// may use nothing but its two arguments.
export const pinLanding = (view: LandingView, name: string): BeforeSend => {
  // The address of a page as the tracker counts it: the #hash is no page, and
  // neither is a trailing slash, which the Router removes. The host redirects
  // it away (wrangler.jsonc), but another host may serve it.
  const pageOf = (href: string): string => {
    const url = new URL(href)
    url.hash = ''
    url.pathname = url.pathname.replace(/(.)\/$/, '$1')
    return url.href
  }
  const pathOf = (href: string): string => new URL(href).pathname
  const landing = {
    url: pageOf(view.location.href),
    title: view.document.title,
  }
  let isLanding = true
  const beforeSend: BeforeSend = (type, payload) => {
    if (type !== 'event' || !isLanding) {
      return payload
    }
    isLanding = false
    const current = pageOf(view.location.href)
    if (current === landing.url) {
      return payload
    }
    // Same panel, the Router only tidied its address: the title on the page
    // is the right one, in the visitor's language.
    return pathOf(current) === pathOf(landing.url)
      ? { ...payload, url: landing.url }
      : { ...payload, url: landing.url, title: landing.title }
  }
  view[name] = beforeSend
  return beforeSend
}

export const ANALYTICS = [
  `<script>(${pinLanding.toString()})(window,${JSON.stringify(ANALYTICS_BEFORE_SEND)})</script>`,
  `<script defer src="${TRACKER}" data-website-id="${WEBSITE_ID}" data-domains="${PRODUCTION_HOST}" data-exclude-hash="true" data-before-send="${ANALYTICS_BEFORE_SEND}"></script>`,
].join('')
