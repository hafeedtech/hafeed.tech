// Plots for the articles: a fenced block ```plot title="caption"
// alt="description" draws curves on a pair of axes. The block is read once
// into the geometry below, which the view draws (`plotView`, styles
// `.plot*`): curves, lines and bands in one SVG, and what must keep its
// size on a phone (numbers, labels, dots) in HTML placed over it.
//
// One instruction per line:
//
//   size: 640 400                  the proportions of the plot
//   x: -4.5 5.5 | x                the range of an axis, and its name
//   y: -6 26 | Γ(x)
//   xticks: -4 -2 0 0.5=1/2 2      graduations; `value=text` to write one
//   yticks: 0 10 20
//   curve: gamma(x)                a curve, over the whole x axis
//   curve dashed: x / ln(x) | 2 100    … or between two values of x;
//                                  a second curve is `dashed`, a third
//                                  `dotted`
//   steps: primepi(x)              a staircase: flat, then straight up
//   line: (0, 1) (1, 0.5) (3, 0)   a line through points: measures, not a
//                                  formula; also `dashed` or `dotted`
//   dots: (1, 1) (2, 1) (3, 2)     full dots
//   dots open: (1, 0)              hollow dots
//   vline: 0.5                     a line across the plot (also `dashed`
//                                  or `dotted`)
//   hline: 1
//   band: 0 1                      a tinted band between two values of x, as
//                                  high as the plot
//   area: exp(-x^2) | 0 1          the tinted area between a curve and the x
//                                  axis: a probability under a density
//   span: (0, 1) (2, 1)            a distance: a double arrow between two
//                                  points
//   label: (2.5, 12) Γ(x)          words, starting at a point
//   label end: (1, 3) pôle         … ending at it, or `middle`
//
// Expressions know `x`, `pi`, `e`, `+ - * / ^`, parentheses and the
// functions of `FUNCTIONS`. The site is monochrome: curves differ by their
// stroke (plain, dashed or dotted) and each is named next to it.
//
// The French and English versions of a plot hold the same instructions and
// differ only by their words (test of structure, `plotShape`).

import { Array, Option, pipe } from 'effect'

import { entryOf } from './table'

// NUMBERS

const LANCZOS = [
  0.99999999999980993, 676.5203681218851, -1259.1392167224028,
  771.32342877765313, -176.61502916214059, 12.507343278686905,
  -0.13857109526572012, 9.9843695780195716e-6, 1.5056327351493116e-7,
]

// Γ on the real line (Lanczos, then the reflection formula left of 1/2).
export const gamma = (x: number): number => {
  if (x < 0.5) {
    return Math.PI / (Math.sin(Math.PI * x) * gamma(1 - x))
  }
  const shifted = x - 1
  const t = shifted + 7.5
  const sum = LANCZOS.reduce(
    (total, coefficient, index) =>
      index === 0 ? coefficient : total + coefficient / (shifted + index),
    0,
  )
  return (
    Math.sqrt(2 * Math.PI) * Math.pow(t, shifted + 0.5) * Math.exp(-t) * sum
  )
}

type Complex = readonly [re: number, im: number]

const multiply = (a: Complex, b: Complex): Complex => [
  a[0] * b[0] - a[1] * b[1],
  a[0] * b[1] + a[1] * b[0],
]

const divide = (a: Complex, b: Complex): Complex => {
  const norm = b[0] * b[0] + b[1] * b[1]
  return [
    (a[0] * b[0] + a[1] * b[1]) / norm,
    (a[1] * b[0] - a[0] * b[1]) / norm,
  ]
}

// n^(-s) for s = sigma + i t.
const power = (n: number, sigma: number, t: number): Complex => {
  const modulus = Math.pow(n, -sigma)
  const angle = -t * Math.log(n)
  return [modulus * Math.cos(angle), modulus * Math.sin(angle)]
}

// B(2k) / (2k)! for k = 1 to 8.
const BERNOULLI_OVER_FACTORIAL = [
  1 / 12,
  -1 / 720,
  1 / 30240,
  -1 / 1209600,
  1 / 47900160,
  -691 / 1307674368000,
  1 / 74724249600,
  -3617 / 10670622842880000,
]

const EULER_MACLAURIN_TERMS = 60

