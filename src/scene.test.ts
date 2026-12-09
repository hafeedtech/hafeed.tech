import { Effect, Option } from 'effect'
import { Component } from 'effect/ui'
import { HtmlCommand } from 'effect/ui/html'
import { HtmlLocator, HtmlScene } from 'effect/ui/html/testing'
import { Popover, PopoverEvents } from 'effect/ui/kit'
import { Locator } from 'effect/ui/testing'

import { describe, it } from '@effect/vitest'

import { articleBlocks, codeBlockId } from './articles'
import { CenterCurrentSection, FocusOnMount, RunLogoCarousel } from './carousel'
import { ARTICLES, SOCIAL_LINKS } from './content'
import {
  App,
  CopyCode,
  FocusMainContent,
  Message,
  type Model,
  RestoreLogoFocus,
  SaveLanguage,
  ScrollTerminalToEnd,
  WaitForCopyFeedback,
  initialModel,
} from './main'
import { ListenForPageInput } from './pageInput'
import { AppRoute } from './route'
import { openSession, runCommand } from './terminal'

const { role } = HtmlLocator
const { text } = Locator

type AppScene = HtmlScene.Steps<typeof App>

// A scene over the whole page, starting from `model`.
const sceneOf = (model: Model) =>
  HtmlScene.make(App, { route: AppRoute.Home() }).pipe(
    Effect.map(s => s.given(model)),
  )

// What every page starts: the page-wide listeners on the root and one
// carousel per logo panel. They run for as long as the page is open.
const pageMounted = (s: AppScene): AppScene =>
  s
    .expectMount(ListenForPageInput())
    .expectMount(Locator.attr('data-carousel', 'Technology'), RunLogoCarousel())
    .expectMount(Locator.attr('data-carousel', 'Client'), RunLogoCarousel())

// Article pages show the reading bar instead of the section list.
const articleMounted = pageMounted

// Other pages also centre the current section in the section list.
const carouselsMounted = (s: AppScene): AppScene =>
  pageMounted(s).mounted(CenterCurrentSection)

// `selector` stand-ins: an element by tag and attribute, or by class.
const section = (label: string) =>
  Locator.and(Locator.tag('section'), Locator.attr('aria-label', label))

const withClass = (locator: Locator.Locator, name: string) =>
  Locator.and(locator, Locator.className(name))

// The row of an article in the writing column: articles are listed most
// recent first, so a new one moves the others down.
const articleRow = (slug: string): number =>
  ARTICLES.findIndex(article => article.slug === slug) + 1

const GENERATIVE_AI = 'generative-ai-without-the-hype'
const DOMAIN_DRIVEN_DESIGN = 'domain-driven-design-from-sticky-notes-to-code'

