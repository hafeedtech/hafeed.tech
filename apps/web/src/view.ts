import { Array, Match, Option, pipe } from 'effect'
import { type View } from 'effect/ui'
import { Html } from 'effect/ui/html'
import { Popover } from 'effect/ui/kit'

import {
  type Block,
  type DiagramCell,
  type Inline,
  codeLines,
} from './articleMarkdown'
import {
  articleAt,
  articleBlocks,
  articleMeta,
  articlePosition,
  codeBlockId,
  remainingLabel,
} from './articles'
import { CenterCurrentSection, FocusOnMount, RunLogoCarousel } from './carousel'
import {
  ARTICLES,
  type Article,
  CLIENTS,
  IDENTITY,
  type Language,
  type Localized,
  NAME_CARD,
  ROLES,
  type Role,
  SECTIONS,
  SOCIAL_LINKS,
  SOURCE_CODE_URL,
  type SectionId,
  TECHNOLOGIES,
  displayDomain,
  isPlaceholderLink,
  localize,
} from './content'
import { CNIL_COMPLAINT, NOTE_KIND_NAMES, PRIVACY, UI } from './copy'
import {
  ARTICLES_COLUMN,
  CLIENTS_POSITION,
  CONTACT_POSITION,
  type Direction,
  EXPERTISE_COLUMN,
  EXPERTISE_POSITION,
  HOME,
  type Position,
  TECHNOLOGIES_POSITION,
  WRITING_POSITION,
  canMove,
  columnSize,
  flowSize,
  linearIndex,
  matchExpertiseRow,
  rolePosition,
} from './grid'
import { type Logo, type LogoKind, type SelectedLogo } from './logos'
import { type AudienceMeasurement, type CopyFeedback, type Model } from './main'
import { pageName, sectionLabel } from './markdown'
import { type Delimiter, type MathNode, type MathNodes, mathText } from './math'
import { Message } from './message'
import type { Network } from './network'
import { ListenForPageInput } from './pageInput'
import { ALL_PHOTOS, type Photo, photoFor } from './photos'
import {
  AppRoute,
  SITE_ORIGIN,
  positionToPath,
  positionToRoute,
  urlToRoute,
} from './route'
import { type TerminalLine, promptText } from './terminal'
import { effectiveTheme } from './theme'

type H = Html.H<Message>
type Content = View.Content<Message>
// One child: an element, text, or nothing.
type Input = Content | string | null

// The terminal's command line, for the Commands that focus it and place the
// caret.
export const TerminalInput = Html.ref('TerminalInput', 'input')

// TEXT

const DIRECTION_LABEL: Record<Direction, Localized> = {
  Up: { fr: 'Page précédente', en: 'Previous page' },
  Down: { fr: 'Page suivante', en: 'Next page' },
  Left: { fr: 'Section précédente', en: 'Previous section' },
  Right: { fr: 'Section suivante', en: 'Next section' },
}

const DIRECTION_GLYPH: Record<Direction, string> = {
  Up: '↑',
  Down: '↓',
  Left: '←',
  Right: '→',
}

// HELPERS

const pad = (value: number): string => value.toString().padStart(2, '0')

const eyebrow = (text: string, h: H): Content =>
  h.p.class('eyebrow').children(text)

// A panel opens with the number of its section, the one the bottom bar
// counts ("02 / 04"), and its own name.
const sectionEyebrow = (column: number, name: string, h: H): Content =>
  eyebrow(`${pad(column + 1)} / ${name}`, h)

// The active panel's title is the page's h1 (other panels are inert and
// hidden). It takes focus after a move, so keyboard users keep their place.
const panelTitle = (text: string, h: H): Content =>
  h.h1
    .class('panel-title mt-6')
    .attr('tabindex', '-1')
    .attr('data-panel-heading', '')
    .children(text)

// Arrows are drawn, not typed: iOS shows ↗ ↘ ↖ ↙ as colour emoji, whatever
// the font. One path, turned clockwise from → by the angle of the arrow.
const ARROW_ANGLES: Readonly<Record<string, number>> = {
  '→': 0,
  '↘': 45,
  '↓': 90,
  '↙': 135,
  '←': 180,
  '↖': 225,
  '↑': 270,
  '↗': 315,
}

const NEW_TAB_ARROW_ANGLE = 315

const arrowIcon = (angle: number, h: H): Content =>
  h.svg
    .attr('viewBox', '0 0 16 16')
    .attr('aria-hidden', 'true')
    .class('arrow-icon')
    .children(
      h.path
        .attr('d', 'M2 8 H14 M9 3 L14 8 L9 13')
        .attr('transform', `rotate(${angle} 8 8)`),
    )

// Visually hidden "(new tab)" note and decorative arrow for links that open a
// new tab.
const newTabHint = (language: Language, h: H): ReadonlyArray<Content> => [
  h.span
    .attr('aria-hidden', 'true')
    .class('new-tab-mark')
    .children(arrowIcon(NEW_TAB_ARROW_ANGLE, h)),
  h.span.class('sr-only').children(` ${localize(language, UI.newTab)}`),
]

const lead = (text: string, h: H): Content =>
  h.p.class('lead mt-6').children(text)

// A plain click on a link to a page of the site moves through the grid and
// replaces the URL, as every other move does, rather than letting the Router
// push a history entry. A click with a modifier or another button is left to
// the browser (a new tab or window).
const internalLink = (route: AppRoute, h: H) =>
  h.a
    .attr('href', AppRoute.print(route))
    .on(
      'click',
      ({ button, ctrl, meta, shift, alt }) =>
        button === 0 && !ctrl && !meta && !shift && !alt
          ? Message.ClickedLink({ route })
          : undefined,
      { preventDefault: true },
    )

const panelLink = (position: Position, h: H) =>
  internalLink(positionToRoute(position), h)

// BRAND

type BrandSize = 'Header' | 'Hero'

const BRAND_SIZE_CLASS: Record<BrandSize, string> = {
  Header: 'brand-header',
  Hero: 'brand-hero',
}

const brandAnimationClass = (typingCount: number): string =>
  typingCount === 0
    ? 'typing-initial'
    : typingCount % 2 === 1
      ? 'retype-a'
      : 'retype-b'

const brandView = (size: BrandSize, typingCount: number, h: H): Content =>
  h.span
    .class('brand', BRAND_SIZE_CLASS[size], brandAnimationClass(typingCount))
    .children(
      h.span
        .class('brand-typed')
        .children(
          h.span.class('brand-name').children('hafeed'),
          h.span.class('brand-dot').children('.'),
          h.span.class('brand-tld').children('tech'),
        ),
      h.span.attr('aria-hidden', 'true').class('brand-cursor').children('_'),
    )

// NAME CARD

// The name is a button: resting the mouse on it shows a card about how close
// the first and last names are, gone as soon as the pointer leaves. Pressing
// the name (keyboard, touch) shows it too; Escape or a press elsewhere closes
// it. A kit `Popover` owns the timing, the ARIA, the focus and the placement;
// the open state lives in the Model, so any move through the grid closes the
// card.
// The card is placed under the whole identity block (`NAME_CARD_ANCHOR`), not
// under the name alone, so it never cuts through the headline below the name.
const NAME_CARD_ANCHOR = 'identity'

const nameCardView = (language: Language, isOpen: boolean, h: H): Content =>
  Popover(h, {
    props: {
      open: isOpen,
      id: 'name-card',
      anchor: NAME_CARD_ANCHOR,
      side: 'bottom',
      align: 'start',
      sideOffset: 12,
      collisionPadding: 16,
    },
    onEmit: {
      RequestedOpen: () => Message.RequestedOpenNameCard(),
      RequestedClose: () => Message.RequestedCloseNameCard(),
      Settled: () => undefined,
    },
    view: popover =>
      // A wrapper around the paragraph: the card is a `<div>`, which a `<p>`
      // can't contain.
      h.div.children(
        h.p.class('eyebrow text-ink').children(
          popover
            .trigger({
              element: h.button.class('name-card-trigger'),
              openOnHover: true,
              // Gone as soon as the pointer leaves the name and the card.
              // An unseen bridge (`.name-card::before`) spans the headline
              // between the two, so no longer delay is needed to get across.
              closeDelay: 50,
            })
            .children(
              IDENTITY.name,
              h.span
                .class('sr-only')
                .children(` (${localize(language, UI.aboutName)})`),
            ),
        ),
        popover
          .portal(h.div)
          ?.children(
            popover
              .positioner(h.div)
              .children(
                popover
                  .popup(h.div.class('name-card'))
                  .children(
                    popover
                      .title(h.h2.class('name-card-title'))
                      .children(localize(language, NAME_CARD.title)),
                    h.p.class('name-card-formula').children(NAME_CARD.distance),
                    popover
                      .description(h.p.class('name-card-text'))
                      .children(localize(language, NAME_CARD.body)),
                  ),
              ),
          ),
      ),
  })

// PANELS