// ζ(sigma + i t) by the Euler-Maclaurin formula: the first terms of the
// series, then the tail as an integral and its corrections. Good for
// sigma ≥ 0 and |t| up to about 100, away from the pole at 1.
export const zetaComplex = (sigma: number, t: number): Complex => {
  const n = EULER_MACLAURIN_TERMS
  let re = 0
  let im = 0
  for (let k = 1; k < n; k += 1) {
    const term = power(k, sigma, t)
    re += term[0]
    im += term[1]
  }
  const last = power(n, sigma, t)
  // N^(1-s) / (s - 1)
  const tail = divide([last[0] * n, last[1] * n], [sigma - 1, t])
  re += tail[0] + last[0] / 2
  im += tail[1] + last[1] / 2
  // s (s+1) … (s+2k-2) N^(-s-2k+1), built up two factors at a time.
  let product: Complex = divide(multiply([sigma, t], last), [n, 0])
  BERNOULLI_OVER_FACTORIAL.forEach((coefficient, index) => {
    re += coefficient * product[0]
    im += coefficient * product[1]
    const next = 2 * index + 1
    product = divide(
      multiply(multiply(product, [sigma + next, t]), [sigma + next + 1, t]),
      [n * n, 0],
    )
  })
  return [re, im]
}

// ζ on the real line. Left of 0 the series of Euler-Maclaurin loses its
// digits, so the functional equation brings the value back from 1 - x.
export const zeta = (x: number): number =>
  x < 0
    ? Math.pow(2, x) *
      Math.pow(Math.PI, x - 1) *
      Math.sin((Math.PI * x) / 2) *
      gamma(1 - x) *
      zeta(1 - x)
    : zetaComplex(x, 0)[0]

// |ζ(1/2 + i t)|, on the critical line.
export const zetaOnCriticalLine = (t: number): number => {
  const [re, im] = zetaComplex(0.5, t)
  return Math.hypot(re, im)
}

const EULER_GAMMA = 0.5772156649015329

// The logarithmic integral li(x), for x > 1.
export const logarithmicIntegral = (x: number): number => {
  if (!(x > 1)) {
    return Number.NaN
  }
  const logarithm = Math.log(x)
  let term = 1
  let sum = 0
  for (let k = 1; k < 200; k += 1) {
    term *= logarithm / k
    sum += term / k
  }
  return EULER_GAMMA + Math.log(logarithm) + sum
}

const SIEVE_LIMIT = 10_000

// PRIME_COUNTS[n] is the number of primes up to n.
const PRIME_COUNTS: ReadonlyArray<number> = (() => {
  const isComposite = new Uint8Array(SIEVE_LIMIT + 1)
  const counts: Array<number> = [0, 0]
  for (let n = 2; n <= SIEVE_LIMIT; n += 1) {
    if (isComposite[n] === 0) {
      for (let multiple = n * n; multiple <= SIEVE_LIMIT; multiple += n) {
        isComposite[multiple] = 1
      }
    }
    counts.push((counts[n - 1] ?? 0) + (isComposite[n] === 0 ? 1 : 0))
  }
  return counts
})()

// π(x), the number of primes up to x.
export const primeCount = (x: number): number =>
  x < 0 ? 0 : (PRIME_COUNTS[Math.floor(x)] ?? Number.NaN)

const FUNCTIONS: Readonly<Record<string, (x: number) => number>> = {
  sin: Math.sin,
  cos: Math.cos,
  tan: Math.tan,
  exp: Math.exp,
  ln: Math.log,
  sqrt: Math.sqrt,
  abs: Math.abs,
  floor: Math.floor,
  gamma,
  zeta,
  zetaline: zetaOnCriticalLine,
  li: logarithmicIntegral,
  primepi: primeCount,
}

const CONSTANTS: Readonly<Record<string, number>> = {
  pi: Math.PI,
  e: Math.E,
}

// EXPRESSIONS

type Evaluate = (x: number) => number

const TOKEN = /\s*(\d+(?:\.\d+)?|[a-z]+|[-+*/^()])/gy

const tokenize = (source: string): Option.Option<ReadonlyArray<string>> => {
  const tokens: Array<string> = []
  TOKEN.lastIndex = 0
  let position = 0
  while (position < source.trimEnd().length) {
    TOKEN.lastIndex = position
    const match = TOKEN.exec(source)
    if (match === null) {
      return Option.none()
    }
    tokens.push(match[1] ?? '')
    position = TOKEN.lastIndex
  }
  return Option.some(tokens)
}