describe('view', () => {
  it.effect('shows a theme toggle', () =>
    Effect.gen(function* () {
      const s = yield* sceneOf(initialModel)
      carouselsMounted(s)
        .expect(role('button', { name: 'Passer en mode sombre' }))
        .toExist()
    }),
  )

  it.effect('renders the home panel first', () =>
    Effect.gen(function* () {
      const s = yield* sceneOf(initialModel)
      carouselsMounted(s)
        .expect(role('heading', { name: 'hafeed.tech' }))
        .toExist()
        .expect(text('Hafid HAFIDI'))
        .toExist()
        .expect(role('link', { name: 'Découvrir mon accompagnement →' }))
        .toExist()
    }),
  )

  it.effect('the section navigation uses semantic links', () =>
    Effect.gen(function* () {
      const s = yield* sceneOf(initialModel)
      carouselsMounted(s)
        .expect(role('link', { name: 'Références' }))
        .toHaveAttribute('href', '/clients')
        .expect(role('link', { name: 'Accompagnement' }))
        .toHaveAttribute('href', '/expertise')
        .expect(role('link', { name: 'Accueil' }))
        .toHaveAttribute('aria-current', 'true')
    }),
  )

  it.effect('the language toggle switches the content to English', () =>
    Effect.gen(function* () {
      const s = yield* sceneOf(initialModel)
      carouselsMounted(s)
        .click(role('button', { name: /Switch to English/ }))
        .resolve(SaveLanguage, Component.noop)
        .expect(role('link', { name: 'See how I can help →' }))
        .toExist()
    }),
  )

  it.effect('clicking a technology logo opens a full-screen description', () =>
    Effect.gen(function* () {
      const s = yield* sceneOf({
        ...initialModel,
        position: { column: 2, row: 0 },
      })
      carouselsMounted(s)
        .click(role('button', { name: 'React' }))
        .mounted(FocusOnMount)
        .expect(role('dialog', { name: 'React' }))
        .toExist()
        .expect(text('technologie derrière une grande partie du web'))
        .toExist()
    }),
  )

  it.effect('the close button closes the client description', () =>
    Effect.gen(function* () {
      const s = yield* sceneOf({
        ...initialModel,
        position: { column: 4, row: 0 },
      })
      const close = role('button', { name: 'Fermer la description' })
      carouselsMounted(s)
        .click(role('button', { name: 'Kering' }))
        .mounted(FocusOnMount)
        .expect(role('dialog', { name: 'Kering' }))
        .toExist()
        .click(close)
        .resolve(RestoreLogoFocus, Component.noop)
        // The close button held the FocusOnMount mount: it is gone with it.
        .expect(close)
        .toBeAbsent()
        .expect(role('dialog'))
        .toBeAbsent()
    }),
  )

  it.effect('clicking outside the overlay closes it', () =>
    Effect.gen(function* () {
      const s = yield* sceneOf({
        ...initialModel,
        position: { column: 2, row: 0 },
      })
      carouselsMounted(s)
        .click(role('button', { name: 'React' }))
        .mounted(FocusOnMount)
        .click(Locator.className('logo-overlay-backdrop'))
        .resolve(RestoreLogoFocus, Component.noop)
        .expect(role('button', { name: 'Fermer la description' }))
        .toBeAbsent()
        .expect(role('dialog'))
        .toBeAbsent()
    }),
  )

  it.effect('clicking the hero brand replays the typing animation', () =>
    Effect.gen(function* () {
      const s = yield* sceneOf(initialModel)
      const hero = Locator.className('brand-hero')
      const header = Locator.className('brand-header')
      carouselsMounted(s)
        .expect(withClass(hero, 'typing-initial'))
        .toExist()
        .click(role('button', { name: 'hafeed.tech' }))
        .expect(withClass(hero, 'retype-a'))
        .toExist()
        .expect(withClass(header, 'retype-a'))
        .toExist()
        .click(role('button', { name: 'hafeed.tech' }))
        .expect(withClass(hero, 'retype-b'))
        .toExist()
    }),
  )

  it.effect('the bottom bar shows the section counter', () =>
    Effect.gen(function* () {
      const s = yield* sceneOf({
        ...initialModel,
        position: { column: 1, row: 2 },
      })
      carouselsMounted(s)
        .expect(text('02 / 06'))
        .toExist()
        .expect(role('link', { name: 'Page 3 sur 5' }))
        .toHaveAttribute('aria-current', 'true')
    }),
  )

  it.effect('split views alternate the photo side', () =>
    Effect.gen(function* () {
      const s = yield* sceneOf(initialModel)
      carouselsMounted(s)
        .expect(section('Accueil'))
        .toExist()
        .expect(withClass(section('Accueil'), 'is-flipped'))
        .toBeAbsent()
        .expect(withClass(section('Accompagnement'), 'is-flipped'))
        .toExist()
        .expect(section('Direction technique'))
        .toExist()
        .expect(withClass(section('Direction technique'), 'is-flipped'))
        .toBeAbsent()
    }),
  )

  it.effect('the contact panel links to every social profile', () =>
    Effect.gen(function* () {
      const s = yield* sceneOf({
        ...initialModel,
        position: { column: 5, row: 0 },
      })
      carouselsMounted(s)
      // Every profile is filled in, so each link claims it with rel="me".
      SOCIAL_LINKS.forEach(link => {
        s.expect(role('link', { name: `${link.label} (nouvel onglet)` }))
          .toHaveAttribute('href', link.url)
          .expect(role('link', { name: `${link.label} (nouvel onglet)` }))
          .toHaveAttribute('rel', 'me noopener')
      })
    }),
  )

  it.effect('the writing panel links to every article', () =>
    Effect.gen(function* () {
      const s = yield* sceneOf({
        ...initialModel,
        position: { column: 3, row: 0 },
      })
      carouselsMounted(s)
      ARTICLES.forEach(article => {
        s.expect(
          Locator.and(
            Locator.tag('a'),
            Locator.className('index-row'),
            Locator.attr('href', `/writing/${article.slug}`),
          ),
        ).toExist()
      })
    }),
  )

  it.effect(
    'an article page shows its title, its sections and a way back',
    () =>
      Effect.gen(function* () {
        const s = yield* sceneOf({
          ...initialModel,
          position: { column: 3, row: articleRow(GENERATIVE_AI) },
        })
        articleMounted(s)
          .expect(
            role('heading', {
              name: 'L’IA générative en entreprise, sans le battage',
            }),
          )
          .toExist()
          .expect(role('heading', { name: 'Ce que les modèles font bien' }))
          .toExist()
          .expect(role('link', { name: '← Tous les articles' }))
          .toHaveAttribute('href', '/writing')
      }),
  )

  it.effect(
    'articles are read in one column, with a bar made for reading',
    () =>
      Effect.gen(function* () {
        const s = yield* sceneOf({
          ...initialModel,
          position: { column: 3, row: articleRow(GENERATIVE_AI) },
        })
        const article = section(
          'L’IA générative en entreprise, sans le battage',
        )
        articleMounted(s)
          .expect(withClass(article, 'is-reading'))
          .toExist()
          .expect(withClass(article, 'is-flipped'))
          .toBeAbsent()
          // aria-hidden: the time left next to it says the same.
          .expect(role('progressbar', { hidden: true }))
          .toHaveAttribute('aria-valuenow', '0')
          .expect(Locator.className('reading-back'))
          .toHaveAttribute('href', '/writing')
          .expect(Locator.className('bar-counter'))
          .toBeAbsent()
      }),
  )

  it.effect('an article is numbered and leads to its neighbour', () =>
    Effect.gen(function* () {
      const s = yield* sceneOf({
        ...initialModel,
        position: { column: 3, row: articleRow(GENERATIVE_AI) },
      })
      articleMounted(s)
        .expect(text('02 / 02', { exact: false }))
        .toExist()
        .expect(
          role('link', {
            name: 'Article précédent : Domain-Driven Design, du post-it au code',
          }),
        )
        .toHaveAttribute('href', `/writing/${DOMAIN_DRIVEN_DESIGN}`)
        // The last article has no next one.
        .expect(role('link', { name: /^Article suivant/ }))
        .toBeAbsent()
    }),
  )

  it.effect('other pages keep the regular bottom bar', () =>
    Effect.gen(function* () {
      const s = yield* sceneOf({
        ...initialModel,
        position: { column: 4, row: 0 },
      })
      carouselsMounted(s)
        .expect(text('05 / 06'))
        .toExist()
        .expect(role('progressbar', { hidden: true }))
        .toBeAbsent()
    }),
  )

  it.effect(
    'the writing panel has no page index: articles are read apart',
    () =>
      Effect.gen(function* () {
        const s = yield* sceneOf({
          ...initialModel,
          position: { column: 3, row: 0 },
        })
        carouselsMounted(s).expect(Locator.className('page-index')).toBeAbsent()
      }),
  )

  it.effect(
    'the article illustration sits within the article, under its title',
    () =>
      Effect.gen(function* () {
        const s = yield* sceneOf({
          ...initialModel,
          position: { column: 3, row: 1 },
        })
        articleMounted(s)
          .expect(
            Locator.inside(
              Locator.tag('article'),
              Locator.and(
                Locator.tag('figure'),
                Locator.className('article-banner'),
              ),
            ),
          )
          .toExist()
      }),
  )

  it.effect('unknown URLs show a 404 page that leads back into the site', () =>
    Effect.gen(function* () {
      const s = yield* HtmlScene.make(App, {
        route: AppRoute.NotFound({ params: { '*': 'nope' } }),
      })
      s.expectMount(ListenForPageInput())
        .mounted(CenterCurrentSection)
        .expect(text('404'))
        .toExist()
        .expect(role('heading', { name: 'Page introuvable.' }))
        .toExist()
        .expect(role('link', { name: 'Retour à l’accueil →' }))
        .toHaveAttribute('href', '/')
        .expect(Locator.className('panel'))
        .toBeAbsent()
    }),
  )

  it.effect('panel titles are the page heading, one h1 per page', () =>
    Effect.gen(function* () {
      const s = yield* sceneOf({
        ...initialModel,
        position: { column: 4, row: 0 },
      })
      carouselsMounted(s)
        .expect(role('heading', { name: 'Ils me font confiance.', level: 1 }))
        .toExist()
    }),
  )

  it.effect(
    'the logo carousel can be paused and browsed without dragging',
    () =>
      Effect.gen(function* () {
        const s = yield* sceneOf({
          ...initialModel,
          position: { column: 4, row: 0 },
        })
        carouselsMounted(s)
          .expect(role('button', { name: 'Pause' }))
          .toExist()
          .click(role('button', { name: 'Pause' }))
          .expect(role('button', { name: 'Lecture' }))
          .toExist()
          .expect(Locator.attr('data-carousel', 'Client'))
          .toHaveAttribute('data-paused', 'true')
          .expect(role('button', { name: 'Logos suivants' }))
          .toExist()
          .expect(role('button', { name: 'Logos précédents' }))
          .toExist()
      }),
  )

  it.effect(
    'arrows at the edge of the grid stay focusable but are marked disabled',
    () =>
      Effect.gen(function* () {
        const s = yield* sceneOf(initialModel)
        carouselsMounted(s)
          .expect(role('button', { name: 'Section précédente' }))
          .toHaveAttribute('aria-disabled', 'true')
          .expect(role('button', { name: 'Section suivante' }))
          .toHaveAttribute('aria-disabled', 'false')
      }),
  )

  it.effect(
    'the header brand names its destination and the skip link exists',
    () =>
      Effect.gen(function* () {
        const s = yield* sceneOf(initialModel)
        carouselsMounted(s)
          .expect(role('button', { name: 'hafeed.tech, retour à l’accueil' }))
          .toExist()
          .expect(role('button', { name: 'Aller au contenu' }))
          .toExist()
          .expect(role('main'))
          .toExist()
          .expect(role('banner'))
          .toExist()
      }),
  )

  it.effect('the photo credits quote Victor Hugo on Paris', () =>
    Effect.gen(function* () {
      const s = yield* sceneOf({
        ...initialModel,
        position: { column: 5, row: 0 },
      })
      carouselsMounted(s)
        .expect(text('« Qui regarde au fond de Paris a le vertige. »'))
        .toExist()
        .expect(text('Victor Hugo'))
        .toExist()
    }),
  )

  it.effect(
    'each logo overlay links to the official website in a new tab',
    () =>
      Effect.gen(function* () {
        const s = yield* sceneOf({
          ...initialModel,
          position: { column: 2, row: 0 },
        })
        const officialSite = Locator.and(
          Locator.tag('a'),
          Locator.className('official-site-link'),
        )
        carouselsMounted(s)
          .click(role('button', { name: 'React' }))
          .mounted(FocusOnMount)
          .expect(
            role('link', {
              name: 'Site officiel de React, react.dev (nouvel onglet)',
            }),
          )
          .toHaveAttribute('href', 'https://react.dev')
          .expect(officialSite)
          .toHaveAttribute('target', '_blank')
          .expect(officialSite)
          .toHaveAttribute('rel', 'noopener noreferrer')
      }),
  )

  it.effect(
    'the terminal easter egg is a dialog listing the Markdown files',
    () =>
      Effect.gen(function* () {
        const s = yield* sceneOf({
          ...initialModel,
          maybeTerminal: Option.some(
            runCommand(openSession('fr'), 'ls', 'fr').session,
          ),
        })
        carouselsMounted(s)
          .mounted(FocusOnMount)
          .expect(role('dialog', { name: 'Terminal — hsh' }))
          .toExist()
          .expect(text('index.md'))
          .toExist()
          .expect(role('textbox', { name: /Commande/ }))
          .toExist()
      }),
  )
})

