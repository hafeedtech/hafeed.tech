import { Option } from 'effect'

import { describe, expect, test } from '@effect/vitest'

import {
  gamma,
  logarithmicIntegral,
  parseExpression,
  parsePlot,
  plotShape,
  primeCount,
  zeta,
  zetaOnCriticalLine,
} from './plot'

const evaluate = (source: string, x: number): number =>
  Option.getOrThrow(parseExpression(source))(x)

// The points a path goes through, as [x, y] pairs, one list per stroke.
const strokes = (
  path: string,
): ReadonlyArray<ReadonlyArray<[number, number]>> =>
  path
    .split('M')
    .filter(stroke => stroke !== '')
    .map(stroke =>
      stroke.split('L').map(point => {
        const [x = '', y = ''] = point.split(' ')
        return [Number(x), Number(y)]
      }),
    )

describe('the functions of the article', () => {
  test('Γ passes through the factorials: Γ(n + 1) = n!', () => {
    expect(gamma(1)).toBeCloseTo(1, 12)
    expect(gamma(2)).toBeCloseTo(1, 12)
    expect(gamma(5)).toBeCloseTo(24, 10)
    expect(gamma(11)).toBeCloseTo(3628800, 4)
  })

  test('Γ(1/2) = √π, and Γ(x + 1) = x Γ(x) left of zero too', () => {
    expect(gamma(0.5)).toBeCloseTo(Math.sqrt(Math.PI), 12)
    expect(gamma(1.5)).toBeCloseTo(Math.sqrt(Math.PI) / 2, 12)
    expect(gamma(-0.5)).toBeCloseTo(-2 * Math.sqrt(Math.PI), 10)
    expect(gamma(-1.5) * -1.5).toBeCloseTo(gamma(-0.5), 10)
  })

  test('Γ has a pole at 0 and at each negative integer', () => {
    expect(Math.abs(gamma(1e-9))).toBeGreaterThan(1e8)
    expect(Math.abs(gamma(-2 + 1e-9))).toBeGreaterThan(1e8)
    // It changes sign across a pole.
    expect(gamma(-0.01)).toBeLessThan(0)
    expect(gamma(0.01)).toBeGreaterThan(0)
  })

  test('ζ(2) = π²/6 and ζ(4) = π⁴/90', () => {
    expect(zeta(2)).toBeCloseTo(Math.PI ** 2 / 6, 12)
    expect(zeta(4)).toBeCloseTo(Math.PI ** 4 / 90, 12)
  })

  test('the continuation of ζ: ζ(0) = −1/2, ζ(−1) = −1/12', () => {
    expect(zeta(0)).toBeCloseTo(-1 / 2, 12)
    expect(zeta(-1)).toBeCloseTo(-1 / 12, 12)
    expect(zeta(-3)).toBeCloseTo(1 / 120, 12)
    expect(zeta(0.5)).toBeCloseTo(-1.4603545088, 9)
  })

  test('ζ vanishes at the negative even integers and has a pole at 1', () => {
    expect(zeta(-2)).toBeCloseTo(0, 12)
    expect(zeta(-4)).toBeCloseTo(0, 12)
    expect(zeta(-6)).toBeCloseTo(0, 12)
    expect(zeta(1 + 1e-6)).toBeGreaterThan(1e5)
    expect(zeta(1 - 1e-6)).toBeLessThan(-1e5)
  })

  test('ζ vanishes on the critical line at the known heights', () => {
    const zeros = [
      14.134725142, 21.022039639, 25.01085758, 30.424876126, 32.935061588,
      37.586178159, 40.918719012, 43.327073281, 48.005150881, 49.773832478,
    ]
    zeros.forEach(height => {
      expect(zetaOnCriticalLine(height), `${height}`).toBeLessThan(1e-7)
    })
    // … and not in between.
    expect(zetaOnCriticalLine(0)).toBeCloseTo(1.4603545088, 9)
    expect(zetaOnCriticalLine(18)).toBeGreaterThan(1)
  })

  test('π(x) counts the primes up to x', () => {
    expect(primeCount(1.9)).toBe(0)
    expect(primeCount(2)).toBe(1)
    expect(primeCount(10)).toBe(4)
    expect(primeCount(100)).toBe(25)
    expect(primeCount(1000)).toBe(168)
    expect(primeCount(10_000)).toBe(1229)
    expect(primeCount(-5)).toBe(0)
  })

  test('the logarithmic integral: li(2) ≈ 1.045, li(100) ≈ 30.126', () => {
    expect(logarithmicIntegral(2)).toBeCloseTo(1.04516378, 8)
    expect(logarithmicIntegral(100)).toBeCloseTo(30.12614158, 7)
    expect(logarithmicIntegral(1000)).toBeCloseTo(177.60965799, 6)
    expect(logarithmicIntegral(1)).toBeNaN()
  })
})