// A function of x from its formula, or nothing if it cannot be read.
export const parseExpression = (source: string): Option.Option<Evaluate> => {
  const maybeTokens = tokenize(source)
  if (Option.isNone(maybeTokens)) {
    return Option.none()
  }
  const tokens = maybeTokens.value
  let position = 0
  let isValid = tokens.length > 0
  const fail = (): Evaluate => {
    isValid = false
    return () => Number.NaN
  }

  const primary = (): Evaluate => {
    const token = tokens[position]
    position += 1
    if (token === undefined) {
      return fail()
    }
    if (token === '(') {
      const inner = sum()
      if (tokens[position] !== ')') {
        return fail()
      }
      position += 1
      return inner
    }
    if (/^\d/.test(token)) {
      const value = Number(token)
      return () => value
    }
    if (token === 'x') {
      return x => x
    }
    const constant = entryOf(CONSTANTS, token)
    if (constant !== undefined) {
      return () => constant
    }
    const call = entryOf(FUNCTIONS, token)
    if (call !== undefined && tokens[position] === '(') {
      const argument = primary()
      return x => call(argument(x))
    }
    position -= 1
    return fail()
  }

  // `^` binds tighter than the sign in front of it: -x^2 is -(x^2).
  const exponent = (): Evaluate => {
    const base = primary()
    if (tokens[position] === '^') {
      position += 1
      const raised = unary()
      return x => Math.pow(base(x), raised(x))
    }
    return base
  }

  const unary = (): Evaluate => {
    if (tokens[position] === '-') {
      position += 1
      const operand = unary()
      return x => -operand(x)
    }
    return exponent()
  }

  const product = (): Evaluate => {
    let left = unary()
    while (tokens[position] === '*' || tokens[position] === '/') {
      const isDivision = tokens[position] === '/'
      position += 1
      const before = left
      const right = unary()
      left = isDivision ? x => before(x) / right(x) : x => before(x) * right(x)
    }
    return left
  }

  const sum = (): Evaluate => {
    let left = product()
    while (tokens[position] === '+' || tokens[position] === '-') {
      const isSubtraction = tokens[position] === '-'
      position += 1
      const before = left
      const right = product()
      left = isSubtraction
        ? x => before(x) - right(x)
        : x => before(x) + right(x)
    }
    return left
  }

  const evaluate = sum()
  return isValid && position === tokens.length
    ? Option.some(evaluate)
    : Option.none()
}

// GEOMETRY

export type PlotStroke = 'plain' | 'dashed' | 'dotted'

export type PlotAnchor = 'start' | 'middle' | 'end'

export type Plot = Readonly<{
  // The proportions of the plot, and the units of every SVG path below.
  width: number
  height: number
  // Paths, in the order they are drawn.
  grid: string
  axes: string
  bands: ReadonlyArray<Readonly<{ x: number; width: number }>>
  areas: ReadonlyArray<string>
  rules: ReadonlyArray<Readonly<{ path: string; stroke: PlotStroke }>>
  curves: ReadonlyArray<Readonly<{ path: string; stroke: PlotStroke }>>
  // The line of a double arrow, up to the base of its two heads.
  spans: ReadonlyArray<Readonly<{ path: string; heads: string }>>
  // Placed over the SVG, in percent of its width and height.
  dots: ReadonlyArray<Readonly<{ left: number; top: number; isOpen: boolean }>>
  labels: ReadonlyArray<
    Readonly<{ left: number; top: number; anchor: PlotAnchor; text: string }>
  >
  xTicks: ReadonlyArray<Readonly<{ position: number; text: string }>>
  yTicks: ReadonlyArray<Readonly<{ position: number; text: string }>>
  xName: string
  yName: string
  // The lines that could not be read, as they were written.
  errors: ReadonlyArray<string>
  // The instructions, without their words: see `plotShape`.
  shape: ReadonlyArray<string>
}>

type Range = Readonly<{ min: number; max: number }>

const SAMPLES = 320

const round = (value: number): number => Math.round(value * 10) / 10

// A number as an axis shows it, with a real minus sign.
const tickText = (value: number): string =>
  `${Math.round(value * 1000) / 1000}`.replace('-', '−')

// Graduations at round values: 1, 2 or 5 times a power of ten apart.
const niceTicks = ({ min, max }: Range): ReadonlyArray<number> => {
  const rough = (max - min) / 6
  const magnitude = Math.pow(10, Math.floor(Math.log10(rough)))
  const step =
    pipe(
      [1, 2, 5, 10],
      Array.findFirst(multiple => multiple * magnitude >= rough),
      Option.getOrElse(() => 10),
    ) * magnitude
  const ticks: Array<number> = []
  for (
    let tick = Math.ceil(min / step) * step;
    tick <= max + step / 1000;
    tick += step
  ) {
    ticks.push(Math.round(tick / step) * step)
  }
  return ticks
}

