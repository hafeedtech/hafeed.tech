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

const Segment = Schema.NonEmptyString.check(Schema.makeFilter(isSegment))

// What may be added to a name or to a number: often nothing.
const Affix = Schema.Union([Schema.Literal(''), Segment])

// A real name with something before or after it, or any other name.
const Name = Schema.Union([
  Schema.Tuple([
    Affix,
    Schema.Literals([
      ...Array.map(ROLES, role => role.id),
      ...Array.map(ARTICLES, article => article.slug),
    ]),
    Affix,
  ]),
  Schema.Tuple([Segment]),
])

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
    [Name],
    ([parts]) => {
      const name = parts.join('')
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

  // Every column has a first row: `#/column/0` is a link.
  const LegacyColumn = Schema.Int.check(
    Schema.isBetween({ minimum: 0, maximum: 5 }),
  )

  // `Number` reads some of these next to a digit: ` 1`, `+1`, `0x1`, `1.0`.
  const Noise = Schema.Union([
    Schema.Literals([' ', '+', '-', '.', '0x', '.0', 'e0', 'x']),
    Schema.String.check(Schema.makeFilter(text => /\D/.test(text))),
  ])

  it.prop(
    'a legacy hash with something added to an index is ignored',
    [LegacyColumn, Noise],
    ([column, noise]) => {
      expect(Option.isSome(legacyHashToPosition(`#/${column}/0`))).toBe(true)
      const hashes = [
        `#/${noise}${column}/0`,
        `#/${column}${noise}/0`,
        `#/${column}/${noise}0`,
        `#/${column}/0${noise}`,
      ]
      hashes.forEach(hash => {
        expect(legacyHashToPosition(hash), hash).toEqual(Option.none())
      })
    },
  )

  it.prop(
    'a legacy hash with one more segment is ignored',
    [LegacyColumn, Schema.Union([LegacyColumn, Schema.String])],
    ([column, extra]) => {
      const hashes = [`#/${column}/0/${extra}`, `#/${extra}/${column}/0`]
      hashes.forEach(hash => {
        expect(legacyHashToPosition(hash), hash).toEqual(Option.none())
      })
    },
  )

  it.prop(
    'a hash that starts with a letter is ignored',
    [Schema.String],
    ([hash]) => {
      expect(legacyHashToPosition(`#x${hash}`)).toEqual(Option.none())
    },
  )
})
