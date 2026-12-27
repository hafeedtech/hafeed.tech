import { Option, Schema } from 'effect'

import { describe, expect, it, test } from '@effect/vitest'

import { FONT_STYLESHEETS } from './fonts'
import {
  type MathNode,
  mathErrors,
  mathGlyphs,
  mathShape,
  mathText,
  parseMath,
} from './math'

// The spaces TeX puts between atoms, written into the text.
const THIN = '\u2009'
const MEDIUM = '\u2005'
const THICK = '\u2004'
// What keeps a letter off the parenthesis that follows it: one after a
// Latin letter, two after a Greek one.
const HAIR = '\u200a'

const text = (value: string): MathNode => ({ _tag: 'Text', text: value })
const italic = (value: string): MathNode => ({ _tag: 'Italic', text: value })

const inline = (source: string) => parseMath(source, false)
const display = (source: string) => parseMath(source, true)

describe('letters, digits and symbols', () => {
  test('letters are italic, digits upright, and neighbours are joined', () => {
    expect(inline('2xy')).toEqual([text('2'), italic('xy')])
    expect(inline('3.14')).toEqual([text('3.14')])
  })

  test('lowercase Greek is italic, uppercase Greek upright', () => {
    expect(inline('\\pi\\zeta')).toEqual([italic('πζ')])
    expect(inline('\\Gamma')).toEqual([text('Γ')])
  })

  test('the operators of logic', () => {
    expect(mathText(inline('a \\oplus b'))).toBe('a ⊕ b')
    expect(mathText(inline('a \\land \\lnot b'))).toBe('a ∧ ¬b')
    expect(mathText(inline('a \\lor b'))).toBe('a ∨ b')
    Array.from('⊕∧∨¬').forEach(glyph =>
      expect(mathGlyphs, glyph).toContain(glyph),
    )
  })

  test('a letter does not touch the parenthesis that follows it', () => {
    expect(inline('\\zeta(s)')).toEqual([
      italic('ζ'),
      text(`${HAIR}${HAIR}(`),
      italic('s'),
      text(')'),
    ])
    expect(inline('\\Gamma(x)')).toEqual([
      text(`Γ${HAIR}${HAIR}(`),
      italic('x'),
      text(')'),
    ])
    expect(inline('\\pi[x]')).toEqual([
      italic('π'),
      text(`${HAIR}${HAIR}[`),
      italic('x'),
      text(']'),
    ])
    // A Latin letter leans less: half as much.
    expect(inline('f(x)')).toEqual([
      italic('f'),
      text(`${HAIR}(`),
      italic('x'),
      text(')'),
    ])
    expect(inline('xy(t)')).toEqual([
      italic('xy'),
      text(`${HAIR}(`),
      italic('t'),
      text(')'),
    ])
    // Not after a digit, an upright word or an exponent.
    expect(JSON.stringify(inline('\\mathrm{Li}(x)'))).not.toContain(HAIR)
    expect(JSON.stringify(inline('\\sin(x)'))).not.toContain(HAIR)
    expect(inline('2(x)')).toEqual([text('2('), italic('x'), text(')')])
    expect(JSON.stringify(inline('\\zeta^2(s)'))).not.toContain(HAIR)
    // Nor in what a screen reader says.
    expect(mathText(inline('\\zeta(s)'))).toBe('ζ(s)')
    expect(mathText(inline('\\Gamma(n+1)'))).toBe('Γ(n + 1)')
    expect(mathText(inline('f(x) = 0'))).toBe('f(x) = 0')
  })

  test('a decimal comma is written {,}; a bare comma separates', () => {
    expect(inline('3{,}14')).toEqual([text('3,14')])
    expect(inline('1,2')).toEqual([text(`1,${THIN}2`)])
  })

  test('blackboard letters, upright letters and words', () => {
    expect(inline('\\mathbb{R}')).toEqual([text('ℝ')])
    expect(inline('\\mathrm{d}t')).toEqual([text('d'), italic('t')])
    expect(inline('\\text{si }x')).toEqual([
      { _tag: 'Words', text: 'si ' },
      italic('x'),
    ])
  })

  test('a prime, braces and a percent sign', () => {
    expect(inline("f'(x)")).toEqual([
      italic('f'),
      text('′('),
      italic('x'),
      text(')'),
    ])
    expect(inline('\\{0\\}')).toEqual([text('{0}')])
    expect(inline('40\\%')).toEqual([text('40%')])
  })

  test('no arrow is one that iOS draws as an emoji', () => {
    const arrows = inline(
      '\\to \\rightarrow \\leftarrow \\mapsto \\implies \\iff \\Leftarrow \\Longrightarrow \\Longleftrightarrow',
    )
    expect(mathErrors(arrows)).toEqual([])
    expect(JSON.stringify(arrows)).not.toMatch(/[↔-↙↩↪]/)
  })
})