const numbers = (text: string): ReadonlyArray<number> =>
  pipe(
    text.trim().split(/\s+/),
    Array.filter(word => word !== ''),
    Array.map(Number),
  )

// One number, as a point or a label writes it: `2`, `-0.5`, `.5`.
const NUMBER = String.raw`-?(?:\d+\.?\d*|\.\d+)`

const POINT = new RegExp(
  String.raw`\(\s*(${NUMBER})\s*,\s*(${NUMBER})\s*\)`,
  'g',
)

const points = (text: string): ReadonlyArray<readonly [number, number]> =>
  Array.map(
    Array.fromIterable(text.matchAll(POINT)),
    match => [Number(match[1]), Number(match[2])] as const,
  )

const INSTRUCTION = /^([a-z]+)(?:\s+([a-z]+))?\s*:\s*(.*)$/

// `(2.5, 12) Γ(x)`: a point, then the words to write there.
const LABEL = new RegExp(
  String.raw`^\(\s*(${NUMBER})\s*,\s*(${NUMBER})\s*\)\s*(.+)$`,
)

// What is before the first `|`, and what is after it: the name of an axis
// may hold one itself, as in |ζ(s)|.
const splitOnce = (text: string): readonly [string, string] => {
  const index = text.indexOf('|')
  return index === -1
    ? [text.trim(), '']
    : [text.slice(0, index).trim(), text.slice(index + 1).trim()]
}

type Scale = Readonly<{
  x: (value: number) => number
  y: (value: number) => number
}>

type Sample = Readonly<{ x: number; y: number }>

// The top of a peak or the bottom of a cusp, between the two neighbours of
// the sample that is closest to it. Without it a curve that touches the
// axis between two samples (the modulus of ζ at a zero) would turn back
// before reaching it.
const extremum = (
  evaluate: Evaluate,
  from: number,
  to: number,
  isPeak: boolean,
): Sample => {
  let low = from
  let high = to
  // Each step keeps two thirds: 24 of them narrow two samples down to less
  // than a ten-thousandth of what the path can show.
  for (let step = 0; step < 24; step += 1) {
    const first = low + (high - low) / 3
    const second = high - (high - low) / 3
    const isFirstBetter = isPeak
      ? evaluate(first) > evaluate(second)
      : evaluate(first) < evaluate(second)
    if (isFirstBetter) {
      high = second
    } else {
      low = first
    }
  }
  const x = (low + high) / 2
  return { x, y: evaluate(x) }
}

// Where the function breaks between two samples: a pole or a jump. The
// half where it varies most is kept, again and again; a continuous
// function ends up varying by almost nothing, a broken one still jumps.
// The answer is the last value of x on each side of the break.
const breakBetween = (
  evaluate: Evaluate,
  from: Sample,
  to: Sample,
): Option.Option<readonly [before: number, after: number]> => {
  const gap = Math.abs(to.y - from.y)
  let before = from
  let after = to
  for (let step = 0; step < 30; step += 1) {
    const x = (before.x + after.x) / 2
    const y = evaluate(x)
    if (!Number.isFinite(y)) {
      return Option.some([before.x, after.x])
    }
    if (Math.abs(y - before.y) > Math.abs(after.y - y)) {
      after = { x, y }
    } else {
      before = { x, y }
    }
    // The half that varies most already varies less than half of the gap:
    // the function is continuous here, and most segments stop at once.
    if (Math.abs(after.y - before.y) <= gap / 2) {
      return Option.none()
    }
  }
  return Math.abs(after.y - before.y) > gap / 2
    ? Option.some([before.x, after.x])
    : Option.none()
}

// Samples closer and closer to a break, from one of its sides, so that the
// branch runs all the way to it (or to the edge of the plot, at a pole).
const APPROACH = Array.makeBy(12, index => 1 / Math.pow(2, index + 1))

const approach = (
  evaluate: Evaluate,
  from: number,
  to: number,
): ReadonlyArray<Sample> => [
  ...Array.map(APPROACH, fraction => {
    const x = to - (to - from) * fraction
    return { x, y: evaluate(x) }
  }),
  { x: to, y: evaluate(to) },
]

