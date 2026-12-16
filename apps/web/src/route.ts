import { Array, Match, Option, Schema, pipe } from 'effect'
import { Route } from 'effect/ui'

import { ARTICLES, ROLES } from './content'
import { COLUMN_SIZES, HOME, type Position, isValidPosition } from './grid'

export const SITE_ORIGIN = 'https://hafeed.tech'

// ROUTE

// A literal segment beats a param, and `/*` catches every other path, so
// `/expertise/unknown` is an `ExpertiseRole` that maps to no panel (the 404
// page) and `/nope` is `NotFound`.
export const AppRoute = Route.union({
  Home: Route.make('/'),
  Expertise: Route.make('/expertise'),
  ExpertiseRole: Route.make('/expertise/:role', {
    params: { role: Schema.String },
  }),
  Technologies: Route.make('/technologies'),
  Writing: Route.make('/writing'),
  WritingArticle: Route.make('/writing/:slug', {
    params: { slug: Schema.String },
  }),
  Clients: Route.make('/clients'),
  Contact: Route.make('/contact'),
  NotFound: Route.make('/*'),
})
export type AppRoute = typeof AppRoute.Type

// The route of a URL, absolute or a path; any path parses, if only to
// `NotFound`.
export const urlToRoute = (url: string): AppRoute => {
  const parsed = new URL(url, SITE_ORIGIN)
  return pipe(
    AppRoute.parse(`${parsed.pathname}${parsed.search}`),
    Option.getOrElse(() =>
      AppRoute.NotFound({ params: { '*': parsed.pathname.slice(1) } }),
    ),
  )
}

// GRID MAPPING

const roleRow = (role: string): Option.Option<number> =>
  pipe(
    Array.findFirstIndex(ROLES, candidate => candidate.id === role),
    Option.map(index => index + 1),
  )

const articleRow = (slug: string): Option.Option<number> =>
  pipe(
    Array.findFirstIndex(ARTICLES, candidate => candidate.slug === slug),
    Option.map(index => index + 1),
  )

export const routeToPosition = (route: AppRoute): Option.Option<Position> =>
  AppRoute.match(route, {
    Home: () => Option.some(HOME),
    Expertise: () => Option.some({ column: 1, row: 0 }),
    ExpertiseRole: ({ params }) =>
      Option.map(roleRow(params.role), row => ({ column: 1, row })),
    Technologies: () => Option.some({ column: 2, row: 0 }),
    Writing: () => Option.some({ column: 3, row: 0 }),
    WritingArticle: ({ params }) =>
      Option.map(articleRow(params.slug), row => ({ column: 3, row })),
    Clients: () => Option.some({ column: 4, row: 0 }),
    Contact: () => Option.some({ column: 5, row: 0 }),
    NotFound: () => Option.none(),
  })

export const urlToPosition = (url: string): Option.Option<Position> =>
  routeToPosition(urlToRoute(url))

export const positionToRoute = (position: Position): AppRoute =>
  Match.value(position.column).pipe(
    Match.when(1, () =>
      pipe(
        Array.get(ROLES, position.row - 1),
        Option.match({
          onNone: () => AppRoute.Expertise(),
          onSome: role => AppRoute.ExpertiseRole({ params: { role: role.id } }),
        }),
      ),
    ),
    Match.when(2, () => AppRoute.Technologies()),
    Match.when(3, () =>
      pipe(
        Array.get(ARTICLES, position.row - 1),
        Option.match({
          onNone: () => AppRoute.Writing(),
          onSome: article =>
            AppRoute.WritingArticle({ params: { slug: article.slug } }),
        }),
      ),
    ),
    Match.when(4, () => AppRoute.Clients()),
    Match.when(5, () => AppRoute.Contact()),
    Match.orElse(() => AppRoute.Home()),
  )

export const positionToPath = (position: Position): string =>
  AppRoute.printPath(positionToRoute(position))

export const ALL_PATHS: ReadonlyArray<string> = Array.flatMap(
  COLUMN_SIZES,
  (size, column) => Array.makeBy(size, row => positionToPath({ column, row })),
)

// LEGACY HASH LINKS

const parseIndex = (segment: string): Option.Option<number> =>
  /^\d+$/.test(segment)
    ? Option.some(globalThis.Number(segment))
    : Option.none()

export const legacyHashToPosition = (hash: string): Option.Option<Position> => {
  const segments = hash.replace(/^#?\/?/, '').split('/')
  return segments.length === 2
    ? pipe(
        Option.all({
          column: pipe(Array.get(segments, 0), Option.flatMap(parseIndex)),
          row: pipe(Array.get(segments, 1), Option.flatMap(parseIndex)),
        }),
        Option.filter(isValidPosition),
      )
    : Option.none()
}
