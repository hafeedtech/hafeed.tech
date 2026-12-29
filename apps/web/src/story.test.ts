import { Array, Effect, Option, pipe } from 'effect'
import { Command, Component, Router } from 'effect/ui'
import { HtmlCommand } from 'effect/ui/html'
import { Story } from 'effect/ui/testing'

import { describe, expect, it, test } from '@effect/vitest'

import wranglerConfig from '../../../wrangler.jsonc?raw'
import { type Block, type Inline, parseArticle } from './articleMarkdown'
import {
  articleMarkdown,
  articleMeta,
  articleReadingMinutes,
  formatDate,
  remainingLabel,
} from './articles'
import {
  ARTICLES,
  CLIENTS,
  IDENTITY,
  NAME_CARD,
  ROLES,
  SECTIONS,
  TECHNOLOGIES,
  displayDomain,
  localize,
} from './content'
import {
  ARTICLES_COLUMN,
  CLIENTS_POSITION,
  COLUMN_SIZES,
  CONTACT_POSITION,
  FLOW_COLUMN_SIZES,
  LAST_COLUMN,
  type Position,
  TECHNOLOGIES_POSITION,
  canMove,
  isInFlow,
  linearIndex,
  move,
  rolePosition,
} from './grid'
import {
  App,
  ApplyTheme,
  CopyCode,
  FocusActivePanel,
  FocusMainContent,
  MeasureReadingProgress,
  Message,
  type Model,
  RemoveUrlHash,
  RestoreLogoFocus,
  SaveAudienceMeasurement,
  SaveLanguage,
  SaveThemePreference,
  ScrollActivePanel,
  ScrollCarousel,
  ScrollTerminalToEnd,
  WaitForCopyFeedback,
  WaitForWheelCooldown,
  initialModel,
} from './main'
import {
  ALL_POSITIONS,
  llmsTxt,
  markdownFiles,
  markdownPathForUrl,
  pageMarkdown,
} from './markdown'
import { mathErrors, mathShape, parseMath } from './math'
import { networkShape } from './network'
import { isTerminalToggleKey } from './pageInput'
import { photoFor } from './photos'
import { plotShape } from './plot'
import {
  ALL_PATHS,
  AppRoute,
  legacyHashToPosition,
  positionToPath,
  urlToPosition,
  urlToRoute,
} from './route'
import {
  jsonLdScript,
  pageDescription,
  pageHead,
  positionForUrl,
  robotsTxt,
  sitemapXml,
  structuredData,
  xHandle,
} from './seo'
import {
  BANNER,
  KONAMI_SEQUENCE,
  type TerminalSession,
  browseHistory,
  complete,
  cowsay,
  konamiStep,
  openSession,
  resolvePath,
  runCommand,
} from './terminal'
import { canonicalUrl, documentTitle } from './view'

const riemannArticle = ARTICLES.find(
  article => article.slug === 'from-the-factorial-to-the-riemann-hypothesis',
)!

const irrationalArticle = ARTICLES.find(
  article => article.slug === 'irrational-numbers-and-the-golden-ratio',
)!

const xorArticle = ARTICLES.find(
  article => article.slug === 'from-the-perceptron-to-xor',
)!

const pcaArticle = ARTICLES.find(
  article => article.slug === 'principal-component-analysis',
)!

const quantizationArticle = ARTICLES.find(
  article => article.slug === 'model-quantization-from-fp32-to-gguf',
)!

// The Python packages the articles quote, by path in the repository.
const PYTHON_SOURCES = new Map(
  Object.entries(
    import.meta.glob<string>('../../../packages/*/src/*/*.py', {
      query: '?raw',
      import: 'default',
      eager: true,
    }),
  ).map(([path, source]) => [path.replace('../../../', ''), source]),
)

const at = (column: number, row: number): Model => ({
  ...initialModel,
  position: { column, row },
})

// A story of the app, starting from `model`.
const storyOf = (model: Model) =>
  Story.make(App, { route: AppRoute.Home() }).pipe(
    Effect.map(s => s.given(model)),
  )

type AppStory = Story.Steps<typeof App>

const expectPosition =
  (column: number, row: number) =>
  (s: AppStory): AppStory => {
    expect(s.model.position).toEqual({ column, row })
    return s
  }

const atPosition = ({ column, row }: Position): Model => at(column, row)

const expectAt = ({ column, row }: Position) => expectPosition(column, row)

// The URL follows each move by replacing the current history entry.
const replaceUrl = (path: string) =>
  Router.replace(AppRoute, urlToRoute(path)).pipe(Command.asNoop)

// Settles the URL change and the focus move that follow every move.
const moved = (s: AppStory): AppStory =>
  s
    .resolve(Router.Replace, 'navigated')
    .resolve(FocusActivePanel, Component.noop)

describe('grid', () => {
  test('has one column per section', () => {
    expect(COLUMN_SIZES.length).toBe(SECTIONS.length)
  })

  test('every article has its own photo', () => {
    Array.forEach(ARTICLES, (article, index) => {
      expect(
        Option.isSome(photoFor(ARTICLES_COLUMN, index + 1)),
        article.slug,
      ).toBe(true)
    })
    expect(Option.isNone(photoFor(ARTICLES_COLUMN, ARTICLES.length + 1))).toBe(
      true,
    )
  })

  test('has four roles, each with its own photo', () => {
    expect(ROLES.length).toBe(4)
    Array.makeBy(ROLES.length + 1, row => {
      expect(Option.isSome(photoFor(1, row))).toBe(true)
    })
  })

  test('the footer lists four sections', () => {
    expect(Array.map(SECTIONS, section => section.label.fr)).toEqual([
      'Accueil',
      'Expertise',
      'Articles',
      'Contact',
    ])
  })

  test('the expertise section ends with the technologies and the clients', () => {
    const lastRole = { column: 1, row: ROLES.length }
    expect(move(lastRole, 'Down')).toEqual(TECHNOLOGIES_POSITION)
    expect(move(TECHNOLOGIES_POSITION, 'Down')).toEqual(CLIENTS_POSITION)
    expect(move(CLIENTS_POSITION, 'Up')).toEqual(TECHNOLOGIES_POSITION)
    expect(TECHNOLOGIES_POSITION.column).toBe(1)
    expect(CLIENTS_POSITION.column).toBe(1)
    expect(isInFlow(TECHNOLOGIES_POSITION)).toBe(true)
    expect(isInFlow(CLIENTS_POSITION)).toBe(true)
  })

  test('the technologies and the clients each have their own photo', () => {
    const photos = Array.map(
      [TECHNOLOGIES_POSITION, CLIENTS_POSITION],
      ({ column, row }) => photoFor(column, row),
    )
    expect(Array.every(photos, Option.isSome)).toBe(true)
    expect(photos[0]).not.toEqual(photos[1])
    Array.makeBy(ROLES.length + 1, row => {
      expect(photos).not.toContainEqual(photoFor(1, row))
    })
  })

  test('left and right change section and reset to the first panel', () => {
    expect(move({ column: 1, row: 4 }, 'Right')).toEqual({ column: 2, row: 0 })
    expect(move({ column: 1, row: 4 }, 'Left')).toEqual({ column: 0, row: 0 })
    expect(move(CLIENTS_POSITION, 'Right')).toEqual({ column: 2, row: 0 })
  })

  test('down past the last panel of a section continues to the next section', () => {
    expect(move(CLIENTS_POSITION, 'Down')).toEqual({
      column: ARTICLES_COLUMN,
      row: 0,
    })
  })

  test('up from the first panel goes to the last panel of the previous section', () => {
    expect(move({ column: ARTICLES_COLUMN, row: 0 }, 'Up')).toEqual(
      CLIENTS_POSITION,
    )
  })

  test('stays put at the edges of the grid', () => {
    expect(move({ column: 0, row: 0 }, 'Up')).toEqual({ column: 0, row: 0 })
    expect(move({ column: 0, row: 0 }, 'Left')).toEqual({ column: 0, row: 0 })
    expect(move({ column: LAST_COLUMN, row: 0 }, 'Down')).toEqual({
      column: LAST_COLUMN,
      row: 0,
    })
  })

  test('parses deep-link hashes and rejects invalid ones', () => {
    expect(legacyHashToPosition('#/1/3')).toEqual(
      Option.some({ column: 1, row: 3 }),
    )
    expect(legacyHashToPosition('#/9/0')).toEqual(Option.none())
    expect(legacyHashToPosition('#/a/b')).toEqual(Option.none())
    expect(legacyHashToPosition('')).toEqual(Option.none())
  })

  // These links were written when the grid had six columns: home, expertise,
  // technologies, writing, clients, contact.
  test('a deep-link hash still names the panel it was written for', () => {
    const pathOf = (hash: string): Option.Option<string> =>
      Option.map(legacyHashToPosition(hash), positionToPath)
    expect(pathOf('#/0/0')).toEqual(Option.some('/'))
    expect(pathOf('#/1/0')).toEqual(Option.some('/expertise'))
    expect(pathOf('#/1/4')).toEqual(Option.some('/expertise/ai'))
    expect(pathOf('#/2/0')).toEqual(Option.some('/technologies'))
    expect(pathOf('#/3/0')).toEqual(Option.some('/writing'))
    expect(pathOf('#/4/0')).toEqual(Option.some('/clients'))
    expect(pathOf('#/5/0')).toEqual(Option.some('/contact'))
    expect(pathOf('#/1/5')).toEqual(Option.none())
    expect(pathOf('#/2/1')).toEqual(Option.none())
    expect(pathOf('#/6/0')).toEqual(Option.none())
  })

  test('every panel has a semantic path that parses back to it', () => {
    expect(ALL_PATHS).toEqual([
      '/',
      '/expertise',
      '/expertise/leadership',
      '/expertise/architecture',
      '/expertise/product',
      '/expertise/ai',
      '/technologies',
      '/clients',
      '/writing',
      '/writing/model-quantization-from-fp32-to-gguf',
      '/writing/principal-component-analysis',
      '/writing/from-the-perceptron-to-xor',
      '/writing/irrational-numbers-and-the-golden-ratio',
      '/writing/from-the-factorial-to-the-riemann-hypothesis',
      '/writing/domain-driven-design-from-sticky-notes-to-code',
      '/writing/generative-ai-without-the-hype',
      '/contact',
    ])
    Array.forEach(COLUMN_SIZES, (size, column) =>
      Array.makeBy(size, row => {
        const path = positionToPath({ column, row })
        expect(urlToPosition(`https://hafeed.tech${path}`)).toEqual(
          Option.some({ column, row }),
        )
      }),
    )
  })

  test('panels of the main journey are numbered in reading order', () => {
    const indices = Array.flatMap(FLOW_COLUMN_SIZES, (size, column) =>
      Array.makeBy(size, row => linearIndex({ column, row })),
    )
    expect(indices).toEqual(Array.makeBy(10, index => index))
  })

  test('articles are left out of the main journey', () => {
    const writing = { column: ARTICLES_COLUMN, row: 0 }
    expect(move(writing, 'Down')).toEqual(CONTACT_POSITION)
    expect(move(CONTACT_POSITION, 'Up')).toEqual(writing)
    expect(isInFlow({ column: ARTICLES_COLUMN, row: 1 })).toBe(false)
  })

  test('arrows inside the articles move between articles only', () => {
    const lastRow = ARTICLES.length
    const article = (row: number): Position => ({
      column: ARTICLES_COLUMN,
      row,
    })
    expect(move(article(1), 'Up')).toEqual(article(0))
    expect(canMove(article(lastRow), 'Down')).toBe(false)
    expect(move(article(lastRow), 'Left')).toEqual({ column: 1, row: 0 })
    expect(move(article(lastRow), 'Right')).toEqual(CONTACT_POSITION)
  })

  test('unknown paths do not map to a panel', () => {
    expect(urlToPosition('https://hafeed.tech/expertise/unknown')).toEqual(
      Option.none(),
    )
    expect(urlToPosition('https://hafeed.tech/writing/unknown')).toEqual(
      Option.none(),
    )
    expect(urlToPosition('https://hafeed.tech/nope')).toEqual(Option.none())
  })
})