const homePanel = (
  language: Language,
  brandTypingCount: number,
  isNameCardOpen: boolean,
  h: H,
): Content =>
  h.div.class('w-full').children(
    h.h1
      .class('leading-none')
      .attr('tabindex', '-1')
      .attr('data-panel-heading', '')
      .children(
        h.button
          .attr('type', 'button')
          .on('click', Message.ClickedBrand())
          .attr('title', localize(language, UI.replayBrand))
          .class('brand-replay')
          .children(brandView('Hero', brandTypingCount, h)),
      ),
    h.div
      .id(NAME_CARD_ANCHOR)
      .class('rule mt-10 grid gap-1 pt-5')
      .children(
        nameCardView(language, isNameCardOpen, h),
        h.p.class('eyebrow').children(localize(language, IDENTITY.headline)),
      ),
    h.p
      .class('lead mt-8 max-w-xl')
      .children(localize(language, IDENTITY.pitch)),
    h.div.class('mt-10 flex flex-wrap gap-3').children(
      panelLink(EXPERTISE_POSITION, h)
        .class('btn btn-primary')
        .children(`${localize(language, UI.discover)} →`),
      panelLink(CONTACT_POSITION, h)
        .class('btn btn-ghost')
        .children(localize(language, UI.contactMe)),
    ),
    h.p
      .class('eyebrow mt-14 flex items-center gap-3')
      .children(
        h.span.attr('aria-hidden', 'true').class('scroll-cue').children('↓'),
        localize(language, UI.scrollHint),
      ),
  )

const rolesOverviewPanel = (language: Language, h: H): Content =>
  h.div.class('w-full').children(
    sectionEyebrow(
      EXPERTISE_COLUMN,
      sectionLabel(EXPERTISE_POSITION, language),
      h,
    ),
    panelTitle(localize(language, UI.rolesTitle), h),
    lead(localize(language, UI.rolesLead), h),
    h.ol.class('index-list mt-10').children(
      Array.map(ROLES, (role, index) =>
        h.li.key(role.id).children(
          panelLink(rolePosition(index), h)
            .class('index-row')
            .children(
              h.span
                .attr('aria-hidden', 'true')
                .class('index-number')
                .children(pad(index + 1)),
              h.span
                .class('index-text')
                .children(
                  h.span
                    .class('index-title')
                    .children(localize(language, role.title)),
                  h.span
                    .class('index-subtitle')
                    .children(localize(language, role.promise)),
                ),
              h.span
                .attr('aria-hidden', 'true')
                .class('index-arrow')
                .children('→'),
            ),
        ),
      ),
    ),
    // The two other pages of the section. Below 640px there is neither a
    // page index nor arrows in the bottom bar: these links are the only way
    // there without going through every role.
    h.p
      .class('eyebrow mt-5 flex flex-wrap items-center gap-x-6 gap-y-1')
      .children(
        h.span(localize(language, UI.seeAlso)),
        Array.map([TECHNOLOGIES_POSITION, CLIENTS_POSITION], position =>
          panelLink(position, h)
            .key(positionToPath(position))
            // Tall enough to be tapped (24px, WCAG 2.5.8).
            .class('text-link inline-flex min-h-6 items-center text-ink')
            .children(`${pageName(position, language)} →`),
        ),
      ),
  )

const rolePanel = (
  language: Language,
  role: Role,
  index: number,
  h: H,
): Content =>
  h.div.class('w-full').children(
    // Its rank is spelled out ("2 sur 4"): there are as many roles as
    // sections, and "02 / 04" is what the bottom bar counts sections with.
    sectionEyebrow(
      EXPERTISE_COLUMN,
      `${localize(language, UI.rolesEyebrow)} — ${index + 1} ${localize(language, UI.of)} ${ROLES.length}`,
      h,
    ),
    panelTitle(localize(language, role.title), h),
    h.p
      .class('mt-6 max-w-xl text-xl leading-snug text-pretty sm:text-2xl')
      .children(localize(language, role.promise)),
    h.h2.class('eyebrow mt-12').children(localize(language, UI.whatYouGet)),
    h.ul
      .class('rule-list mt-4')
      .children(
        Array.map(role.benefits, benefit => h.li(localize(language, benefit))),
      ),
    h.p.class('eyebrow mt-8').children(
      pipe(
        role.keywords,
        Array.map(keyword => localize(language, keyword)),
        Array.join(' — '),
      ),
    ),
  )

// LOGO CAROUSEL

type CarouselItem = Readonly<{
  id: string
  name: string
  maybeSector: Option.Option<Localized>
  description: Localized
  logo: Logo
  url: string
  // Shown beside the logo, unless the logo already spells the name out.
  showName: boolean
}>

const technologyItems: ReadonlyArray<CarouselItem> = Array.map(
  TECHNOLOGIES,
  technology => ({
    id: technology.id,
    name: technology.name,
    maybeSector: Option.none(),
    description: technology.description,
    logo: technology.logo,
    url: technology.url,
    // Wordmarks (Effect, Alchemy, MLX) already include the name.
    showName: !technology.logo.isWordmark,
  }),
)

const clientItems: ReadonlyArray<CarouselItem> = Array.map(CLIENTS, client => ({
  id: client.id,
  name: client.name,
  maybeSector: Option.some(client.sector),
  description: client.description,
  logo: client.logo,
  url: client.url,
  showName: false,
}))

const logoMarkView = (logo: Logo, extraClass: string, h: H): Content =>
  h.img
    .attr('src', logo.src)
    .attr('alt', '')
    .class(
      'logo-mark',
      'logo-image',
      logo.invertOnDark && 'invert-on-dark',
      logo.keepTones && 'keep-tones',
      extraClass,
    )
    .attr('decoding', 'async')

const logoTileView = (
  kind: LogoKind,
  item: CarouselItem,
  isClone: boolean,
  h: H,
): Content =>
  h.button
    .attr('type', 'button')
    .on('click', Message.ClickedLogo({ kind, id: item.id }))
    .attr('aria-label', item.name)
    .attr('aria-haspopup', 'dialog')
    .attr(
      isClone ? 'data-logo-tile-clone' : 'data-logo-tile',
      `${kind}-${item.id}`,
    )
    .class('logo-tile')
    .attr('tabindex', isClone ? '-1' : undefined)
    .children(
      logoMarkView(item.logo, '', h),
      item.showName &&
        h.span
          .attr('aria-hidden', 'true')
          .class('logo-name')
          .children(item.name),
    )

const carouselCopyView = (
  kind: LogoKind,
  items: ReadonlyArray<CarouselItem>,
  isClone: boolean,
  h: H,
): Content =>
  h.ul
    .class('marquee-group', isClone && 'marquee-clone')
    .attr('aria-hidden', isClone ? 'true' : undefined)
    .children(
      Array.map(items, item =>
        h.li
          .key(item.id)
          .class('shrink-0')
          .children(logoTileView(kind, item, isClone, h)),
      ),
    )

const carouselControlsView = (
  language: Language,
  kind: LogoKind,
  isCarouselPaused: boolean,
  h: H,
): Content =>
  h.div
    .attr('role', 'group')
    .attr('aria-label', localize(language, UI.carouselControls))
    .class('carousel-controls')
    .children(
      h.button
        .attr('type', 'button')
        .on('click', Message.ClickedCarouselPause())
        .attr('title', localize(language, UI.pauseCarouselLabel))
        .class('text-button carousel-toggle')
        .children(
          // Drawn icons: the ▶ / ❚❚ characters render tiny and uneven
          // depending on the font.
          h.svg
            .attr('viewBox', '0 0 10 12')
            .attr('aria-hidden', 'true')
            .class('carousel-toggle-icon')
            .children(
              h.path.attr(
                'd',
                isCarouselPaused
                  ? 'M1 0.5 L9.5 6 L1 11.5 Z'
                  : 'M0.5 0.5 H3.5 V11.5 H0.5 Z M6.5 0.5 H9.5 V11.5 H6.5 Z',
              ),
            ),
          localize(
            language,
            isCarouselPaused ? UI.playCarousel : UI.pauseCarousel,
          ),
        ),
      h.div.class('arrows').children(
        h.button
          .attr('type', 'button')
          .on(
            'click',
            Message.ClickedCarouselStep({ kind, direction: 'Previous' }),
          )
          .attr('aria-label', localize(language, UI.previousLogos))
          .class('arrow arrow-sm')
          .children('‹'),
        h.button
          .attr('type', 'button')
          .on('click', Message.ClickedCarouselStep({ kind, direction: 'Next' }))
          .attr('aria-label', localize(language, UI.nextLogos))
          .class('arrow arrow-sm')
          .children('›'),
      ),
    )

const logoCarouselView = (
  language: Language,
  kind: LogoKind,
  items: ReadonlyArray<CarouselItem>,
  maybeSelectedLogo: Option.Option<SelectedLogo>,
  isCarouselPaused: boolean,
  h: H,
): Content =>
  h.div.class('mt-10').children(
    h.div
      .class('marquee')
      .attr('data-carousel', kind)
      .attr(
        'data-paused',
        Option.isSome(maybeSelectedLogo) || isCarouselPaused ? 'true' : 'false',
      )
      .onMount(RunLogoCarousel())
      .children(
        h.div
          .class('marquee-track')
          .children(
            carouselCopyView(kind, items, false, h),
            carouselCopyView(kind, items, true, h),
          ),
      ),
    h.div
      .class('carousel-footer')
      .children(
        h.p
          .class('eyebrow carousel-hint')
          .children(
            h.span
              .class('hint-hover')
              .children(localize(language, UI.logoHintHover)),
            h.span
              .class('hint-touch')
              .children(localize(language, UI.logoHintTouch)),
          ),
        carouselControlsView(language, kind, isCarouselPaused, h),
      ),
  )