describe('diagrams', () => {
  const dddArticle: Model = {
    ...initialModel,
    position: { column: 3, row: articleRow(DOMAIN_DRIVEN_DESIGN) },
  }
  const diagrams = Locator.className('diagram')
  const timeline = Locator.and(
    Locator.attr('role', 'img'),
    Locator.attr(
      'aria-label',
      "Cinq post-it orange reliés par des flèches, de gauche à droite, dans l'ordre où les faits se produisent : Client inscrit, Compte ouvert, Argent déposé, Argent retiré, Compte gelé.",
    ),
  )

  it.effect('a diagram is one described image, with a caption', () =>
    Effect.gen(function* () {
      const s = yield* sceneOf(dddArticle)
      articleMounted(s)
        .expect(diagrams)
        .toHaveCount(7)
        .expect(timeline)
        // It scrolls sideways when it is wider than the column, so it takes
        // focus, and swipes inside it stay in the diagram.
        .toHaveAttribute('tabindex', '0')
        .expect(timeline)
        .toHaveAttribute('data-code-scroll', '')
        .expect(Locator.inside(timeline, Locator.className('note')))
        .toHaveCount(5)
        .expect(
          Locator.and(
            Locator.tag('figcaption'),
            text('Les événements, rangés sur la ligne de temps'),
          ),
        )
        .toExist()
    }),
  )

  it.effect('the list of colours names each one in its own colour', () =>
    Effect.gen(function* () {
      const s = yield* sceneOf(dddArticle)
      articleMounted(s)
        .expect(Locator.className('swatch'))
        .toHaveCount(8)
        .expect(
          Locator.and(
            Locator.tag('strong'),
            Locator.attr('data-kind', 'hotspot'),
          ),
        )
        .toHaveText('rose fluo')
    }),
  )

  it.effect('each note says what it is in words, not by its colour alone', () =>
    Effect.gen(function* () {
      const s = yield* sceneOf(dddArticle)
      articleMounted(s)
        .expect(
          Locator.inside(
            Locator.and(
              Locator.className('note'),
              Locator.attr('data-kind', 'hotspot'),
            ),
            Locator.and(Locator.className('note-kind'), text('Point chaud')),
          ),
        )
        .toExist()
    }),
  )
})