describe('update', () => {
  it.effect('arrow keys move through the grid and sync the URL', () =>
    Effect.gen(function* () {
      const s = yield* storyOf(initialModel)
      s.send(Message.PressedKey({ key: 'ArrowRight' }))
        .expectExact(replaceUrl('/expertise'), FocusActivePanel.make())
        .pipe(moved)
        .send(Message.PressedKey({ key: 'ArrowDown' }))
        .pipe(moved, expectPosition(1, 1))
    }),
  )

  it.effect('unrelated keys are ignored', () =>
    Effect.gen(function* () {
      const s = yield* storyOf(initialModel)
      s.send(Message.PressedKey({ key: 'a' }))
        .expectNone()
        .pipe(expectPosition(0, 0))
    }),
  )

  it.effect('End jumps to the contact panel and Home comes back', () =>
    Effect.gen(function* () {
      const s = yield* storyOf(initialModel)
      s.send(Message.PressedKey({ key: 'End' }))
        .pipe(moved, expectPosition(LAST_COLUMN, 0))
        .send(Message.PressedKey({ key: 'Home' }))
        .expectExact(replaceUrl('/'), FocusActivePanel.make())
        .pipe(moved, expectPosition(0, 0))
    }),
  )

  it.effect(
    'a wheel gesture advances one panel and closes the wheel gate',
    () =>
      Effect.gen(function* () {
        const s = yield* storyOf(at(1, 0))
        s.send(Message.Wheeled({ deltaX: 0, deltaY: 80 }))
          .expectExact(
            replaceUrl('/expertise/leadership'),
            WaitForWheelCooldown.make(),
            FocusActivePanel.make(),
          )
          .resolve(Router.Replace, 'navigated')
          .resolve(FocusActivePanel, Component.noop)
          .resolve(
            WaitForWheelCooldown,
            Message.CompletedWaitForWheelCooldown(),
          )
        expect(s.model.position).toEqual({ column: 1, row: 1 })
        expect(s.model.wheelGate).toBe('Open')
      }),
  )

  it.effect('wheel events during the cooldown are ignored', () =>
    Effect.gen(function* () {
      const s = yield* storyOf({ ...at(1, 1), wheelGate: 'CoolingDown' })
      s.send(Message.Wheeled({ deltaX: 0, deltaY: 120 }))
        .expectNone()
        .pipe(expectPosition(1, 1))
    }),
  )

  it.effect('small wheel deltas are ignored', () =>
    Effect.gen(function* () {
      const s = yield* storyOf(initialModel)
      s.send(Message.Wheeled({ deltaX: 0, deltaY: 5 }))
        .expectNone()
        .pipe(expectPosition(0, 0))
    }),
  )

  it.effect('a horizontal swipe changes section', () =>
    Effect.gen(function* () {
      const s = yield* storyOf(initialModel)
      s.send(
        Message.StartedTouch({
          x: 300,
          y: 400,
          canScrollUp: false,
          canScrollDown: false,
          isInHorizontalScroller: false,
        }),
      )
        .send(Message.EndedTouch({ x: 100, y: 410 }))
        .pipe(moved, expectPosition(1, 0))
    }),
  )

  it.effect(
    'a vertical swipe inside scrollable content does not change panel',
    () =>
      Effect.gen(function* () {
        const s = yield* storyOf(at(1, 0))
        s.send(
          Message.StartedTouch({
            x: 200,
            y: 600,
            canScrollUp: false,
            canScrollDown: true,
            isInHorizontalScroller: false,
          }),
        )
          .send(Message.EndedTouch({ x: 205, y: 300 }))
          .expectNone()
          .pipe(expectPosition(1, 0))
      }),
  )

  it.effect('a short tap is not a swipe', () =>
    Effect.gen(function* () {
      const s = yield* storyOf(initialModel)
      s.send(
        Message.StartedTouch({
          x: 200,
          y: 200,
          canScrollUp: false,
          canScrollDown: false,
          isInHorizontalScroller: false,
        }),
      )
        .send(Message.EndedTouch({ x: 210, y: 205 }))
        .expectNone()
      expect(s.model.position).toEqual({ column: 0, row: 0 })
      expect(Option.isNone(s.model.maybeTouchStart)).toBe(true)
    }),
  )

  it.effect('the language toggle switches and persists the language', () =>
    Effect.gen(function* () {
      const s = yield* storyOf(initialModel)
      s.send(Message.ClickedLanguageToggle())
        .expectExact(SaveLanguage.make({ language: 'en' }))
        .resolve(SaveLanguage, Component.noop)
      expect(s.model.language).toBe('en')
    }),
  )

  it.effect('a legacy hash link is redirected to its semantic path', () =>
    Effect.gen(function* () {
      const s = yield* storyOf(initialModel)
      s.send(
        Message.LoadedBrowserState({
          hash: '#/4/0',
          language: 'en',
          themePreference: 'Dark',
          isAudienceMeasurementRefused: false,
        }),
      )
        .expectExact(replaceUrl('/clients'))
        .resolve(Router.Replace, 'navigated')
      expect(s.model.position).toEqual(CLIENTS_POSITION)
      expect(s.model.language).toBe('en')
      expect(s.model.themePreference).toBe('Dark')
    }),
  )

  it.effect('the theme toggle forces the opposite of the system theme', () =>
    Effect.gen(function* () {
      const s = yield* storyOf(initialModel)
      s.send(Message.ChangedSystemTheme({ theme: 'Light' }))
        .send(Message.ClickedThemeToggle())
        .expectExact(
          ApplyTheme.make({ themePreference: 'Dark' }),
          SaveThemePreference.make({ themePreference: 'Dark' }),
        )
        .resolve(ApplyTheme, Component.noop)
        .resolve(SaveThemePreference, Component.noop)
      expect(s.model.themePreference).toBe('Dark')
    }),
  )

  it.effect('refusing the audience measurement shows once it is saved', () =>
    Effect.gen(function* () {
      const s = yield* storyOf(initialModel)
      s.send(Message.ClickedAudienceMeasurementToggle()).expectExact(
        SaveAudienceMeasurement.make({ isRefused: true }),
      )
      // Nothing is claimed before the browser has kept the choice.
      expect(s.model.audienceMeasurement).toBe('Measured')
      s.resolve(
        SaveAudienceMeasurement,
        Message.SucceededSaveAudienceMeasurement({ isRefused: true }),
      )
      expect(s.model.audienceMeasurement).toBe('Refused')
    }),
  )

  it.effect('a refused audience measurement can be accepted again', () =>
    Effect.gen(function* () {
      const s = yield* storyOf({
        ...initialModel,
        audienceMeasurement: 'Refused',
      })
      s.send(Message.ClickedAudienceMeasurementToggle())
        .expectExact(SaveAudienceMeasurement.make({ isRefused: false }))
        .resolve(
          SaveAudienceMeasurement,
          Message.SucceededSaveAudienceMeasurement({ isRefused: false }),
        )
      expect(s.model.audienceMeasurement).toBe('Measured')
    }),
  )

  it.effect('a refusal the browser cannot keep is reported as not saved', () =>
    Effect.gen(function* () {
      const s = yield* storyOf(initialModel)
      s.send(Message.ClickedAudienceMeasurementToggle()).resolve(
        SaveAudienceMeasurement,
        Message.FailedSaveAudienceMeasurement({ isRefused: true }),
      )
      expect(s.model.audienceMeasurement).toBe('Unsaved')
      // Asking again tries again.
      s.send(Message.ClickedAudienceMeasurementToggle())
        .expectExact(SaveAudienceMeasurement.make({ isRefused: true }))
        .resolve(
          SaveAudienceMeasurement,
          Message.SucceededSaveAudienceMeasurement({ isRefused: true }),
        )
      expect(s.model.audienceMeasurement).toBe('Refused')
    }),
  )

  it.effect(
    'a refusal kept by the browser is found again on the next visit',
    () =>
      Effect.gen(function* () {
        const s = yield* storyOf(initialModel)
        s.send(
          Message.LoadedBrowserState({
            hash: '',
            language: 'fr',
            themePreference: 'System',
            isAudienceMeasurementRefused: true,
          }),
        )
        expect(s.model.audienceMeasurement).toBe('Refused')
      }),
  )

  it.effect('toggling back to the system theme follows the system again', () =>
    Effect.gen(function* () {
      const s = yield* storyOf({
        ...initialModel,
        themePreference: 'Dark',
        systemTheme: 'Light',
      })
      s.send(Message.ClickedThemeToggle())
        .resolve(ApplyTheme, Component.noop)
        .resolve(SaveThemePreference, Component.noop)
      expect(s.model.themePreference).toBe('System')
    }),
  )

  it.effect('clicking a logo opens its full-screen description', () =>
    Effect.gen(function* () {
      const s = yield* storyOf(atPosition(TECHNOLOGIES_POSITION))
      s.send(
        Message.ClickedLogo({ kind: 'Technology', id: 'react' }),
      ).expectNone()
      expect(s.model.maybeSelectedLogo).toEqual(
        Option.some({ kind: 'Technology', id: 'react' }),
      )
    }),
  )

  it.effect('navigation is frozen while a description is open', () =>
    Effect.gen(function* () {
      const s = yield* storyOf({
        ...atPosition(CLIENTS_POSITION),
        maybeSelectedLogo: Option.some({ kind: 'Client', id: 'kering' }),
      })
      s.send(Message.PressedKey({ key: 'ArrowRight' }))
        .send(Message.Wheeled({ deltaX: 0, deltaY: 120 }))
        .send(Message.ClickedArrow({ direction: 'Left' }))
        .expectNone()
        .pipe(expectAt(CLIENTS_POSITION))
    }),
  )

  it.effect(
    'Escape closes the description and restores focus on the logo',
    () =>
      Effect.gen(function* () {
        const s = yield* storyOf({
          ...atPosition(CLIENTS_POSITION),
          maybeSelectedLogo: Option.some({ kind: 'Client', id: 'kering' }),
        })
        s.send(Message.PressedKey({ key: 'Escape' }))
          .expectExact(
            RestoreLogoFocus.make({
              selector: '[data-logo-tile="Client-kering"]',
            }),
          )
          .resolve(RestoreLogoFocus, Component.noop)
        expect(Option.isNone(s.model.maybeSelectedLogo)).toBe(true)
      }),
  )

  it.effect(
    'a horizontal swipe inside the carousel does not change section',
    () =>
      Effect.gen(function* () {
        const s = yield* storyOf(atPosition(TECHNOLOGIES_POSITION))
        s.send(
          Message.StartedTouch({
            x: 300,
            y: 400,
            canScrollUp: false,
            canScrollDown: false,
            isInHorizontalScroller: true,
          }),
        )
          .send(Message.EndedTouch({ x: 80, y: 405 }))
          .expectNone()
          .pipe(expectAt(TECHNOLOGIES_POSITION))
      }),
  )

  it.effect('clicking the brand replays the typing and goes home', () =>
    Effect.gen(function* () {
      const s = yield* storyOf(at(ARTICLES_COLUMN, 0))
      s.send(Message.ClickedBrand())
        .expectExact(replaceUrl('/'), FocusActivePanel.make())
        .pipe(moved)
      expect(s.model.position).toEqual({ column: 0, row: 0 })
      expect(s.model.brandTypingCount).toBe(1)
    }),
  )

  it.effect('the replay interval replays the typing', () =>
    Effect.gen(function* () {
      const s = yield* storyOf(initialModel)
      // The interval is a Subscription, delivered by its key.
      expect(s.subscriptions).toContain('brandReplay')
      s.subscription('brandReplay', Message.ElapsedBrandReplayInterval())
        .subscription('brandReplay', Message.ElapsedBrandReplayInterval())
        .expectNone()
      expect(s.model.brandTypingCount).toBe(2)
    }),
  )

  it.effect('clicking an internal link navigates to its panel', () =>
    Effect.gen(function* () {
      const s = yield* storyOf(initialModel)
      s.send(Message.ClickedLink({ route: urlToRoute('/expertise/ai') }))
        .expectExact(replaceUrl('/expertise/ai'), FocusActivePanel.make())
        .pipe(moved, expectPosition(1, 4))
    }),
  )
})