describe('expressions', () => {
  test('the four operations, with the usual precedence', () => {
    expect(evaluate('1 + 2 * 3', 0)).toBe(7)
    expect(evaluate('(1 + 2) * 3', 0)).toBe(9)
    expect(evaluate('8 / 4 / 2', 0)).toBe(1)
    expect(evaluate('10 - 4 - 3', 0)).toBe(3)
    expect(evaluate('x * x - 2', 3)).toBe(7)
  })

  test('a power binds tighter than a sign, and to the right', () => {
    expect(evaluate('-x^2', 3)).toBe(-9)
    expect(evaluate('2^3^2', 0)).toBe(512)
    expect(evaluate('2^-1', 0)).toBe(0.5)
    expect(evaluate('x^2 + 1', -2)).toBe(5)
  })

  test('functions and constants', () => {
    expect(evaluate('sqrt(x)', 16)).toBe(4)
    expect(evaluate('ln(e)', 0)).toBe(1)
    expect(evaluate('sin(pi / 2)', 0)).toBe(1)
    expect(evaluate('gamma(x + 1)', 4)).toBeCloseTo(24, 10)
    expect(evaluate('x / ln(x)', 100)).toBeCloseTo(21.7147, 4)
    expect(evaluate('li(x) - li(2)', 100)).toBeCloseTo(29.0809778, 7)
    expect(evaluate('primepi(x)', 100)).toBe(25)
    expect(evaluate('zetaline(x)', 14.134725142)).toBeLessThan(1e-7)
  })

  test('what cannot be read is no function', () => {
    const unreadable = [
      '',
      'x +',
      '2 x',
      'foo(x)',
      'sin x',
      '(x',
      'x)',
      'x $ 2',
      'y',
      // Every JavaScript object has it: no table of names holds it.
      'constructor',
      'constructor(x)',
    ]
    unreadable.forEach(source => {
      expect(Option.isNone(parseExpression(source)), source).toBe(true)
    })
  })
})