const itemsOfKind = (kind: LogoKind): ReadonlyArray<CarouselItem> =>
  kind === 'Technology' ? technologyItems : clientItems

// Lucide-style "external link" icon: an open box with an outgoing arrow.
const externalLinkIcon = (h: H): Content =>
  h.svg
    .attr('viewBox', '0 0 24 24')
    .attr('aria-hidden', 'true')
    .class('external-link-icon')
    .children(
      h.path.attr('d', 'M15 3h6v6'),
      h.path.attr('d', 'M10 14 21 3'),
      h.path.attr(
        'd',
        'M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6',
      ),
    )

const officialSiteLinkView = (
  language: Language,
  item: CarouselItem,
  h: H,
): Content =>
  h.div.class('mt-10 flex flex-col items-center gap-3').children(
    h.p.class('eyebrow').children(localize(language, UI.officialSite)),
    h.a
      .attr('href', item.url)
      .attr('target', '_blank')
      .attr('rel', 'noopener noreferrer')
      .attr(
        'aria-label',
        `${localize(language, UI.officialSiteOf)} ${item.name}, ${displayDomain(item.url)} ${localize(language, UI.newTab)}`,
      )
      .class('btn btn-ghost official-site-link')
      .children(displayDomain(item.url), externalLinkIcon(h)),
  )

const logoOverlayView = (model: Model, h: H): Input =>
  pipe(
    model.maybeSelectedLogo,
    Option.flatMap(selected =>
      Array.findFirst(
        itemsOfKind(selected.kind),
        item => item.id === selected.id,
      ),
    ),
    Option.match({
      onNone: () => null,
      onSome: item =>
        h.div
          .id('logo-overlay')
          .attr('role', 'dialog')
          .attr('aria-modal', 'true')
          .attr('aria-labelledby', 'logo-overlay-title')
          .attr('aria-describedby', 'logo-overlay-description')
          .class('logo-overlay')
          .children(
            h.div
              .attr('aria-hidden', 'true')
              .class('logo-overlay-backdrop')
              .on('click', Message.ClickedCloseLogoDetail()),
            h.button
              .id('logo-overlay-close')
              .attr('type', 'button')
              .on('click', Message.ClickedCloseLogoDetail())
              .onMount(FocusOnMount())
              .attr('aria-label', localize(model.language, UI.closeDetail))
              .class('text-button logo-overlay-close')
              .children(`${localize(model.language, UI.closeLabel)} ✕`),
            h.div.class('logo-overlay-body').children(
              h.div
                .class('logo-overlay-mark')
                .children(logoMarkView(item.logo, 'is-colored', h)),
              h.p.class('eyebrow mt-12').children(
                Option.match(item.maybeSector, {
                  onNone: () => localize(model.language, UI.technologyEyebrow),
                  onSome: sector => localize(model.language, sector),
                }),
              ),
              h.h2
                .id('logo-overlay-title')
                .class('panel-title mt-4')
                .children(item.name),
              h.p
                .id('logo-overlay-description')
                .class('lead mt-6 max-w-2xl')
                .children(localize(model.language, item.description)),
              officialSiteLinkView(model.language, item, h),
              h.p
                .class('eyebrow hint-hover mt-12')
                .children(localize(model.language, UI.escapeHint)),
            ),
          ),
    }),
  )

const technologiesPanel = (
  language: Language,
  maybeSelectedLogo: Option.Option<SelectedLogo>,
  isCarouselPaused: boolean,
  h: H,
): Content =>
  h.div
    .class('w-full')
    .children(
      sectionEyebrow(
        TECHNOLOGIES_POSITION.column,
        localize(language, UI.stackEyebrow),
        h,
      ),
      panelTitle(localize(language, UI.stackTitle), h),
      lead(localize(language, UI.stackLead), h),
      logoCarouselView(
        language,
        'Technology',
        technologyItems,
        maybeSelectedLogo,
        isCarouselPaused,
        h,
      ),
    )

const publicationsPanel = (language: Language, h: H): Content =>
  h.div.class('w-full').children(
    sectionEyebrow(ARTICLES_COLUMN, localize(language, UI.articlesEyebrow), h),
    panelTitle(localize(language, UI.publicationsTitle), h),
    lead(localize(language, UI.publicationsLead), h),
    h.ol.class('index-list mt-10').children(
      Array.map(ARTICLES, (article, index) =>
        h.li.key(article.slug).children(
          panelLink(articlePosition(index), h)
            .class('index-row')
            .children(
              h.span
                .attr('aria-hidden', 'true')
                .class('index-number')
                .children(pad(index + 1)),
              h.span
                .class('index-text')
                .children(
                  h.span
                    .class('index-title')
                    .children(localize(language, article.title)),
                  h.span
                    .class('index-subtitle')
                    .children(localize(language, article.summary)),
                  h.span
                    .class('eyebrow mt-3 block')
                    .children(articleMeta(article, language)),
                ),
              h.span
                .attr('aria-hidden', 'true')
                .class('index-arrow')
                .children('→'),
            ),
        ),
      ),
    ),
  )

// FORMULAS
//
// A formula is drawn with HTML elements laid out by CSS (`.math*`): a
// fraction is a small grid, scripts are a column next to their base, and
// what must stretch (the delimiters of `\left … \right`, the radical) is an
// SVG path as tall as what it encloses. Read by a screen reader it is one
// image, named by its LaTeX source.

// One path per delimiter, in a 10 × 24 box stretched to the height of what
// it encloses. The stroke keeps its thickness (`non-scaling-stroke`).
const DELIMITER_PATHS: Readonly<Record<Delimiter, string>> = {
  'paren-open': 'M8 0.5Q0.5 12 8 23.5',
  'paren-close': 'M2 0.5Q9.5 12 2 23.5',
  'bracket-open': 'M8 0.5H3V23.5H8',
  'bracket-close': 'M2 0.5H7V23.5H2',
  'brace-open': 'M8 0.5C3 0.5 7 11.5 2 12C7 12.5 3 23.5 8 23.5',
  'brace-close': 'M2 0.5C7 0.5 3 11.5 8 12C3 12.5 7 23.5 2 23.5',
  bar: 'M5 0V24',
  'floor-open': 'M3 0V23.5H8',
  'floor-close': 'M7 0V23.5H2',
  'ceil-open': 'M8 0.5H3V24',
  'ceil-close': 'M2 0.5H7V24',
  'angle-open': 'M8 0.5L2 12L8 23.5',
  'angle-close': 'M2 0.5L8 12L2 23.5',
}

const RADICAL_PATH = 'M0.5 15L2.5 14L5.5 23L10 0.5'

const stretchyView = (path: string, h: H): Content =>
  h.svg
    .attr('viewBox', '0 0 10 24')
    .attr('preserveAspectRatio', 'none')
    // A drawing inside a formula, which is one image and has its name.
    .attr('aria-hidden', 'true')
    .class('math-stretchy')
    .children(h.path.attr('d', path))

// `∼` or `=`, as opposed to a word such as `lim`.
const isSign = (operator: MathNodes): boolean =>
  Array.every(
    operator,
    node => node._tag === 'Text' && !/\p{L}/u.test(node.text),
  )

// The size of the integral sign that scripts are set against, if it is one.
const integralSize = (base: MathNodes): string | undefined => {
  const [sign, ...others] = base
  return sign?._tag === 'Integral' && others.length === 0
    ? sign.isDisplay
      ? 'display'
      : 'text'
    : undefined
}

const maybeDelimiterView = (
  maybeDelimiter: Option.Option<Delimiter>,
  h: H,
): ReadonlyArray<Content> =>
  Option.match(maybeDelimiter, {
    onNone: () => [],
    onSome: delimiter => [stretchyView(DELIMITER_PATHS[delimiter], h)],
  })

const maybeMathNodesView = (
  maybeNodes: Option.Option<MathNodes>,
  h: H,
): ReadonlyArray<Input> =>
  Option.match(maybeNodes, {
    onNone: () => [],
    onSome: nodes => mathNodesView(nodes, h),
  })