describe('markdown versions', () => {
  test('one Markdown file per route, plus llms.txt and llms-full.txt', () => {
    const paths = Array.map(markdownFiles(), file => file.path)
    expect(paths).toEqual([
      '/index.md',
      '/expertise.md',
      ...Array.map(ROLES, role => `/expertise/${role.id}.md`),
      '/technologies.md',
      '/clients.md',
      '/writing.md',
      ...Array.map(ARTICLES, article => `/writing/${article.slug}.md`),
      '/contact.md',
      '/.md',
      '/llms.txt',
      '/llms-full.txt',
    ])
    expect(paths.length).toBe(ALL_PATHS.length + 3)
  })

  test('maps canonical URLs to their Markdown path', () => {
    expect(markdownPathForUrl('https://hafeed.tech/')).toBe('/index.md')
    expect(markdownPathForUrl('https://hafeed.tech/expertise/ai')).toBe(
      '/expertise/ai.md',
    )
  })

  test('the clients page lists every client', () => {
    const markdown = pageMarkdown(CLIENTS_POSITION, 'fr')
    Array.forEach(CLIENTS, client => {
      expect(markdown).toContain(`## ${client.name}`)
    })
    expect(markdown).toContain('url: https://hafeed.tech/clients')
  })

  test('the technologies and the clients belong to the expertise section', () => {
    expect(pageMarkdown(TECHNOLOGIES_POSITION, 'fr')).toContain(
      [
        'title: "Technologies — hafeed.tech"',
        'url: https://hafeed.tech/technologies',
        'section: "Expertise"',
      ].join('\n'),
    )
    expect(pageMarkdown(CLIENTS_POSITION, 'fr')).toContain(
      [
        'title: "Références — hafeed.tech"',
        'url: https://hafeed.tech/clients',
        'section: "Expertise"',
      ].join('\n'),
    )
    expect(pageMarkdown(CLIENTS_POSITION, 'en')).toContain(
      'title: "Clients — hafeed.tech"',
    )
  })

  test('the home page still links to the technologies and the clients', () => {
    const home = pageMarkdown({ column: 0, row: 0 }, 'fr')
    expect(home).toContain(
      [
        '- [Expertise](https://hafeed.tech/expertise.md)',
        '- [Technologies](https://hafeed.tech/technologies.md)',
        '- [Références](https://hafeed.tech/clients.md)',
        '- [Articles](https://hafeed.tech/writing.md)',
        '- [Contact](https://hafeed.tech/contact.md)',
      ].join('\n'),
    )
  })

  test('the expertise page lists its areas, then the technologies and the clients', () => {
    const expertise = pageMarkdown({ column: 1, row: 0 }, 'fr')
    const technologies = expertise.indexOf(
      '- [Technologies](https://hafeed.tech/technologies.md) : Des outils éprouvés, choisis pour durer.',
    )
    const clients = expertise.indexOf(
      '- [Références](https://hafeed.tech/clients.md) : Ils me font confiance.',
    )
    expect(
      expertise.indexOf('(https://hafeed.tech/expertise/ai.md)'),
    ).toBeGreaterThan(0)
    expect(technologies).toBeGreaterThan(
      expertise.indexOf('(https://hafeed.tech/expertise/ai.md)'),
    )
    expect(clients).toBeGreaterThan(technologies)
    // Apart from the four areas the lead announces.
    expect(expertise).toContain('métiers.\n\n## Voir aussi\n\n- [Technologies]')
  })

  test('llms.txt indexes every page', () => {
    const index = llmsTxt()
    expect(index.startsWith('# hafeed.tech\n')).toBe(true)
    Array.forEach(ALL_PATHS, path => {
      const markdownPath = path === '/' ? '/index.md' : `${path}.md`
      expect(index).toContain(`(https://hafeed.tech${markdownPath})`)
    })
  })

  test('the contact links end with the source code of the site', () => {
    const repository = '<https://github.com/hafeedtech/hafeed.tech>'
    // The line that follows another link of the list, and that no other
    // link follows.
    const endsTheLinks = (markdown: string, line: string): boolean => {
      const lines = markdown.split('\n')
      const index = lines.indexOf(line)
      return (
        index > 0 &&
        (lines[index - 1] ?? '').startsWith('- ') &&
        !(lines[index + 1] ?? '').startsWith('- ')
      )
    }
    expect(
      endsTheLinks(
        pageMarkdown(CONTACT_POSITION, 'fr'),
        `- Code source : ${repository}`,
      ),
    ).toBe(true)
    expect(
      endsTheLinks(
        pageMarkdown(CONTACT_POSITION, 'en'),
        `- Source code : ${repository}`,
      ),
    ).toBe(true)
    expect(
      endsTheLinks(
        pageMarkdown({ column: 0, row: 0 }, 'fr'),
        `- Code source : ${repository}`,
      ),
    ).toBe(true)
  })

  test('the contact links list Instagram and Hugging Face', () => {
    Array.forEach(['fr', 'en'] as const, language => {
      const lines = pageMarkdown(CONTACT_POSITION, language).split('\n')
      // The underscore belongs to the Instagram handle.
      expect(lines).toContain(
        '- Instagram : <https://www.instagram.com/hafeed.tech_>',
      )
      expect(lines).toContain(
        '- Hugging Face : <https://huggingface.co/hafeedtech>',
      )
    })
  })

  test('placeholder contact links are left out', () => {
    expect(pageMarkdown(CONTACT_POSITION, 'fr')).not.toContain('TODO')
  })
})

describe('seo', () => {
  const positions = Array.flatMap(COLUMN_SIZES, (size, column) =>
    Array.makeBy(size, row => ({ column, row })),
  )

  test('every page has its own description that fits search snippets', () => {
    const descriptions = Array.map(positions, position =>
      pageDescription(position, 'fr'),
    )
    Array.forEach(descriptions, description => {
      expect(description.length).toBeGreaterThan(40)
      expect(description.length).toBeLessThanOrEqual(160)
    })
    expect(new Set(descriptions).size).toBe(descriptions.length)
  })

  test('finds the page of every canonical URL', () => {
    Array.forEach(positions, position => {
      expect(
        positionForUrl(`https://hafeed.tech${positionToPath(position)}`),
      ).toEqual(Option.some(position))
    })
    expect(positionForUrl('https://hafeed.tech/nope')).toEqual(Option.none())
  })

  test('structured data describes the person, the service and the page', () => {
    const graph = (
      column: number,
      row: number,
    ): ReadonlyArray<Record<string, unknown>> =>
      JSON.parse(JSON.stringify(structuredData({ column, row }, 'Titre')))[
        '@graph'
      ]
    const types = Array.map(graph(0, 0), node => node['@type'])
    expect(types).toEqual([
      'Person',
      'ProfessionalService',
      'WebSite',
      'WebPage',
    ])
    const rolePage = Array.findFirst(
      graph(1, 1),
      node => node['@type'] === 'WebPage',
    )
    expect(Option.map(rolePage, page => page['mainEntity'])).toEqual(
      Option.some({
        '@id': 'https://hafeed.tech/expertise/leadership#service',
      }),
    )
    const clientsJson = JSON.stringify(
      graph(CLIENTS_POSITION.column, CLIENTS_POSITION.row),
    )
    Array.forEach(CLIENTS, client => {
      expect(clientsJson).toContain(`"name":"${client.name}"`)
    })
    expect(
      JSON.stringify(graph(CONTACT_POSITION.column, CONTACT_POSITION.row)),
    ).not.toContain('TODO')
    expect(JSON.stringify(graph(1, 2))).toContain('BreadcrumbList')
  })

  // The nodes of a page's JSON-LD graph, as they are once serialised.
  const graphOf = (
    position: Position,
  ): ReadonlyArray<
    Readonly<{
      '@type': string
      sameAs?: ReadonlyArray<string>
      itemListElement?: ReadonlyArray<Readonly<{ name: string; item: string }>>
    }>
  > => JSON.parse(JSON.stringify(structuredData(position, 'Titre')))['@graph']

  test('the person is the same as their Instagram and Hugging Face profiles', () => {
    const person = Array.findFirst(
      graphOf(CONTACT_POSITION),
      node => node['@type'] === 'Person',
    )
    expect(Option.getOrThrow(person).sameAs).toEqual(
      expect.arrayContaining([
        'https://www.instagram.com/hafeed.tech_',
        'https://huggingface.co/hafeedtech',
      ]),
    )
  })

  test('the contact page is a ContactPage', () => {
    const types = (position: Position): ReadonlyArray<string> =>
      Array.map(graphOf(position), node => node['@type'])
    expect(types(CONTACT_POSITION)).toContain('ContactPage')
    expect(types(CLIENTS_POSITION)).not.toContain('ContactPage')
    expect(types({ column: ARTICLES_COLUMN, row: 0 })).not.toContain(
      'ContactPage',
    )
  })

  test('the breadcrumb of a page of the expertise section ends with that page', () => {
    const crumbs = (position: Position): ReadonlyArray<ReadonlyArray<string>> =>
      pipe(
        graphOf(position),
        Array.flatMap(node => node.itemListElement ?? []),
        Array.map(crumb => [crumb.name, crumb.item]),
      )
    expect(crumbs(TECHNOLOGIES_POSITION)).toEqual([
      ['Accueil', 'https://hafeed.tech/'],
      ['Expertise', 'https://hafeed.tech/expertise'],
      ['Technologies', 'https://hafeed.tech/technologies'],
    ])
    expect(crumbs(CLIENTS_POSITION)).toEqual([
      ['Accueil', 'https://hafeed.tech/'],
      ['Expertise', 'https://hafeed.tech/expertise'],
      ['Références', 'https://hafeed.tech/clients'],
    ])
    expect(crumbs({ column: 1, row: 0 })).toEqual([
      ['Accueil', 'https://hafeed.tech/'],
      ['Expertise', 'https://hafeed.tech/expertise'],
    ])
  })

  test('JSON-LD can never close its script element early', () => {
    const script = jsonLdScript({ name: '</script><script>alert(1)' })
    expect(script.match(/<\/script/g)?.length).toBe(1)
  })

  test('the page head carries description, Open Graph and alternates', () => {
    const head = pageHead(CLIENTS_POSITION, 'Références — hafeed.tech')
    expect(head).toContain('<meta name="description"')
    expect(head).toContain(
      '<meta property="og:title" content="Références — hafeed.tech">',
    )
    expect(head).toContain('href="/clients.md"')
    expect(head).toContain('application/ld+json')
  })

  // The host serves <path>/index.html at one address and redirects the other
  // to it: the one it serves has to be the one the site declares.
  test('the host serves the pages at the addresses the site declares', () => {
    expect(wranglerConfig).toMatch(
      /^\s*"html_handling": "drop-trailing-slash",$/m,
    )
    Array.forEach(ALL_POSITIONS, position => {
      const path = positionToPath(position)
      const canonical = canonicalUrl({ ...initialModel, position })
      expect(canonical).toEqual(Option.some(`https://hafeed.tech${path}`))
      expect(path === '/' || !path.endsWith('/'), path).toBe(true)
    })
  })

  // Shared on a network or listed by a search engine, each page shows its own
  // image, in French like the page served (src/ogImage.ts).
  test('the page head carries the image of the page and its description', () => {
    const image = 'https://hafeed.tech/og/expertise/leadership.png'
    const alt = 'hafeed.tech — Expertise — Direction technique'
    const head = pageHead(rolePosition(0), 'Titre')
    Array.forEach(
      [
        `<meta property="og:image" content="${image}">`,
        '<meta property="og:image:type" content="image/png">',
        '<meta property="og:image:width" content="1200">',
        '<meta property="og:image:height" content="630">',
        `<meta property="og:image:alt" content="${alt}">`,
        '<meta name="twitter:card" content="summary_large_image">',
        `<meta name="twitter:image" content="${image}">`,
        `<meta name="twitter:image:alt" content="${alt}">`,
        '<meta name="robots" content="max-image-preview:large">',
      ],
      tag => {
        expect(head).toContain(tag)
      },
    )
    const images = Array.map(
      ALL_POSITIONS,
      position =>
        /property="og:image" content="([^"]+)"/.exec(
          pageHead(position, 'Titre'),
        )?.[1],
    )
    expect(new Set(images).size).toBe(ALL_PATHS.length)
  })

  test('structured data gives the image to the page and to its article', () => {
    const nodes = (
      position: Position,
    ): ReadonlyArray<Readonly<Record<string, unknown>>> =>
      JSON.parse(JSON.stringify(structuredData(position, 'Titre')))['@graph']
    const nodeOf = (position: Position, type: string) =>
      nodes(position).find(node => node['@type'] === type)
    const article: Position = { column: ARTICLES_COLUMN, row: 1 }
    const image = `https://hafeed.tech/og/writing/${ARTICLES[0]!.slug}.png`
    expect(nodeOf(article, 'BlogPosting')?.['image']).toBe(image)
    expect(nodeOf(article, 'WebPage')?.['primaryImageOfPage']).toEqual({
      '@type': 'ImageObject',
      url: image,
      width: 1200,
      height: 630,
      caption: `hafeed.tech — Articles — ${ARTICLES[0]!.title.fr}`,
    })
    expect(
      nodeOf(CONTACT_POSITION, 'ContactPage')?.['primaryImageOfPage'],
    ).toMatchObject({ url: 'https://hafeed.tech/og/contact.png' })
    // The card is no portrait.
    expect(nodeOf(article, 'Person')).not.toHaveProperty('image')
  })

  test('sitemap lists every page and robots welcomes AI crawlers', () => {
    const sitemap = sitemapXml()
    Array.forEach(ALL_PATHS, path => {
      expect(sitemap).toContain(`<loc>https://hafeed.tech${path}</loc>`)
    })
    expect(sitemap.match(/<lastmod>/g)?.length).toBe(ARTICLES.length)
    const robots = robotsTxt()
    expect(robots).toContain('Sitemap: https://hafeed.tech/sitemap.xml')
    Array.forEach(['GPTBot', 'ClaudeBot', 'PerplexityBot'], crawler => {
      expect(robots).toContain(`User-agent: ${crawler}`)
    })
    expect(robots).not.toContain('Disallow')
  })
})

