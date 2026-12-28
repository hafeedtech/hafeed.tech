// Draws the image of every page (`og:image`) into public/og, and writes the
// texts it drew to src/ogImages.json. Run it by hand when a test says that
// the texts have changed, then look at the images and commit them:
//
//   node apps/web/scripts/draw-og-images.mjs
//
// The build and the checks never run it: it needs Google Chrome (`CHROME`
// gives another path to it) and the network, for the fonts of the site.

import { spawn } from 'node:child_process'
import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { createServer } from 'vite'

const CHROME =
  process.env.CHROME ??
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')

// THE CARD

const escapeHtml = text =>
  text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')

// French punctuation stays with the word before it.
const drawn = text => escapeHtml(text).replace(/ ([:;!?»])/g, '\u00a0$1')

// The dark theme of the site (src/styles.css). The brand is the title of the
// home page, as it is on the site.
const cardHtml = ({ section, title }, { domain, isHome }) => `<!doctype html>
<html lang="fr">
<meta charset="utf-8">
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Inter+Tight:wght@500&family=JetBrains+Mono:wght@500&display=block">
<style>
  * { box-sizing: border-box; margin: 0; }
  body {
    display: flex;
    flex-direction: column;
    width: 100vw;
    height: 100vh;
    padding: 64px 72px;
    background: #0a0a0a;
    color: #f2f2f2;
    font: 500 30px/1.3 'Inter Tight';
    -webkit-font-smoothing: antialiased;
  }
  .brand { font: 500 ${isHome ? 128 : 44}px/1 'JetBrains Mono'; }
  .section { margin-top: auto; color: #a3a3a3; font-size: ${isHome ? 48 : 36}px; }
  .title {
    margin-top: 20px;
    padding-top: 28px;
    border-top: 2px solid rgb(242 242 242 / 0.24);
    font-size: ${isHome ? 68 : 104}px;
    font-weight: 500;
    line-height: 1.06;
    letter-spacing: -0.03em;
    text-wrap: balance;
  }
</style>
<p class="brand">${escapeHtml(domain)}_</p>
<p class="section">${drawn(section)}</p>
<h1 class="title">${drawn(title)}</h1>
</html>`

// Runs in the page: waits for the fonts, then takes the title down until the
// card holds it. What cannot be drawn as it should is an error, not an image.
const settle = async () => {
  const sheet = document.querySelector('link')
  if (sheet.sheet === null) {
    await new Promise((resolve, reject) => {
      sheet.addEventListener('load', resolve)
      sheet.addEventListener('error', () =>
        reject(new Error('The stylesheet of the fonts did not load.')),
      )
    })
  }
  const fonts = ["500 44px 'JetBrains Mono'", "500 44px 'Inter Tight'"]
  for (const font of fonts) {
    const faces = await document.fonts.load(font, document.body.innerText)
    if (faces.length === 0) {
      throw new Error(`The font ${font} did not load.`)
    }
  }
  const title = document.querySelector('.title')
  const brand = document.querySelector('.brand')
  const section = document.querySelector('.section')
  const isTooBig = () =>
    title.scrollWidth > title.clientWidth ||
    title.getBoundingClientRect().bottom > innerHeight - 64 ||
    section.getBoundingClientRect().top <
      brand.getBoundingClientRect().bottom + 40
  let size = parseFloat(getComputedStyle(title).fontSize)
  while (isTooBig()) {
    size -= 2
    if (size < 56) {
      throw new Error(`The title is too long for the image: ${title.innerText}`)
    }
    title.style.fontSize = `${size}px`
  }
  return size
}

// CHROME, over the pipe of its DevTools protocol: no port, no dependency.

