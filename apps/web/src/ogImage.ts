// The image of a page when it is shared on a network or listed by a search
// engine (`og:image`): one per page, in French like the page served. This
// module says what is written on it. scripts/draw-og-images.mjs draws it, by
// hand and not at build time, and keeps the texts it drew in ogImages.json: a
// test compares them with these, and says when to draw again.

import { IDENTITY, localize } from './content'
import { HOME, type Position, isSamePosition } from './grid'
import { pageName, pageTitle, sectionLabel } from './markdown'
import { positionToPath } from './route'

export const OG_IMAGE_WIDTH = 1200
export const OG_IMAGE_HEIGHT = 630

export type OgCard = Readonly<{
  // Its path on the site, and under public/.
  image: string
  section: string
  title: string
}>

export const ogCard = (position: Position): OgCard => {
  if (isSamePosition(position, HOME)) {
    return {
      image: '/og/index.png',
      section: IDENTITY.name,
      title: localize('fr', IDENTITY.headline),
    }
  }
  const name = pageName(position, 'fr')
  const title = pageTitle(position, 'fr')
  return {
    image: `/og${positionToPath(position)}.png`,
    // A role or an article is named by its title: its section says the rest.
    section: name === title ? sectionLabel(position, 'fr') : name,
    title,
  }
}

// What the image says, for those who cannot see it.
export const ogImageAlt = ({ section, title }: OgCard): string =>
  `${IDENTITY.domain} — ${section} — ${title}`