describe('social links', () => {
  test('extracts the X handle used for twitter:site and twitter:creator', () => {
    expect(xHandle('https://x.com/hafeedtech')).toEqual(
      Option.some('@hafeedtech'),
    )
    expect(xHandle('https://twitter.com/@hafeed/')).toEqual(
      Option.some('@hafeed'),
    )
    expect(xHandle('https://x.com/')).toEqual(Option.none())
    expect(xHandle('not a url')).toEqual(Option.none())
  })

  test('placeholder social links are never exposed in the page head', () => {
    expect(pageHead(CONTACT_POSITION, 'Contact')).not.toContain('TODO')
  })
})

describe('articles', () => {
  test('the parser turns the supported Markdown into typed blocks', () => {
    const blocks = parseArticle(
      [
        'Intro with **bold**, *emphasis* and [a link](https://example.com).',
        '## A heading',
        '- first',
        '- second',
        '',
        '1. one',
        '2. two',
        '',
        '> A quote',
        '',
        '<script>alert(1)</script> and [bad](javascript:void0)',
      ].join('\n'),
    )
    expect(Array.map(blocks, block => block._tag)).toEqual([
      'Paragraph',
      'Heading',
      'List',
      'List',
      'Quote',
      'Paragraph',
    ])
    expect(blocks[0]).toEqual({
      _tag: 'Paragraph',
      inlines: [
        { _tag: 'Text', text: 'Intro with ' },
        { _tag: 'Strong', text: 'bold' },
        { _tag: 'Text', text: ', ' },
        { _tag: 'Emphasis', text: 'emphasis' },
        { _tag: 'Text', text: ' and ' },
        { _tag: 'Link', text: 'a link', url: 'https://example.com' },
        { _tag: 'Text', text: '.' },
      ],
    })
    expect(blocks[3]).toMatchObject({ _tag: 'List', ordered: true })
    // Raw HTML stays text, and unsafe link targets are dropped.
    expect(blocks[5]).toEqual({
      _tag: 'Paragraph',
      inlines: [
        { _tag: 'Text', text: '<script>alert(1)</script> and ' },
        { _tag: 'Text', text: 'bad' },
      ],
    })
  })

  test('the parser reads a diagram as rows of notes, arrows and words', () => {
    const blocks = parseArticle(
      [
        '```diagram title="A timeline" alt="Two events, then a question."',
        'Events | event: Account opened | → | event: Money deposited: 100',
        '',
        'Notes | | | unknown: kept as words | hotspot: Why?',
        '```',
      ].join('\n'),
    )
    expect(blocks).toEqual([
      {
        _tag: 'Diagram',
        title: Option.some('A timeline'),
        alt: Option.some('Two events, then a question.'),
        // The widest row sets the grid; the others are filled with nothing.
        columns: 4,
        rows: [
          {
            lane: 'Events',
            cells: [
              { _tag: 'Note', kind: 'event', text: 'Account opened' },
              { _tag: 'Connector', text: '→' },
              // Only the first colon separates the kind from the text.
              { _tag: 'Note', kind: 'event', text: 'Money deposited: 100' },
              { _tag: 'Empty' },
            ],
          },
          {
            lane: 'Notes',
            cells: [
              { _tag: 'Empty' },
              { _tag: 'Empty' },
              // Not a kind of note: plain words.
              { _tag: 'Label', text: 'unknown: kept as words' },
              { _tag: 'Note', kind: 'hotspot', text: 'Why?' },
            ],
          },
        ],
      },
    ])
  })

  test('a colour name is written in the colour of its kind of note', () => {
    expect(
      parseArticle(
        '- {event: orange}, a fact; `{event: code}` and {nothing: known} stay as written',
      ),
    ).toEqual([
      {
        _tag: 'List',
        ordered: false,
        items: [
          [
            { _tag: 'Swatch', kind: 'event', text: 'orange' },
            { _tag: 'Text', text: ', a fact; ' },
            { _tag: 'Code', text: '{event: code}' },
            { _tag: 'Text', text: ' and ' },
            { _tag: 'Text', text: '{nothing: known}' },
            { _tag: 'Text', text: ' stay as written' },
          ],
        ],
      },
    ])
  })

  test('a formula between two $ is LaTeX; a lone $ stays text', () => {
    const [paragraph] = parseArticle(
      'Soit $x^2$, à 5 $ ou 6 $ près ; `$y$` reste du code et $a*b*c$ un produit.',
    )
    expect(paragraph?._tag).toBe('Paragraph')
    const inlines = paragraph?._tag === 'Paragraph' ? paragraph.inlines : []
    expect(Array.map(inlines, inline => [inline._tag, inline.text])).toEqual([
      ['Text', 'Soit '],
      ['Math', 'x^2'],
      ['Text', ', à 5 $ ou 6 $ près ; '],
      ['Code', '$y$'],
      ['Text', ' reste du code et '],
      ['Math', 'a*b*c'],
      ['Text', ' un produit.'],
    ])
    const [, formula] = inlines
    expect(formula?._tag === 'Math' ? formula.nodes : []).toEqual(
      parseMath('x^2', false),
    )
  })

  test('an amount in dollars is not a formula', () => {
    const tagsOf = (text: string) => {
      const [paragraph] = parseArticle(text)
      return Array.map(
        paragraph?._tag === 'Paragraph' ? paragraph.inlines : [],
        inline => inline._tag,
      )
    }
    Array.forEach(
      [
        'It costs $5 and $10.',
        'a $5-$10 range',
        'between $5 and US$10 today',
        'a ratio ($5/$10)',
        'le prix : 5$, puis 6$.',
        'Soit $$x$$ ici',
      ],
      text => {
        expect(tagsOf(text), text).toEqual(['Text'])
      },
    )
    // A formula may touch punctuation, a hyphen or an apostrophe.
    expect(tagsOf("Le $n$-ième terme ($u_n$), l'$x$ et «$z$».")).toEqual([
      'Text',
      'Math',
      'Text',
      'Math',
      'Text',
      'Math',
      'Text',
      'Math',
      'Text',
    ])
  })

  test('a formula on its own lines stands between two $$', () => {
    const blocks = parseArticle(
      [
        'Avant.',
        '$$',
        '\\zeta(s) = \\sum_{n=1}^{\\infty}',
        '\\frac{1}{n^s}',
        '$$',
        'Après, puis sur une ligne :',
        '',
        '$$ n! = n \\times (n-1)! $$',
        '## Titre avec $\\zeta$',
      ].join('\n'),
    )
    expect(Array.map(blocks, block => block._tag)).toEqual([
      'Paragraph',
      'Math',
      'Paragraph',
      'Math',
      'Heading',
    ])
    const source = '\\zeta(s) = \\sum_{n=1}^{\\infty} \\frac{1}{n^s}'
    // A displayed formula: its sum carries its limits above and below.
    expect(blocks[1]).toEqual({
      _tag: 'Math',
      source,
      nodes: parseMath(source, true),
    })
    expect(blocks[3]).toMatchObject({
      _tag: 'Math',
      source: 'n! = n \\times (n-1)!',
    })
    expect(blocks[4]).toMatchObject({
      _tag: 'Heading',
      inlines: [
        { _tag: 'Text', text: 'Titre avec ' },
        { _tag: 'Math', text: '\\zeta' },
      ],
    })
  })

  test('a formula left open runs to the end of the text', () => {
    expect(parseArticle('$$\nx = 1')).toMatchObject([
      { _tag: 'Math', source: 'x = 1' },
    ])
  })

  test('the parser reads a plot into its curves, with caption and description', () => {
    const [block] = parseArticle(
      [
        '```plot title="Une droite" alt="La droite y = x, de 0 à 1."',
        'x: 0 1 | x',
        'y: 0 1',
        'curve: x',
        'dots: (1, 1)',
        '```',
      ].join('\n'),
    )
    expect(block).toMatchObject({
      _tag: 'Plot',
      title: Option.some('Une droite'),
      alt: Option.some('La droite y = x, de 0 à 1.'),
      plot: {
        errors: [],
        xName: 'x',
        dots: [{ left: 100, top: 0, isOpen: false }],
      },
    })
    expect(block?._tag === 'Plot' ? block.plot.curves : []).toHaveLength(1)
  })

  test('the Markdown version keeps LaTeX and describes a plot instead of drawing it', () => {
    const markdown = articleMarkdown(riemannArticle, 'fr')
    expect(markdown).not.toContain('```plot')
    expect(markdown).not.toContain('curve:')
    expect(markdown).toContain("*Figure : La fonction Gamma sur l'axe réel.* ")
    // Formulas stay as they are written, in a line and on their own lines.
    expect(markdown).toContain('$3! = 6$')
    expect(markdown).toContain(
      '$$\n\\forall n \\in \\mathbb{N}, \\quad \\Gamma(n+1) = n!\n$$',
    )
    expect(markdown).toContain(
      '$$\n\\zeta(s) = \\sum_{n=1}^{\\infty} \\frac{1}{n^s}\n$$',
    )
    expect(articleMarkdown(riemannArticle, 'en')).toContain(
      '*Figure: The Gamma function on the real axis.* ',
    )
  })

  // A formula that the reader of LaTeX does not understand is drawn as an
  // error: none may reach a published article.
  test('every formula of every article is understood', () => {
    const inlineErrors = (inlines: ReadonlyArray<Inline>) =>
      Array.flatMap(inlines, inline =>
        inline._tag === 'Math'
          ? Array.map(mathErrors(inline.nodes), error => [inline.text, error])
          : [],
      )
    const errors = (block: Block): ReadonlyArray<unknown> =>
      block._tag === 'Math'
        ? Array.map(mathErrors(block.nodes), error => [block.source, error])
        : block._tag === 'List'
          ? Array.flatMap(block.items, inlineErrors)
          : block._tag === 'Table'
            ? Array.flatMap([block.header, ...block.rows].flat(), inlineErrors)
            : block._tag === 'Heading' ||
                block._tag === 'Paragraph' ||
                block._tag === 'Quote'
              ? inlineErrors(block.inlines)
              : []
    Array.forEach(ARTICLES, article =>
      Array.forEach(['fr', 'en'] as const, language => {
        expect(
          Array.flatMap(parseArticle(article.body[language]), errors),
          `${article.slug} (${language})`,
        ).toEqual([])
      }),
    )
  })

  test('every plot is read without error and has a caption and a description', () => {
    Array.forEach(ARTICLES, article =>
      Array.forEach(['fr', 'en'] as const, language => {
        Array.forEach(parseArticle(article.body[language]), block => {
          if (block._tag === 'Plot') {
            const name = `${article.slug} (${language}): ${Option.getOrElse(block.title, () => 'untitled')}`
            expect(block.plot.errors, name).toEqual([])
            expect(Option.isSome(block.title), name).toBe(true)
            expect(
              Option.getOrElse(block.alt, () => '').length,
              name,
            ).toBeGreaterThan(80)
            expect(
              block.plot.curves.length + block.plot.dots.length,
              name,
            ).toBeGreaterThan(0)
            // A curve that is never inside its plot draws nothing.
            Array.forEach(block.plot.curves, curve => {
              expect(curve.path, name).not.toBe('')
            })
          }
        })
      }),
    )
  })

  test('every network is read without error and has a caption and a description', () => {
    Array.forEach(ARTICLES, article =>
      Array.forEach(['fr', 'en'] as const, language => {
        Array.forEach(parseArticle(article.body[language]), block => {
          if (block._tag === 'Network') {
            const name = `${article.slug} (${language})`
            expect(block.network.errors, name).toEqual([])
            expect(Option.isSome(block.title), name).toBe(true)
            expect(
              Option.getOrElse(block.alt, () => '').length,
              name,
            ).toBeGreaterThan(80)
          }
        })
      }),
    )
  })

  // The title of the article says nine parameters: the graph shows them.
  test('the network of the article on XOR has nine parameters', () => {
    Array.forEach(['fr', 'en'] as const, language => {
      Array.forEach(parseArticle(xorArticle.body[language]), block => {
        if (block._tag === 'Network') {
          const { weights, biases } = block.network
          expect(weights.length + biases.length, language).toBe(9)
        }
      })
      const markdown = articleMarkdown(xorArticle, language)
      expect(markdown, language).not.toContain('```network')
      expect(markdown, language).not.toContain('edge:')
    })
  })

  // The space that ties a French sign to its word is a no-break space, or the
  // sign can start or end a line on its own.
  test('a French sign is never cut from its word at the end of a line', () => {
    Array.forEach(ARTICLES, article => {
      parseArticle(article.body.fr).forEach(block => {
        const texts =
          block._tag === 'Paragraph' ||
          block._tag === 'Quote' ||
          block._tag === 'Heading'
            ? [block.inlines]
            : block._tag === 'List'
              ? block.items
              : block._tag === 'Table'
                ? [block.header, ...block.rows].flat()
                : []
        const shown = texts.map(inlines =>
          inlines
            // Code and formulas keep the spaces they were written with.
            .map(inline =>
              inline._tag === 'Code' || inline._tag === 'Math'
                ? '…'
                : inline.text,
            )
            .join(''),
        )
        const caption = 'title' in block ? Option.toArray(block.title) : []
        ;[...shown, ...caption].forEach(text => {
          expect(
            text.match(/.{0,20} [:;?!»%]|« .{0,20}/g) ?? [],
            `${article.slug}: write a no-break space`,
          ).toEqual([])
        })
      })
    })
  })

  // A formula in a sentence cannot be cut at the end of a line: a long one
  // is wider than a phone, and the whole page then scrolls sideways.
  test('a formula inside a sentence is short enough for a phone', () => {
    Array.forEach(ARTICLES, article => {
      Array.forEach(['fr', 'en'] as const, language => {
        parseArticle(article.body[language]).forEach(block => {
          const inlines =
            block._tag === 'Paragraph' || block._tag === 'Quote'
              ? block.inlines
              : block._tag === 'List'
                ? block.items.flat()
                : block._tag === 'Table'
                  ? [block.header, ...block.rows].flat(2)
                  : []
          inlines.forEach(inline => {
            if (inline._tag === 'Math') {
              expect(
                inline.text.length,
                `${article.slug} (${language}): move "${inline.text}" to a display block`,
              ).toBeLessThanOrEqual(80)
            }
          })
        })
      })
    })
  })

  // A fraction is drawn on two lines, numerator over denominator: `\frac`,
  // never a slash. Only an exponent or an index, too small for that, may
  // keep one.
  test('a fraction is written with \\frac, not with a slash', () => {
    const withoutScripts = (source: string) =>
      source.replace(/[\^_]\{[^{}]*\}/g, '')
    const sources = (block: Block): ReadonlyArray<string> => {
      const ofInlines = (inlines: ReadonlyArray<Inline>) =>
        Array.flatMap(inlines, inline =>
          inline._tag === 'Math' ? [inline.text] : [],
        )
      return block._tag === 'Math'
        ? [block.source]
        : block._tag === 'List'
          ? Array.flatMap(block.items, ofInlines)
          : block._tag === 'Table'
            ? Array.flatMap([block.header, ...block.rows].flat(), ofInlines)
            : block._tag === 'Heading' ||
                block._tag === 'Paragraph' ||
                block._tag === 'Quote'
              ? ofInlines(block.inlines)
              : []
    }
    Array.forEach(ARTICLES, article => {
      Array.forEach(['fr', 'en'] as const, language => {
        const slashed = Array.filter(
          Array.flatMap(parseArticle(article.body[language]), sources),
          source => withoutScripts(source).includes('/'),
        )
        expect(slashed, `${article.slug} (${language})`).toEqual([])
      })
    })
  })

  test('the article on the Riemann hypothesis has its formulas and its plots', () => {
    Array.forEach(['fr', 'en'] as const, language => {
      const blocks = parseArticle(riemannArticle.body[language])
      const count = (tag: Block['_tag']) =>
        Array.filter(blocks, block => block._tag === tag).length
      expect(count('Plot'), language).toBe(6)
      expect(count('Math'), language).toBeGreaterThanOrEqual(15)
      expect(count('Heading'), language).toBeGreaterThanOrEqual(8)
    })
  })

  // Written as in a mathematics course: sets with their double-struck
  // letter, quantifiers, and a sequence defined by a system behind a brace.
  test('the article on the Riemann hypothesis uses the notation of a course', () => {
    Array.forEach(['fr', 'en'] as const, language => {
      const body = riemannArticle.body[language]
      Array.forEach(
        [
          '\\mathbb{N}',
          '\\mathbb{R}',
          '\\mathbb{C}',
          '\\forall',
          '\\exists',
          '\\begin{cases}',
        ],
        notation =>
          expect(body, `${notation} (${language})`).toContain(notation),
      )
      // The factorial is defined by its first term and its recurrence, not
      // by two equalities joined by a word.
      expect(body, language).not.toMatch(/\\quad\\text\{(?:et|and)\}\\quad/)
      // A set follows the words that name it, without parentheses.
      expect(body, language).not.toMatch(/\(\$\\mathbb\{[A-Z]\}\$\)/)
    })
  })

  // The proofs come from public gists: the article links to each of them.
  test('the article on irrational numbers has its formulas, its plots and its gists', () => {
    Array.forEach(['fr', 'en'] as const, language => {
      const body = irrationalArticle.body[language]
      const blocks = parseArticle(body)
      const count = (tag: Block['_tag']) =>
        Array.filter(blocks, block => block._tag === tag).length
      expect(count('Plot'), language).toBe(3)
      expect(count('Math'), language).toBeGreaterThanOrEqual(15)
      expect(count('Heading'), language).toBeGreaterThanOrEqual(8)
      Array.forEach(
        [
          '419349b235fda7dc6f40f18752ff8ec4',
          '2b083eb4930f58ff37d33fc740eb54b6',
          'a2dbca01978564ec5fc1605f2ab36185',
        ],
        gist =>
          expect(body, `${gist} (${language})`).toContain(
            `](https://gist.github.com/hafeedtech/${gist})`,
          ),
      )
      Array.forEach(
        [
          '\\mathbb{R} \\setminus \\mathbb{Q}',
          '\\mathbb{P}',
          '\\forall',
          '\\exists',
          '\\begin{cases}',
          '\\cfrac{1}{',
        ],
        notation =>
          expect(body, `${notation} (${language})`).toContain(notation),
      )
      expect(body, language).not.toMatch(/\(\$\\mathbb\{[A-Z]\}\$\)/)
    })
  })

  test('the article on XOR has its formulas, its plots and its links', () => {
    Array.forEach(['fr', 'en'] as const, language => {
      const body = xorArticle.body[language]
      const blocks = parseArticle(body)
      const count = (tag: Block['_tag']) =>
        Array.filter(blocks, block => block._tag === tag).length
      expect(count('Plot'), language).toBe(5)
      expect(count('Network'), language).toBe(1)
      expect(count('Diagram'), language).toBe(0)
      expect(count('Table'), language).toBe(2)
      expect(count('Math'), language).toBeGreaterThanOrEqual(15)
      Array.forEach(
        [
          'https://github.com/hafeedtech/hafeed.tech/tree/main/packages/xor',
          'https://huggingface.co/hafeedtech/xor-mlx',
          'https://huggingface.co/hafeedtech/xor-pytorch',
        ],
        url => expect(body, `${url} (${language})`).toContain(`](${url})`),
      )
      Array.forEach(
        ['\\oplus', '\\partial', '\\nabla', '\\begin{cases}', '\\forall'],
        notation =>
          expect(body, `${notation} (${language})`).toContain(notation),
      )
    })
  })

  test('the article on PCA has its formulas, its plots and its links', () => {
    Array.forEach(['fr', 'en'] as const, language => {
      const body = pcaArticle.body[language]
      const blocks = parseArticle(body)
      const count = (tag: Block['_tag']) =>
        Array.filter(blocks, block => block._tag === tag).length
      expect(count('Plot'), language).toBe(9)
      expect(count('Table'), language).toBe(3)
      expect(count('Math'), language).toBeGreaterThanOrEqual(15)
      Array.forEach(
        [
          'https://github.com/hafeedtech/hafeed.tech/tree/main/packages/pca',
          'https://huggingface.co/hafeedtech/pca-digits',
          'https://huggingface.co/spaces/hafeedtech/pca',
        ],
        url => expect(body, `${url} (${language})`).toContain(`](${url})`),
      )
      Array.forEach(
        [
          // The normal law, and a matrix of three subjects.
          '\\exp',
          '\\begin{pmatrix} 10 & 4 & 2 \\\\ 4 & 4 & 1 \\\\ 2 & 1 & 8 \\end{pmatrix}',
          '\\begin{pmatrix}',
          '\\lambda',
          '\\top',
          '\\lVert',
          '\\forall',
        ],
        notation =>
          expect(body, `${notation} (${language})`).toContain(notation),
      )
    })
  })

  // A probability is an area under the curve, and a standard deviation a
  // distance: neither is a band as high as the plot.
  test('the Gaussian of the article on PCA shows an area and distances', () => {
    Array.forEach(['fr', 'en'] as const, language => {
      const gaussian = parseArticle(pcaArticle.body[language]).find(
        block => block._tag === 'Plot',
      )
      expect(gaussian?._tag, language).toBe('Plot')
      if (gaussian?._tag === 'Plot') {
        const { areas, spans, bands } = gaussian.plot
        expect(bands, language).toHaveLength(0)
        expect(areas, language).toHaveLength(1)
        // One standard deviation on each side of the mean.
        expect(spans, language).toHaveLength(2)
      }
    })
  })

  // What the method is for, in the words people look for.
  test('the article on PCA says what it reduces', () => {
    Array.forEach(
      [
        {
          language: 'fr',
          words: [
            '**réduction de dimension**',
            'La **dimension** ',
            '**composante principale**',
            'de la dimension 3 à la dimension 2',
          ],
          summary: 'réduction de dimension',
        },
        {
          language: 'en',
          words: [
            '**dimensionality reduction**',
            'The **dimension** ',
            '**principal component**',
            'from dimension 3 to dimension 2',
          ],
          summary: 'Dimensionality reduction',
        },
      ] as const,
      ({ language, words, summary }) => {
        Array.forEach(words, word =>
          expect(pcaArticle.body[language], word).toContain(word),
        )
        expect(pcaArticle.summary[language]).toContain(summary)
      },
    )
  })

  // The parser reads no code inside bold, italics or a link: the backquotes
  // would show on the page.
  test('no article shows a backquote', () => {
    Array.forEach(ARTICLES, article =>
      Array.forEach(['fr', 'en'] as const, language => {
        const inlines = Array.flatMap(
          parseArticle(article.body[language]),
          block =>
            block._tag === 'Paragraph' ||
            block._tag === 'Quote' ||
            block._tag === 'Heading'
              ? block.inlines
              : block._tag === 'List'
                ? block.items.flat()
                : block._tag === 'Table'
                  ? [block.header, ...block.rows].flat(2)
                  : [],
        )
        expect(
          inlines.map(inline => inline.text).filter(text => text.includes('`')),
          `${article.slug} (${language})`,
        ).toEqual([])
      }),
    )
  })

  // The article is there for its vocabulary: a word that disappears is a word
  // the reader came for.
  test('the article on quantization explains its vocabulary', () => {
    Array.forEach(['fr', 'en'] as const, language => {
      const body = quantizationArticle.body[language]
      Array.forEach(
        [
          'FP32',
          'FP16',
          'BF16',
          'INT8',
          'INT4',
          'FP8',
          'NF4',
          'MXFP4',
          'PTQ',
          'QAT',
          'GPTQ',
          'AWQ',
          'GGUF',
          'GGML',
          'safetensors',
          'Q4_0',
          'Q4_K_M',
          'Q8_0',
          'IQ',
          'imatrix',
          'QLoRA',
        ],
        word => expect(body, `${word} (${language})`).toContain(word),
      )
    })
  })

  // Its numbers are computed again from what the article says of them.
  test('the numbers of the article on quantization are right', () => {
    const cellText = (inlines: ReadonlyArray<Inline>) =>
      Array.map(inlines, inline => inline.text).join('')
    const toNumber = (text: string) =>
      Number(
        text
          .replace(',', '.')
          .replace('\u2212', '-')
          .replace(/[^\d.-]/g, ''),
      )
    // Llama 3.1 8B, from the sizes of its layers (config.json).
    const [hidden, layers, vocabulary, keyValue, feedForward] = [
      4096, 32, 128256, 1024, 14336,
    ]
    const weights =
      2 * vocabulary * hidden +
      layers *
        (2 * hidden * hidden +
          2 * hidden * keyValue +
          3 * hidden * feedForward +
          2 * hidden) +
      hidden

    Array.forEach(['fr', 'en'] as const, language => {
      const tables = Array.flatMap(
        parseArticle(quantizationArticle.body[language]),
        block =>
          block._tag === 'Table'
            ? [
                {
                  header: Array.map(block.header, cellText),
                  rows: Array.map(block.rows, Array.map(cellText)),
                },
              ]
            : [],
      )

      // Rows of: name, bits per weight, size in GB.
      const sizes = tables.filter(({ header }) =>
        /^(Taille|Size)/.test(header[2] ?? ''),
      )
      expect(sizes, language).toHaveLength(2)
      sizes
        .flatMap(({ rows }) => rows)
        .forEach(([name, bits, size]) => {
          expect(
            Math.abs((weights * toNumber(bits!)) / 8e9 - toNumber(size!)),
            `${name} (${language})`,
          ).toBeLessThan(0.06)
        })

      // Rows of: weight, weight over the scale, integer, weight read back,
      // error.
      const example = tables.find(({ header }) =>
        /^(Entier|Integer)/.test(header[2] ?? ''),
      )!
      expect(example.rows, language).toHaveLength(8)
      const largest = Math.max(
        ...example.rows.map(([weight]) => Math.abs(toNumber(weight!))),
      )
      const scale = largest / 7
      example.rows.forEach(cells => {
        const [weight, ratio, integer, back, error] = cells.map(toNumber)
        expect(ratio, cells[0]).toBeCloseTo(weight! / scale, 6)
        expect(integer, cells[0]).toBeCloseTo(Math.round(weight! / scale), 6)
        expect(back, cells[0]).toBeCloseTo(integer! * scale, 6)
        expect(error, cells[0]).toBeCloseTo(Math.abs(back! - weight!), 6)
      })
    })
  })

  // A value is a sign, a mantissa and a power of two, multiplied: the gap
  // between two neighbours is the last bit of the mantissa, times that power.
  test('the article on quantization shows where floating-point numbers have gaps', () => {
    // A comma is decimal in French, and separates thousands in English.
    const toNumber = (text: string, language: 'fr' | 'en') =>
      Number(
        text.replace(',', language === 'fr' ? '.' : '').replace(/[^\d.]/g, ''),
      )
    const cellText = (inlines: ReadonlyArray<Inline>) =>
      Array.map(inlines, inline => inline.text).join('')

    Array.forEach(['fr', 'en'] as const, language => {
      const body = quantizationArticle.body[language]
      expect(body, language).toMatch(
        /\(-1\)\^\{\\text\{signe?\}\} \\times \\text\{(mantisse|mantissa)\} \\times 2\^\{\\text\{(exposant|exponent)\}\}/,
      )

      const blocks = parseArticle(body)
      // Rows of: power of two, next power of two, gap in FP16, gap in BF16.
      const gaps = blocks.flatMap(block =>
        block._tag === 'Table' && /^(De|From)$/.test(cellText(block.header[0]!))
          ? block.rows.map(row =>
              row.map(cell => toNumber(cellText(cell), language)),
            )
          : [],
      )
      expect(gaps, language).toHaveLength(3)
      gaps.forEach(([from, to, fp16, bf16]) => {
        expect(to, `${from} (${language})`).toBe(from! * 2)
        // Written with one significant digit when it is not whole.
        expect(fp16).toBe(
          Number((from! / 2 ** 10).toPrecision(fp16! < 1 ? 1 : 6)),
        )
        expect(bf16).toBe(
          Number((from! / 2 ** 7).toPrecision(bf16! < 1 ? 1 : 6)),
        )
      })

      // The tiny format of the figure: two bits of mantissa.
      const dots = body.match(/^dots: \(1, 0\).*$/m)?.[0] ?? ''
      const drawn = [...dots.matchAll(/\(([\d.]+), 0\)/g)].map(([, x]) =>
        Number(x),
      )
      const values = [1, 2, 4].flatMap(power =>
        [1, 1.25, 1.5, 1.75].map(mantissa => mantissa * power),
      )
      expect(drawn, language).toEqual([...values, 8])
    })
  })

  // The code that is published is the code that was run and tested.
  test.for([
    { name: 'XOR', article: xorArticle, atLeast: 8 },
    { name: 'PCA', article: pcaArticle, atLeast: 5 },
  ])(
    'the code of the article on $name is copied from its package',
    ({ article, atLeast }) => {
      Array.forEach(['fr', 'en'] as const, language => {
        const quoted = Array.flatMap(
          parseArticle(article.body[language]),
          block =>
            block._tag === 'CodeBlock' && block.language === 'python'
              ? [block]
              : [],
        )
        expect(quoted.length, language).toBeGreaterThanOrEqual(atLeast)
        Array.forEach(quoted, ({ title, code }) => {
          const path = Option.getOrElse(title, () => 'untitled')
          expect(PYTHON_SOURCES.get(path), `${path} (${language})`).toContain(
            code,
          )
        })
      })
    },
  )

  test('the Markdown version describes a diagram instead of drawing it', () => {
    const article = ARTICLES.find(
      candidate =>
        candidate.slug === 'domain-driven-design-from-sticky-notes-to-code',
    )!
    const markdown = articleMarkdown(article, 'fr')
    expect(markdown).not.toContain('```diagram')
    expect(markdown).toContain(
      '*Schéma : Les événements, rangés sur la ligne de temps.* Cinq post-it orange',
    )
    // A colour name is plain bold text there.
    expect(markdown).toContain("- **orange**, l'événement")
    expect(markdown).not.toContain('{event:')
    // Code blocks are served as they are written.
    expect(markdown).toContain(
      '```typescript title="src/NotOpen.rejection.ts"\nexport class NotOpen',
    )
    expect(articleMarkdown(article, 'en')).toContain(
      '*Diagram: The events, ordered along the timeline.* Five orange',
    )
  })

  test('the parser keeps fenced code as written, with its language and file name', () => {
    const blocks = parseArticle(
      [
        'Before, with `inline *code*` and *emphasis*.',
        '```typescript title="src/Account.ts"',
        'const account = {',
        '  balance: 0, // **not bold**',
        '',
        '  ## not a heading',
        '}',
        '```',
        'After.',
        '',
        '```',
        'left open',
      ].join('\n'),
    )
    expect(blocks).toEqual([
      {
        _tag: 'Paragraph',
        inlines: [
          { _tag: 'Text', text: 'Before, with ' },
          // What sits between backticks is not parsed any further.
          { _tag: 'Code', text: 'inline *code*' },
          { _tag: 'Text', text: ' and ' },
          { _tag: 'Emphasis', text: 'emphasis' },
          { _tag: 'Text', text: '.' },
        ],
      },
      {
        _tag: 'CodeBlock',
        language: 'typescript',
        title: Option.some('src/Account.ts'),
        // Indentation, blank lines and Markdown-looking lines are kept.
        code: [
          'const account = {',
          '  balance: 0, // **not bold**',
          '',
          '  ## not a heading',
          '}',
        ].join('\n'),
      },
      { _tag: 'Paragraph', inlines: [{ _tag: 'Text', text: 'After.' }] },
      // A fence left open runs to the end, with no language and no title.
      {
        _tag: 'CodeBlock',
        language: '',
        title: Option.none(),
        code: 'left open',
      },
    ])
  })

  test('a table is a header, a rule and rows of the same width', () => {
    const cell = (text: string) => [{ _tag: 'Text', text }]
    expect(
      parseArticle('| $x$ | XOR |\n| --- | --- |\n| 0 | **1** |\n| 1 | 0 |'),
    ).toMatchObject([
      {
        _tag: 'Table',
        header: [[{ _tag: 'Math', text: 'x' }], cell('XOR')],
        rows: [
          [cell('0'), [{ _tag: 'Strong', text: '1' }]],
          [cell('1'), cell('0')],
        ],
      },
    ])
    // Without its rule, or with a cell missing, it is not a table: it shows.
    expect(parseArticle('| a | b |\n| 1 | 2 |')).toMatchObject([
      { _tag: 'Paragraph' },
    ])
    expect(parseArticle('| a | b |\n| --- | --- |\n| 1 |')).toMatchObject([
      { _tag: 'Paragraph' },
    ])
  })

  // The page is rendered in French, then follows the visitor's language as
  // it hydrates: with the same shape in both languages, only the text
  // changes and the rendered elements are kept. Code is not translated, so a
  // block's place also names it for the Copy button (`codeBlockId`).
  test('the French and English bodies of an article have the same shape', () => {
    const inlineShape = (inlines: ReadonlyArray<Inline>): unknown =>
      Array.map(inlines, inline =>
        inline._tag === 'Math'
          ? [inline._tag, mathShape(inline.nodes)]
          : inline._tag,
      )
    const shape = (block: Block): unknown =>
      block._tag === 'CodeBlock'
        ? block
        : block._tag === 'Table'
          ? [
              block._tag,
              Array.map([block.header, ...block.rows], cells =>
                Array.map(cells, inlineShape),
              ),
            ]
          : block._tag === 'Math'
            ? // The same formula; only the words of a `\text{…}` change.
              [block._tag, mathShape(block.nodes)]
            : block._tag === 'Plot'
              ? // The same curves at the same places; only the words change.
                [
                  block._tag,
                  Option.isSome(block.title),
                  Option.isSome(block.alt),
                  plotShape(block.plot),
                ]
              : block._tag === 'Network'
                ? // The same graph; only the names of the layers change.
                  [
                    block._tag,
                    Option.isSome(block.title),
                    Option.isSome(block.alt),
                    networkShape(block.network),
                  ]
                : block._tag === 'Diagram'
                  ? // The same grid of the same notes; only their words change.
                    [
                      block._tag,
                      Option.isSome(block.title),
                      Option.isSome(block.alt),
                      Array.map(block.rows, row => [
                        row.lane !== '',
                        Array.map(row.cells, cell =>
                          cell._tag === 'Note'
                            ? cell.kind
                            : cell._tag === 'Connector'
                              ? cell.text
                              : cell._tag,
                        ),
                      ]),
                    ]
                  : block._tag === 'List'
                    ? [
                        block._tag,
                        block.ordered,
                        Array.map(block.items, inlineShape),
                      ]
                    : block._tag === 'Heading'
                      ? [block._tag, block.level, inlineShape(block.inlines)]
                      : [block._tag, inlineShape(block.inlines)]
    Array.forEach(ARTICLES, article => {
      expect(
        Array.map(parseArticle(article.body.en), shape),
        article.slug,
      ).toEqual(Array.map(parseArticle(article.body.fr), shape))
    })
  })

  test('every article body parses into headings and paragraphs, in both languages', () => {
    Array.forEach(ARTICLES, article =>
      Array.forEach(['fr', 'en'] as const, language => {
        const blocks = parseArticle(article.body[language])
        expect(blocks.some(block => block._tag === 'Heading')).toBe(true)
        expect(blocks.length).toBeGreaterThan(10)
      }),
    )
  })

  test('dates and reading time are formatted per language', () => {
    expect(formatDate('2026-11-16', 'fr')).toBe('16 novembre 2026')
    expect(formatDate('2026-03-01', 'en')).toBe('1 March 2026')
    Array.forEach(ARTICLES, article => {
      expect(articleMeta(article, 'fr')).toMatch(/min de lecture$/)
    })
  })

  test('an article page has its own description and a BlogPosting', () => {
    Array.forEach(ARTICLES, (article, index) => {
      const position = { column: ARTICLES_COLUMN, row: index + 1 }
      expect(pageDescription(position, 'fr')).toBe(
        localize('fr', article.summary),
      )
      const json = JSON.stringify(structuredData(position, 'Titre'))
      expect(json).toContain('"@type":"BlogPosting"')
      expect(json).toContain(`"datePublished":"${article.datePublished}"`)
    })
  })

  it.effect(
    'arrow keys scroll a long panel before moving to the next one',
    () =>
      Effect.gen(function* () {
        const s = yield* storyOf(at(ARTICLES_COLUMN, 1))
        s.send(Message.PressedScrollKey({ key: 'ArrowDown' }))
          .expectExact(ScrollActivePanel.make({ key: 'ArrowDown' }))
          .resolve(ScrollActivePanel, Component.noop)
          .pipe(expectPosition(ARTICLES_COLUMN, 1))
      }),
  )
})

