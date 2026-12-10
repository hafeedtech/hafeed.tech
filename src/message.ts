import { Schema } from 'effect'
import { UiSchema } from 'effect/ui'

import { Language } from './content'
import { Direction } from './grid'
import { LogoKind } from './logos'
import { AppRoute } from './route'
import { Theme, ThemePreference } from './theme'

export const Message = UiSchema.TaggedEnum({
  PressedKey: { key: Schema.String },
  PressedScrollKey: { key: Schema.String },
  ScrolledArticle: { progress: Schema.Number },
  Wheeled: { deltaX: Schema.Number, deltaY: Schema.Number },
  StartedTouch: {
    x: Schema.Number,
    y: Schema.Number,
    canScrollUp: Schema.Boolean,
    canScrollDown: Schema.Boolean,
    // In a carousel or a wide code block: a sideways swipe scrolls it.
    isInHorizontalScroller: Schema.Boolean,
  },
  EndedTouch: { x: Schema.Number, y: Schema.Number },
  CancelledTouch: {},
  ClickedArrow: { direction: Direction },
  ClickedLanguageToggle: {},
  ClickedBrand: {},
  ElapsedBrandReplayInterval: {},
  // The card behind the name on the home panel (a kit `Popover`).
  RequestedOpenNameCard: {},
  RequestedCloseNameCard: {},
  ClickedLogo: { kind: LogoKind, id: Schema.String },
  ClickedCarouselPause: {},
  ClickedSkipToContent: {},
  PressedTerminalToggle: {},
  EnteredKonamiCode: {},
  ChangedTerminalInput: { value: Schema.String },
  PressedTerminalKey: { key: Schema.String, ctrlKey: Schema.Boolean },
  ClickedTerminalClose: {},
  ClickedTerminalScreen: {},
  ClickedCarouselStep: {
    kind: LogoKind,
    direction: Schema.Literals(['Previous', 'Next']),
  },
  ClickedCloseLogoDetail: {},
  // The Copy button of a code block in an article.
  ClickedCopyCode: { id: Schema.String, code: Schema.String },
  SucceededCopyCode: { id: Schema.String },
  FailedCopyCode: { id: Schema.String },
  CompletedWaitForCopyFeedback: { id: Schema.String },
  ClickedThemeToggle: {},
  // The button of the privacy notice that refuses the audience measurement,
  // or accepts it again.
  ClickedAudienceMeasurementToggle: {},
  SucceededSaveAudienceMeasurement: { isRefused: Schema.Boolean },
  FailedSaveAudienceMeasurement: { isRefused: Schema.Boolean },
  ChangedSystemTheme: { theme: Theme },
  // A plain click on a link to a page of the site.
  ClickedLink: { route: AppRoute },
  // Back/forward, or a link the Router followed itself.
  ChangedRoute: { route: AppRoute },
  // A `#hash` typed in the address bar of an open page.
  ChangedHash: { hash: Schema.String },
  LoadedBrowserState: {
    hash: Schema.String,
    language: Language,
    themePreference: ThemePreference,
    isAudienceMeasurementRefused: Schema.Boolean,
  },
  CompletedWaitForWheelCooldown: {},
  CompletedMeasureReadingProgress: { progress: Schema.Number },
})
export type Message = typeof Message.Type