const mathNodeView = (node: MathNode, h: H): Input =>
  Match.value(node).pipe(
    Match.tag('Text', ({ text }) => text),
    Match.tag('Italic', ({ text }) => h.i(text)),
    Match.tag('Words', ({ text }) => h.span.class('math-words').children(text)),
    Match.tag('Big', ({ text }) => h.span.class('math-big').children(text)),
    Match.tag('Integral', ({ text, isDisplay }) =>
      h.span
        .class('math-integral')
        .attr('data-display', isDisplay ? '' : undefined)
        .children(text),
    ),
    Match.tag('Sup', ({ nodes }) => h.sup(mathNodesView(nodes, h))),
    Match.tag('Sub', ({ nodes }) => h.sub(mathNodesView(nodes, h))),
    // The column of scripts is as tall as the base: the exponent is at its
    // top, the index at its bottom.
    Match.tag('Scripts', ({ base, sub, sup }) =>
      h.span
        .class('math-scripted')
        // The bounds of an integral follow its slant: the lower one goes
        // under its foot.
        .attr('data-integral', integralSize(base))
        .children(
          h.span.children(mathNodesView(base, h)),
          h.span
            .class('math-scripts')
            .children(
              h.span.children(maybeMathNodesView(sup, h)),
              h.span.children(maybeMathNodesView(sub, h)),
            ),
        ),
    ),
    Match.tag('Limits', ({ operator, isWord, lower, upper }) =>
      // "lim" stays on the line, its limit below it. A symbol is centred on
      // the line, between its two limits.
      isWord && Option.isNone(upper)
        ? h.span
            .class('math-under')
            .attr('data-sign', isSign(operator) ? '' : undefined)
            .children(
              h.span.children(mathNodesView(operator, h)),
              h.span.class('math-limit').children(maybeMathNodesView(lower, h)),
            )
        : h.span
            .class('math-limits')
            .children(
              h.span.class('math-limit').children(maybeMathNodesView(upper, h)),
              h.span.children(mathNodesView(operator, h)),
              h.span.class('math-limit').children(maybeMathNodesView(lower, h)),
            ),
    ),
    Match.tag(
      'Fraction',
      ({ numerator, denominator, isDisplay, hasBar, isContinued }) =>
        h.span
          .class('math-frac')
          .attr('data-display', isDisplay ? '' : undefined)
          .attr('data-continued', isContinued === true ? '' : undefined)
          .children(
            h.span.children(mathNodesView(numerator, h)),
            h.span.class(hasBar ? 'math-bar' : 'math-gap'),
            h.span.children(mathNodesView(denominator, h)),
          ),
    ),
    Match.tag('Root', ({ radicand }) =>
      h.span
        .class('math-root')
        .children(
          stretchyView(RADICAL_PATH, h),
          h.span.class('math-radicand').children(mathNodesView(radicand, h)),
        ),
    ),
    Match.tag('Overline', ({ nodes }) =>
      h.span.class('math-over').children(mathNodesView(nodes, h)),
    ),
    Match.tag('Fenced', ({ open, close, nodes }) =>
      h.span
        .class('math-fenced')
        .children(
          maybeDelimiterView(open, h),
          h.span.children(mathNodesView(nodes, h)),
          maybeDelimiterView(close, h),
        ),
    ),
    Match.tag('Table', ({ kind, columns, rows }) =>
      h.span
        .class('math-table')
        .attr('data-kind', kind)
        .style({ '--math-columns': `${columns}` })
        .children(
          Array.flatMap(rows, row =>
            Array.map(row, (cell, column) =>
              h.span
                .attr('data-side', column % 2 === 0 ? 'end' : 'start')
                .children(mathNodesView(cell, h)),
            ),
          ),
        ),
    ),
    // What the reader of formulas did not understand, as it was written.
    Match.tag('Error', ({ text }) => h.span.class('math-error').children(text)),
    Match.exhaustive,
  )

const mathNodesView = (nodes: MathNodes, h: H): ReadonlyArray<Input> =>
  Array.map(nodes, node => mathNodeView(node, h))

// A formula is one image. Its name is the formula in plain characters
// (`x^2`, `1/2`, `√π`), which a screen reader says in the language of its
// listener; the LaTeX source would be spelled out, backslashes included.
const mathView = (source: string, nodes: MathNodes, h: H): Content =>
  h.span
    .class('math')
    .attr('role', 'img')
    .attr('aria-label', mathText(nodes) || source)
    .children(mathNodesView(nodes, h))

const inlineView = (language: Language, inline: Inline, h: H): Input =>
  Match.value(inline).pipe(
    Match.tag('Text', ({ text }) => text),
    Match.tag('Strong', ({ text }) => h.strong(text)),
    Match.tag('Emphasis', ({ text }) => h.em(text)),
    Match.tag('Code', ({ text }) => h.code(text)),
    Match.tag('Math', ({ text, nodes }) => mathView(text, nodes, h)),
    // The dot of colour next to the words is drawn by CSS.
    Match.tag('Swatch', ({ kind, text }) =>
      h.strong.class('swatch').attr('data-kind', kind).children(text),
    ),
    Match.tag('Link', ({ text, url }) =>
      url.startsWith('http')
        ? h.a
            .attr('href', url)
            .class('text-link')
            .attr('target', '_blank')
            .attr('rel', 'noopener')
            .children(text, newTabHint(language, h))
        : internalLink(urlToRoute(url), h)
            .attr('href', url)
            .class('text-link')
            .children(text),
    ),
    Match.exhaustive,
  )

const inlinesView = (
  language: Language,
  inlines: ReadonlyArray<Inline>,
  h: H,
): ReadonlyArray<Input> =>
  Array.map(inlines, inline => inlineView(language, inline, h))

// CODE BLOCKS

// The fence's language as the header names it when the code has no file name.
const CODE_LANGUAGE_NAME: Readonly<Record<string, string>> = {
  typescript: 'TypeScript',
  ts: 'TypeScript',
  javascript: 'JavaScript',
  js: 'JavaScript',
  json: 'JSON',
  css: 'CSS',
  html: 'HTML',
  sh: 'Shell',
  bash: 'Shell',
}

type CodeBlock = Extract<Block, { _tag: 'CodeBlock' }>

const copyButtonText = (
  language: Language,
  maybeOutcome: Option.Option<CopyFeedback['outcome']>,
): string =>
  localize(
    language,
    Option.match(maybeOutcome, {
      onNone: () => UI.copyCode,
      onSome: outcome =>
        outcome === 'Copied' ? UI.codeCopied : UI.codeCopyFailed,
    }),
  )

// A code block: its file name (or language), a Copy button, and the code with
// numbered lines. The numbers are drawn by CSS counters, so neither a
// selection nor the Copy button picks them up. The code scrolls sideways when
// a line is wider than the column; it takes focus so the keyboard can scroll
// it too.
const codeBlockView = (
  language: Language,
  id: string,
  { language: codeLanguage, title, code }: CodeBlock,
  maybeCopyFeedback: Option.Option<CopyFeedback>,
  h: H,
): Content => {
  const heading = Option.getOrElse(
    title,
    () =>
      CODE_LANGUAGE_NAME[codeLanguage] ??
      localize(language, UI.codeFallbackTitle),
  )
  const maybeOutcome = pipe(
    maybeCopyFeedback,
    Option.filter(feedback => feedback.id === id),
    Option.map(feedback => feedback.outcome),
  )
  return h.figure
    .class('code-block')
    .attr('data-code-block', id)
    .children(
      h.figcaption.class('code-title').children(heading),
      h.button
        .attr('type', 'button')
        .class('code-copy')
        // Idle, the name says which code it copies; after a click the button
        // reads as what it shows ("Copié").
        .attr(
          'aria-label',
          Option.isNone(maybeOutcome)
            ? `${localize(language, UI.copyCodeLabel)}${heading}`
            : undefined,
        )
        .attr(
          'data-outcome',
          Option.getOrElse(maybeOutcome, () => undefined),
        )
        .on('click', Message.ClickedCopyCode({ id, code }))
        .children(copyButtonText(language, maybeOutcome)),
      h.pre
        .attr('tabindex', '0')
        .attr('data-code-scroll', '')
        .class('code-scroll')
        .children(
          h.code.children(
            Array.intersperse(
              Array.map(codeLines(code), (line): Input =>
                h.span.class('code-line').children(line),
              ),
              '\n',
            ),
          ),
        ),
    )
}

type Diagram = Extract<Block, { _tag: 'Diagram' }>

// In a narrow note, French punctuation must not start a line on its own.
const unbreakable = (text: string): string =>
  text.replace(/ ([:;?!»])/g, '\u00a0$1').replace(/« /g, '«\u00a0')

const diagramCellView = (language: Language, cell: DiagramCell, h: H): Input =>
  Match.value(cell).pipe(
    Match.tag('Empty', () => h.span.class('diagram-cell')),
    Match.tag('Connector', ({ text: connector }) =>
      h.span.class('diagram-cell diagram-connector').children(
        // `+` and `=` stay text.
        pipe(
          Option.fromNullishOr(ARROW_ANGLES[connector]),
          Option.match({
            onNone: (): Input => connector,
            onSome: angle => arrowIcon(angle, h),
          }),
        ),
      ),
    ),
    Match.tag('Label', ({ text: label }) =>
      h.span.class('diagram-cell diagram-label').children(unbreakable(label)),
    ),
    Match.tag('Note', ({ kind, text: note }) =>
      h.span
        .class('diagram-cell note')
        .attr('data-kind', kind)
        .children(
          // Colour never says alone what a note is: its kind is written
          // on it.
          h.span
            .class('note-kind')
            .children(localize(language, NOTE_KIND_NAMES[kind])),
          h.span.class('note-text').children(unbreakable(note)),
        ),
    ),
    Match.exhaustive,
  )