describe('plots', () => {
  const plot = parsePlot([
    'size: 600 300',
    'x: -2 4 | x',
    'y: -1 2 | y',
    'xticks: -2 0 0.5=1/2 4',
    'curve: x / 2',
    'curve dashed: 1 | 0 2',
    'steps: floor(x)',
    'dots: (0, 0) (4, 2)',
    'dots open: (1, 0.5)',
    'vline dashed: 0.5',
    'hline: 1',
    'band: 0 1',
    'label: (4, 2) coin',
    'label end: (1, 0.5) au milieu (ou presque)',
  ])

  test('every instruction is read', () => {
    expect(plot.errors).toEqual([])
    expect(plot.width).toBe(600)
    expect(plot.height).toBe(300)
    expect(plot.xName).toBe('x')
    expect(plot.yName).toBe('y')
  })

  test('a point is placed from the ranges of the axes, y upwards', () => {
    // x: -2 → 0, 4 → 600. y: -1 → 300, 2 → 0.
    expect(strokes(plot.curves[0]?.path ?? '')).toHaveLength(1)
    const line = strokes(plot.curves[0]?.path ?? '')[0] ?? []
    expect(line[0]).toEqual([0, 300])
    expect(line[line.length - 1]).toEqual([600, 0])
    expect(plot.curves[0]?.stroke).toBe('plain')
  })

  test('a curve can be dashed and drawn between two values of x only', () => {
    const line = strokes(plot.curves[1]?.path ?? '')[0] ?? []
    expect(plot.curves[1]?.stroke).toBe('dashed')
    expect(line[0]).toEqual([200, 100])
    expect(line[line.length - 1]).toEqual([400, 100])
  })

  test('a staircase goes flat, then straight up, exactly where it jumps', () => {
    // floor(x) climbs one unit (100) at each integer (every 100). Its steps
    // at -2 and at 3 are outside the plot: they are not drawn.
    expect(plot.curves[2]?.path).toBe('M100 300H200V200H300V100H400V0H500')
  })

  test('the staircase of the primes jumps at each prime', () => {
    const primes = parsePlot(['x: 0 10', 'y: 0 4', 'steps: primepi(x)'])
    // x: 64 per unit, y: 100 per unit. Jumps at 2, 3, 5 and 7.
    expect(primes.curves[0]?.path).toBe(
      'M0 400H128V300H192V200H320V100H448V0H640',
    )
  })

  test('the axes go through zero, the grid through the graduations', () => {
    expect(plot.axes).toBe('M0 200H600M200 0V300')
    expect(plot.grid).toContain('M250 0V300')
    expect(plot.xTicks).toEqual([
      { position: 0, text: '−2' },
      { position: 33.3, text: '0' },
      { position: 41.7, text: '1/2' },
      { position: 100, text: '4' },
    ])
    // Without `yticks`, round values.
    expect(plot.yTicks.map(tick => tick.text)).toEqual([
      '−1',
      '−0.5',
      '0',
      '0.5',
      '1',
      '1.5',
      '2',
    ])
  })

  test('dots, lines, bands and labels are placed in the same frame', () => {
    expect(plot.dots).toEqual([
      { left: 33.3, top: 66.7, isOpen: false },
      { left: 100, top: 0, isOpen: false },
      { left: 50, top: 50, isOpen: true },
    ])
    expect(plot.rules).toEqual([
      { path: 'M250 0V300', stroke: 'dashed' },
      { path: 'M0 100H600', stroke: 'plain' },
    ])
    expect(plot.bands).toEqual([{ x: 200, width: 100 }])
    expect(plot.labels).toEqual([
      { left: 100, top: 0, anchor: 'start', text: 'coin' },
      { left: 50, top: 50, anchor: 'end', text: 'au milieu (ou presque)' },
    ])
  })

  // An area under a density is a probability: it stops at the curve.
  test('an area lies between the axis and its curve, between two values', () => {
    const { areas, errors } = parsePlot([
      'size: 600 300',
      'x: 0 6',
      'y: 0 3',
      'area: x / 2 | 2 4',
    ])
    expect(errors).toEqual([])
    expect(areas).toHaveLength(1)
    const outline = (areas[0] ?? '').match(/-?[\d.]+ -?[\d.]+/g) ?? []
    // Up from the axis, along the curve, and back down to the axis.
    expect(outline[0]).toBe('200 300')
    expect(outline[1]).toBe('200 200')
    expect(outline).toContain('300 150')
    expect(outline[outline.length - 2]).toBe('400 100')
    expect(outline[outline.length - 1]).toBe('400 300')
    expect(areas[0]).toMatch(/Z$/)
  })

  test('an area stays inside the plot, on both sides of the axis', () => {
    const { areas } = parsePlot([
      'size: 400 400',
      'x: -2 2',
      'y: -1 1',
      'area: x',
    ])
    const heights = Array.from(
      (areas[0] ?? '').matchAll(/[\d.]+ (-?[\d.]+)/g),
      match => Number(match[1]),
    )
    expect(Math.min(...heights)).toBe(0)
    expect(Math.max(...heights)).toBe(400)
    // It rests on the axis, not on the bottom of the plot.
    expect(heights[0]).toBe(200)
  })

  test('a span is a distance: a line with an arrow head at each end', () => {
    const { spans, errors } = parsePlot([
      'size: 600 300',
      'x: 0 6',
      'y: 0 3',
      'span: (1, 1) (3, 1)',
      'span: (5, 1) (5, 2)',
    ])
    expect(errors).toEqual([])
    // The tips are at the points; the line stops at the base of the heads.
    expect(spans).toEqual([
      {
        path: 'M112 200L288 200',
        heads: 'M100 200L112 195L112 205ZM300 200L288 205L288 195Z',
      },
      {
        path: 'M500 188L500 112',
        heads: 'M500 200L495 188L505 188ZM500 100L505 112L495 112Z',
      },
    ])
  })

  test('an area or a span that cannot be drawn is an error', () => {
    const lines = [
      'area: foo(x)',
      'area: x | 2 1',
      'area: ln(x) | 0 1',
      'area dashed: x',
      'span: (0, 0)',
      'span: (0, 0) (0, 0)',
      // Shorter than its two heads.
      'span: (0, 0) (0.05, 0)',
      'span: (0, 0) (1, 1) (2, 2)',
      'span: (0, 0) here (1, 1)',
    ]
    const { areas, spans, errors } = parsePlot(['x: 0 2', 'y: -1 2', ...lines])
    expect(errors).toEqual(lines)
    expect([...areas, ...spans]).toEqual([])
  })

  test('the numbers of an area and of a span are part of the shape', () => {
    const shapeOf = (line: string) =>
      plotShape(parsePlot(['x: 0 2', 'y: 0 2', line]))
    expect(shapeOf('area: x | 0 1')).not.toEqual(shapeOf('area: x | 0 2'))
    expect(shapeOf('area: x')).not.toEqual(shapeOf('area: x / 2'))
    expect(shapeOf('span: (0, 0) (1, 1)')).not.toEqual(
      shapeOf('span: (0, 0) (1, 2)'),
    )
  })

  test('a third curve can be dotted; an unknown stroke is an error', () => {
    const three = parsePlot([
      'x: 0 1',
      'y: 0 1',
      'curve: x',
      'curve dashed: x^2',
      'curve dotted: x^3',
      'steps dotted: floor(2 * x) / 2',
      'vline dotted: 0.5',
    ])
    expect(three.errors).toEqual([])
    expect(three.curves.map(curve => curve.stroke)).toEqual([
      'plain',
      'dashed',
      'dotted',
      'dotted',
    ])
    expect(three.rules.map(rule => rule.stroke)).toEqual(['dotted'])
    expect(
      parsePlot(['x: 0 1', 'y: 0 1', 'curve wavy: x', 'dots closed: (0, 0)'])
        .errors,
    ).toEqual(['curve wavy: x', 'dots closed: (0, 0)'])
  })

  test('an unknown instruction is an error, whatever its name', () => {
    const lines = ['nope: 1', 'constructor: 1', 'constructor dashed: 1']
    expect(parsePlot(lines).errors).toEqual(lines)
  })

  test('an axis without zero in its range draws no axis line', () => {
    const positive = parsePlot(['x: 2 100', 'y: 1 30', 'curve: x / ln(x)'])
    expect(positive.axes).toBe('')
    expect(positive.errors).toEqual([])
  })

  test('the name of an axis may hold a bar', () => {
    expect(parsePlot(['x: 0 1 | t', 'y: 0 4 | |ζ(1/2 + it)|']).yName).toBe(
      '|ζ(1/2 + it)|',
    )
  })

  test('a curve stops where it leaves the plot and comes back after a pole', () => {
    const hyperbola = parsePlot(['x: -2 2', 'y: -5 5', 'curve: 1 / x'])
    const branches = strokes(hyperbola.curves[0]?.path ?? '')
    expect(branches).toHaveLength(2)
    const [left = [], right = []] = branches
    // The left branch falls to the bottom edge, the right one starts at the
    // top edge: no stroke crosses the pole.
    expect(left[left.length - 1]?.[1]).toBe(400)
    expect(right[0]?.[1]).toBe(0)
    expect(left[left.length - 1]?.[0]).toBeLessThan(320)
    expect(right[0]?.[0]).toBeGreaterThan(320)
    // Every point is inside the plot.
    branches.flat().forEach(([x, y]) => {
      expect(x).toBeGreaterThanOrEqual(0)
      expect(x).toBeLessThanOrEqual(640)
      expect(y).toBeGreaterThanOrEqual(0)
      expect(y).toBeLessThanOrEqual(400)
    })
  })

  test('Γ is drawn in one branch between each pair of poles', () => {
    const gammaPlot = parsePlot(['x: -3.5 4.5', 'y: -6 6', 'curve: gamma(x)'])
    // ]-3.5, -3[, ]-3, -2[, ]-2, -1[, ]-1, 0[ and ]0, 4.5].
    expect(strokes(gammaPlot.curves[0]?.path ?? '')).toHaveLength(5)
  })

  test('no stroke crosses a pole, even when both sides are inside the plot', () => {
    // Around -4, Γ is small on both sides before it shoots away: two
    // samples, one on each side of the pole, can both be inside the plot.
    const gammaPlot = parsePlot(['x: -4.5 4.5', 'y: -6 8', 'curve: gamma(x)'])
    const branches = strokes(gammaPlot.curves[0]?.path ?? '')
    expect(branches).toHaveLength(6)
    // x = -4 is at 640 / 18 = 35.6: no branch has points on both sides.
    branches.forEach(branch => {
      const sides = new Set(branch.map(([x]) => x < 35.55))
      expect(sides.size, JSON.stringify(branch.slice(0, 3))).toBe(1)
    })
  })

  test('no stroke joins the two sides of a jump', () => {
    const jumps = parsePlot(['x: 0 3', 'y: -1 3', 'curve: floor(x) + x / 10'])
    const branches = strokes(jumps.curves[0]?.path ?? '')
    // [0, 1[, [1, 2[, [2, 3[ and the last point, at 3.
    expect(branches.length).toBeGreaterThanOrEqual(3)
    branches.forEach(branch => {
      const heights = branch.map(([, y]) => y)
      // Each branch climbs 0.1 (10 px), never a whole unit (100 px).
      expect(Math.max(...heights) - Math.min(...heights)).toBeLessThan(15)
    })
  })

  test('a steep curve is not mistaken for a jump', () => {
    const steep = parsePlot(['x: -1 1', 'y: -1 1', 'curve: sin(40 * x)'])
    expect(strokes(steep.curves[0]?.path ?? '')).toHaveLength(1)
    const exponential = parsePlot(['x: 0 5', 'y: 0 100', 'curve: exp(x)'])
    expect(strokes(exponential.curves[0]?.path ?? '')).toHaveLength(1)
  })

  test('a curve reaches the bottom of its cusps and the top of its peaks', () => {
    // |x - 0.123| touches zero between two samples; x = 0.123 is at 359.4.
    const cusp = parsePlot(['x: -1 1', 'y: 0 1', 'curve: abs(x - 0.123)'])
    expect(cusp.curves[0]?.path).toContain('L359.4 400')
    // The modulus of zeta touches the axis at its first zeros.
    const modulus = parsePlot(['x: 0 50', 'y: 0 4', 'curve: zetaline(x)'])
    const lowest = (from: number, to: number): number =>
      Math.max(
        ...strokes(modulus.curves[0]?.path ?? '')
          .flat()
          .filter(([x]) => x >= from * 12.8 && x <= to * 12.8)
          .map(([, y]) => y),
      )
    // y = 400 is the axis.
    expect(lowest(14, 14.3)).toBeGreaterThan(399.8)
    expect(lowest(37.4, 37.8)).toBeGreaterThan(399.8)
    expect(lowest(48, 49.9)).toBeGreaterThan(399.8)
    // The top of a parabola between two samples: 1 - (x - 0.123)², at y = 0.
    const peak = parsePlot(['x: -1 1', 'y: 0 1', 'curve: 1 - (x - 0.123)^2'])
    expect(peak.curves[0]?.path).toContain('L359.4 0')
  })

  test('a point that cannot be read is reported, not dropped', () => {
    const errorsOf = (line: string) =>
      parsePlot(['x: 0 4', 'y: 0 4', line]).errors
    expect(errorsOf('dots: (1, 1) (2, 3)')).toEqual([])
    expect(errorsOf('dots: (1, 1) (2; 1)')).toEqual(['dots: (1, 1) (2; 1)'])
    expect(errorsOf('dots: (1, 1) junk')).toEqual(['dots: (1, 1) junk'])
    expect(errorsOf('dots open: (1.2.3, 1)')).toEqual(['dots open: (1.2.3, 1)'])
    expect(errorsOf('label: (1.2.3, 1) text')).toEqual([
      'label: (1.2.3, 1) text',
    ])
    expect(errorsOf('label: (1, -.5) text')).toEqual([])
  })

  test('a line joins the points it is given, in their order', () => {
    const measures = parsePlot([
      'size: 600 300',
      'x: 0 3',
      'y: 0 1',
      'line: (0, 1) (1, 0.5) (3, 0)',
      'line dashed: (0, 0) (3, 1)',
    ])
    expect(measures.errors).toEqual([])
    expect(measures.curves).toEqual([
      { path: 'M0 0L200 150L600 300', stroke: 'plain' },
      { path: 'M0 300L600 0', stroke: 'dashed' },
    ])
  })

  test('a line that misses a point is an error, and its points are its shape', () => {
    const read = (line: string) => parsePlot(['x: 0 4', 'y: 0 4', line])
    expect(read('line: (1, 1)').errors).toEqual(['line: (1, 1)'])
    expect(read('line: (1, 1) (2; 1)').errors).toEqual(['line: (1, 1) (2; 1)'])
    expect(read('line wavy: (1, 1) (2, 1)').errors).toEqual([
      'line wavy: (1, 1) (2, 1)',
    ])
    expect(plotShape(read('line: (1, 1) (2, 1)'))).not.toEqual(
      plotShape(read('line: (1, 1) (2, 2)')),
    )
  })

  test('the part of the axis a curve is drawn on must be readable', () => {
    const errorsOf = (line: string) =>
      parsePlot(['x: 0 4', 'y: 0 4', line]).errors
    expect(errorsOf('curve: x | 1 2')).toEqual([])
    expect(errorsOf('curve: 1 | a b')).toEqual(['curve: 1 | a b'])
    expect(errorsOf('curve: x | 2 1')).toEqual(['curve: x | 2 1'])
    expect(errorsOf('curve: x | 2')).toEqual(['curve: x | 2'])
    expect(errorsOf('steps: floor(x) | 3 3')).toEqual(['steps: floor(x) | 3 3'])
    const broken = parsePlot(['x: 0 4', 'y: 0 4', 'curve: 1 | a b'])
    expect(broken.curves).toEqual([])
  })

  test('the shape of a plot holds its numbers, not its words', () => {
    const shapeOf = (lines: ReadonlyArray<string>) =>
      plotShape(parsePlot(lines))
    const french = ['size: 640 400', 'x: 0 4 | partie réelle', 'y: 0 1']
    expect(shapeOf([...french, 'xticks: 0 3.14=π 4'])).toEqual(
      shapeOf([
        'size: 640 400',
        'x: 0 4 | real part',
        'y: 0 1',
        'xticks: 0 3.14=pi 4',
      ]),
    )
    // One tick more is one element more in the page.
    expect(shapeOf([...french, 'xticks: 0 1 2'])).not.toEqual(
      shapeOf([...french, 'xticks: 0 1 2 3']),
    )
    expect(shapeOf(['x: 0 4', 'y: 0 1'])).not.toEqual(
      shapeOf(['x: 0 5', 'y: 0 1']),
    )
    expect(shapeOf(['size: 640 400', 'x: 0 4'])).not.toEqual(
      shapeOf(['size: 640 300', 'x: 0 4']),
    )
  })

  test('a line that cannot be read is reported, as it was written', () => {
    const broken = parsePlot([
      'x: 3 1',
      'y: 0 1',
      'curve: foo(x)',
      'dots: nowhere',
      'vline: here',
      'band: 2 1',
      'label: no point',
      'shape: round',
      'not an instruction',
    ])
    expect(broken.errors).toEqual([
      'x: 3 1',
      'curve: foo(x)',
      'dots: nowhere',
      'vline: here',
      'band: 2 1',
      'label: no point',
      'shape: round',
      'not an instruction',
    ])
  })

  test('two plots that differ only by their words have the same shape', () => {
    const french = parsePlot([
      'x: 0 1 | temps',
      'y: 0 1',
      'curve: x',
      'label: (0.5, 0.5) la droite',
    ])
    const english = parsePlot([
      'x: 0 1 | time',
      'y: 0 1',
      'curve: x',
      'label: (0.5, 0.5) the line',
    ])
    const other = parsePlot([
      'x: 0 1 | time',
      'y: 0 1',
      'curve: x^2',
      'label: (0.5, 0.5) the line',
    ])
    expect(plotShape(english)).toEqual(plotShape(french))
    expect(plotShape(other)).not.toEqual(plotShape(french))
  })
})