describe('code blocks', () => {
  const id = 'an-article:3'
  const code = 'const answer = 42'

  it.effect('the Copy button copies its block and says so for a moment', () =>
    Effect.gen(function* () {
      const s = yield* storyOf(at(ARTICLES_COLUMN, 1))
      s.send(Message.ClickedCopyCode({ id, code }))
        .expectExact(CopyCode.make({ id, code }))
        .resolve(CopyCode, Message.SucceededCopyCode({ id }))
        .expectExact(WaitForCopyFeedback.make({ id }))
      expect(s.model.maybeCopyFeedback).toEqual(
        Option.some({ id, outcome: 'Copied' }),
      )
      s.resolve(
        WaitForCopyFeedback,
        Message.CompletedWaitForCopyFeedback({ id }),
      )
      expect(s.model.maybeCopyFeedback).toEqual(Option.none())
    }),
  )

  it.effect('a refused copy says so', () =>
    Effect.gen(function* () {
      const s = yield* storyOf(at(ARTICLES_COLUMN, 1))
      s.send(Message.ClickedCopyCode({ id, code }))
        .resolve(CopyCode, Message.FailedCopyCode({ id }))
        .expectExact(WaitForCopyFeedback.make({ id }))
      expect(s.model.maybeCopyFeedback).toEqual(
        Option.some({ id, outcome: 'Failed' }),
      )
      s.resolve(
        WaitForCopyFeedback,
        Message.CompletedWaitForCopyFeedback({ id }),
      )
      expect(s.model.maybeCopyFeedback).toEqual(Option.none())
    }),
  )

  it.effect('the wait of an earlier copy leaves a later one on screen', () =>
    Effect.gen(function* () {
      const later = 'an-article:7'
      const s = yield* storyOf({
        ...at(ARTICLES_COLUMN, 1),
        maybeCopyFeedback: Option.some({ id: later, outcome: 'Copied' }),
      })
      s.send(Message.CompletedWaitForCopyFeedback({ id })).expectNone()
      expect(s.model.maybeCopyFeedback).toEqual(
        Option.some({ id: later, outcome: 'Copied' }),
      )
    }),
  )

  it.effect(
    'a horizontal swipe inside a wide code block does not change section',
    () =>
      Effect.gen(function* () {
        const s = yield* storyOf(at(ARTICLES_COLUMN, 1))
        s.send(
          Message.StartedTouch({
            x: 300,
            y: 400,
            canScrollUp: true,
            canScrollDown: true,
            isInHorizontalScroller: true,
          }),
        )
          .send(Message.EndedTouch({ x: 80, y: 405 }))
          .expectNone()
          .pipe(expectPosition(ARTICLES_COLUMN, 1))
      }),
  )
})