describe('spacing', () => {
  test('a medium space around an operation, a thick one around a relation', () => {
    expect(inline('a+b')).toEqual([
      italic('a'),
      text(`${MEDIUM}+${MEDIUM}`),
      italic('b'),
    ])
    expect(inline('x=1')).toEqual([italic('x'), text(`${THICK}=${THICK}1`)])
    expect(inline('s \\neq 1')).toEqual([
      italic('s'),
      text(`${THICK}≠${THICK}1`),
    ])
  })

  test('a minus is a real minus, and a sign takes no space', () => {
    expect(inline('a-b')).toEqual([
      italic('a'),
      text(`${MEDIUM}−${MEDIUM}`),
      italic('b'),
    ])
    expect(inline('-x')).toEqual([text('−'), italic('x')])
    expect(inline('x=-1')).toEqual([italic('x'), text(`${THICK}=${THICK}−1`)])
    expect(inline('(-1)')).toEqual([text('(−1)')])
  })

  test('a factorial sticks to its number', () => {
    expect(inline('n!')).toEqual([italic('n'), text('!')])
    expect(inline('(n-1)!')).toEqual([
      text('('),
      italic('n'),
      text(`${MEDIUM}−${MEDIUM}1)!`),
    ])
  })

  test('a function name is upright, with a thin space before a letter', () => {
    expect(inline('\\sin x')).toEqual([text(`sin${THIN}`), italic('x')])
    expect(inline('\\ln(x)')).toEqual([text('ln('), italic('x'), text(')')])
    expect(inline('\\operatorname{Re}(s)')).toEqual([
      text('Re('),
      italic('s'),
      text(')'),
    ])
  })

  test('a comma is followed by a thin space', () => {
    expect(inline('f(x,y)')).toEqual([
      italic('f'),
      text(`${HAIR}(`),
      italic('x'),
      text(`,${THIN}`),
      italic('y'),
      text(')'),
    ])
  })

  test('explicit spaces join what precedes them and change nothing else', () => {
    expect(inline('x\\,\\mathrm{d}t')).toEqual([
      italic('x'),
      text(`${THIN}d`),
      italic('t'),
    ])
    expect(inline('a\\quad b')).toEqual([
      italic('a'),
      text('\u2003'),
      italic('b'),
    ])
  })
})

describe('scripts', () => {
  test('one script on a letter is a plain exponent or index', () => {
    expect(inline('x^2')).toEqual([
      italic('x'),
      { _tag: 'Sup', nodes: [text('2')] },
    ])
    expect(inline('u_n')).toEqual([
      italic('u'),
      { _tag: 'Sub', nodes: [italic('n')] },
    ])
  })

  test('without braces an exponent is one character', () => {
    expect(inline('x^23')).toEqual([
      italic('x'),
      { _tag: 'Sup', nodes: [text('2')] },
      text('3'),
    ])
  })

  test('a script is set tight: no space around its operators', () => {
    expect(inline('t^{x-1}')).toEqual([
      italic('t'),
      { _tag: 'Sup', nodes: [italic('x'), text('−1')] },
    ])
    expect(inline('e^{-t}')).toEqual([
      italic('e'),
      { _tag: 'Sup', nodes: [text('−'), italic('t')] },
    ])
  })

  test('an exponent after a parenthesis belongs to the parenthesis', () => {
    expect(inline('(n+1)^2')).toEqual([
      text('('),
      italic('n'),
      text(`${MEDIUM}+${MEDIUM}1)`),
      { _tag: 'Sup', nodes: [text('2')] },
    ])
  })

  test('an index and an exponent together stand in one column', () => {
    expect(inline('x_n^2')).toEqual([
      {
        _tag: 'Scripts',
        base: [italic('x')],
        sub: Option.some([italic('n')]),
        sup: Option.some([text('2')]),
      },
    ])
  })
})

