import { Array, Match, Option, Schema, pipe } from 'effect'
import { Route } from 'effect/ui'

import { ARTICLES, ROLES } from './content'
import {
  ARTICLES_COLUMN,
  CLIENTS_POSITION,
  COLUMN_SIZES,
  CONTACT_POSITION,
  EXPERTISE_COLUMN,
  EXPERTISE_POSITION,
  HOME,
  type Position,
  TECHNOLOGIES_POSITION,
  WRITING_POSITION,
  matchExpertiseRow,
  rolePosition,
} from './grid'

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

const positionOfRole = (role: string): Option.Option<Position> =>
  pipe(
    Array.findFirstIndex(ROLES, candidate => candidate.id === role),
    Option.map(rolePosition),
  )

const articleRow = (slug: string): Option.Option<number> =>
  pipe(
    Array.findFirstIndex(ARTICLES, candidate => candidate.slug === slug),
    Option.map(index => index + 1),
  )

export const routeToPosition = (route: AppRoute): Option.Option<Position> =>
  AppRoute.match(route, {
    Home: () => Option.some(HOME),
    Expertise: () => Option.some(EXPERTISE_POSITION),
    ExpertiseRole: ({ params }) => positionOfRole(params.role),
    Technologies: () => Option.some(TECHNOLOGIES_POSITION),
    Writing: () => Option.some(WRITING_POSITION),
    WritingArticle: ({ params }) =>
      Option.map(articleRow(params.slug), row => ({
        column: ARTICLES_COLUMN,
        row,
      })),
    Clients: () => Option.some(CLIENTS_POSITION),
    Contact: () => Option.some(CONTACT_POSITION),
    NotFound: () => Option.none(),
  })

export const urlToPosition = (url: string): Option.Option<Position> =>
  routeToPosition(urlToRoute(url))

export const positionToRoute = (position: Position): AppRoute =>
  Match.value(position.column).pipe(
    Match.when(EXPERTISE_COLUMN, () =>
      matchExpertiseRow<AppRoute>(position.row, {
        onOverview: () => AppRoute.Expertise(),
        onRole: role => AppRoute.ExpertiseRole({ params: { role: role.id } }),
        onTechnologies: () => AppRoute.Technologies(),
        onClients: () => AppRoute.Clients(),
      }),
    ),
    Match.when(ARTICLES_COLUMN, () =>
      pipe(
        Array.get(ARTICLES, position.row - 1),
        Option.match({
          onNone: () => AppRoute.Writing(),
          onSome: article =>
            AppRoute.WritingArticle({ params: { slug: article.slug } }),
        }),
      ),
    ),
    Match.when(CONTACT_POSITION.column, () => AppRoute.Contact()),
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

// The grid these links were written for had six columns: the technologies
// and the clients each had their own, on either side of the writing.
const LEGACY_COLUMNS: ReadonlyArray<
  Readonly<{ first: Position; size: number }>
> = [
  { first: HOME, size: 1 },
  { first: EXPERTISE_POSITION, size: 1 + ROLES.length },
  { first: TECHNOLOGIES_POSITION, size: 1 },
  { first: WRITING_POSITION, size: 1 + ARTICLES.length },
  { first: CLIENTS_POSITION, size: 1 },
  { first: CONTACT_POSITION, size: 1 },
]

const legacyPosition = (column: number, row: number): Option.Option<Position> =>
  pipe(
    Array.get(LEGACY_COLUMNS, column),
    Option.filter(({ size }) => row < size),
    Option.map(({ first }) => ({ column: first.column, row: first.row + row })),
  )

export const legacyHashToPosition = (hash: string): Option.Option<Position> => {
  const segments = hash.replace(/^#?\/?/, '').split('/')
  return segments.length === 2
    ? pipe(
        Option.all({
          column: pipe(Array.get(segments, 0), Option.flatMap(parseIndex)),
          row: pipe(Array.get(segments, 1), Option.flatMap(parseIndex)),
        }),
        Option.flatMap(({ column, row }) => legacyPosition(column, row)),
      )
    : Option.none()
}