// A diagram: rows of sticky notes on a grid, read as one image (its
// description is the `alt` of the fence), with its caption below. A grid
// wider than the column scrolls sideways, like code, and takes focus so the
// keyboard can scroll it too; the names of the rows stay in place.
const diagramView = (
  language: Language,
  { title, alt, columns, rows }: Diagram,
  h: H,
): Content => {
  const hasLanes = Array.some(rows, row => row.lane !== '')
  const caption = Option.getOrElse(title, () => localize(language, UI.diagram))
  return h.figure.class('diagram').children(
    h.div
      .class('diagram-scroll')
      .attr('tabindex', '0')
      .attr('data-code-scroll', '')
      .attr('role', 'img')
      .attr(
        'aria-label',
        Option.getOrElse(alt, () => caption),
      )
      .children(
        h.div
          .class('diagram-grid')
          .attr('data-lanes', hasLanes ? '' : undefined)
          .style({ '--diagram-columns': `${columns}` })
          .children(
            Array.flatMap(rows, (row): ReadonlyArray<Input> => [
              ...(hasLanes
                ? [h.span.class('diagram-lane').children(row.lane)]
                : []),
              ...Array.map(row.cells, cell =>
                diagramCellView(language, cell, h),
              ),
            ]),
          ),
      ),
    h.figcaption.class('diagram-caption').children(caption),
  )
}

type PlotBlock = Extract<Block, { _tag: 'Plot' }>

const percent = (value: number): string => `${value}%`

// A plot: curves on a pair of axes, read as one image (its description is
// the `alt` of the fence), with its caption below. The SVG holds what
// scales with the plot: the grid, the axes, the curves. What must keep its
// size on a phone is HTML placed over it: the numbers on the axes, the
// names of the curves and the dots.
const plotView = (
  language: Language,
  { title, alt, plot }: PlotBlock,
  h: H,
): Content => {
  const caption = Option.getOrElse(title, () => localize(language, UI.plot))
  return h.figure.class('plot').children(
    h.div
      .class('plot-frame')
      .attr('role', 'img')
      .attr(
        'aria-label',
        Option.getOrElse(alt, () => caption),
      )
      .children(
        h.div.class('plot-area').children(
          h.svg
            .attr('viewBox', `0 0 ${plot.width} ${plot.height}`)
            .class('plot-svg')
            .children(
              Array.map(plot.bands, band =>
                h.rect
                  .class('plot-band')
                  .attr('x', `${band.x}`)
                  .attr('y', '0')
                  .attr('width', `${band.width}`)
                  .attr('height', `${plot.height}`),
              ),
              Array.map(plot.areas, area =>
                h.path.class('plot-under').attr('d', area),
              ),
              h.path.class('plot-grid').attr('d', plot.grid),
              h.path.class('plot-axis').attr('d', plot.axes),
              Array.map(plot.rules, rule =>
                h.path
                  .class('plot-rule')
                  .attr('data-stroke', rule.stroke)
                  .attr('d', rule.path),
              ),
              Array.map(plot.curves, curve =>
                h.path
                  .class('plot-curve')
                  .attr('data-stroke', curve.stroke)
                  .attr('d', curve.path),
              ),
              Array.flatMap(plot.spans, span => [
                h.path.class('plot-span').attr('d', span.path),
                h.path.class('plot-span-heads').attr('d', span.heads),
              ]),
            ),
          Array.map(plot.xTicks, tick =>
            h.span
              .class('plot-tick plot-tick-x')
              .style({ left: percent(tick.position) })
              .children(tick.text),
          ),
          Array.map(plot.yTicks, tick =>
            h.span
              .class('plot-tick plot-tick-y')
              .style({ top: percent(tick.position) })
              .children(tick.text),
          ),
          h.span.class('plot-name plot-name-x').children(plot.xName),
          h.span.class('plot-name plot-name-y').children(plot.yName),
          Array.map(plot.dots, dot =>
            h.span
              .class('plot-dot')
              .attr('data-open', dot.isOpen ? '' : undefined)
              .style({ left: percent(dot.left), top: percent(dot.top) }),
          ),
          Array.map(plot.labels, label =>
            h.span
              .class('plot-label')
              .attr('data-anchor', label.anchor)
              .style({ left: percent(label.left), top: percent(label.top) })
              .children(label.text),
          ),
        ),
      ),
    h.figcaption.class('diagram-caption').children(caption),
  )
}

type NetworkBlock = Extract<Block, { _tag: 'Network' }>

// A neural network: circles in columns and the arrows between them, read as
// one image (its description is the `alt` of the fence), with its caption
// below. As in a plot, the SVG holds what scales with the drawing, and the
// words are HTML placed over it.
const networkView = (
  language: Language,
  { title, alt, network }: NetworkBlock,
  h: H,
): Content => {
  const caption = Option.getOrElse(title, () => localize(language, UI.diagram))
  const written = (
    className: string,
    { nodes, left, top }: Network['weights'][number],
  ): Content =>
    h.span
      .class(`math ${className}`)
      .style({ left: percent(left), top: percent(top) })
      .children(mathNodesView(nodes, h))
  return h.figure.class('network').children(
    h.div
      .class('network-frame')
      .attr('role', 'img')
      .attr(
        'aria-label',
        Option.getOrElse(alt, () => caption),
      )
      .children(
        h.div.class('network-area').children(
          h.svg
            .attr('viewBox', `0 0 ${network.width} ${network.height}`)
            .class('network-svg')
            .children(
              Array.flatMap(network.edges, edge => [
                h.path.class('network-edge').attr('d', edge.path),
                h.path.class('network-head').attr('d', edge.head),
              ]),
              Array.map(network.nodes, node =>
                h.circle
                  .class('network-node')
                  .attr('data-input', node.isInput ? '' : undefined)
                  .attr('cx', `${node.x}`)
                  .attr('cy', `${node.y}`)
                  .attr('r', `${network.radius}`),
              ),
            ),
          Array.map(network.layers, layer =>
            h.span
              .class('network-layer')
              .style({ left: percent(layer.left) })
              .children(layer.name),
          ),
          Array.map(network.nodes, node => written('network-name', node)),
          Array.map(network.weights, weight =>
            written('network-weight', weight),
          ),
          Array.map(network.biases, bias => written('network-bias', bias)),
        ),
      ),
    h.figcaption.class('diagram-caption').children(caption),
  )
}

// Article headings sit under the panel's h1: `##` is h2, `###` is h3.
const blockView = (
  language: Language,
  id: string,
  block: Block,
  maybeCopyFeedback: Option.Option<CopyFeedback>,
  h: H,
): Content =>
  Match.value(block).pipe(
    Match.tag('Heading', ({ level, inlines }) =>
      level === 2
        ? h.h2(inlinesView(language, inlines, h))
        : h.h3(inlinesView(language, inlines, h)),
    ),
    Match.tag('Paragraph', ({ inlines }) =>
      h.p(inlinesView(language, inlines, h)),
    ),
    Match.tag('Quote', ({ inlines }) =>
      h.blockquote(h.p(inlinesView(language, inlines, h))),
    ),
    Match.tag('List', ({ ordered, items }) => {
      const listItems = Array.map(items, item =>
        h.li(inlinesView(language, item, h)),
      )
      return ordered ? h.ol(listItems) : h.ul(listItems)
    }),
    // A table wider than the column scrolls sideways, like code.
    Match.tag('Table', ({ header, rows }) =>
      h.div
        .class('table-scroll')
        .attr('data-code-scroll', '')
        .children(
          h.table.children(
            h.thead.children(
              h.tr.children(
                Array.map(header, cell =>
                  h.th
                    .attr('scope', 'col')
                    .children(inlinesView(language, cell, h)),
                ),
              ),
            ),
            h.tbody.children(
              Array.map(rows, row =>
                h.tr.children(
                  Array.map(row, cell =>
                    h.td.children(inlinesView(language, cell, h)),
                  ),
                ),
              ),
            ),
          ),
        ),
    ),
    Match.tag('CodeBlock', codeBlock =>
      codeBlockView(language, id, codeBlock, maybeCopyFeedback, h),
    ),
    Match.tag('Diagram', diagram => diagramView(language, diagram, h)),
    // A formula wider than the column scrolls sideways, like code.
    Match.tag('Math', ({ source, nodes }) =>
      h.div
        .class('math-display')
        .attr('data-code-scroll', '')
        .children(mathView(source, nodes, h)),
    ),
    Match.tag('Plot', plot => plotView(language, plot, h)),
    Match.tag('Network', network => networkView(language, network, h)),
    Match.exhaustive,
  )

const articlePanel = (
  language: Language,
  article: Article,
  index: number,
  isBodyShown: boolean,
  banner: Input,
  maybeCopyFeedback: Option.Option<CopyFeedback>,
  h: H,
): Content =>
  h.article.class('w-full').children(
    eyebrow(
      // A lone article is not numbered: "01 / 01" says nothing.
      `${ARTICLES.length > 1 ? `${pad(index + 1)} / ${pad(ARTICLES.length)} — ` : ''}${localize(language, UI.articlesEyebrow)} · ${articleMeta(article, language)}`,
      h,
    ),
    panelTitle(localize(language, article.title), h),
    banner,
    lead(localize(language, article.summary), h),
    isBodyShown
      ? h.div
          .class('prose mt-10')
          .children(
            Array.map(articleBlocks(article, language), (block, blockIndex) =>
              blockView(
                language,
                codeBlockId(article, blockIndex),
                block,
                maybeCopyFeedback,
                h,
              ),
            ),
          )
      : null,
    h.div.class('rule mt-12 flex flex-wrap items-center gap-3 pt-6').children(
      panelLink(WRITING_POSITION, h)
        .class('btn btn-ghost')
        .children(`← ${localize(language, UI.allArticles)}`),
      panelLink(CONTACT_POSITION, h)
        .class('btn btn-primary')
        .children(localize(language, UI.contactMe)),
    ),
  )