describe('code blocks', () => {
  const dddArticle: Model = {
    ...initialModel,
    position: { column: 3, row: articleRow(DOMAIN_DRIVEN_DESIGN) },
  }
  // The code block of the withdrawal command.
  const id = codeBlockId(
    ARTICLES[articleRow(DOMAIN_DRIVEN_DESIGN) - 1]!,
    articleBlocks(
      ARTICLES[articleRow(DOMAIN_DRIVEN_DESIGN) - 1]!,
      'fr',
    ).findIndex(
      block =>
        block._tag === 'CodeBlock' &&
        block.code.includes('class WithdrawMoney'),
    ),
  )
  const firstBlock = Locator.attr('data-code-block', id)
  const copyFirstBlock = role('button', {
    name: 'Copier le code : src/WithdrawMoney.command.ts',
  })

  it.effect('shows the file name, numbered lines and a Copy button', () =>
    Effect.gen(function* () {
      const s = yield* sceneOf(dddArticle)
      articleMounted(s)
        .expect(
          Locator.inside(firstBlock, text('src/WithdrawMoney.command.ts')),
        )
        .toExist()
        .expect(copyFirstBlock)
        .toHaveText('Copier')
        // One element per line: CSS numbers them, so the numbers are not
        // part of the text.
        .expect(Locator.inside(firstBlock, Locator.className('code-line')))
        .toHaveCount(16)
        // The code takes focus, to scroll sideways with the keyboard.
        .expect(Locator.inside(firstBlock, Locator.tag('pre')))
        .toHaveAttribute('tabindex', '0')
        // Inline code in the text around it.
        .expect(Locator.and(Locator.tag('code'), text('DepositMoney')))
        .toExist()
    }),
  )

  it.effect('the Copy button copies the code and says so', () =>
    Effect.gen(function* () {
      const s = yield* sceneOf(dddArticle)
      articleMounted(s)
        .click(copyFirstBlock)
        .resolve(CopyCode, Message.SucceededCopyCode({ id }))
        .expect(Locator.inside(firstBlock, role('button', { name: 'Copié' })))
        .toExist()
        .expect(role('status'))
        .toHaveText('Code copié dans le presse-papiers.')
        .resolve(
          WaitForCopyFeedback,
          Message.CompletedWaitForCopyFeedback({ id }),
        )
        .expect(copyFirstBlock)
        .toHaveText('Copier')
        .expect(role('status'))
        .toHaveText('')
    }),
  )
})