describe('fractions and roots', () => {
  test('a fraction is full size only in a displayed formula', () => {
    const fraction = (isDisplay: boolean): MathNode => ({
      _tag: 'Fraction',
      numerator: [text('1')],
      denominator: [italic('n')],
      isDisplay,
      hasBar: true,
    })
    expect(inline('\\frac{1}{n}')).toEqual([fraction(false)])
    expect(display('\\frac{1}{n}')).toEqual([fraction(true)])
    expect(inline('\\dfrac{1}{n}')).toEqual([fraction(true)])
    expect(display('\\tfrac{1}{n}')).toEqual([fraction(false)])
  })

  test('a fraction inside a fraction is smaller', () => {
    expect(display('\\frac{1}{\\frac{1}{n}}')).toEqual([
      {
        _tag: 'Fraction',
        numerator: [text('1')],
        denominator: [
          {
            _tag: 'Fraction',
            numerator: [text('1')],
            denominator: [italic('n')],
            isDisplay: false,
            hasBar: true,
          },
        ],
        isDisplay: true,
        hasBar: true,
      },
    ])
  })

  // Each floor of a continued fraction is as large as the one above it.
  test('a continued fraction keeps its size from floor to floor', () => {
    const floor = (denominator: ReadonlyArray<MathNode>): MathNode => ({
      _tag: 'Fraction',
      numerator: [text('1')],
      denominator,
      isDisplay: true,
      hasBar: true,
      isContinued: true,
    })
    const inner = floor([text('3\u2005+\u2005⋱')])
    const nodes = [
      text('1\u2005+\u2005'),
      floor([text('2\u2005+\u2005'), inner]),
    ]
    const source = '1 + \\cfrac{1}{2 + \\cfrac{1}{3 + \\ddots}}'
    expect(display(source)).toEqual(nodes)
    expect(inline(source)).toEqual(nodes)
    expect(mathErrors(nodes)).toEqual([])
    expect(mathText(nodes)).toBe('1 + 1/(2 + 1/(3 + ⋱))')
    // An ordinary fraction is not one.
    expect(display('\\frac{1}{n}')[0]).not.toHaveProperty('isContinued')
  })

  // The two are drawn differently: one language cannot use one, and the
  // other language the other.
  test('a continued fraction has not the shape of an ordinary one', () => {
    expect(mathShape(display('\\cfrac{1}{2}'))).not.toEqual(
      mathShape(display('\\dfrac{1}{2}')),
    )
  })

  // `\\cfrac[l]{1}{2}` is LaTeX, but its option is not read: without an error
  // the bracket would pass for the numerator.
  test('the option of a continued fraction is an error', () => {
    expect(mathErrors(display('\\cfrac[l]{1}{2}'))).toContain('\\cfrac[')
  })

  test('a binomial coefficient is a fraction without a bar, in parentheses', () => {
    expect(inline('\\binom{n}{k}')).toEqual([
      {
        _tag: 'Fenced',
        open: Option.some('paren-open'),
        close: Option.some('paren-close'),
        nodes: [
          {
            _tag: 'Fraction',
            numerator: [italic('n')],
            denominator: [italic('k')],
            isDisplay: false,
            hasBar: false,
          },
        ],
      },
    ])
  })

  test('a root and an overline hold what is under them', () => {
    expect(inline('\\sqrt{2\\pi n}')).toEqual([
      { _tag: 'Root', radicand: [text('2'), italic('πn')] },
    ])
    expect(inline('\\overline{z}')).toEqual([
      { _tag: 'Overline', nodes: [italic('z')] },
    ])
  })
})