// The body of an article is in the page while it is open, then for the rest
// of the visit: whatever moves away from it, it must not go blank as it
// slides out, and coming back finds it where it was left.
describe('the articles visited', () => {
  const opened = at(ARTICLES_COLUMN, 2)
  const slug = ARTICLES[1]!.slug
  const legacyHash = (hash: string) =>
    Message.LoadedBrowserState({
      hash,
      language: 'fr',
      themePreference: 'System',
      isAudienceMeasurementRefused: false,
    })

  it.effect.each([
    ['a key', opened, Message.PressedKey({ key: 'ArrowRight' })],
    ['an arrow', opened, Message.ClickedArrow({ direction: 'Down' })],
    ['the wheel', opened, Message.Wheeled({ deltaX: 0, deltaY: 80 })],
    ['a link', opened, Message.ClickedLink({ route: urlToRoute('/writing') })],
    ['the brand', opened, Message.ClickedBrand()],
    [
      'back and forward',
      opened,
      Message.ChangedRoute({ route: urlToRoute('/contact') }),
    ],
    [
      'an unknown address',
      opened,
      Message.ChangedRoute({ route: urlToRoute('/nope') }),
    ],
    ['a legacy hash', opened, legacyHash('#/5/0')],
    [
      'the terminal',
      {
        ...opened,
        maybeTerminal: Option.some({ ...openSession('fr'), input: 'open /' }),
      },
      Message.PressedTerminalKey({ key: 'Enter', ctrlKey: false }),
    ],
  ] as const)('%s leaves an article in the page', ([, model, message]) =>
    Effect.sync(() => {
      // `start`: what the move runs besides is checked elsewhere.
      const s = Story.start(App, { route: AppRoute.Home() })
        .given(model)
        .send(message)
      expect(s.model.position).not.toEqual(model.position)
      expect(s.model.visitedArticles).toEqual([slug])
    }),
  )

  it.effect('an article visited twice is kept once', () =>
    Effect.gen(function* () {
      const s = yield* storyOf({ ...opened, visitedArticles: [slug] })
      s.send(Message.PressedKey({ key: 'ArrowRight' })).pipe(moved)
      expect(s.model.visitedArticles).toEqual([slug])
    }),
  )

  it.effect('a panel that is not an article leaves nothing', () =>
    Effect.gen(function* () {
      const s = yield* storyOf(at(ARTICLES_COLUMN, 0))
      s.send(Message.PressedKey({ key: 'ArrowRight' })).pipe(moved)
      expect(s.model.visitedArticles).toEqual([])
    }),
  )
})

