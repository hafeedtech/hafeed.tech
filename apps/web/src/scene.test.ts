import { Effect, Option } from 'effect'
import { Component, Router } from 'effect/ui'
import { HtmlCommand } from 'effect/ui/html'
import { HtmlLocator, HtmlScene } from 'effect/ui/html/testing'
import { Popover, PopoverEvents } from 'effect/ui/kit'
import { Locator } from 'effect/ui/testing'

import { describe, it } from '@effect/vitest'

import { articleBlocks, codeBlockId } from './articles'
import { CenterCurrentSection, FocusOnMount, RunLogoCarousel } from './carousel'
import { ARTICLES, ROLES, SOCIAL_LINKS } from './content'
import {
  ARTICLES_COLUMN,
  CLIENTS_POSITION,
  CONTACT_POSITION,
  TECHNOLOGIES_POSITION,
} from './grid'
import {
  App,
  CopyCode,
  FocusActivePanel,
  FocusMainContent,
  MeasureReadingProgress,
  Message,
  type Model,
  RestoreLogoFocus,
  SaveAudienceMeasurement,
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

// The name of its panel, in the language of the initial model.
const titleOf = (slug: string): string =>
  ARTICLES.find(article => article.slug === slug)!.title.fr

const GENERATIVE_AI = 'generative-ai-without-the-hype'
const DOMAIN_DRIVEN_DESIGN = 'domain-driven-design-from-sticky-notes-to-code'
const RIEMANN_HYPOTHESIS = 'from-the-factorial-to-the-riemann-hypothesis'
const IRRATIONAL_NUMBERS = 'irrational-numbers-and-the-golden-ratio'
const PERCEPTRON_TO_XOR = 'from-the-perceptron-to-xor'
const PRINCIPAL_COMPONENTS = 'principal-component-analysis'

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
        .expect(role('link', { name: 'Expertise' }))
        .toHaveAttribute('href', '/expertise')
        .expect(role('link', { name: 'Contact' }))
        .toHaveAttribute('href', '/contact')
        .expect(role('link', { name: 'Accueil' }))
        .toHaveAttribute('aria-current', 'true')
    }),
  )

  it.effect('the section navigation lists four sections', () =>
    Effect.gen(function* () {
      const s = yield* sceneOf(initialModel)
      carouselsMounted(s)
        .expect(Locator.className('section-nav-item'))
        .toHaveCount(4)
    }),
  )

  it.effect(
    'the technologies and the clients are pages of the expertise section',
    () =>
      Effect.gen(function* () {
        const current = Locator.and(
          Locator.className('section-nav-item'),
          Locator.attr('aria-current', 'true'),
        )
        const technologies = yield* sceneOf({
          ...initialModel,
          position: TECHNOLOGIES_POSITION,
        })
        carouselsMounted(technologies)
          .expect(current)
          .toHaveText('Expertise')
          .expect(text('02 / 04'))
          .toExist()
          .expect(text('02 / Technologies'))
          .toExist()
          .expect(
            role('heading', {
              name: 'Des outils éprouvés, choisis pour durer.',
              level: 1,
            }),
          )
          .toExist()
          .expect(
            role('link', {
              name: `Page ${ROLES.length + 2} sur ${ROLES.length + 3}`,
            }),
          )
          .toHaveAttribute('aria-current', 'true')
        const clients = yield* sceneOf({
          ...initialModel,
          position: CLIENTS_POSITION,
        })
        carouselsMounted(clients)
          .expect(current)
          .toHaveText('Expertise')
          .expect(text('02 / Références'))
          .toExist()
          .expect(
            role('link', {
              name: `Page ${ROLES.length + 3} sur ${ROLES.length + 3}`,
            }),
          )
          .toHaveAttribute('aria-current', 'true')
      }),
  )

  it.effect(
    'the expertise overview leads to the technologies and the clients',
    () =>
      Effect.gen(function* () {
        const s = yield* sceneOf({
          ...initialModel,
          position: { column: 1, row: 0 },
        })
        const linkTo = (path: string) =>
          Locator.inside(
            section('Expertise'),
            Locator.and(Locator.tag('a'), Locator.attr('href', path)),
          )
        carouselsMounted(s)
          .expect(text('02 / Expertise'))
          .toExist()
          .expect(linkTo('/expertise/leadership'))
          .toExist()
          .expect(linkTo('/technologies'))
          .toHaveText(/Technologies/)
          .expect(linkTo('/clients'))
          .toHaveText(/Références/)
      }),
  )

  // Four sections and four roles: "02 / 04" on a role would read as the
  // counter of the bottom bar, which counts sections.
  it.effect('a role opens with the number of its section, then its rank', () =>
    Effect.gen(function* () {
      const s = yield* sceneOf({
        ...initialModel,
        position: { column: 1, row: 2 },
      })
      const panel = section(ROLES[1]!.title.fr)
      carouselsMounted(s)
        .expect(Locator.inside(panel, text('02 / Accompagnement — 2 sur 4')))
        .toExist()
        .expect(text('02 / Accompagnement — 1 sur 4'))
        .toExist()
        // Only the counter of the bottom bar.
        .expect(Locator.inside(panel, text('02 / 04')))
        .toHaveCount(0)
        .expect(Locator.and(Locator.className('bar-counter'), text('02 / 04')))
        .toHaveCount(1)
        .click(role('button', { name: /Switch to English/ }))
        .resolve(SaveLanguage, Component.noop)
        .expect(text('02 / What I do — 2 of 4'))
        .toExist()
    }),
  )

  it.effect('the sections that follow the expertise are renumbered', () =>
    Effect.gen(function* () {
      const writing = yield* sceneOf({
        ...initialModel,
        position: { column: ARTICLES_COLUMN, row: 0 },
      })
      carouselsMounted(writing)
        .expect(text('03 / Articles'))
        .toExist()
        .expect(text('03 / 04'))
        .toExist()
      const contact = yield* sceneOf({
        ...initialModel,
        position: CONTACT_POSITION,
      })
      carouselsMounted(contact)
        .expect(text('04 / Contact'))
        .toExist()
        .expect(text('04 / 04'))
        .toExist()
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
        position: TECHNOLOGIES_POSITION,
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
        position: CLIENTS_POSITION,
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
        position: TECHNOLOGIES_POSITION,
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
        .expect(text('02 / 04'))
        .toExist()
        .expect(role('link', { name: 'Page 3 sur 7' }))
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
        .expect(withClass(section('Expertise'), 'is-flipped'))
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
        position: CONTACT_POSITION,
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

  it.effect('the contact panel links to Instagram and Hugging Face', () =>
    Effect.gen(function* () {
      const s = yield* sceneOf({
        ...initialModel,
        position: CONTACT_POSITION,
      })
      carouselsMounted(s)
      // The underscore belongs to the Instagram handle.
      s.expect(role('link', { name: 'Instagram (nouvel onglet)' }))
        .toHaveAttribute('href', 'https://www.instagram.com/hafeed.tech_')
        .expect(role('link', { name: 'Hugging Face (nouvel onglet)' }))
        .toHaveAttribute('href', 'https://huggingface.co/hafeedtech')
    }),
  )

  it.effect('the contact panel links to the source code of the site', () =>
    Effect.gen(function* () {
      const s = yield* sceneOf({
        ...initialModel,
        position: CONTACT_POSITION,
      })
      carouselsMounted(s)
      // Not a profile of the author: no rel="me".
      s.expect(role('link', { name: 'Code source (nouvel onglet)' }))
        .toHaveAttribute('href', 'https://github.com/hafeedtech/hafeed.tech')
        .expect(role('link', { name: 'Code source (nouvel onglet)' }))
        .toHaveAttribute('rel', 'noopener')
        .expect(role('link', { name: 'Code source (nouvel onglet)' }))
        .toHaveAttribute('target', '_blank')
    }),
  )

  it.effect('the link to the source code follows the language', () =>
    Effect.gen(function* () {
      const s = yield* sceneOf({
        ...initialModel,
        language: 'en',
        position: CONTACT_POSITION,
      })
      carouselsMounted(s)
      s.expect(
        role('link', { name: 'Source code (opens in a new tab)' }),
      ).toHaveAttribute('href', 'https://github.com/hafeedtech/hafeed.tech')
    }),
  )

  it.effect('the writing panel links to every article', () =>
    Effect.gen(function* () {
      const s = yield* sceneOf({
        ...initialModel,
        position: { column: ARTICLES_COLUMN, row: 0 },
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
          position: { column: ARTICLES_COLUMN, row: articleRow(GENERATIVE_AI) },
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
          position: { column: ARTICLES_COLUMN, row: articleRow(GENERATIVE_AI) },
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
      const last = `${ARTICLES.length}`.padStart(2, '0')
      const lastOfAll = `${last} / ${last}`
      const s = yield* sceneOf({
        ...initialModel,
        position: { column: ARTICLES_COLUMN, row: articleRow(GENERATIVE_AI) },
      })
      articleMounted(s)
        .expect(text(lastOfAll, { exact: false }))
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

  it.effect('the body of an article comes with it, and stays once left', () =>
    Effect.gen(function* () {
      const bodyOf = (slug: string) =>
        Locator.inside(
          Locator.attr('data-reading', slug),
          Locator.className('prose'),
        )
      const s = yield* sceneOf({
        ...initialModel,
        position: { column: ARTICLES_COLUMN, row: articleRow(GENERATIVE_AI) },
      })
      articleMounted(s)
        .expect(bodyOf(GENERATIVE_AI))
        .toExist()
        .expect(bodyOf(DOMAIN_DRIVEN_DESIGN))
        .toBeAbsent()
        .click(role('link', { name: /^Article précédent/ }))
        .resolve(Router.Replace, 'navigated')
        .resolve(FocusActivePanel, Component.noop)
        .resolve(
          MeasureReadingProgress,
          Message.CompletedMeasureReadingProgress({ progress: 0 }),
        )
        // In full as it slides in, and the other does not go blank.
        .expect(bodyOf(DOMAIN_DRIVEN_DESIGN))
        .toExist()
        .expect(bodyOf(GENERATIVE_AI))
        .toExist()
        .expect(Locator.className('prose'))
        .toHaveCount(2)
    }),
  )

  it.effect('other pages keep the regular bottom bar', () =>
    Effect.gen(function* () {
      const s = yield* sceneOf({
        ...initialModel,
        position: CLIENTS_POSITION,
      })
      carouselsMounted(s)
        .expect(text('02 / 04'))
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
          position: { column: ARTICLES_COLUMN, row: 0 },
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
          position: { column: ARTICLES_COLUMN, row: 1 },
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
        position: CLIENTS_POSITION,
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
          position: CLIENTS_POSITION,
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
        position: CONTACT_POSITION,
      })
      carouselsMounted(s)
        .expect(text('« Qui regarde au fond de Paris a le vertige. »'))
        .toExist()
        .expect(text('Victor Hugo'))
        .toExist()
    }),
  )

  it.effect('the contact panel holds the privacy notice', () =>
    Effect.gen(function* () {
      const s = yield* sceneOf({
        ...initialModel,
        position: CONTACT_POSITION,
      })
      carouselsMounted(s)
        .expect(text('Confidentialité'))
        .toExist()
        .expect(text('que j’administre moi-même'))
        .toExist()
        .expect(text('à Francfort'))
        .toExist()
        .expect(text('hébergé par Fly.io et sa base de données par Neon'))
        .toExist()
        .expect(text('conservées six mois'))
        .toExist()
        .expect(text('Umami Software, Inc.'))
        .toBeAbsent()
        .expect(text('aucun cookie'))
        .toExist()
        .expect(role('link', { name: /cnil\.fr/ }))
        .toHaveAttribute('href', 'https://www.cnil.fr/fr/plaintes')
    }),
  )

  it.effect('the privacy notice lets the visitor refuse the measurement', () =>
    Effect.gen(function* () {
      const s = yield* sceneOf({
        ...initialModel,
        position: CONTACT_POSITION,
      })
      carouselsMounted(s)
        .click(
          role('button', { name: 'Désactiver la mesure sur cet appareil' }),
        )
        .resolve(
          SaveAudienceMeasurement,
          Message.SucceededSaveAudienceMeasurement({ isRefused: true }),
        )
        .expect(text('La mesure est désactivée sur cet appareil.'))
        .toExist()
        .expect(role('button', { name: 'Réactiver la mesure' }))
        .toExist()
    }),
  )

  it.effect('the privacy notice says when the refusal could not be kept', () =>
    Effect.gen(function* () {
      const s = yield* sceneOf({
        ...initialModel,
        position: CONTACT_POSITION,
        audienceMeasurement: 'Unsaved',
      })
      carouselsMounted(s)
        .expect(
          text(
            'Ce navigateur n’a pas pu enregistrer votre choix : la mesure reste active.',
          ),
        )
        .toExist()
        .expect(
          role('button', { name: 'Désactiver la mesure sur cet appareil' }),
        )
        .toExist()
    }),
  )

  it.effect('the privacy notice follows the language', () =>
    Effect.gen(function* () {
      const s = yield* sceneOf({
        ...initialModel,
        language: 'en',
        position: CONTACT_POSITION,
      })
      carouselsMounted(s)
        .expect(text('Privacy'))
        .toExist()
        .expect(text('that I run myself'))
        .toExist()
        .expect(text('in Frankfurt'))
        .toExist()
        .expect(text('hosted by Fly.io and its database by Neon'))
        .toExist()
        .expect(text('kept for six months'))
        .toExist()
        .expect(text('Umami Software, Inc.'))
        .toBeAbsent()
        .expect(
          role('button', { name: 'Turn the measurement off on this device' }),
        )
        .toExist()
    }),
  )

  it.effect(
    'each logo overlay links to the official website in a new tab',
    () =>
      Effect.gen(function* () {
        const s = yield* sceneOf({
          ...initialModel,
          position: TECHNOLOGIES_POSITION,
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
    position: {
      column: ARTICLES_COLUMN,
      row: articleRow(DOMAIN_DRIVEN_DESIGN),
    },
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
        .expect(
          Locator.inside(
            section('Domain-Driven Design, du post-it au code'),
            diagrams,
          ),
        )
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

describe('formulas', () => {
  const riemannArticle: Model = {
    ...initialModel,
    position: { column: ARTICLES_COLUMN, row: articleRow(RIEMANN_HYPOTHESIS) },
  }
  // A formula is found by its name: what a screen reader says of it.
  const formula = (name: string) =>
    Locator.and(
      Locator.className('math'),
      Locator.attr('role', 'img'),
      Locator.attr('aria-label', name),
    )
  const zetaSeries = formula('ζ(s) = ∑_(n=1)^∞ 1/(n^s)')

  it.effect('a formula is one image, named in plain characters', () =>
    Effect.gen(function* () {
      const s = yield* sceneOf(riemannArticle)
      articleMounted(s)
        .expect(zetaSeries)
        .toHaveCount(1)
        // On its own lines, it scrolls sideways when it is wider than the
        // column, and swipes inside it stay in the formula.
        .expect(
          Locator.inside(
            Locator.and(
              Locator.className('math-display'),
              Locator.attr('data-code-scroll', ''),
            ),
            zetaSeries,
          ),
        )
        .toExist()
        // The sum carries its limits, the fraction its bar.
        .expect(Locator.inside(zetaSeries, Locator.className('math-limits')))
        .toHaveCount(1)
        .expect(Locator.inside(zetaSeries, Locator.className('math-bar')))
        .toHaveCount(1)
        .expect(Locator.inside(zetaSeries, Locator.tag('sup')))
        .toHaveText('s')
    }),
  )

  it.effect('a formula sits in a line of text', () =>
    Effect.gen(function* () {
      const s = yield* sceneOf(riemannArticle)
      articleMounted(s)
        .expect(
          Locator.inside(
            Locator.tag('p'),
            formula('Γ(1) = ∫_0^(+∞) e^(−t) dt = 1'),
          ),
        )
        .toExist()
    }),
  )

  it.effect('an integral sign is tall, and taller in a displayed formula', () =>
    Effect.gen(function* () {
      const s = yield* sceneOf(riemannArticle)
      const gamma = formula('Γ(x) = ∫_0^(+∞) t^(x−1) e^(−t) dt')
      const gammaOfOne = formula('Γ(1) = ∫_0^(+∞) e^(−t) dt = 1')
      const integral = Locator.className('math-integral')
      const displayed = Locator.and(integral, Locator.attr('data-display', ''))
      articleMounted(s)
        .expect(Locator.inside(gamma, displayed))
        .toHaveText('∫')
        // Its bounds are set against it: the lower one under its foot.
        .expect(
          Locator.inside(
            gamma,
            Locator.and(
              Locator.className('math-scripted'),
              Locator.attr('data-integral', 'display'),
            ),
          ),
        )
        .toHaveCount(1)
        // A smaller sign has its bounds closer.
        .expect(
          Locator.inside(
            gammaOfOne,
            Locator.and(
              Locator.className('math-scripted'),
              Locator.attr('data-integral', 'text'),
            ),
          ),
        )
        .toHaveCount(1)
        // In a sentence it is a sign of its own too, of another size.
        .expect(Locator.inside(gammaOfOne, integral))
        .toHaveText('∫')
        .expect(Locator.inside(gammaOfOne, displayed))
        .toHaveCount(0)
    }),
  )

  it.effect('delimiters and radicals stretch: they are drawn, not typed', () =>
    Effect.gen(function* () {
      const s = yield* sceneOf(riemannArticle)
      const stirling = formula('n! ∼_(n→+∞) √(2πn) (n/e)^n')
      articleMounted(s)
        .expect(
          Locator.inside(
            stirling,
            Locator.and(
              Locator.tag('svg'),
              Locator.className('math-stretchy'),
              Locator.attr('preserveAspectRatio', 'none'),
              // A drawing inside an image that already has its name.
              Locator.attr('aria-hidden', 'true'),
            ),
          ),
        )
        // The radical and the two parentheses.
        .toHaveCount(3)
        .expect(Locator.inside(stirling, Locator.className('math-radicand')))
        .toHaveCount(1)
        .expect(Locator.inside(stirling, Locator.className('math-scripts')))
        .toHaveText('n')
        // The equivalence holds as n grows: written under its sign.
        .expect(Locator.inside(stirling, Locator.className('math-under')))
        .toHaveText('∼n→+∞')
        // A sign floats above the line, where a word sits on it: what is
        // under it comes closer.
        .expect(
          Locator.inside(
            stirling,
            Locator.and(
              Locator.className('math-under'),
              Locator.attr('data-sign', ''),
            ),
          ),
        )
        .toHaveCount(1)
    }),
  )

  // Its floors hang below one another: the view says so to the stylesheet.
  it.effect('a continued fraction goes down floor by floor', () =>
    Effect.gen(function* () {
      const s = yield* sceneOf({
        ...initialModel,
        position: {
          column: ARTICLES_COLUMN,
          row: articleRow(IRRATIONAL_NUMBERS),
        },
      })
      const golden = formula('φ = 1 + 1/(1 + 1/(1 + 1/(1 + ⋱)))')
      const continued = Locator.and(
        Locator.className('math-frac'),
        Locator.attr('data-continued', ''),
      )
      articleMounted(s)
        .expect(Locator.inside(golden, continued))
        .toHaveCount(3)
        .expect(Locator.className('math-error'))
        .toHaveCount(0)
    }),
  )

  it.effect('no formula is shown as an error', () =>
    Effect.gen(function* () {
      const s = yield* sceneOf(riemannArticle)
      articleMounted(s)
        .expect(Locator.className('math'))
        .toExist()
        .expect(Locator.className('math-error'))
        .toHaveCount(0)
    }),
  )
})

describe('matrices', () => {
  it.effect('a matrix is a grid of cells between two parentheses', () =>
    Effect.gen(function* () {
      const s = yield* sceneOf({
        ...initialModel,
        position: {
          column: ARTICLES_COLUMN,
          row: articleRow(PRINCIPAL_COMPONENTS),
        },
      })
      const covariance = Locator.and(
        Locator.className('math'),
        Locator.attr('aria-label', /^C = \(.*\) = \(10 4; 4 4\)$/),
      )
      const inFormula = (locator: Locator.Locator) =>
        Locator.inside(covariance, locator)
      articleMounted(s)
        .expect(covariance)
        .toHaveCount(1)
        .expect(
          inFormula(
            Locator.and(
              Locator.className('math-table'),
              Locator.attr('data-kind', 'pmatrix'),
            ),
          ),
        )
        .toHaveCount(2)
        .expect(inFormula(Locator.className('math-stretchy')))
        .toHaveCount(4)
        .expect(inFormula(Locator.className('math-error')))
        .toHaveCount(0)
    }),
  )
})

describe('tables', () => {
  it.effect('a table names its columns and scrolls inside the page', () =>
    Effect.gen(function* () {
      const s = yield* sceneOf({
        ...initialModel,
        position: {
          column: ARTICLES_COLUMN,
          row: articleRow(PERCEPTRON_TO_XOR),
        },
      })
      // Every article is in the page: these are the tables of this one.
      const inArticle = (locator: Locator.Locator) =>
        Locator.inside(section(titleOf(PERCEPTRON_TO_XOR)), locator)
      const tables = inArticle(
        Locator.and(
          Locator.className('table-scroll'),
          Locator.attr('data-code-scroll', ''),
        ),
      )
      articleMounted(s)
        .expect(tables)
        .toHaveCount(2)
        .expect(Locator.inside(tables, role('columnheader', { name: 'XOR' })))
        .toHaveCount(1)
        .expect(
          inArticle(
            Locator.and(Locator.tag('th'), Locator.attr('scope', 'col')),
          ),
        )
        .toHaveCount(7)
        // The truth table (4 lines) and the times (4 lines), under a header.
        .expect(Locator.inside(tables, role('row')))
        .toHaveCount(10)
    }),
  )
})

describe('networks', () => {
  it.effect('a network is one described image of circles and arrows', () =>
    Effect.gen(function* () {
      const s = yield* sceneOf({
        ...initialModel,
        position: {
          column: ARTICLES_COLUMN,
          row: articleRow(PERCEPTRON_TO_XOR),
        },
      })
      const network = Locator.className('network')
      const inNetwork = (name: string) =>
        Locator.inside(network, Locator.className(name))
      const written = (name: string, words: string) =>
        Locator.inside(
          network,
          Locator.and(Locator.className(name), text(words)),
        )
      articleMounted(s)
        .expect(
          Locator.inside(
            network,
            Locator.and(
              Locator.attr('role', 'img'),
              Locator.attr('aria-label', /entrées.*sortie/),
            ),
          ),
        )
        .toHaveCount(1)
        .expect(Locator.inside(network, Locator.tag('figcaption')))
        .toHaveCount(1)
        .expect(inNetwork('network-node'))
        .toHaveCount(5)
        .expect(inNetwork('network-edge'))
        .toHaveCount(6)
        .expect(inNetwork('network-head'))
        .toHaveCount(6)
        .expect(inNetwork('network-weight'))
        .toHaveCount(6)
        .expect(inNetwork('network-bias'))
        .toHaveCount(3)
        .expect(inNetwork('network-name'))
        .toHaveCount(5)
        .expect(inNetwork('network-layer'))
        .toHaveCount(3)
        // The inputs, which the article calls dashed.
        .expect(
          Locator.inside(
            network,
            Locator.and(
              Locator.className('network-node'),
              Locator.attr('data-input', ''),
            ),
          ),
        )
        .toHaveCount(2)
        .expect(written('network-layer', 'Couche cachée'))
        .toHaveAttribute('style', /left:/)
        .expect(written('network-name', 'h1'))
        .toHaveAttribute('style', /left:.*top:/)
        .expect(written('network-weight', 'w12'))
        .toHaveAttribute('style', /left:.*top:/)
        .expect(written('network-bias', 'b2'))
        .toHaveAttribute('style', /left:.*top:/)
    }),
  )
})

describe('plots', () => {
  const riemannArticle: Model = {
    ...initialModel,
    position: { column: ARTICLES_COLUMN, row: articleRow(RIEMANN_HYPOTHESIS) },
  }
  const plots = Locator.className('plot')
  const plotCalled = (caption: string) =>
    Locator.make(`the plot captioned "${caption}"`, root =>
      Locator.all(root, plots).filter(
        plot =>
          Locator.all(
            plot,
            Locator.and(Locator.tag('figcaption'), text(caption)),
          ).length > 0,
      ),
    )
  const gammaPlot = plotCalled("La fonction Gamma sur l'axe réel")
  const planePlot = plotCalled('Les zéros de dzêta dans le plan complexe')

  it.effect('a plot is one described image, with a caption', () =>
    Effect.gen(function* () {
      const s = yield* sceneOf(riemannArticle)
      articleMounted(s)
        .expect(
          Locator.inside(
            section('De la factorielle à l’hypothèse de Riemann'),
            plots,
          ),
        )
        .toHaveCount(6)
        .expect(gammaPlot)
        .toHaveCount(1)
        .expect(
          Locator.inside(
            gammaPlot,
            Locator.and(
              Locator.attr('role', 'img'),
              Locator.attr('aria-label', /Gamma.*factorielle/),
            ),
          ),
        )
        .toHaveCount(1)
    }),
  )

  it.effect('the curve is an SVG path; dots and words are placed over it', () =>
    Effect.gen(function* () {
      const s = yield* sceneOf(riemannArticle)
      articleMounted(s)
        .expect(
          Locator.inside(
            gammaPlot,
            Locator.and(Locator.tag('path'), Locator.className('plot-curve')),
          ),
        )
        .toHaveCount(1)
        // 0!, 1!, 2! and 3!, and Γ(3/2).
        .expect(Locator.inside(gammaPlot, Locator.className('plot-dot')))
        .toHaveCount(5)
        .expect(
          Locator.inside(
            gammaPlot,
            Locator.and(Locator.className('plot-label'), text('3! = 6')),
          ),
        )
        .toExist()
        .expect(
          Locator.inside(
            gammaPlot,
            Locator.and(Locator.className('plot-tick-x'), text('−2')),
          ),
        )
        .toHaveAttribute('style', /left:/)
    }),
  )

  it.effect('an area and a double arrow are drawn on the Gaussian', () =>
    Effect.gen(function* () {
      const s = yield* sceneOf({
        ...initialModel,
        position: {
          column: ARTICLES_COLUMN,
          row: articleRow(PRINCIPAL_COMPONENTS),
        },
      })
      articleMounted(s)
        .expect(Locator.className('plot-under'))
        .toHaveCount(1)
        .expect(Locator.className('plot-span'))
        .toHaveCount(2)
        .expect(Locator.className('plot-span-heads'))
        .toHaveCount(2)
    }),
  )

  it.effect(
    'the critical strip is a band, the critical line a dashed line',
    () =>
      Effect.gen(function* () {
        const s = yield* sceneOf(riemannArticle)
        articleMounted(s)
          .expect(Locator.inside(planePlot, Locator.className('plot-band')))
          .toHaveCount(1)
          .expect(
            Locator.inside(
              planePlot,
              Locator.and(
                Locator.className('plot-rule'),
                Locator.attr('data-stroke', 'dashed'),
              ),
            ),
          )
          .toHaveCount(1)
          // The pole at 1 is a hollow dot.
          .expect(
            Locator.inside(
              planePlot,
              Locator.and(
                Locator.className('plot-dot'),
                Locator.attr('data-open', ''),
              ),
            ),
          )
          .toHaveCount(1)
      }),
  )
})

describe('code blocks', () => {
  const dddArticle: Model = {
    ...initialModel,
    position: {
      column: ARTICLES_COLUMN,
      row: articleRow(DOMAIN_DRIVEN_DESIGN),
    },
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