describe('large operators', () => {
  test('a displayed sum carries its limits above and below', () => {
    expect(display('\\sum_{n=1}^{\\infty} u_n')).toEqual([
      {
        _tag: 'Limits',
        operator: [{ _tag: 'Big', text: '∑' }],
        isWord: false,
        lower: Option.some([italic('n'), text('=1')]),
        upper: Option.some([text('∞')]),
      },
      text(THIN),
      italic('u'),
      { _tag: 'Sub', nodes: [italic('n')] },
    ])
  })

  test('in a line of text the limits of a sum stay on its side', () => {
    expect(inline('\\sum_{n=1}^{\\infty}')).toEqual([
      {
        _tag: 'Scripts',
        base: [text('∑')],
        sub: Option.some([italic('n'), text('=1')]),
        sup: Option.some([text('∞')]),
      },
    ])
  })

  test('the limits of an integral stay on its side, even displayed', () => {
    expect(display('\\int_0^{+\\infty}')).toEqual([
      {
        _tag: 'Scripts',
        base: [{ _tag: 'Integral', text: '∫', isDisplay: true }],
        sub: Option.some([text('0')]),
        sup: Option.some([text('+∞')]),
      },
    ])
  })

  // An integral sign is taller than a letter, and taller still in a
  // displayed formula: it is a node of its own, which the page can size.
  test('an integral sign is a sign of its own, in a sentence too', () => {
    expect(inline('\\int_0^1')).toEqual([
      {
        _tag: 'Scripts',
        base: [{ _tag: 'Integral', text: '∫', isDisplay: false }],
        sub: Option.some([text('0')]),
        sup: Option.some([text('1')]),
      },
    ])
    expect(inline('\\oint f')).toEqual([
      { _tag: 'Integral', text: '∮', isDisplay: false },
      text(THIN),
      italic('f'),
    ])
    expect(display('2\\int f')).toEqual([
      text(`2${THIN}`),
      { _tag: 'Integral', text: '∫', isDisplay: true },
      text(THIN),
      italic('f'),
    ])
    // A sum is not an integral.
    expect(display('\\sum')).toEqual([{ _tag: 'Big', text: '∑' }])
    expect(mathErrors(display('\\int_0^1 f'))).toEqual([])
  })

  test('a displayed limit hangs what it tends to below the word', () => {
    expect(display('\\lim_{n \\to \\infty}')).toEqual([
      {
        _tag: 'Limits',
        operator: [text('lim')],
        isWord: true,
        lower: Option.some([italic('n'), text('→∞')]),
        upper: Option.none(),
      },
    ])
    expect(inline('\\lim_{n \\to \\infty}')).toEqual([
      text('lim'),
      { _tag: 'Sub', nodes: [italic('n'), text('→∞')] },
    ])
  })

  test('\\underset writes under a relation when it holds', () => {
    const equivalent: MathNode = {
      _tag: 'Limits',
      operator: [text('∼')],
      isWord: true,
      lower: Option.some([italic('n'), text('→+∞')]),
      upper: Option.none(),
    }
    const source = 'a \\underset{n \\to +\\infty}{\\sim} b'
    // It is still a relation: thick spaces around it.
    const expected = [
      italic('a'),
      text(THICK),
      equivalent,
      text(THICK),
      italic('b'),
    ]
    expect(display(source)).toEqual(expected)
    // Under the sign in a sentence too: beside it, it would read as an index.
    expect(inline(source)).toEqual(expected)
    expect(mathErrors(display(source))).toEqual([])
    expect(mathText(display(source))).toBe('a ∼_(n→+∞) b')
    // Without a braced relation, what is under a single atom keeps its class.
    expect(display('a \\underset{n}\\sim b')).toEqual([
      italic('a'),
      text(THICK),
      { ...equivalent, lower: Option.some([italic('n')]) },
      text(THICK),
      italic('b'),
    ])
    expect(mathErrors(display('a \\underset{n}'))).not.toEqual([])
  })
})