describe('reading progress', () => {
  it.effect('scrolling an article updates the reading progress', () =>
    Effect.gen(function* () {
      const s = yield* storyOf(at(ARTICLES_COLUMN, 1))
      s.send(Message.ScrolledArticle({ progress: 40 })).expectNone()
      expect(s.model.readingProgress).toBe(40)
    }),
  )

  it.effect('opening an article measures where the reader stands', () =>
    Effect.gen(function* () {
      const s = yield* storyOf(at(ARTICLES_COLUMN, 0))
      s.send(
        Message.ClickedLink({
          route: urlToRoute('/writing/generative-ai-without-the-hype'),
        }),
      )
        .expectExact(
          replaceUrl('/writing/generative-ai-without-the-hype'),
          FocusActivePanel.make(),
          MeasureReadingProgress.make({
            slug: 'generative-ai-without-the-hype',
          }),
        )
        .resolve(Router.Replace, 'navigated')
        .resolve(FocusActivePanel, Component.noop)
        .resolve(
          MeasureReadingProgress,
          Message.CompletedMeasureReadingProgress({ progress: 25 }),
        )
      expect(s.model.readingProgress).toBe(25)
    }),
  )

  // The command starts before the body of the article is in the page: without
  // it the panel fits the screen, and the article would show as finished.
  it.effect('an article is measured once its body is there', () =>
    Effect.gen(function* () {
      const panel = document.createElement('div')
      panel.setAttribute('data-reading', 'an-article')
      let scrollHeight = 600
      Object.defineProperties(panel, {
        clientHeight: { value: 600 },
        scrollHeight: { get: () => scrollHeight },
      })
      document.body.append(panel)
      requestAnimationFrame(() => {
        scrollHeight = 6000
      })
      const message = yield* MeasureReadingProgress.make({ slug: 'an-article' })
        .effect
      panel.remove()
      expect(message).toEqual(
        Message.CompletedMeasureReadingProgress({ progress: 0 }),
      )
    }),
  )

  it.effect('leaving the articles resets the reading progress', () =>
    Effect.gen(function* () {
      const s = yield* storyOf({
        ...at(ARTICLES_COLUMN, 1),
        readingProgress: 70,
      })
      s.send(Message.PressedKey({ key: 'ArrowRight' }))
        .expectExact(replaceUrl('/contact'), FocusActivePanel.make())
        .pipe(moved)
      expect(s.model.readingProgress).toBe(0)
    }),
  )

  test('the time left follows the reading progress', () => {
    const article = ARTICLES[0]!
    const minutes = articleReadingMinutes(article, 'fr')
    expect(remainingLabel(article, 0, 'fr')).toBe(
      `${minutes} ${minutes === 1 ? 'min restante' : 'min restantes'}`,
    )
    expect(remainingLabel(article, 99, 'fr')).toBe('1 min restante')
    expect(remainingLabel(article, 100, 'fr')).toBe('Lecture terminée')
    expect(remainingLabel(article, 100, 'en')).toBe('Finished')
  })
})

describe('main journey', () => {
  test('each page of the expertise section has its own document title', () => {
    expect(documentTitle(at(1, 0))).toBe('Expertise — hafeed.tech')
    expect(documentTitle(at(1, 1))).toBe('Direction technique — hafeed.tech')
    expect(documentTitle(atPosition(TECHNOLOGIES_POSITION))).toBe(
      'Technologies — hafeed.tech',
    )
    expect(documentTitle(atPosition(CLIENTS_POSITION))).toBe(
      'Références — hafeed.tech',
    )
    expect(
      documentTitle({ ...atPosition(CLIENTS_POSITION), language: 'en' }),
    ).toBe('Clients — hafeed.tech')
  })

  it.effect(
    'the wheel goes from the writing panel straight to the contact',
    () =>
      Effect.gen(function* () {
        const s = yield* storyOf(at(ARTICLES_COLUMN, 0))
        s.send(Message.Wheeled({ deltaX: 0, deltaY: 80 }))
          .expectExact(
            replaceUrl('/contact'),
            WaitForWheelCooldown.make(),
            FocusActivePanel.make(),
          )
          .resolve(Router.Replace, 'navigated')
          .resolve(FocusActivePanel, Component.noop)
          .resolve(
            WaitForWheelCooldown,
            Message.CompletedWaitForWheelCooldown(),
          )
          .pipe(expectAt(CONTACT_POSITION))
      }),
  )
})

describe('not found', () => {
  const notFound: Model = { ...initialModel, page: 'NotFound' }

  // The page the app opens on, from the route the Router reads in the URL.
  const pageAt = (path: string) =>
    Story.make(App, { route: urlToRoute(path) }).pipe(
      Effect.map(s => s.model.page),
    )

  it.effect('an unknown URL opens the 404 page', () =>
    Effect.gen(function* () {
      expect(yield* pageAt('/nope')).toBe('NotFound')
      expect(yield* pageAt('/writing/unknown')).toBe('NotFound')
      expect(yield* pageAt('/clients')).toBe('Grid')
    }),
  )

  it.effect('going back to an unknown URL shows the 404 page', () =>
    Effect.gen(function* () {
      const s = yield* storyOf(atPosition(CLIENTS_POSITION))
      s.send(Message.ChangedRoute({ route: urlToRoute('/nope') })).expectNone()
      expect(s.model.page).toBe('NotFound')
    }),
  )

  it.effect('a link from the 404 page leads back into the site', () =>
    Effect.gen(function* () {
      const s = yield* storyOf(notFound)
      s.send(Message.ClickedLink({ route: urlToRoute('/contact') })).pipe(moved)
      expect(s.model.page).toBe('Grid')
      expect(s.model.position).toEqual(CONTACT_POSITION)
    }),
  )

  it.effect(
    'the home link works from the 404 page even though home is the background',
    () =>
      Effect.gen(function* () {
        const s = yield* storyOf(notFound)
        s.send(Message.ClickedLink({ route: urlToRoute('/') })).pipe(moved)
        expect(s.model.page).toBe('Grid')
      }),
  )

  it.effect('arrows and the wheel do nothing on the 404 page', () =>
    Effect.gen(function* () {
      const s = yield* storyOf(notFound)
      s.send(Message.PressedKey({ key: 'ArrowRight' }))
        .send(Message.Wheeled({ deltaX: 0, deltaY: 80 }))
        .expectNone()
      expect(s.model.page).toBe('NotFound')
    }),
  )

  test('the 404 document is kept out of search results', () => {
    expect(pageHead(CONTACT_POSITION, 'Contact')).not.toContain('noindex')
  })
})

describe('accessibility controls', () => {
  it.effect('the pause button stops and restarts the logo carousels', () =>
    Effect.gen(function* () {
      const s = yield* storyOf(atPosition(CLIENTS_POSITION))
      s.send(Message.ClickedCarouselPause())
      expect(s.model.isCarouselPaused).toBe(true)
      s.send(Message.ClickedCarouselPause())
      expect(s.model.isCarouselPaused).toBe(false)
    }),
  )

  it.effect('the ‹ › buttons scroll the carousel', () =>
    Effect.gen(function* () {
      const s = yield* storyOf(atPosition(CLIENTS_POSITION))
      s.send(Message.ClickedCarouselStep({ kind: 'Client', direction: 'Next' }))
        .expectExact(ScrollCarousel.make({ kind: 'Client', direction: 'Next' }))
        .resolve(ScrollCarousel, Component.noop)
    }),
  )

  it.effect('the skip link moves focus to the main content', () =>
    Effect.gen(function* () {
      const s = yield* storyOf(initialModel)
      s.send(Message.ClickedSkipToContent())
        .expectExact(FocusMainContent.make())
        .resolve(FocusMainContent, Component.noop)
    }),
  )

  it.effect('Home inside a long panel scrolls to the top of its text', () =>
    Effect.gen(function* () {
      const s = yield* storyOf(at(ARTICLES_COLUMN, 1))
      s.send(Message.PressedScrollKey({ key: 'Home' }))
        .expectExact(ScrollActivePanel.make({ key: 'Home' }))
        .resolve(ScrollActivePanel, Component.noop)
        .pipe(expectPosition(ARTICLES_COLUMN, 1))
    }),
  )
})