const openChrome = async profile => {
  const chrome = spawn(
    CHROME,
    [
      '--headless=new',
      '--remote-debugging-pipe',
      `--user-data-dir=${profile}`,
      '--no-first-run',
      '--no-default-browser-check',
      '--hide-scrollbars',
      '--force-color-profile=srgb',
      'about:blank',
    ],
    { stdio: ['ignore', 'ignore', 'ignore', 'pipe', 'pipe'] },
  )
  const waiting = new Map()
  // Why Chrome is gone, once it is: a call made after that has no answer to
  // wait for, not even the one that closes it.
  let stopped
  const fail = error => {
    stopped ??= error
    waiting.forEach(({ reject }) => reject(error))
    waiting.clear()
  }
  const closed = new Promise(resolve => {
    chrome.on('exit', () => {
      fail(new Error('Chrome stopped.'))
      resolve()
    })
    chrome.on('error', error => {
      fail(error)
      resolve()
    })
  })
  const [, , , input, output] = chrome.stdio
  input.on('error', fail)
  let received = ''
  output.setEncoding('utf8')
  output.on('data', chunk => {
    const messages = (received + chunk).split('\0')
    received = messages.pop()
    for (const message of messages) {
      const { id, result, error } = JSON.parse(message)
      const call = waiting.get(id)
      waiting.delete(id)
      if (error !== undefined) {
        call?.reject(new Error(error.message))
      } else {
        call?.resolve(result)
      }
    }
  })
  let lastId = 0
  const send = (method, params = {}, sessionId = undefined) =>
    new Promise((resolve, reject) => {
      if (stopped !== undefined) {
        reject(stopped)
        return
      }
      lastId += 1
      waiting.set(lastId, { resolve, reject })
      input.write(
        `${JSON.stringify({ id: lastId, method, params, sessionId })}\0`,
      )
    })
  const close = async () => {
    await send('Browser.close').catch(() => {})
    await closed
  }
  return { send, close }
}

// DRAW

const server = await createServer({
  root,
  configFile: false,
  logLevel: 'error',
  appType: 'custom',
  server: { middlewareMode: true, hmr: false, ws: false },
})
const profile = await mkdtemp(join(tmpdir(), 'og-images-'))

try {
  const { OG_IMAGE_HEIGHT, OG_IMAGE_WIDTH, ogCard } =
    await server.ssrLoadModule('/src/ogImage.ts')
  const { ALL_POSITIONS } = await server.ssrLoadModule('/src/markdown.ts')
  const { IDENTITY } = await server.ssrLoadModule('/src/content.ts')
  const cards = ALL_POSITIONS.map(ogCard)

  const chrome = await openChrome(profile)
  const images = []
  try {
    const { targetId } = await chrome.send('Target.createTarget', {
      url: 'about:blank',
    })
    const { sessionId } = await chrome.send('Target.attachToTarget', {
      targetId,
      flatten: true,
    })
    const send = (method, params) => chrome.send(method, params, sessionId)
    await send('Emulation.setDeviceMetricsOverride', {
      width: OG_IMAGE_WIDTH,
      height: OG_IMAGE_HEIGHT,
      deviceScaleFactor: 1,
      mobile: false,
    })
    const { frameTree } = await send('Page.getFrameTree')
    for (const card of cards) {
      await send('Page.setDocumentContent', {
        frameId: frameTree.frame.id,
        html: cardHtml(card, {
          domain: IDENTITY.domain,
          isHome: card === cards[0],
        }),
      })
      const { result, exceptionDetails } = await send('Runtime.evaluate', {
        expression: `(${settle})()`,
        awaitPromise: true,
        returnByValue: true,
      })
      if (exceptionDetails !== undefined) {
        throw new Error(
          `${card.image}: ${exceptionDetails.exception?.description ?? exceptionDetails.text}`,
        )
      }
      const { data } = await send('Page.captureScreenshot', { format: 'png' })
      images.push({ card, bytes: Buffer.from(data, 'base64') })
      console.log(`  drew ${card.image}, title at ${result.value}px`)
    }
  } finally {
    await chrome.close()
  }

  // Only once they are all drawn: a failure leaves the images as they were.
  await rm(join(root, 'public', 'og'), { recursive: true, force: true })
  for (const { card, bytes } of images) {
    const target = join(root, 'public', card.image)
    await mkdir(dirname(target), { recursive: true })
    await writeFile(target, bytes)
  }
  await writeFile(
    join(root, 'src', 'ogImages.json'),
    `${JSON.stringify(cards, null, 2)}\n`,
  )
} finally {
  await server.close()
  await rm(profile, { recursive: true, force: true, maxRetries: 5 })
}