describe('terminal input', () => {
  // The field follows the session's input on every render: after Enter it
  // is empty again, with no Command to clear it.
  it.effect('Enter runs the command and clears the field', () =>
    Effect.gen(function* () {
      const s = yield* sceneOf({
        ...initialModel,
        maybeTerminal: Option.some(openSession('fr')),
      })
      const field = role('textbox', { name: /Commande/ })
      carouselsMounted(s)
        .mounted(FocusOnMount)
        .type(field, 'pwd')
        .expect(field)
        .toHaveValue('pwd')
        .keydown(field, 'Enter')
        .expectDefaultPrevented()
        .expectExact(HtmlCommand.Select, ScrollTerminalToEnd)
        .resolve(HtmlCommand.Select, { found: true })
        .resolve(ScrollTerminalToEnd, Component.noop)
        .expect(field)
        .toHaveValue('')
        .expect(text('/home/visitor'))
        .toExist()
    }),
  )

  it.effect('Escape closes the terminal and gives focus back to the page', () =>
    Effect.gen(function* () {
      const s = yield* sceneOf({
        ...initialModel,
        maybeTerminal: Option.some(openSession('fr')),
      })
      carouselsMounted(s)
        .mounted(FocusOnMount)
        .keydown(role('textbox', { name: /Commande/ }), 'Escape')
        .expectExact(FocusMainContent)
        .resolve(FocusMainContent, Component.noop)
        .expect(role('dialog', { name: 'Terminal — hsh' }))
        .toBeAbsent()
    }),
  )
})