const clientsPanel = (
  language: Language,
  maybeSelectedLogo: Option.Option<SelectedLogo>,
  isCarouselPaused: boolean,
  h: H,
): Content =>
  h.div
    .class('w-full')
    .children(
      sectionEyebrow(
        CLIENTS_POSITION.column,
        localize(language, UI.clientsEyebrow),
        h,
      ),
      panelTitle(localize(language, UI.clientsTitle), h),
      lead(localize(language, UI.clientsLead), h),
      logoCarouselView(
        language,
        'Client',
        clientItems,
        maybeSelectedLogo,
        isCarouselPaused,
        h,
      ),
    )

const photoCreditsView = (language: Language, h: H): Content =>
  h.details.class('photo-credits').children(
    h.summary
      .class('eyebrow w-fit')
      .children(localize(language, UI.photoCredits)),
    h.p
      .class('mt-3 text-xs text-ink')
      .children(localize(language, UI.photoCreditsIntro)),
    h.figure
      .class('credits-quote')
      .children(
        h.blockquote
          .attr('lang', 'fr')
          .children(
            h.p(`« ${localize(language, UI.parisQuote)} »`),
            language === 'en' &&
              h.p
                .attr('lang', 'en')
                .class('credits-quote-translation')
                .children(localize(language, UI.parisQuoteTranslation)),
          ),
        h.figcaption.class('eyebrow mt-2').children('— Victor Hugo'),
      ),
    h.ul
      .class('mt-3 grid gap-2 text-xs text-muted sm:grid-cols-2 sm:gap-x-6')
      .children(
        Array.map(ALL_PHOTOS, photo =>
          h.li.key(photo.sourceUrl).children(
            h.a
              .attr('href', photo.sourceUrl)
              .attr('target', '_blank')
              .attr('rel', 'noopener')
              .class('text-link')
              .children(
                `${localize(language, photo.place)} — ${photo.author}, ${photo.license}`,
                h.span
                  .class('sr-only')
                  .children(` ${localize(language, UI.newTab)}`),
              ),
          ),
        ),
      ),
  )

const privacyItemView = (
  title: string,
  h: H,
  ...children: ReadonlyArray<Input>
): Content =>
  h.div(h.dt.class('text-ink').children(title), h.dd.children(...children))

// The notice names what src/analytics.ts measures. The button writes, or
// removes, the mark that makes the tracker send nothing (`audienceMeasurement`
// in the Model follows what the browser really kept).
const privacyView = (
  language: Language,
  audienceMeasurement: AudienceMeasurement,
  h: H,
): Content => {
  const say = (key: keyof typeof PRIVACY): string =>
    localize(language, PRIVACY[key])
  return h.details.class('privacy-notice').children(
    h.summary.class('eyebrow w-fit').children(say('title')),
    h.p
      .class('mt-3 max-w-prose text-xs text-ink')
      .children(
        `${say('intro')} ${IDENTITY.name}, `,
        h.a
          .attr('href', `mailto:${IDENTITY.email}`)
          .class('text-link')
          .children(IDENTITY.email),
        '.',
      ),
    h.dl.class('mt-3 grid max-w-prose gap-3 text-xs text-muted').children(
      privacyItemView(say('audienceTitle'), h, say('audienceText')),
      privacyItemView(say('addressTitle'), h, say('addressText')),
      privacyItemView(say('storageTitle'), h, say('storageText')),
      privacyItemView(say('basisTitle'), h, say('basisText')),
      privacyItemView(
        say('refusalTitle'),
        h,
        say('refusalText'),
        h.p
          .attr('role', 'status')
          .class('mt-2 text-ink')
          .children(
            Match.value(audienceMeasurement).pipe(
              Match.when('Measured', () => ''),
              Match.when('Refused', () => say('refused')),
              Match.when('Unsaved', () => say('unsaved')),
              Match.exhaustive,
            ),
          ),
        h.button
          .attr('type', 'button')
          .class('btn btn-ghost mt-2')
          .on('click', Message.ClickedAudienceMeasurementToggle())
          .children(
            audienceMeasurement === 'Refused' ? say('accept') : say('refuse'),
          ),
      ),
      privacyItemView(say('othersTitle'), h, say('othersText')),
      privacyItemView(say('preferencesTitle'), h, say('preferencesText')),
      privacyItemView(say('mailTitle'), h, say('mailText')),
      privacyItemView(
        say('rightsTitle'),
        h,
        `${say('rightsText')} `,
        h.a
          .attr('href', CNIL_COMPLAINT.url)
          .attr('target', '_blank')
          .attr('rel', 'noopener')
          .class('text-link')
          .children(CNIL_COMPLAINT.label, newTabHint(language, h)),
        '.',
      ),
    ),
    h.p.class('eyebrow mt-3').children(say('updated')),
  )
}

const contactPanel = (
  language: Language,
  audienceMeasurement: AudienceMeasurement,
  h: H,
): Content =>
  h.div.class('flex w-full flex-col gap-14').children(
    h.div(
      sectionEyebrow(
        CONTACT_POSITION.column,
        sectionLabel(CONTACT_POSITION, language),
        h,
      ),
      panelTitle(localize(language, UI.contactTitle), h),
      lead(localize(language, UI.contactLead), h),
      h.a
        .attr('href', `mailto:${IDENTITY.email}`)
        .class(
          'text-link mt-10 inline-block text-2xl font-medium tracking-[-0.02em] sm:text-4xl',
        )
        .children(IDENTITY.email),
      h.ul.class('mt-8 flex flex-wrap gap-3').children(
        Array.map(SOCIAL_LINKS, link =>
          h.li(
            h.a
              .attr('href', link.url)
              .attr('target', '_blank')
              .attr(
                'rel',
                isPlaceholderLink(link.url) ? 'noopener' : 'me noopener',
              )
              .class('btn btn-ghost')
              .children(link.label, newTabHint(language, h)),
          ),
        ),
      ),
    ),
    h.div
      .class(
        'rule eyebrow flex flex-col gap-3 pt-5 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between',
      )
      .children(
        h.span(`© ${__BUILD_YEAR__} ${IDENTITY.name}`),
        h.a
          .attr('href', SOURCE_CODE_URL)
          .attr('target', '_blank')
          .attr('rel', 'noopener')
          .class('text-link w-fit text-ink')
          .children(localize(language, UI.sourceCode), newTabHint(language, h)),
        panelLink(HOME, h)
          .class('text-link w-fit text-ink')
          .children(`${localize(language, UI.top)} ↑`),
      ),
    h.div
      .class('flex flex-col gap-5')
      .children(
        privacyView(language, audienceMeasurement, h),
        photoCreditsView(language, h),
      ),
  )

const panelContent = (
  language: Language,
  maybeSelectedLogo: Option.Option<SelectedLogo>,
  isCarouselPaused: boolean,
  brandTypingCount: number,
  isNameCardOpen: boolean,
  maybeCopyFeedback: Option.Option<CopyFeedback>,
  audienceMeasurement: AudienceMeasurement,
  sectionId: SectionId,
  row: number,
  isArticleShown: boolean,
  articleBanner: Input,
  h: H,
): Content =>
  Match.value(sectionId).pipe(
    Match.when('home', () =>
      homePanel(language, brandTypingCount, isNameCardOpen, h),
    ),
    Match.when('expertise', () =>
      matchExpertiseRow(row, {
        onOverview: () => rolesOverviewPanel(language, h),
        onRole: (role, index) => rolePanel(language, role, index, h),
        onTechnologies: () =>
          technologiesPanel(language, maybeSelectedLogo, isCarouselPaused, h),
        onClients: () =>
          clientsPanel(language, maybeSelectedLogo, isCarouselPaused, h),
      }),
    ),
    Match.when('publications', () =>
      pipe(
        Array.get(ARTICLES, row - 1),
        Option.match({
          onNone: () => publicationsPanel(language, h),
          onSome: article =>
            articlePanel(
              language,
              article,
              row - 1,
              isArticleShown,
              articleBanner,
              maybeCopyFeedback,
              h,
            ),
        }),
      ),
    ),
    Match.when('contact', () => contactPanel(language, audienceMeasurement, h)),
    Match.exhaustive,
  )

const panelLabel = (language: Language, column: number, row: number): string =>
  pageName({ column, row }, language)

// PHOTO

const isNear = (position: Position, column: number, row: number): boolean =>
  Math.abs(position.column - column) + Math.abs(position.row - row) <= 1

type FigureLayout = 'Side' | 'Banner'

const FIGURE_CLASS: Record<FigureLayout, string> = {
  Side: 'panel-figure',
  Banner: 'article-banner',
}

