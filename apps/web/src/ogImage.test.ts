import { describe, expect, test } from '@effect/vitest'

import { ARTICLES } from './content'
import { ARTICLES_COLUMN, CONTACT_POSITION, HOME, rolePosition } from './grid'
import { ALL_POSITIONS } from './markdown'
import { OG_IMAGE_HEIGHT, OG_IMAGE_WIDTH, ogCard } from './ogImage'
import drawnCards from './ogImages.json'

// The images of public/og, by path on the site, as `data:` URLs.
const IMAGES = new Map(
  Object.entries(
    import.meta.glob<string>('../public/og/**/*.png', {
      query: '?inline',
      import: 'default',
      eager: true,
    }),
  ).map(([path, url]) => [path.replace('../public', ''), url]),
)

const bytesOf = (dataUrl: string): Uint8Array =>
  Uint8Array.from(atob(dataUrl.replace(/^data:image\/png;base64,/, '')), char =>
    char.charCodeAt(0),
  )

const COMMAND = 'run `node apps/web/scripts/draw-og-images.mjs`'
const CARDS = ALL_POSITIONS.map(ogCard)

describe('the sharing images', () => {
  test('a card says the section of the page, then its title', () => {
    expect(ogCard(rolePosition(0))).toEqual({
      image: '/og/expertise/leadership.png',
      section: 'Expertise',
      title: 'Direction technique',
    })
    expect(ogCard(CONTACT_POSITION)).toEqual({
      image: '/og/contact.png',
      section: 'Contact',
      title: 'Parlons de votre projet.',
    })
    expect(ogCard({ column: ARTICLES_COLUMN, row: ARTICLES.length })).toEqual({
      image: '/og/writing/generative-ai-without-the-hype.png',
      section: 'Articles',
      title: 'L’IA générative en entreprise, sans le battage',
    })
  })

  test('the card of the home page says the name, then the headline', () => {
    expect(ogCard(HOME)).toEqual({
      image: '/og/index.png',
      section: 'Hafid HAFIDI',
      title:
        'Direction technique, architecture & conception de produits numériques',
    })
  })

  test.each(CARDS)('$image is there, 1200 by 630 and light', ({ image }) => {
    expect([...IMAGES.keys()], `${image} is missing: ${COMMAND}`).toContain(
      image,
    )
    const bytes = bytesOf(IMAGES.get(image) ?? '')
    // The header of a PNG gives its width, then its height.
    const header = new DataView(bytes.buffer)
    expect(
      [header.getUint32(16), header.getUint32(20)],
      `${image} has the wrong size: ${COMMAND}`,
    ).toEqual([OG_IMAGE_WIDTH, OG_IMAGE_HEIGHT])
    expect(bytes.length, image).toBeLessThan(300_000)
  })

  // The script writes down the texts it drew.
  test('the images say what the pages say', () => {
    expect(
      drawnCards,
      `the texts have changed since the images were drawn: ${COMMAND}`,
    ).toEqual(CARDS)
  })

  test('no image is left of a page that is gone', () => {
    const drawn = CARDS.map(card => card.image)
    expect(
      [...IMAGES.keys()].filter(image => !drawn.includes(image)),
      `an image is left over: ${COMMAND}`,
    ).toEqual([])
  })
})