describe('skip link', () => {
  // A plain `<a href="#content">` would be taken by the Router as a link to
  // the current page. The skip link stays a button that moves focus.
  it.effect('is a button that focuses the main content', () =>
    Effect.gen(function* () {
      const s = yield* sceneOf(initialModel)
      carouselsMounted(s)
        .expect(Locator.and(Locator.tag('a'), Locator.attr('href', '#content')))
        .toBeAbsent()
        .click(role('button', { name: 'Aller au contenu' }))
        .expectExact(FocusMainContent)
        .resolve(FocusMainContent, Component.noop)
    }),
  )
})

describe('name card', () => {
  const nameButton = role('button', {
    name: 'Hafid HAFIDI (à propos de ce nom)',
  })

  it.effect('the name is a button that announces a closed card', () =>
    Effect.gen(function* () {
      const s = yield* sceneOf(initialModel)
      carouselsMounted(s)
        .expect(nameButton)
        .toHaveAttributes({
          'aria-haspopup': 'dialog',
          'aria-expanded': 'false',
        })
        .expect(text('Oui, à une lettre près.'))
        .toBeAbsent()
    }),
  )

  it.effect('open, the card names the one-letter gap and has no button', () =>
    Effect.gen(function* () {
      const s = yield* sceneOf({ ...initialModel, isNameCardOpen: true })
      carouselsMounted(s)
        .expect(nameButton)
        .toHaveAttributes({ 'aria-expanded': 'true' })
        .expect(role('dialog', { name: 'Oui, à une lettre près.' }))
        .toExist()
        .expect(text('d(Hafid, Hafidi) = 1'))
        .toExist()
        .expect(text('Une distance de Levenshtein de 1'))
        .toExist()
        // Nothing to press in the card: it goes when the pointer leaves.
        .expect(role('button', { name: 'Fermer' }))
        .toBeAbsent()
    }),
  )

  it.effect('the card follows the language', () =>
    Effect.gen(function* () {
      const s = yield* sceneOf({
        ...initialModel,
        language: 'en',
        isNameCardOpen: true,
      })
      carouselsMounted(s)
        .expect(role('dialog', { name: 'Yes, one letter apart.' }))
        .toExist()
        .expect(text('A Levenshtein distance of 1'))
        .toExist()
    }),
  )

  it.effect('the popover opens and closes the card through the Model', () =>
    Effect.gen(function* () {
      const s = yield* sceneOf(initialModel)
      carouselsMounted(s)
        .childEmit(
          Popover,
          PopoverEvents.RequestedOpen({
            triggerId: null,
            reason: 'trigger-hover',
          }),
        )
        .expect(role('dialog', { name: 'Oui, à une lettre près.' }))
        .toExist()
        .childEmit(
          Popover,
          PopoverEvents.RequestedClose({ reason: 'escape-key' }),
        )
        .expect(text('Oui, à une lettre près.'))
        .toBeAbsent()
    }),
  )
})