const figureView = (
  language: Language,
  photo: Photo,
  layout: FigureLayout,
  isHome: boolean,
  isNearActive: boolean,
  h: H,
): Content =>
  h.figure.class(FIGURE_CLASS[layout]).children(
    h.img
      .attr('src', photo.url)
      // The caption right below names the place.
      .attr('alt', '')
      .class('panel-photo')
      .style({ objectPosition: photo.focus })
      .attr('loading', isHome || isNearActive ? 'eager' : 'lazy')
      .attr('decoding', 'async')
      .attr('fetchpriority', isHome ? 'high' : 'auto')
      .attr('referrerpolicy', 'no-referrer'),
    h.figcaption
      .class('panel-caption')
      .children(
        h.a
          .attr('href', photo.sourceUrl)
          .attr('target', '_blank')
          .attr('rel', 'noopener')
          .children(localize(language, photo.place), newTabHint(language, h)),
      ),
  )

// GRID

const shownRow = (position: Position, column: number): number =>
  column < position.column
    ? flowSize(column) - 1
    : column === position.column
      ? position.row
      : 0

const panelView = (
  model: Model,
  sectionId: SectionId,
  column: number,
  row: number,
  h: H,
): Content => {
  const isActive =
    model.position.column === column && model.position.row === row
  const maybeArticle = articleAt({ column, row })
  const isReading = Option.isSome(maybeArticle)
  // The body of an article is only in the page once it has been opened. All
  // of them in every page would make the pages of the site near copies of one
  // another for a search engine, and up to six times heavier.
  const isArticleShown =
    isActive ||
    Option.exists(maybeArticle, ({ slug }) =>
      model.visitedArticles.includes(slug),
    )
  const maybeFigure = (layout: FigureLayout): Input =>
    Option.match(photoFor(column, row), {
      onNone: () => null,
      onSome: photo =>
        figureView(
          model.language,
          photo,
          layout,
          column === 0,
          isNear(model.position, column, row),
          h,
        ),
    })
  return h.section
    .key(`${column}-${row}`)
    .class(
      isReading
        ? 'panel is-reading'
        : linearIndex({ column, row }) % 2 === 1
          ? 'panel is-flipped'
          : 'panel',
    )
    .attr('aria-label', panelLabel(model.language, column, row))
    .attr('aria-hidden', `${!isActive}`)
    .attr('inert', isActive ? undefined : '')
    .attr('data-active', isActive ? 'true' : 'false')
    .children(
      h.div
        .attr('data-panel-scroll', '')
        .attr(
          'data-reading',
          Option.match(maybeArticle, {
            onNone: () => undefined,
            onSome: article => article.slug,
          }),
        )
        .class('panel-scroll')
        .children(
          h.div
            .class('panel-body')
            .children(
              panelContent(
                model.language,
                model.maybeSelectedLogo,
                model.isCarouselPaused,
                model.brandTypingCount,
                model.isNameCardOpen,
                model.maybeCopyFeedback,
                model.audienceMeasurement,
                sectionId,
                row,
                isArticleShown,
                isReading ? maybeFigure('Banner') : null,
                h,
              ),
            ),
        ),
      isReading ? null : maybeFigure('Side'),
    )
}

const columnView = (
  model: Model,
  sectionId: SectionId,
  column: number,
  h: H,
): Content =>
  h.div
    .key(sectionId)
    .class('column')
    .style({
      left: `${column * 100}vw`,
      transform: `translate3d(0, calc(${-shownRow(model.position, column)} * var(--panel-h)), 0)`,
    })
    .children(
      Array.makeBy(columnSize(column), row =>
        panelView(model, sectionId, column, row, h),
      ),
    )

const trackView = (model: Model, h: H): Content =>
  h.div
    .class('track')
    .style({
      transform: `translate3d(${-model.position.column * 100}vw, 0, 0)`,
    })
    .children(
      Array.map(SECTIONS, (section, column) =>
        columnView(model, section.id, column, h),
      ),
    )

// CHROME

const themeToggleView = (model: Model, h: H): Content => {
  const isDark =
    effectiveTheme(model.themePreference, model.systemTheme) === 'Dark'
  return h.button
    .attr('type', 'button')
    .on('click', Message.ClickedThemeToggle())
    .attr(
      'aria-label',
      localize(model.language, isDark ? UI.switchToLight : UI.switchToDark),
    )
    .class('text-button')
    .children(localize(model.language, isDark ? UI.lightLabel : UI.darkLabel))
}

const languageToggleView = (model: Model, h: H): Content =>
  h.button
    .attr('type', 'button')
    .on('click', Message.ClickedLanguageToggle())
    .class('text-button')
    .children(
      h.span
        .class(model.language === 'fr' ? 'text-ink' : 'text-muted')
        .children('FR'),
      h.span.attr('aria-hidden', 'true').class('text-muted').children(' / '),
      h.span
        .class(model.language === 'en' ? 'text-ink' : 'text-muted')
        .children('EN'),
      h.span
        .class('sr-only')
        .attr('lang', model.language === 'fr' ? 'en' : 'fr')
        .children(` — ${localize(model.language, UI.switchLanguage)}`),
    )

const headerView = (model: Model, h: H): Content =>
  h.header.class('bar bar-top').children(
    h.button
      .attr('type', 'button')
      .on('click', Message.ClickedBrand())
      .class('brand-home')
      .attr('aria-label', localize(model.language, UI.homeLink))
      .children(brandView('Header', model.brandTypingCount, h)),
    h.div
      .class('flex items-center gap-1 sm:gap-4')
      // The language switch sits at the edge: its width never changes, so the
      // theme label ("Sombre" / "Clair") can change length without moving it.
      .children(themeToggleView(model, h), languageToggleView(model, h)),
  )

// Keyed by the current section so the centring mount runs again on change.
const sectionLinksView = (model: Model, h: H): Content =>
  h.nav
    .key(`section-nav-${model.page}-${model.position.column}`)
    .attr('aria-label', localize(model.language, UI.sections))
    .class('section-nav')
    .onMount(CenterCurrentSection())
    .children(
      h.ol.class('flex items-center gap-5 sm:gap-7').children(
        Array.map(SECTIONS, (section, column) => {
          const isCurrent =
            model.page === 'Grid' && model.position.column === column
          return h.li
            .key(section.id)
            .class('shrink-0')
            .children(
              panelLink({ column, row: 0 }, h)
                .class('section-nav-item', isCurrent && 'is-current')
                .attr('aria-current', isCurrent ? 'true' : 'false')
                .children(localize(model.language, section.label)),
            )
        }),
      ),
    )

const pageIndexView = (model: Model, h: H): Input => {
  const size = flowSize(model.position.column)
  return size <= 1
    ? null
    : h.nav
        .attr('aria-label', localize(model.language, UI.panels))
        .class('page-index')
        .children(
          h.ol.class('flex items-center gap-3').children(
            Array.makeBy(size, row => {
              const isCurrent = model.position.row === row
              return h.li.key(`${model.position.column}-${row}`).children(
                panelLink({ column: model.position.column, row }, h)
                  .class('page-index-item', isCurrent && 'is-current')
                  .attr('aria-current', isCurrent ? 'true' : 'false')
                  .attr(
                    'aria-label',
                    `${localize(model.language, UI.pageOf)} ${row + 1} ${localize(model.language, UI.of)} ${size}`,
                  )
                  .children(pad(row + 1)),
              )
            }),
          ),
        )
}

const DIRECTIONS: ReadonlyArray<Direction> = ['Left', 'Up', 'Down', 'Right']

const arrowsView = (model: Model, h: H): Content =>
  h.div.class('arrows').children(
    Array.map(DIRECTIONS, direction =>
      h.button
        .key(`arrow-${direction}`)
        .attr('type', 'button')
        .on('click', Message.ClickedArrow({ direction }))
        .attr(
          'aria-label',
          localize(model.language, DIRECTION_LABEL[direction]),
        )
        // aria-disabled rather than disabled: a focused arrow keeps focus at
        // the edge of the grid.
        .attr('aria-disabled', `${!canMove(model.position, direction)}`)
        .class('arrow')
        .children(DIRECTION_GLYPH[direction]),
    ),
  )

// ARTICLE READING BAR

const articleNeighbourLink = (
  language: Language,
  index: number,
  direction: 'Previous' | 'Next',
  h: H,
): Input =>
  Option.match(Array.get(ARTICLES, index), {
    onNone: () => null,
    onSome: article => {
      const title = localize(language, article.title)
      const label = localize(
        language,
        direction === 'Previous' ? UI.previousArticle : UI.nextArticle,
      )
      const short = localize(
        language,
        direction === 'Previous' ? UI.previousShortFull : UI.nextShortFull,
      )
      return panelLink(articlePosition(index), h)
        .class(`reading-neighbour is-${direction.toLowerCase()}`)
        .attr('title', title)
        .attr('aria-label', `${label} : ${title}`)
        .children(
          direction === 'Previous'
            ? [
                h.span.attr('aria-hidden', 'true').children('←'),
                h.span.class('reading-neighbour-title').children(title),
                h.span.class('reading-neighbour-short').children(short),
              ]
            : [
                h.span.class('reading-neighbour-title').children(title),
                h.span.class('reading-neighbour-short').children(short),
                h.span.attr('aria-hidden', 'true').children('→'),
              ],
        )
    },
  })