describe('delimiters and tables', () => {
  test('\\left and \\right enclose what stretches them', () => {
    expect(display('\\left(\\frac{n}{e}\\right)^n')).toEqual([
      {
        _tag: 'Scripts',
        base: [
          {
            _tag: 'Fenced',
            open: Option.some('paren-open'),
            close: Option.some('paren-close'),
            nodes: [
              {
                _tag: 'Fraction',
                numerator: [italic('n')],
                denominator: [italic('e')],
                isDisplay: true,
                hasBar: true,
              },
            ],
          },
        ],
        sub: Option.none(),
        sup: Option.some([italic('n')]),
      },
    ])
  })

  test('a dot stands for a missing delimiter', () => {
    expect(inline('\\left. x \\right|')).toEqual([
      {
        _tag: 'Fenced',
        open: Option.none(),
        close: Option.some('bar'),
        nodes: [italic('x')],
      },
    ])
    expect(inline('\\left\\lfloor x \\right\\rfloor')).toEqual([
      {
        _tag: 'Fenced',
        open: Option.some('floor-open'),
        close: Option.some('floor-close'),
        nodes: [italic('x')],
      },
    ])
  })

  test('cases are rows of cells behind a brace', () => {
    expect(
      display(
        '\\begin{cases} 1 & \\text{si } n = 0 \\\\ n & \\text{sinon} \\end{cases}',
      ),
    ).toEqual([
      {
        _tag: 'Fenced',
        open: Option.some('brace-open'),
        close: Option.none(),
        nodes: [
          {
            _tag: 'Table',
            kind: 'cases',
            columns: 2,
            rows: [
              [
                [text('1')],
                [
                  { _tag: 'Words', text: 'si ' },
                  italic('n'),
                  text(`${THICK}=${THICK}0`),
                ],
              ],
              [[italic('n')], [{ _tag: 'Words', text: 'sinon' }]],
            ],
          },
        ],
      },
    ])
  })

  test('aligned equations are rows of cells, and a last \\\\ opens no row', () => {
    expect(
      display('\\begin{aligned} a &= b \\\\ &= c \\\\ \\end{aligned}'),
    ).toEqual([
      {
        _tag: 'Table',
        kind: 'aligned',
        columns: 2,
        rows: [
          // The space before the sign is the cell's (CSS): nothing is on
          // its left in the cell.
          [[italic('a')], [text(`=${THICK}`), italic('b')]],
          [[], [text(`=${THICK}`), italic('c')]],
        ],
      },
    ])
  })

  test('a matrix is rows of cells between parentheses', () => {
    expect(
      display('\\begin{pmatrix} 10 & 4 \\\\ 4 & -x \\end{pmatrix}'),
    ).toEqual([
      {
        _tag: 'Fenced',
        open: Option.some('paren-open'),
        close: Option.some('paren-close'),
        nodes: [
          {
            _tag: 'Table',
            kind: 'pmatrix',
            columns: 2,
            rows: [
              [[text('10')], [text('4')]],
              [[text('4')], [text('−'), italic('x')]],
            ],
          },
        ],
      },
    ])
    expect(
      mathText(display('\\begin{pmatrix} 10 & 4 \\\\ 4 & 4 \\end{pmatrix}')),
    ).toBe('(10 4; 4 4)')
  })

  test('a norm and a transpose', () => {
    expect(mathText(inline('\\lVert u \\rVert = 1'))).toBe('‖u‖ = 1')
    expect(mathText(inline('u^\\top C u'))).toBe('u^⊤ Cu')
  })
})

