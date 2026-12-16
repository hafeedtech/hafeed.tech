import { Array, Match, Number, Option, Schema, pipe } from 'effect'

import { ARTICLES, ROLES } from './content'

// POSITION

export const Position = Schema.Struct({
  column: Schema.Number,
  row: Schema.Number,
})
export type Position = typeof Position.Type

export const HOME: Position = { column: 0, row: 0 }

export const Direction = Schema.Literals(['Up', 'Down', 'Left', 'Right'])
export type Direction = typeof Direction.Type

// GRID SHAPE

// The main journey (arrows, wheel, swipe). Articles are left out: they are
// opened from the writing panel and read apart.
export const FLOW_COLUMN_SIZES: ReadonlyArray<number> = [
  1,
  1 + ROLES.length,
  1,
  1,
  1,
  1,
]

const ARTICLES_COLUMN = 3

// Every rendered panel, articles included (routes, prerender, Markdown).
export const COLUMN_SIZES: ReadonlyArray<number> = Array.map(
  FLOW_COLUMN_SIZES,
  (size, column) =>
    column === ARTICLES_COLUMN ? size + ARTICLES.length : size,
)

export const LAST_COLUMN = COLUMN_SIZES.length - 1

export const columnSize = (column: number): number =>
  pipe(
    Array.get(COLUMN_SIZES, column),
    Option.getOrElse(() => 1),
  )

const lastRow = (column: number): number => columnSize(column) - 1

export const flowSize = (column: number): number =>
  pipe(
    Array.get(FLOW_COLUMN_SIZES, column),
    Option.getOrElse(() => 1),
  )

const lastFlowRow = (column: number): number => flowSize(column) - 1

export const isInFlow = ({ column, row }: Position): boolean =>
  row < flowSize(column)

export const linearIndex = ({ column, row }: Position): number =>
  pipe(
    FLOW_COLUMN_SIZES,
    Array.take(column),
    Array.reduce(0, (total, size) => total + size),
  ) + row

export const isValidPosition = ({ column, row }: Position): boolean =>
  Number.between(column, { minimum: 0, maximum: LAST_COLUMN }) &&
  Number.between(row, { minimum: 0, maximum: lastRow(column) })

export const isSamePosition = (a: Position, b: Position): boolean =>
  a.column === b.column && a.row === b.row

// MOVE

export const move = (position: Position, direction: Direction): Position =>
  Match.value(direction).pipe(
    Match.when('Left', () =>
      position.column > 0 ? { column: position.column - 1, row: 0 } : position,
    ),
    Match.when('Right', () =>
      position.column < LAST_COLUMN
        ? { column: position.column + 1, row: 0 }
        : position,
    ),
    Match.when('Down', () =>
      isInFlow(position)
        ? position.row < lastFlowRow(position.column)
          ? { column: position.column, row: position.row + 1 }
          : position.column < LAST_COLUMN
            ? { column: position.column + 1, row: 0 }
            : position
        : // Inside the articles: next article, and the last one is the end.
          position.row < lastRow(position.column)
          ? { column: position.column, row: position.row + 1 }
          : position,
    ),
    Match.when('Up', () =>
      position.row > 0
        ? { column: position.column, row: position.row - 1 }
        : position.column > 0
          ? {
              column: position.column - 1,
              row: lastFlowRow(position.column - 1),
            }
          : position,
    ),
    Match.exhaustive,
  )

export const canMove = (position: Position, direction: Direction): boolean =>
  !isSamePosition(position, move(position, direction))

// INPUT INTERPRETATION

export const keyToDirection = (key: string): Option.Option<Direction> =>
  Match.value(key).pipe(
    Match.when('ArrowUp', () => Option.some<Direction>('Up')),
    Match.when('PageUp', () => Option.some<Direction>('Up')),
    Match.when('ArrowDown', () => Option.some<Direction>('Down')),
    Match.when('PageDown', () => Option.some<Direction>('Down')),
    Match.when('ArrowLeft', () => Option.some<Direction>('Left')),
    Match.when('ArrowRight', () => Option.some<Direction>('Right')),
    Match.orElse(() => Option.none()),
  )

export const keyToJump = (key: string): Option.Option<Position> =>
  Match.value(key).pipe(
    Match.when('Home', () => Option.some(HOME)),
    Match.when('End', () => Option.some({ column: LAST_COLUMN, row: 0 })),
    Match.orElse(() => Option.none()),
  )

export const isNavigationKey = (key: string): boolean =>
  Option.isSome(keyToDirection(key)) || Option.isSome(keyToJump(key))

export const WHEEL_THRESHOLD = 24
export const SWIPE_THRESHOLD = 50

export const wheelToDirection = (
  deltaX: number,
  deltaY: number,
): Option.Option<Direction> =>
  Math.abs(deltaX) > Math.abs(deltaY)
    ? Math.abs(deltaX) < WHEEL_THRESHOLD
      ? Option.none()
      : Option.some(deltaX > 0 ? 'Right' : 'Left')
    : Math.abs(deltaY) < WHEEL_THRESHOLD
      ? Option.none()
      : Option.some(deltaY > 0 ? 'Down' : 'Up')

export const swipeToDirection = (
  deltaX: number,
  deltaY: number,
): Option.Option<Direction> =>
  Math.abs(deltaX) > Math.abs(deltaY)
    ? Math.abs(deltaX) < SWIPE_THRESHOLD
      ? Option.none()
      : Option.some(deltaX < 0 ? 'Right' : 'Left')
    : Math.abs(deltaY) < SWIPE_THRESHOLD
      ? Option.none()
      : Option.some(deltaY < 0 ? 'Down' : 'Up')