const readingBarView = (
  model: Model,
  article: Article,
  index: number,
  h: H,
): Content =>
  h.div.class('bar bar-bottom is-reading').children(
    h.span
      .class('reading-progress')
      // The time left next to it says the same; a live progressbar would
      // make screen readers beep on every scroll step.
      .attr('aria-hidden', 'true')
      .attr('role', 'progressbar')
      .attr('aria-label', localize(model.language, UI.readingProgress))
      .attr('aria-valuemin', '0')
      .attr('aria-valuemax', '100')
      .attr('aria-valuenow', `${model.readingProgress}`)
      .style({ '--reading-progress': `${model.readingProgress / 100}` }),
    panelLink(WRITING_POSITION, h)
      .class('reading-back')
      .children(`← ${localize(model.language, UI.articlesEyebrow)}`),
    h.p
      .class('reading-status')
      .children(
        h.span
          .class('reading-title')
          .children(localize(model.language, article.title)),
        h.span
          .class('reading-remaining')
          .children(
            remainingLabel(article, model.readingProgress, model.language),
          ),
      ),
    h.div.class('bar-end').children(
      // No empty landmark when the article has no neighbour.
      ARTICLES.length > 1
        ? h.nav
            .class('reading-neighbours')
            .attr('aria-label', localize(model.language, UI.articlesEyebrow))
            .children(
              articleNeighbourLink(model.language, index - 1, 'Previous', h),
              articleNeighbourLink(model.language, index + 1, 'Next', h),
            )
        : null,
      arrowsView(model, h),
    ),
  )

const defaultBottomBarView = (model: Model, h: H): Content =>
  h.div
    .class('bar bar-bottom bar-sections')
    .children(
      h.p
        .class('bar-counter')
        .children(
          `${pad(model.position.column + 1)} / ${pad(SECTIONS.length)}`,
        ),
      sectionLinksView(model, h),
      h.div
        .class('bar-end')
        .children(pageIndexView(model, h), arrowsView(model, h)),
    )

const bottomBarView = (model: Model, h: H): Content =>
  Option.match(articleAt(model.position), {
    onSome: article =>
      readingBarView(model, article, model.position.row - 1, h),
    onNone: () => defaultBottomBarView(model, h),
  })

// TERMINAL (easter egg, see src/terminal.ts)

// Ctrl+C copies when text is selected (in the field or the output), and
// only interrupts the line otherwise, as in a real terminal emulator. The
// key's payload has the field's selection; the output's is the page's.
const hasPageSelection = (): boolean =>
  (globalThis.getSelection?.()?.toString() ?? '') !== ''

const terminalKeyMessage = ({
  key,
  ctrl,
  selectionStart,
  selectionEnd,
}: Html.KeyPayload): Message | undefined =>
  ['Enter', 'Tab', 'ArrowUp', 'ArrowDown', 'Escape'].includes(key) ||
  (ctrl &&
    (key.toLowerCase() === 'l' ||
      (key.toLowerCase() === 'c' &&
        selectionStart === selectionEnd &&
        !hasPageSelection())))
    ? Message.PressedTerminalKey({ key, ctrlKey: ctrl })
    : undefined

const terminalLineView = (terminalLine: TerminalLine, h: H): Content =>
  h.div
    .class(`terminal-line is-${terminalLine.kind.toLowerCase()}`)
    .children(terminalLine.text === '' ? ' ' : terminalLine.text)

const terminalView = (model: Model, h: H): Input =>
  Option.match(model.maybeTerminal, {
    onNone: () => null,
    onSome: session =>
      h.div
        .id('terminal')
        .attr('role', 'dialog')
        .attr('aria-modal', 'true')
        .attr('aria-labelledby', 'terminal-title')
        .class('terminal')
        .children(
          h.div.class('terminal-bar').children(
            h.p
              .id('terminal-title')
              .class('terminal-title')
              .children(`${localize(model.language, UI.terminalLabel)} — hsh`),
            h.button
              .attr('type', 'button')
              .on('click', Message.ClickedTerminalClose())
              .attr('aria-label', localize(model.language, UI.terminalClose))
              .class('terminal-close')
              .children('exit ✕'),
          ),
          h.div
            .attr('data-terminal-screen', '')
            .class('terminal-screen')
            .on('click', Message.ClickedTerminalScreen())
            .children(
              h.div
                .attr('role', 'log')
                .class('terminal-log')
                .children(
                  Array.map(session.lines, terminalLine =>
                    terminalLineView(terminalLine, h),
                  ),
                ),
              h.div.class('terminal-prompt').children(
                h.label
                  .attr('for', 'terminal-input')
                  .class('terminal-prompt-text')
                  .children(
                    h.span
                      .class('sr-only')
                      .children(localize(model.language, UI.terminalInput)),
                    h.span
                      .attr('aria-hidden', 'true')
                      .children(promptText(session.cwd)),
                  ),
                h.input
                  .id('terminal-input')
                  .ref(TerminalInput)
                  .attr('type', 'text')
                  .class('terminal-input')
                  .value(session.input)
                  .attr('autocomplete', 'off')
                  .attr('spellcheck', 'false')
                  .attr('autocapitalize', 'off')
                  .on('input', ({ value }) =>
                    Message.ChangedTerminalInput({ value }),
                  )
                  .on('keydown', terminalKeyMessage, { preventDefault: true })
                  .onMount(FocusOnMount()),
              ),
            ),
        ),
  })

// NOT FOUND

const notFoundView = (language: Language, h: H): Content =>
  h.section
    .class('not-found')
    .attr('aria-labelledby', 'not-found-title')
    // Scrolls on short screens; the wheel handler leaves such areas alone.
    .attr('data-panel-scroll', '')
    .children(
      h.div.class('not-found-body').children(
        h.p.attr('aria-hidden', 'true').class('not-found-code').children('404'),
        eyebrow(localize(language, UI.notFoundEyebrow), h),
        h.h1
          .id('not-found-title')
          .attr('tabindex', '-1')
          .class('panel-title mt-6')
          .children(localize(language, UI.notFoundTitle)),
        lead(localize(language, UI.notFoundLead), h),
        h.p
          .class('eyebrow mt-6 normal-case tracking-normal')
          .children(localize(language, UI.terminalHint)),
        h.div.class('mt-10 flex flex-wrap gap-3').children(
          panelLink(HOME, h)
            .class('btn btn-primary')
            .children(`${localize(language, UI.backHome)} →`),
          panelLink(EXPERTISE_POSITION, h)
            .class('btn btn-ghost')
            .children(sectionLabel(EXPERTISE_POSITION, language)),
          panelLink(CONTACT_POSITION, h)
            .class('btn btn-ghost')
            .children(localize(language, UI.contactMe)),
        ),
      ),
    )

const notFoundBottomBarView = (model: Model, h: H): Content =>
  h.div.class('bar bar-bottom').children(sectionLinksView(model, h))

// DOCUMENT

export const documentTitle = (model: Model): string =>
  model.page === 'NotFound'
    ? `${localize(model.language, UI.notFoundDocumentTitle)} — ${IDENTITY.domain}`
    : model.position.column === 0
      ? `${IDENTITY.domain} — ${localize(model.language, IDENTITY.headline)}`
      : `${panelLabel(model.language, model.position.column, model.position.row)} — ${IDENTITY.domain}`

// The 404 page has no canonical URL: it stands for any unknown path.
export const canonicalUrl = (model: Model): Option.Option<string> =>
  model.page === 'NotFound'
    ? Option.none()
    : Option.some(`${SITE_ORIGIN}${positionToPath(model.position)}`)

// VIEW

export const view = (h: H, model: Model): Content => {
  const isOverlayOpen =
    Option.isSome(model.maybeSelectedLogo) || Option.isSome(model.maybeTerminal)
  return h.div
    .class('viewport')
    .onMount(ListenForPageInput())
    .children(
      h.div
        .class('app-contents')
        .attr('inert', isOverlayOpen ? '' : undefined)
        .attr('aria-hidden', `${isOverlayOpen}`)
        .children(
          // A button, not an anchor: the Router would take over `#content`.
          h.button
            .attr('type', 'button')
            .on('click', Message.ClickedSkipToContent())
            .class('skip-link')
            .children(localize(model.language, UI.skipToContent)),
          headerView(model, h),
          h.main
            .id('content')
            .attr('tabindex', '-1')
            .class('content')
            .children(
              model.page === 'NotFound'
                ? notFoundView(model.language, h)
                : trackView(model, h),
            ),
          model.page === 'NotFound'
            ? notFoundBottomBarView(model, h)
            : bottomBarView(model, h),
          h.p
            .attr('aria-live', 'polite')
            .class('sr-only')
            .children(
              model.page === 'NotFound'
                ? localize(model.language, UI.notFoundDocumentTitle)
                : panelLabel(
                    model.language,
                    model.position.column,
                    model.position.row,
                  ),
            ),
          // Says the outcome of a code block's Copy button.
          h.p
            .attr('role', 'status')
            .class('sr-only')
            .children(
              Option.match(model.maybeCopyFeedback, {
                onNone: () => '',
                onSome: ({ outcome }) =>
                  localize(
                    model.language,
                    outcome === 'Copied'
                      ? UI.codeCopiedStatus
                      : UI.codeCopyFailedStatus,
                  ),
              }),
            ),
        ),
      logoOverlayView(model, h),
      terminalView(model, h),
    )
}