describe('official websites', () => {
  test('every technology and client links to an https website', () => {
    Array.forEach([...TECHNOLOGIES, ...CLIENTS], item => {
      expect(item.url).toMatch(/^https:\/\/[a-z0-9.-]+\.[a-z]+$/)
    })
  })

  test('the displayed domain drops the protocol and www', () => {
    expect(displayDomain('https://www.kering.com')).toBe('kering.com')
    expect(displayDomain('https://react.dev/')).toBe('react.dev')
  })
})

describe('terminal easter egg', () => {
  const fresh = () => openSession('fr')
  const run = (session: TerminalSession, input: string) =>
    runCommand(session, input, 'fr')
  const lastText = (session: TerminalSession): string =>
    Array.join(
      Array.map(session.lines, terminalLine => terminalLine.text),
      '\n',
    )

  test('ls lists the Markdown files and folders, -a shows the hidden .md', () => {
    const listed = lastText(run(fresh(), 'ls').session)
    expect(listed).toContain('index.md')
    expect(listed).toContain('writing/')
    expect(listed).toContain('llms.txt')
    expect(listed.split(/\s+/)).not.toContain('.md')
    expect(lastText(run(fresh(), 'ls -a').session)).toContain('.md')
  })

  test('cd and cat read the articles, with clear errors', () => {
    const inWriting = run(fresh(), 'cd writing').session
    expect(inWriting.cwd).toBe('/writing')
    const read = run(inWriting, 'cat generative-ai-without-the-hype.md').session
    expect(lastText(read)).toContain(
      '# L’IA générative en entreprise, sans le battage',
    )
    expect(lastText(run(inWriting, 'cat nope.md').session)).toContain(
      'Aucun fichier ou dossier de ce nom',
    )
    expect(lastText(run(fresh(), 'cat writing').session)).toContain(
      'Est un dossier',
    )
    expect(run(inWriting, 'cd ..').session.cwd).toBe('/')
  })

  test('open navigates to the matching page', () => {
    expect(run(fresh(), 'open clients.md').effect).toEqual({
      _tag: 'Navigate',
      path: '/clients',
    })
    expect(run(fresh(), 'open index.md').effect).toEqual({
      _tag: 'Navigate',
      path: '/',
    })
    expect(run(fresh(), 'open writing').effect).toEqual({
      _tag: 'Navigate',
      path: '/writing',
    })
  })

  test('unknown commands suggest the closest one, and jokes answer', () => {
    expect(lastText(run(fresh(), 'cta index.md').session)).toContain(
      'Vouliez-vous dire `cat` ?',
    )
    expect(lastText(run(fresh(), 'sudo rm -rf /').session)).toContain('sudoers')
    expect(run(fresh(), 'exit').effect).toEqual({ _tag: 'Close' })
  })

  test('Tab completes commands and paths; history comes back with ↑', () => {
    expect(complete({ ...fresh(), input: 'ca' }, 'fr').input).toBe('cat ')
    expect(complete({ ...fresh(), input: 'cat wri' }, 'fr').input).toBe(
      'cat writing',
    )
    expect(complete({ ...fresh(), input: 'cat writing/ge' }, 'fr').input).toBe(
      'cat writing/generative-ai-without-the-hype.md ',
    )
    const afterLs = run(fresh(), 'ls').session
    expect(browseHistory(afterLs, 'Previous').input).toBe('ls')
    expect(resolvePath('/writing', '../clients.md')).toBe('/clients.md')
  })

  test('the Konami code walks to completion', () => {
    const steps = KONAMI_SEQUENCE.reduce(konamiStep, 0)
    expect(steps).toBe(KONAMI_SEQUENCE.length)
    expect(konamiStep(3, 'x')).toBe(0)
    const withExtraUp = ['ArrowUp', ...KONAMI_SEQUENCE].reduce(konamiStep, 0)
    expect(withExtraUp).toBe(KONAMI_SEQUENCE.length)
  })

  test('history keeps the line being typed, and ↑ at the top changes nothing', () => {
    const afterLs = run(fresh(), 'ls').session
    const typing = { ...afterLs, input: 'cat ind' }
    const up = browseHistory(typing, 'Previous')
    expect(up.input).toBe('ls')
    expect(browseHistory(up, 'Previous')).toBe(up)
    expect(browseHistory(up, 'Next').input).toBe('cat ind')
    expect(browseHistory(typing, 'Next')).toBe(typing)
  })

  test('grep on a folder, head -n without a number, completion after spaces', () => {
    expect(lastText(run(fresh(), 'grep CTO writing').session)).toContain(
      'grep: writing: Is a directory',
    )
    expect(lastText(run(fresh(), 'head -n index.md').session)).not.toContain(
      'Aucun fichier',
    )
    expect(complete({ ...fresh(), input: '  ca' }, 'fr').input).toBe('  cat ')
  })

  // Names no table holds, but that every JavaScript object has.
  const INHERITED = ['constructor', 'toString', 'valueOf', '__proto__']
  const answer = (input: string) =>
    run(fresh(), input).session.lines.slice(fresh().lines.length + 1)

  test('man has no page for a name that every object inherits', () => {
    INHERITED.forEach(name => {
      expect(answer(`man ${name}`), name).toEqual(answer('man nope'))
    })
  })

  test('a name that every object inherits is not a command', () => {
    INHERITED.forEach(name => {
      expect(answer(name), name).toEqual([
        { kind: 'Error', text: `hsh: command not found: ${name}` },
      ])
    })
  })

  it.effect('` opens and closes the terminal; Enter runs a command', () =>
    Effect.gen(function* () {
      const s = yield* storyOf(initialModel)
      s.send(Message.PressedTerminalToggle())
      expect(Option.isSome(s.model.maybeTerminal)).toBe(true)
      s.send(Message.ChangedTerminalInput({ value: 'pwd' }))
        .send(Message.PressedTerminalKey({ key: 'Enter', ctrlKey: false }))
        // The caret goes to the end of the (now empty) field, and the new
        // output scrolls into view.
        .resolve(HtmlCommand.Select, { found: true })
        .resolve(ScrollTerminalToEnd, Component.noop)
      const session = Option.getOrThrow(s.model.maybeTerminal)
      expect(lastText(session)).toContain('/home/visitor')
      s.send(Message.PressedTerminalToggle()).resolve(
        FocusMainContent,
        Component.noop,
      )
      expect(Option.isNone(s.model.maybeTerminal)).toBe(true)
    }),
  )

  it.effect(
    '#terminal opens it on load and grid navigation is frozen meanwhile',
    () =>
      Effect.gen(function* () {
        const s = yield* storyOf(initialModel)
        s.send(
          Message.LoadedBrowserState({
            hash: '#terminal',
            language: 'fr',
            themePreference: 'System',
            isAudienceMeasurementRefused: false,
          }),
        )
          // The hash goes from the address bar, the path stays.
          .expectExact(RemoveUrlHash.make())
          .resolve(RemoveUrlHash, Component.noop)
          .send(Message.PressedKey({ key: 'ArrowRight' }))
          .expectNone()
        expect(Option.isSome(s.model.maybeTerminal)).toBe(true)
        expect(s.model.position).toEqual({ column: 0, row: 0 })
      }),
  )
})

describe('terminal shortcut', () => {
  const key = (
    init: Partial<{
      key: string
      code: string
      ctrlKey: boolean
      altKey: boolean
      metaKey: boolean
    }>,
  ) => ({
    key: '',
    code: '',
    ctrlKey: false,
    altKey: false,
    metaKey: false,
    ...init,
  })

  test('opens with `, ² and the AZERTY dead keys, not Ctrl+Alt+T', () => {
    expect(isTerminalToggleKey(key({ key: '`', code: 'Backquote' }))).toBe(true)
    expect(isTerminalToggleKey(key({ key: '²', code: 'Backquote' }))).toBe(true)
    // Mac French AZERTY: the £/` key left of Enter is a dead key.
    expect(isTerminalToggleKey(key({ key: 'Dead', code: 'Backslash' }))).toBe(
      true,
    )
    // PC French AZERTY: AltGr+7 is a dead ` (AltGr reports Ctrl+Alt).
    expect(
      isTerminalToggleKey(
        key({ key: 'Dead', code: 'Digit7', ctrlKey: true, altKey: true }),
      ),
    ).toBe(true)
    expect(
      isTerminalToggleKey(
        key({ key: 't', code: 'KeyT', ctrlKey: true, altKey: true }),
      ),
    ).toBe(false)
    // Other dead keys (^ on AZERTY) and ordinary letters do not.
    expect(isTerminalToggleKey(key({ key: 'Dead', code: 'BracketLeft' }))).toBe(
      false,
    )
    expect(isTerminalToggleKey(key({ key: 't', code: 'KeyT' }))).toBe(false)
  })
})

describe('terminal banner', () => {
  test('the terminal opens on the hafeed.tech_ ASCII art banner', () => {
    const lines = openSession('fr').lines
    expect(Array.take(lines, BANNER.length)).toEqual(
      Array.map(BANNER, text => ({ kind: 'Banner', text })),
    )
  })
})

describe('hidden cowsay command', () => {
  test('the cow says what you type, in a speech bubble', () => {
    expect(cowsay('bonjour')).toEqual([
      ' _________',
      '< bonjour >',
      ' ---------',
      '        \\   ^__^',
      '         \\  (oo)\\_______',
      '            (__)\\       )\\/\\',
      '                ||----w |',
      '                ||     ||',
    ])
    const long = cowsay(
      'un message assez long pour tenir sur plusieurs lignes dans la bulle',
    )
    expect(long[1]?.startsWith('/ ')).toBe(true)
    expect(long[2]?.startsWith('\\ ')).toBe(true)
  })

  test('cowsay runs in the terminal but stays out of help and completion', () => {
    const said = runCommand(openSession('fr'), 'cowsay hello', 'fr').session
    expect(
      said.lines.some(terminalLine => terminalLine.text === '< hello >'),
    ).toBe(true)
    const help = runCommand(openSession('fr'), 'help', 'fr').session
    expect(
      help.lines.some(terminalLine => terminalLine.text.includes('cowsay')),
    ).toBe(false)
    expect(complete({ ...openSession('fr'), input: 'cow' }, 'fr').input).toBe(
      'cow',
    )
  })
})

describe('name card', () => {
  it.effect('opens and closes when the popover asks', () =>
    Effect.gen(function* () {
      const s = yield* storyOf(initialModel)
      expect(s.model.isNameCardOpen).toBe(false)
      s.send(Message.RequestedOpenNameCard())
      expect(s.model.isNameCardOpen).toBe(true)
      s.send(Message.RequestedCloseNameCard())
      expect(s.model.isNameCardOpen).toBe(false)
    }),
  )

  it.effect('closes when the visitor moves to another panel', () =>
    Effect.gen(function* () {
      const s = yield* storyOf({ ...initialModel, isNameCardOpen: true })
      moved(s.send(Message.PressedKey({ key: 'ArrowRight' })))
      expectPosition(1, 0)(s)
      expect(s.model.isNameCardOpen).toBe(false)
    }),
  )

  it.effect('closes when a wheel move leaves the home panel', () =>
    Effect.gen(function* () {
      const s = yield* storyOf({ ...initialModel, isNameCardOpen: true })
      moved(s.send(Message.Wheeled({ deltaX: 0, deltaY: 120 }))).resolve(
        WaitForWheelCooldown,
        Message.CompletedWaitForWheelCooldown(),
      )
      expect(s.model.isNameCardOpen).toBe(false)
    }),
  )

  it.effect('closes when the terminal opens over the page', () =>
    Effect.gen(function* () {
      const s = yield* storyOf({ ...initialModel, isNameCardOpen: true })
      s.send(Message.PressedTerminalToggle())
      expect(Option.isSome(s.model.maybeTerminal)).toBe(true)
      expect(s.model.isNameCardOpen).toBe(false)
    }),
  )

  test('the name keeps its case and the distance holds', () => {
    expect(IDENTITY.name).toBe('Hafid HAFIDI')
    // The card's claim, checked: the last name is the first name plus one
    // letter, so a single insertion separates them.
    const first = 'Hafid'
    const last = 'Hafidi'
    expect(last.startsWith(first)).toBe(true)
    expect(last.length - first.length).toBe(1)
    expect(NAME_CARD.distance).toBe(`d(${first}, ${last}) = 1`)
    expect(IDENTITY.name.toLowerCase()).toBe(`${first} ${last}`.toLowerCase())
  })
})