describe('what is not understood', () => {
  test('an unknown command is kept as an error, as it was written', () => {
    expect(inline('a \\foo b')).toEqual([
      italic('a'),
      { _tag: 'Error', text: '\\foo' },
      italic('b'),
    ])
    expect(mathErrors(inline('a \\foo b'))).toEqual(['\\foo'])
  })

  test('what the reader does not draw is an error, not a silent guess', () => {
    // An n-th root: only the square root is drawn.
    expect(mathErrors(inline('\\sqrt[3]{x}'))).not.toEqual([])
    // Upright text holds letters, digits and spaces, not LaTeX.
    expect(mathErrors(inline('\\mathrm{\\pi}'))).not.toEqual([])
    expect(mathErrors(inline('\\mathrm{a^2}'))).not.toEqual([])
    expect(mathErrors(inline('\\operatorname{\\sin x}'))).not.toEqual([])
    expect(mathErrors(inline('\\operatorname{a_{1}}'))).not.toEqual([])
    expect(mathErrors(inline('\\mathrm{d}t + \\operatorname{Re}(s)'))).toEqual(
      [],
    )
    expect(mathErrors(inline('\\operatorname{li 2}'))).toEqual([])
  })

  test('errors are found wherever they are', () => {
    expect(mathErrors(display('\\frac{1}{\\foo}'))).toEqual(['\\foo'])
    expect(mathErrors(display('\\sum_{\\foo} x^{\\bar}'))).toHaveLength(2)
    expect(mathErrors(display('\\sqrt{\\left( \\foo \\right)}'))).toEqual([
      '\\foo',
    ])
    expect(
      mathErrors(display('\\begin{cases} \\foo & 1 \\end{cases}')),
    ).toEqual(['\\foo'])
  })

  test('what is opened must be closed', () => {
    expect(mathErrors(inline('a }'))).not.toEqual([])
    expect(mathErrors(inline('\\frac{1}{2'))).not.toEqual([])
    expect(mathErrors(inline('\\frac{1}'))).not.toEqual([])
    expect(mathErrors(inline('\\left( x'))).not.toEqual([])
    expect(mathErrors(inline('\\left( x \\right'))).not.toEqual([])
    expect(mathErrors(inline('\\begin{cases} x'))).not.toEqual([])
    expect(mathErrors(inline('\\begin{matrix} x \\end{matrix}'))).not.toEqual(
      [],
    )
    expect(mathErrors(inline('\\mathbb{A}'))).not.toEqual([])
    expect(mathErrors(inline('a & b'))).not.toEqual([])
    expect(mathErrors(inline('x^'))).not.toEqual([])
    expect(mathErrors(inline('é'))).not.toEqual([])
  })

  test('a correct formula has no error', () => {
    expect(
      mathErrors(
        display(
          '\\zeta(s) = 2^s \\pi^{s-1} \\sin\\left(\\frac{\\pi s}{2}\\right) \\Gamma(1-s)\\, \\zeta(1-s)',
        ),
      ),
    ).toEqual([])
  })
})

describe('shape', () => {
  test('two formulas that differ only by their words have the same shape', () => {
    const french = display('\\begin{cases} 1 & \\text{si } n = 0 \\end{cases}')
    const english = display('\\begin{cases} 1 & \\text{if } n = 0 \\end{cases}')
    expect(mathShape(english)).toEqual(mathShape(french))
    // A number is the same with a decimal comma (French) or a point.
    expect(mathShape(display('\\pi \\approx 3{,}14 + 0{,}5'))).toEqual(
      mathShape(display('\\pi \\approx 3.14 + 0.5')),
    )
    expect(mathShape(display('f(1, 2)'))).not.toEqual(
      mathShape(display('f(1.2)')),
    )
    expect(mathShape(display('x^2'))).not.toEqual(mathShape(display('x_2')))
    expect(mathShape(display('x+1'))).not.toEqual(mathShape(display('x+2')))
    expect(mathShape(display('\\frac{1}{2}'))).not.toEqual(
      mathShape(display('\\frac{1}{3}')),
    )
  })
})

