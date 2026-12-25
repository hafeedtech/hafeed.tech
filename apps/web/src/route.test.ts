import { Array, Option, Schema, pipe } from 'effect'

import { describe, expect, it } from '@effect/vitest'

import { ARTICLES, ROLES } from './content'
import { COLUMN_SIZES, Direction, HOME, type Position, move } from './grid'
import {
  SITE_ORIGIN,
  legacyHashToPosition,
  positionToPath,
  urlToPosition,
} from './route'

const isInGrid = ({ column, row }: Position): boolean =>
  pipe(
    Array.get(COLUMN_SIZES, column),
    Option.exists(size => row >= 0 && row < size),
  )

// What `encodeURIComponent` can write as one segment of a path: no half of a
// surrogate pair, and neither `.` nor `..`, which a URL resolves.
const isSegment = (text: string): boolean =>
  text !== '.' && text !== '..' && !/\p{Surrogate}/u.test(text)

describe('properties of the routes', () => {
  it.prop(
    'wherever the arrows lead, the panel has an address that leads back to it',
    [Schema.Array(Direction), Schema.String],
    ([directions, campaign]) => {
      const position = Array.reduce(directions, HOME, move)
      const path = positionToPath(position)
      const query = new URLSearchParams({ utm_campaign: campaign }).toString()

      expect(isInGrid(position)).toBe(true)
      expect(urlToPosition(path)).toEqual(Option.some(position))
      expect(urlToPosition(`${SITE_ORIGIN}${path}?${query}`)).toEqual(
        Option.some(position),
      )
    },
  )

  it.prop(
    'an address that names no role and no article has no panel',
    [Schema.NonEmptyString.check(Schema.makeFilter(isSegment))],
    ([name]) => {
      const segment = encodeURIComponent(name)

      expect(Option.isSome(urlToPosition(`/expertise/${segment}`))).toBe(
        Array.some(ROLES, role => role.id === name),
      )
      expect(Option.isSome(urlToPosition(`/writing/${segment}`))).toBe(
        Array.some(ARTICLES, article => article.slug === name),
      )
    },
  )

  it.prop(
    'a legacy hash leads to a panel of the grid, or nowhere',
    [
      Schema.Int.check(Schema.isBetween({ minimum: 0, maximum: 8 })),
      Schema.Int.check(Schema.isBetween({ minimum: 0, maximum: 12 })),
    ],
    ([column, row]) => {
      expect(
        Option.match(legacyHashToPosition(`#/${column}/${row}`), {
          onNone: () => true,
          onSome: isInGrid,
        }),
      ).toBe(true)
    },
  )

  it.prop('any other hash is ignored', [Schema.String], ([hash]) => {
    expect(legacyHashToPosition(`#x${hash}`)).toEqual(Option.none())
  })
})