// The curve of a function between two values of x. It stops where the
// function leaves the plot (near a pole) and starts again where it comes
// back in, and it never joins the two sides of a pole or of a jump.
const curvePath = (
  evaluate: Evaluate,
  domain: Range,
  yRange: Range,
  scale: Scale,
): string => {
  const height = yRange.max - yRange.min
  const isInside = (y: number): boolean => y >= yRange.min && y <= yRange.max
  const isTame = (y: number): boolean =>
    y >= yRange.min - height && y <= yRange.max + height

  const uniform: ReadonlyArray<Sample> = Array.makeBy(SAMPLES + 1, index => {
    const x = domain.min + ((domain.max - domain.min) * index) / SAMPLES
    return { x, y: evaluate(x) }
  })
  const samples = Array.map(uniform, (sample, index): Sample => {
    const previous = uniform[index - 1]
    const next = uniform[index + 1]
    if (previous === undefined || next === undefined) {
      return sample
    }
    const isPeak = sample.y > previous.y && sample.y > next.y
    const isDip = sample.y < previous.y && sample.y < next.y
    if (!isPeak && !isDip) {
      return sample
    }
    const refined = extremum(evaluate, previous.x, next.x, isPeak)
    // Near a pole the search runs away: the sample is kept as it is.
    return isTame(refined.y) ? refined : sample
  })

  // `undefined` lifts the pen: the next sample starts a new stroke.
  const points: Array<Sample | undefined> = []
  samples.forEach((sample, index) => {
    const previous = samples[index - 1]
    if (
      previous !== undefined &&
      Number.isFinite(previous.y) &&
      Number.isFinite(sample.y) &&
      (isInside(previous.y) || isInside(sample.y)) &&
      Math.abs(sample.y - previous.y) > height / 50
    ) {
      Option.match(breakBetween(evaluate, previous, sample), {
        onNone: () => {},
        onSome: ([before, after]) => {
          points.push(
            ...approach(evaluate, previous.x, before),
            undefined,
            ...Array.reverse(approach(evaluate, sample.x, after)),
          )
        },
      })
    }
    points.push(Number.isFinite(sample.y) ? sample : undefined)
  })

  // Where the segment between two points crosses the edge of the plot.
  const crossing = (inside: Sample, outside: Sample): string => {
    const edge = outside.y > yRange.max ? yRange.max : yRange.min
    const ratio = (edge - inside.y) / (outside.y - inside.y)
    return `${round(scale.x(inside.x + (outside.x - inside.x) * ratio))} ${round(scale.y(edge))}`
  }
  const commands: Array<string> = []
  // Two samples on the same tenth of a pixel are one point.
  const push = (command: string): void => {
    if (commands[commands.length - 1]?.slice(1) !== command.slice(1)) {
      commands.push(command)
    }
  }
  let maybePrevious: Sample | undefined = undefined
  let isDrawing = false
  for (const point of points) {
    if (point === undefined || !Number.isFinite(point.y)) {
      maybePrevious = undefined
      isDrawing = false
      continue
    }
    const previous: Sample | undefined = maybePrevious
    const at = `${round(scale.x(point.x))} ${round(scale.y(point.y))}`
    if (isInside(point.y)) {
      if (isDrawing) {
        push(`L${at}`)
      } else if (previous !== undefined) {
        commands.push(`M${crossing(point, previous)}`)
        push(`L${at}`)
      } else {
        commands.push(`M${at}`)
      }
      isDrawing = true
    } else {
      if (isDrawing && previous !== undefined) {
        push(`L${crossing(previous, point)}`)
      }
      isDrawing = false
    }
    maybePrevious = point
  }
  return commands.join('')
}

// A staircase: flat up to each jump, then straight to the new value. A jump
// is looked for between two samples until it is found to a thousandth of a
// pixel, so that the step of a prime rises exactly at that prime. Steps
// above or below the plot are not drawn.
const stepsPath = (
  evaluate: Evaluate,
  domain: Range,
  yRange: Range,
  scale: Scale,
): string => {
  const commands: Array<string> = []
  const isInside = (y: number): boolean => y >= yRange.min && y <= yRange.max
  const samples = SAMPLES * 4
  let previousX = domain.min
  let previousY = evaluate(previousX)
  let isDrawing = isInside(previousY)
  if (isDrawing) {
    commands.push(`M${round(scale.x(previousX))} ${round(scale.y(previousY))}`)
  }
  for (let index = 1; index <= samples; index += 1) {
    const x = domain.min + ((domain.max - domain.min) * index) / samples
    const y = evaluate(x)
    if (!Object.is(y, previousY)) {
      let before = previousX
      let after = x
      for (let step = 0; step < 40; step += 1) {
        const middle = (before + after) / 2
        if (Object.is(evaluate(middle), previousY)) {
          before = middle
        } else {
          after = middle
        }
      }
      const jump = round(scale.x(after))
      if (isDrawing) {
        commands.push(`H${jump}`)
      }
      if (isInside(y)) {
        commands.push(
          isDrawing ? `V${round(scale.y(y))}` : `M${jump} ${round(scale.y(y))}`,
        )
      }
      isDrawing = isInside(y)
    }
    previousX = x
    previousY = y
  }
  if (isDrawing) {
    commands.push(`H${round(scale.x(domain.max))}`)
  }
  return commands.join('')
}