// What a screen reader says: the formula in plain characters, which it reads
// in the language of the listener, instead of the LaTeX source.
describe('the name of a formula', () => {
  const nameOf = (source: string) => mathText(parseMath(source, false))
  const displayedNameOf = (source: string) => mathText(parseMath(source, true))

  test('letters, symbols and operators are written as they are drawn', () => {
    expect(nameOf('\\Gamma(n+1) = n!')).toBe('Γ(n + 1) = n!')
    expect(nameOf('\\operatorname{Re}(s) > 1')).toBe('Re(s) > 1')
    expect(nameOf('3{,}14 \\,\\mathrm{d}t')).toBe('3,14 dt')
    expect(nameOf('a \\quad\\text{et}\\quad b')).toBe('a et b')
  })

  test('scripts are marked, and grouped when they are more than a word', () => {
    expect(nameOf('x^2 + y_n')).toBe('x^2 + y_n')
    expect(nameOf('t^{x-1} e^{-t}')).toBe('t^(x−1) e^(−t)')
    expect(nameOf('\\int_0^{+\\infty} f')).toBe('∫_0^(+∞) f')
    expect(displayedNameOf('\\sum_{n=1}^{\\infty} a_n')).toBe('∑_(n=1)^∞ a_n')
    expect(displayedNameOf('\\left[ u \\right]_0^1')).toBe('[u]_0^1')
  })

  test('a fraction is a quotient, a root carries its sign', () => {
    expect(nameOf('\\frac{1}{2}')).toBe('1/2')
    expect(nameOf('\\frac{a+b}{n^s}')).toBe('(a+b)/(n^s)')
    expect(nameOf('\\sqrt{\\pi} + \\sqrt{2\\pi n}')).toBe('√π + √(2πn)')
    expect(nameOf('\\overline{\\rho}')).toBe('ρ¯')
    expect(nameOf('\\left(\\frac{n}{e}\\right)^n')).toBe('(n/e)^n')
  })

  test('the lines of a table are separated', () => {
    expect(
      displayedNameOf('\\begin{aligned} a &= b \\\\ &= c \\end{aligned}'),
    ).toBe('a = b; = c')
  })

  test('no LaTeX is left in it', () => {
    const name = displayedNameOf(
      '\\zeta(s) = 2^s \\pi^{s-1} \\sin\\left(\\frac{\\pi s}{2}\\right) \\Gamma(1-s)\\,\\zeta(1-s)',
    )
    expect(name).not.toMatch(/[\\{}]/)
    expect(name).toBe('ζ(s) = 2^s π^(s−1) sin (πs/2) Γ(1 − s) ζ(1 − s)')
  })
})

describe('the font of the formulas', () => {
  test('every symbol the reader can write is in the list asked of the font', () => {
    Array.from('∫∑∏∞≥≤≈∼⋯Γζπℝ′−×').forEach(glyph => {
      expect(mathGlyphs, glyph).toContain(glyph)
    })
    // Plain letters and digits come with any font.
    expect(mathGlyphs).not.toMatch(/[\x20-\x7e]/)
    expect(new Set(mathGlyphs).size).toBe(Array.from(mathGlyphs).length)
  })

  // The text font of the formulas has no ∫, ∑ or ≤: without a maths font
  // sent with the page, each system would draw them with whatever it has.
  test('the page asks for a maths font holding exactly these symbols', () => {
    const mathFont = FONT_STYLESHEETS.find(url =>
      url.includes('family=STIX+Two+Math'),
    )
    expect(mathFont).toBeDefined()
    const asked = new URL(mathFont ?? 'https://invalid').searchParams.get(
      'text',
    )
    expect(asked).toBe(mathGlyphs)
    // The fonts of the text are still asked for, whole.
    expect(FONT_STYLESHEETS.some(url => url.includes('STIX+Two+Text'))).toBe(
      true,
    )
  })
})

