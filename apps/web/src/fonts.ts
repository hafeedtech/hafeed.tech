import { mathGlyphs } from './math'

// The stylesheets of the fonts, asked of Google Fonts by every page.
export const FONT_STYLESHEETS: ReadonlyArray<string> = [
  'https://fonts.googleapis.com/css2?family=Inter+Tight:wght@400;500;600&family=JetBrains+Mono:wght@500;600&family=STIX+Two+Text:ital@0;1&display=swap',
  // The text font of the formulas has no ∫, ∑ or ≤. The maths font that
  // has them is too large to load whole: only the symbols a formula can
  // hold are asked for, a few kilobytes.
  `https://fonts.googleapis.com/css2?family=STIX+Two+Math&text=${encodeURIComponent(mathGlyphs)}&display=swap`,
]