// The area between a curve and the x axis, cut at the edges of the plot.
// Nothing when the curve has no value somewhere: an area with a hole would
// say something wrong. A pole or a jump between two samples is not looked
// for, as it is for a curve: an area is for a continuous function.
const areaPath = (
  evaluate: Evaluate,
  domain: Range,
  yRange: Range,
  scale: Scale,
): Option.Option<string> => {
  const samples = SAMPLES / 4
  const at = (x: number, y: number): string =>
    `${round(scale.x(x))} ${round(scale.y(Math.min(Math.max(y, yRange.min), yRange.max)))}`
  const curve = Array.makeBy(samples + 1, index => {
    const x = domain.min + ((domain.max - domain.min) * index) / samples
    return { x, y: evaluate(x) }
  })
  return Array.every(curve, ({ y }) => Number.isFinite(y))
    ? Option.some(
        `M${[
          at(domain.min, 0),
          ...Array.map(curve, ({ x, y }) => at(x, y)),
          at(domain.max, 0),
        ].join('L')}Z`,
      )
    : Option.none()
}

const HEAD_LENGTH = 12
const HEAD_HALF_WIDTH = 5

// A distance between two points: its tips are at the points.
const spanBetween = (
  from: readonly [number, number],
  to: readonly [number, number],
  scale: Scale,
): Option.Option<Plot['spans'][number]> => {
  const x = scale.x(from[0])
  const y = scale.y(from[1])
  const dx = scale.x(to[0]) - x
  const dy = scale.y(to[1]) - y
  // Rounded the same way by every engine, unlike `Math.hypot`.
  const length = Math.sqrt(dx * dx + dy * dy)
  if (length <= 2 * HEAD_LENGTH) {
    return Option.none()
  }
  const ux = dx / length
  const uy = dy / length
  const at = (along: number, aside: number): string =>
    `${round(x + ux * along - uy * aside)} ${round(y + uy * along + ux * aside)}`
  const end = length - HEAD_LENGTH
  return Option.some({
    path: `M${at(HEAD_LENGTH, 0)}L${at(end, 0)}`,
    heads: `M${at(0, 0)}L${at(HEAD_LENGTH, -HEAD_HALF_WIDTH)}L${at(HEAD_LENGTH, HEAD_HALF_WIDTH)}ZM${at(length, 0)}L${at(end, HEAD_HALF_WIDTH)}L${at(end, -HEAD_HALF_WIDTH)}Z`,
  })
}

const strokeOf = (modifier: string): PlotStroke =>
  modifier === 'dashed' || modifier === 'dotted' ? modifier : 'plain'

// The word an instruction may carry before its colon: `curve dashed:`.
const STROKES: ReadonlyArray<string> = ['', 'dashed', 'dotted']

const MODIFIERS: Readonly<Record<string, ReadonlyArray<string>>> = {
  curve: STROKES,
  steps: STROKES,
  line: STROKES,
  vline: STROKES,
  hline: STROKES,
  dots: ['', 'open'],
  label: ['', 'middle', 'end'],
}

type Tick = Readonly<{ value: number; text: string }>

// `0 0.5=1/2 1`: a value, or a value and what to write there.
const ticksOf = (text: string): ReadonlyArray<Tick> =>
  pipe(
    text.trim().split(/\s+/),
    Array.filter(word => word !== ''),
    Array.map(word => {
      const [value = '', ...written] = word.split('=')
      return {
        value: Number(value),
        text:
          written.length > 0
            ? written.join('=').replace('-', '−')
            : tickText(Number(value)),
      }
    }),
  )