describe('properties of the reader', () => {
  // Pieces of formulas, in any order: most of what they make is wrong.
  const Piece = Schema.Union([
    Schema.Literals([
      '{',
      '}',
      '^',
      '_',
      '&',
      '\\',
      '\\\\',
      '\\frac',
      '\\sqrt',
      '\\sqrt[',
      '\\sum',
      '\\int',
      '\\lim',
      '\\underset',
      '\\left(',
      '\\left',
      '\\right)',
      '\\right',
      '\\text{',
      '\\mathbb{R}',
      '\\begin{cases}',
      '\\begin{aligned}',
      '\\end{cases}',
      '\\zeta',
      'x',
      '3.14',
      '+',
      '(',
      ' ',
    ]),
    Schema.String,
  ])

  it.prop(
    'any source has a name without hair spaces, and no empty error',
    [Schema.Array(Piece), Schema.Boolean],
    ([pieces, isDisplay]) => {
      const nodes = parseMath(pieces.join(''), isDisplay)
      const name = mathText(nodes)

      expect(name).toBe(name.trim())
      expect(name).not.toContain(HAIR)
      expect(mathErrors(nodes)).not.toContain('')
    },
  )

  const WellFormed = Schema.Literals([
    'x',
    '3.14',
    '+',
    'x^{2}',
    '\\zeta(s)',
    '\\frac{1}{2}',
    '\\sqrt{x}',
    '\\sum_{n=1}^{N} n',
    '\\left( x \\right)',
    '\\begin{cases} 1 & x \\\\ 2 \\end{cases}',
  ])

  it.prop(
    'what follows an end that nothing opened is reported, as it is written',
    [
      Schema.Array(WellFormed),
      Schema.Literals(['}', '&', '\\right', '\\\\', '\\end']),
      Schema.String,
      Schema.Boolean,
    ],
    ([formula, end, text, isDisplay]) => {
      const read = formula.join(' ')
      // The space keeps `\right` apart from a letter after it.
      const unread = `${end} ${text}`

      expect(mathErrors(parseMath(read, isDisplay))).toEqual([])
      expect(mathErrors(parseMath(`${read} ${unread}`, isDisplay))).toEqual([
        unread,
      ])
    },
  )

  // Names no table holds, those that every JavaScript object has included.
  const UnknownCommand = Schema.Literals([
    'nope',
    'constructor',
    'hasOwnProperty',
    'isPrototypeOf',
    'propertyIsEnumerable',
    'toLocaleString',
    'toString',
    'valueOf',
  ])

  const Wrapper = Schema.Literals([
    'x^{@}',
    'x_{@}',
    '\\frac{@}{2}',
    '\\frac{1}{@}',
    '\\binom{n}{@}',
    '\\sqrt{@}',
    '\\overline{@}',
    '\\underset{@}{\\sim}',
    '\\sum_{@}^{n} x',
    '\\left( @ \\right)',
    '\\begin{cases} 1 & @ \\\\ 2 \\end{cases}',
    '\\begin{aligned} x &= @ \\end{aligned}',
    '\\begin{pmatrix} 1 & @ \\\\ 2 & 3 \\end{pmatrix}',
  ])

  it.prop(
    'an unknown command is reported, however deep it is',
    [UnknownCommand, Schema.Array(Wrapper), Schema.Boolean],
    ([command, wrappers, isDisplay]) => {
      const source = wrappers.reduce<string>(
        (inner, wrapper) => wrapper.replace('@', () => inner),
        `\\${command}`,
      )

      expect(mathErrors(parseMath(source, isDisplay))).toEqual([`\\${command}`])
    },
  )

  it.prop(
    'an unknown double-struck letter is reported',
    [UnknownCommand],
    ([letter]) => {
      expect(mathErrors(inline(`\\mathbb{${letter}}`))).toEqual(['\\mathbb'])
    },
  )

  const Digits = Schema.Int.check(
    Schema.isBetween({ minimum: 0, maximum: 99_999 }),
  )

  it.prop(
    'a number has one shape, with a decimal comma or a decimal point',
    [Digits, Digits],
    ([whole, decimals]) => {
      expect(mathShape(inline(`${whole}{,}${decimals}`))).toEqual(
        mathShape(inline(`${whole}.${decimals}`)),
      )
    },
  )
})