export const parsePlot = (lines: ReadonlyArray<string>): Plot => {
  const instructions = pipe(
    lines,
    Array.map(line => line.trim()),
    Array.filter(line => line !== ''),
    Array.map(line => ({ line, match: INSTRUCTION.exec(line) })),
  )
  const errors: Array<string> = []
  // The ranges and the size come first, wherever they are written.
  let width = 640
  let height = 400
  let xRange: Range = { min: 0, max: 1 }
  let yRange: Range = { min: 0, max: 1 }
  let xName = ''
  let yName = ''
  let maybeXTicks: Option.Option<ReadonlyArray<Tick>> = Option.none()
  let maybeYTicks: Option.Option<ReadonlyArray<Tick>> = Option.none()
  instructions.forEach(({ line, match }) => {
    const [, name = '', , rest = ''] = match ?? []
    const [values, label] = splitOnce(rest)
    const [first = Number.NaN, second = Number.NaN] = numbers(values)
    const isRange =
      Number.isFinite(first) && Number.isFinite(second) && first < second
    if (name === 'size') {
      if (first > 0 && second > 0) {
        width = first
        height = second
      } else {
        errors.push(line)
      }
    } else if (name === 'x' || name === 'y') {
      if (!isRange) {
        errors.push(line)
      } else if (name === 'x') {
        xRange = { min: first, max: second }
        xName = label
      } else {
        yRange = { min: first, max: second }
        yName = label
      }
    } else if (name === 'xticks') {
      maybeXTicks = Option.some(ticksOf(rest))
    } else if (name === 'yticks') {
      maybeYTicks = Option.some(ticksOf(rest))
    }
  })
  const scale: Scale = {
    x: value => ((value - xRange.min) / (xRange.max - xRange.min)) * width,
    y: value =>
      height - ((value - yRange.min) / (yRange.max - yRange.min)) * height,
  }
  const left = (value: number): number => round((scale.x(value) / width) * 100)
  const top = (value: number): number => round((scale.y(value) / height) * 100)
  const defaultTicks = (range: Range): ReadonlyArray<Tick> =>
    Array.map(niceTicks(range), value => ({ value, text: tickText(value) }))
  const xTicks = pipe(
    Option.getOrElse(maybeXTicks, () => defaultTicks(xRange)),
    Array.filter(tick => tick.value >= xRange.min && tick.value <= xRange.max),
  )
  const yTicks = pipe(
    Option.getOrElse(maybeYTicks, () => defaultTicks(yRange)),
    Array.filter(tick => tick.value >= yRange.min && tick.value <= yRange.max),
  )
  const vertical = (value: number): string =>
    `M${round(scale.x(value))} 0V${height}`
  const horizontal = (value: number): string =>
    `M0 ${round(scale.y(value))}H${width}`
  const hasXAxis = yRange.min <= 0 && yRange.max >= 0
  const hasYAxis = xRange.min <= 0 && xRange.max >= 0

  const bands: Array<{ x: number; width: number }> = []
  const areas: Array<string> = []
  const spans: Array<Plot['spans'][number]> = []
  const rules: Array<{ path: string; stroke: PlotStroke }> = []
  const curves: Array<{ path: string; stroke: PlotStroke }> = []
  const dots: Array<{ left: number; top: number; isOpen: boolean }> = []
  const labels: Array<{
    left: number
    top: number
    anchor: PlotAnchor
    text: string
  }> = []
  const shape: Array<string> = []

  instructions.forEach(({ line, match }) => {
    if (match === null) {
      errors.push(line)
      return
    }
    const [, name = '', modifier = '', rest = ''] = match
    if (!Array.contains(entryOf(MODIFIERS, name) ?? [''], modifier)) {
      errors.push(line)
      return
    }
    const [body, range] = splitOnce(rest)
    switch (name) {
      case 'size':
      case 'x':
      case 'y':
        // The numbers, not the name of the axis: it is translated.
        shape.push(`${name} ${numbers(body).join(' ')}`)
        return
      case 'xticks':
      case 'yticks':
        // Where the ticks are, not what they say.
        shape.push(
          `${name} ${Array.map(ticksOf(rest), tick => tick.value).join(' ')}`,
        )
        return
      case 'curve':
      case 'steps':
      case 'area': {
        const [from = xRange.min, to = xRange.max, ...others] = numbers(range)
        const isWhole = range === ''
        const isPart =
          numbers(range).length === 2 &&
          others.length === 0 &&
          Number.isFinite(from) &&
          Number.isFinite(to) &&
          from < to
        if (!isWhole && !isPart) {
          errors.push(line)
          return
        }
        const domain = { min: from, max: to }
        Option.match(parseExpression(body), {
          onNone: () => {
            errors.push(line)
          },
          onSome: evaluate => {
            if (name === 'area') {
              Option.match(areaPath(evaluate, domain, yRange, scale), {
                onNone: () => {
                  errors.push(line)
                },
                onSome: path => {
                  areas.push(path)
                  shape.push(`${name} ${body} ${range}`)
                },
              })
              return
            }
            curves.push({
              path:
                name === 'curve'
                  ? curvePath(evaluate, domain, yRange, scale)
                  : stepsPath(evaluate, domain, yRange, scale),
              stroke: strokeOf(modifier),
            })
            shape.push(`${name} ${modifier} ${body} ${range}`)
          },
        })
        return
      }
      case 'line': {
        const found = points(rest)
        if (found.length < 2 || rest.replace(POINT, '').trim() !== '') {
          errors.push(line)
          return
        }
        curves.push({
          path: `M${pipe(
            found,
            Array.map(([x, y]) => `${round(scale.x(x))} ${round(scale.y(y))}`),
            Array.join('L'),
          )}`,
          stroke: strokeOf(modifier),
        })
        shape.push(`${name} ${modifier} ${found.join(' ')}`)
        return
      }
      case 'span': {
        const [from, to, ...others] = points(rest)
        const maybeSpan =
          from !== undefined &&
          to !== undefined &&
          others.length === 0 &&
          rest.replace(POINT, '').trim() === ''
            ? spanBetween(from, to, scale)
            : Option.none()
        Option.match(maybeSpan, {
          onNone: () => {
            errors.push(line)
          },
          onSome: span => {
            spans.push(span)
            shape.push(`${name} ${from} ${to}`)
          },
        })
        return
      }
      case 'dots': {
        const found = points(rest)
        // Every point is read, or the line is wrong: a point dropped in
        // silence would be a dot missing from the figure.
        if (found.length === 0 || rest.replace(POINT, '').trim() !== '') {
          errors.push(line)
          return
        }
        found.forEach(([x, y]) => {
          dots.push({ left: left(x), top: top(y), isOpen: modifier === 'open' })
        })
        shape.push(`${name} ${modifier} ${found.join(' ')}`)
        return
      }
      case 'vline':
      case 'hline': {
        const [value = Number.NaN] = numbers(rest)
        if (!Number.isFinite(value)) {
          errors.push(line)
          return
        }
        rules.push({
          path: name === 'vline' ? vertical(value) : horizontal(value),
          stroke: strokeOf(modifier),
        })
        shape.push(`${name} ${modifier} ${value}`)
        return
      }
      case 'band': {
        const [from = Number.NaN, to = Number.NaN] = numbers(rest)
        if (!(from < to)) {
          errors.push(line)
          return
        }
        bands.push({
          x: round(scale.x(from)),
          width: round(scale.x(to) - scale.x(from)),
        })
        shape.push(`${name} ${from} ${to}`)
        return
      }
      case 'label': {
        const label = LABEL.exec(rest)
        if (label === null) {
          errors.push(line)
          return
        }
        const [, x = '', y = '', text = ''] = label
        labels.push({
          left: left(Number(x)),
          top: top(Number(y)),
          anchor:
            modifier === 'end' || modifier === 'middle' ? modifier : 'start',
          text: text.trim(),
        })
        shape.push(`${name} ${modifier} ${x} ${y}`)
        return
      }
      default:
        errors.push(line)
    }
  })

  return {
    width,
    height,
    grid: [
      ...Array.map(xTicks, tick => vertical(tick.value)),
      ...Array.map(yTicks, tick => horizontal(tick.value)),
    ].join(''),
    axes: `${hasXAxis ? horizontal(0) : ''}${hasYAxis ? vertical(0) : ''}`,
    bands,
    areas,
    rules,
    curves,
    spans,
    dots,
    labels,
    xTicks: Array.map(xTicks, tick => ({
      position: left(tick.value),
      text: tick.text,
    })),
    yTicks: Array.map(yTicks, tick => ({
      position: top(tick.value),
      text: tick.text,
    })),
    xName,
    yName,
    errors,
    shape,
  }
}

// What the French and English versions of a plot must share: the same
// instructions with the same numbers. Only the words differ.
export const plotShape = (plot: Plot): unknown => plot.shape
