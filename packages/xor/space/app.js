// The page: it draws a network, runs it, and trains it again while you watch.
// The mathematics is in network.js.
import {
  EPOCHS,
  INPUTS,
  XOR,
  forward,
  initialWeights,
  insidePlane,
  isStuck,
  loss,
  movePoint,
  neurons,
  roles,
  step,
} from './network.js'

// The whole training is played in this many milliseconds.
const DURATION = 7000
const LOSS_TOP = 1

const byId = id => document.getElementById(id)
const SVG = 'http://www.w3.org/2000/svg'
const svg = (tag, attributes = {}, ...children) => {
  const element = document.createElementNS(SVG, tag)
  for (const [name, value] of Object.entries(attributes)) {
    if (value !== undefined) {
      element.setAttribute(name, value)
    }
  }
  element.append(...children)
  return element
}
const html = (tag, text = '') => {
  const element = document.createElement(tag)
  element.textContent = text
  return element
}
const number = (value, digits = 2) => value.toFixed(digits).replace('-', '−')

// STATE

const trained = seed => {
  let net = initialWeights(seed)
  const losses = [loss(net)]
  while (losses.length <= EPOCHS) {
    net = step(net)
    losses.push(loss(net))
  }
  return { seed, net, losses }
}

// `losses[n]` is the loss after n epochs. Seed 0 is the published model.
let run = trained(0)
let x = [1, 0]
let frame = 0
let isPaused = false
// The point of the plane whose answer is written under it.
let pointed = x
const epoch = () => run.losses.length - 1

// THE NETWORK

const NODES = {
  x1: { x: 45, y: 80 },
  x2: { x: 45, y: 235 },
  h1: { x: 245, y: 80 },
  h2: { x: 245, y: 235 },
  p: { x: 435, y: 157.5 },
}
const RADIUS = 33

const edgesOf = ({ w, v }) => [
  { from: 'x1', to: 'h1', weight: w[0][0], along: 0.47 },
  { from: 'x2', to: 'h1', weight: w[0][1], along: 0.3 },
  { from: 'x1', to: 'h2', weight: w[1][0], along: 0.3 },
  { from: 'x2', to: 'h2', weight: w[1][1], along: 0.47 },
  { from: 'h1', to: 'p', weight: v[0], along: 0.47 },
  { from: 'h2', to: 'p', weight: v[1], along: 0.47 },
]

const edgeView = ({ from, to, weight }) => {
  const [a, b] = [NODES[from], NODES[to]]
  const length = Math.hypot(b.x - a.x, b.y - a.y)
  const [ux, uy] = [(b.x - a.x) / length, (b.y - a.y) / length]
  const at = (distance, aside = 0) => [
    a.x + ux * distance - uy * aside,
    a.y + uy * distance + ux * aside,
  ]
  const thickness = 1 + Math.min(Math.abs(weight), 8) * 0.6
  const half = 5 + thickness / 2
  const tip = length - RADIUS - 1
  const [x1, y1] = at(RADIUS)
  const [x2, y2] = at(tip - 10)
  return svg(
    'g',
    {},
    svg('line', {
      class: 'edge',
      x1,
      y1,
      x2,
      y2,
      'stroke-width': thickness,
      'data-negative': weight < 0 ? '' : undefined,
    }),
    svg('path', {
      class: 'head',
      d: `M${at(tip)}L${at(tip - 12, half)}L${at(tip - 12, -half)}Z`,
    }),
  )
}

const weightView = ({ from, to, weight, along }) => {
  const [a, b] = [NODES[from], NODES[to]]
  const [cx, cy] = [a.x + (b.x - a.x) * along, a.y + (b.y - a.y) * along]
  const half = 3 + 5.2 * number(weight).length
  return svg(
    'g',
    {},
    svg('rect', {
      class: 'patch',
      x: cx - half,
      y: cy - 12,
      width: 2 * half,
      height: 24,
    }),
    svg('text', { class: 'weight', x: cx, y: cy }, number(weight)),
  )
}

const neuronView = (name, symbol, value, isOn, bias, role) => {
  const { x: cx, y: cy } = NODES[name]
  const on = isOn ? '' : undefined
  return svg(
    'g',
    {},
    svg('circle', { class: 'neuron', cx, cy, r: RADIUS, 'data-on': on }),
    svg('text', { class: 'value', x: cx, y: cy, 'data-on': on }, value),
    svg(
      'text',
      { class: 'label', x: cx, y: cy - RADIUS - 12 },
      svg('tspan', { class: 'symbol' }, symbol),
    ),
    svg(
      'text',
      { class: 'weight', x: cx, y: cy + RADIUS + 16 },
      `${bias < 0 ? '−' : '+'} ${number(Math.abs(bias))}`,
    ),
    svg('text', { class: 'role', x: cx, y: cy + RADIUS + 38 }, role),
  )
}

const inputLabel = (name, symbol) =>
  svg(
    'text',
    { class: 'label', x: NODES[name].x, y: NODES[name].y - RADIUS - 14 },
    svg('tspan', { class: 'symbol' }, symbol),
  )

const drawNetwork = () => {
  const { net } = run
  const { h, p } = forward(net, x)
  const [role1, role2, roleOut] = roles(net)
  // Before it is trained, a neuron computes nothing worth a name.
  const named = role => (epoch() === EPOCHS ? role : '')
  // Nor does the output of a network that has not learned: it hesitates.
  const outName = isStuck(net, epoch()) ? '' : named(roleOut)
  const edges = edgesOf(net)
  byId('network')
    .querySelector('svg')
    .replaceChildren(
      ...edges.map(edgeView),
      ...edges.map(weightView),
      inputLabel('x1', 'x₁'),
      inputLabel('x2', 'x₂'),
      neuronView('h1', 'h₁', number(h[0]), h[0] > 0, net.b[0], named(role1)),
      neuronView('h2', 'h₂', number(h[1]), h[1] > 0, net.b[1], named(role2)),
      neuronView('p', 'p', number(p), p > 0.5, net.c, outName),
    )
  x.forEach((value, index) => {
    const button = byId(`x${index + 1}`)
    button.textContent = value
    button.setAttribute('aria-pressed', value === 1)
    button.setAttribute('aria-label', `x${index + 1}`)
  })
  drawParameters()
}

// The drawing is hidden from screen readers: this table says what it shows.
const drawParameters = () => {
  byId('value-at').textContent = `Value at (${x.join(',\u00a0')})`
  byId('parameters').tBodies[0].replaceChildren(
    ...neurons(run.net, x).map(({ name, from, weights, bias, value }) => {
      const row = html('tr')
      const head = html('th', `${name}, from ${from.join(' and ')}`)
      head.scope = 'row'
      row.append(
        head,
        ...[...weights, bias, value].map(cell => html('td', number(cell))),
      )
      return row
    }),
  )
}

const sentence = () => {
  const { p } = forward(run.net, x)
  const expected = XOR[INPUTS.findIndex(([a, b]) => a === x[0] && b === x[1])]
  const answer = Math.round(p)
  return {
    answer: `x₁ = ${x[0]}, x₂ = ${x[1]}: the network says ${number(p, 3)}, so ${answer}.`,
    judgement: answer === expected ? 'Right.' : `Wrong: XOR is ${expected}.`,
  }
}

const drawAnswers = () => {
  const { answer, judgement } = sentence()
  byId('readout').replaceChildren(`${answer} `, html('strong', judgement))
  byId('cases').tBodies[0].replaceChildren(
    ...INPUTS.map((input, k) => {
      const { p } = forward(run.net, input)
      const row = html('tr')
      if (input[0] === x[0] && input[1] === x[1]) {
        row.dataset.current = ''
      }
      row.append(
        html('td', input[0]),
        html('td', input[1]),
        html('td', XOR[k]),
        html('td', number(p, 3)),
        html('td', Math.round(p) === XOR[k] ? '✓ yes' : '✗ no'),
      )
      return row
    }),
  )
}

// THE PLANE: both axes go from -0.5 to 1.5, x₂ upwards.

const toPlane = value => (value + 0.5) * 100
const switchLine = ([w1, w2], b, isDashed) => {
  const size = w1 ** 2 + w2 ** 2
  if (size < 1e-12) {
    return []
  }
  // The point of the line nearest to the origin, then far along both ways.
  const [px, py] = [(-b * w1) / size, (-b * w2) / size]
  const far = 10 / Math.sqrt(size)
  const end = sign => [
    toPlane(px - sign * w2 * far),
    200 - toPlane(py + sign * w1 * far),
  ]
  const [[x1, y1], [x2, y2]] = [end(1), end(-1)]
  return [
    svg('line', {
      class: 'switch',
      x1,
      y1,
      x2,
      y2,
      'data-dashed': isDashed ? '' : undefined,
    }),
  ]
}

const drawPlane = () => {
  const { net } = run
  const canvas = byId('plane').querySelector('canvas')
  const context = canvas.getContext('2d')
  const { width, height } = canvas
  const image = context.createImageData(width, height)
  const isDark = getComputedStyle(document.body).color.match(/\d+/)[0] > 128
  // One hue, from the page towards a mid grey: the dots stay readable.
  const [from, to] = isDark ? [10, 105] : [170, 255]
  for (let row = 0; row < height; row++) {
    for (let column = 0; column < width; column++) {
      const { p } = forward(net, [
        ((column + 0.5) / width) * 2 - 0.5,
        1.5 - ((row + 0.5) / height) * 2,
      ])
      const grey = from + (to - from) * p
      image.data.set([grey, grey, grey, 255], 4 * (row * width + column))
    }
  }
  context.putImageData(image, 0, 0)

  const drawing = byId('plane').querySelector('svg')
  const [current] = [x.map(toPlane)]
  drawing.replaceChildren(
    ...switchLine(net.w[0], net.b[0], false),
    ...switchLine(net.w[1], net.b[1], true),
    ...INPUTS.map(([a, b], k) =>
      svg('circle', {
        class: 'point',
        cx: toPlane(a),
        cy: 200 - toPlane(b),
        r: 5,
        'data-one': XOR[k] === 1 ? '' : undefined,
      }),
    ),
    svg('circle', {
      class: 'halo',
      cx: current[0],
      cy: 200 - current[1],
      r: 10,
    }),
  )
}

const planeReadout = ([a, b], isTold = true) => {
  pointed = [a, b]
  const answer = number(forward(run.net, pointed).p, 3)
  byId('plane-readout').textContent = `(${number(a)}, ${number(b)}) → ${answer}`
  const plane = byId('plane')
  // The halo already marks the current input.
  const mark = plane.querySelector('.mark')
  mark.hidden = a === x[0] && b === x[1]
  mark.style.left = `${toPlane(a) / 2}%`
  mark.style.bottom = `${toPlane(b) / 2}%`
  // For a screen reader, the plane is a slider whose value is this point.
  if (isTold) {
    plane.setAttribute('aria-valuenow', a)
    plane.setAttribute(
      'aria-valuetext',
      `x1 = ${number(a)}, x2 = ${number(b)}: the network says ${answer}`,
    )
  }
}

// THE LOSS

const lossY = value => 1000 * (1 - value / LOSS_TOP)

const drawLossFrame = () => {
  const frameElement = byId('loss')
  const drawing = frameElement.querySelector('svg')
  drawing.replaceChildren(
    ...[0, 0.5, 1].map(value =>
      svg('line', { x1: 0, x2: 1000, y1: lossY(value), y2: lossY(value) }),
    ),
    svg('line', {
      class: 'reference',
      x1: 0,
      x2: 1000,
      y1: lossY(Math.LN2),
      y2: lossY(Math.LN2),
    }),
    svg('path', { class: 'curve' }),
    svg('line', { class: 'crosshair', y1: 0, y2: 1000, visibility: 'hidden' }),
  )
  for (const value of [0, 0.5, 1]) {
    const tick = html('span', value)
    tick.className = 'tick'
    tick.style.cssText = `right: calc(100% + 0.5rem); top: ${lossY(value) / 10}%; transform: translateY(-50%)`
    frameElement.append(tick)
  }
  for (const value of [0, 250, 500, 750, 1000]) {
    const tick = html('span', value)
    tick.className = 'tick'
    tick.style.cssText = `left: ${value / 10}%; top: calc(100% + 0.5rem); transform: translateX(-50%)`
    frameElement.append(tick)
  }
}

const verdict = () => {
  const last = number(run.losses.at(-1), 3)
  if (epoch() < EPOCHS) {
    return `Seed ${run.seed}, epoch ${epoch()} of ${EPOCHS}: loss ${last}.`
  }
  const [role1, role2, roleOut] = roles(run.net)
  return isStuck(run.net, epoch())
    ? `Seed ${run.seed}, after ${EPOCHS} epochs: loss ${last}. It has not learned XOR. About one start in three ends like this, and training longer hardly ever helps.`
    : `Seed ${run.seed}, after ${EPOCHS} epochs: loss ${last}. It has learned XOR: h₁ computes ${role1}, h₂ computes ${role2}, and the output computes ${roleOut}.`
}

const drawLoss = () => {
  const drawing = byId('loss').querySelector('svg')
  drawing
    .querySelector('.curve')
    .setAttribute(
      'd',
      run.losses
        .map(
          (value, n) => `${n === 0 ? 'M' : 'L'}${n} ${lossY(value).toFixed(1)}`,
        )
        .join(''),
    )
  drawing.setAttribute(
    'aria-label',
    `The loss over ${epoch()} epochs, from ${number(run.losses[0], 3)} to ${number(run.losses.at(-1), 3)}.`,
  )
  byId('verdict').textContent = verdict()
  byId('numbers').tBodies[0].replaceChildren(
    ...run.losses.flatMap((value, n) => {
      if (n % 100 !== 0) {
        return []
      }
      const row = html('tr')
      row.append(html('td', n), html('td', number(value, 4)))
      return [row]
    }),
  )
}

const showLossAt = n => {
  const drawing = byId('loss').querySelector('svg')
  const crosshair = drawing.querySelector('.crosshair')
  const tooltip = byId('loss').querySelector('.tooltip')
  const isShown = n !== undefined && n <= epoch()
  tooltip.hidden = !isShown
  crosshair.setAttribute('visibility', isShown ? 'visible' : 'hidden')
  if (isShown) {
    crosshair.setAttribute('x1', n)
    crosshair.setAttribute('x2', n)
    tooltip.replaceChildren(
      html('strong', number(run.losses[n], 4)),
      `epoch ${n}`,
    )
    tooltip.style.left = `${n / 10}%`
    tooltip.style.transform =
      n > EPOCHS / 2 ? 'translateX(calc(-100% - 8px))' : 'translateX(8px)'
  }
}

// TOGETHER

const draw = () => {
  drawNetwork()
  drawAnswers()
  drawPlane()
  // A screen reader says each change of a focused slider: not every epoch.
  const isFocused = document.activeElement === byId('plane')
  planeReadout(pointed, !isFocused || epoch() === EPOCHS)
  drawLoss()
}

const setPlaying = isPlaying => {
  const pause = byId('pause')
  // Not `disabled`: the focus would be lost when the training ends.
  pause.setAttribute('aria-disabled', !isPlaying)
  pause.textContent = isPaused ? 'Resume' : 'Pause'
}

const announce = text => {
  byId('status').textContent = text
}

const play = () => {
  let previous = performance.now()
  let owed = 0
  const tick = now => {
    owed += (Math.min(now - previous, 100) * EPOCHS) / DURATION
    previous = now
    while (owed >= 1 && epoch() < EPOCHS) {
      run.net = step(run.net)
      run.losses.push(loss(run.net))
      owed -= 1
    }
    draw()
    if (epoch() < EPOCHS) {
      frame = requestAnimationFrame(tick)
    } else {
      setPlaying(false)
      announce(verdict())
    }
  }
  frame = requestAnimationFrame(tick)
}

const start = seed => {
  cancelAnimationFrame(frame)
  isPaused = false
  byId('seed').value = seed
  showLossAt(undefined)
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) {
    run = trained(seed)
    setPlaying(false)
    draw()
    announce(verdict())
    return
  }
  const net = initialWeights(seed)
  run = { seed, net, losses: [loss(net)] }
  setPlaying(true)
  draw()
  play()
}

byId('controls').addEventListener('submit', event => {
  event.preventDefault()
  start(byId('seed').valueAsNumber)
})
byId('random').addEventListener('click', () =>
  start(Math.floor(Math.random() * 1000)),
)
byId('pause').addEventListener('click', () => {
  if (byId('pause').getAttribute('aria-disabled') === 'true') {
    return
  }
  isPaused = !isPaused
  setPlaying(true)
  if (isPaused) {
    cancelAnimationFrame(frame)
  } else {
    play()
  }
})
for (const index of [0, 1]) {
  byId(`x${index + 1}`).addEventListener('click', () => {
    x = x.map((value, i) => (i === index ? 1 - value : value))
    drawNetwork()
    drawAnswers()
    drawPlane()
    planeReadout(x)
    const { answer, judgement } = sentence()
    announce(`${answer} ${judgement}`)
  })
}
byId('plane').addEventListener('pointermove', event => {
  const box = byId('plane').querySelector('svg').getBoundingClientRect()
  planeReadout([
    insidePlane(((event.clientX - box.left) / box.width) * 2 - 0.5),
    insidePlane(1.5 - ((event.clientY - box.top) / box.height) * 2),
  ])
})
byId('plane').addEventListener('pointerleave', () => planeReadout(x))
byId('plane').addEventListener('keydown', event => {
  const moved = movePoint(pointed, event.key)
  // With a modifier an arrow belongs to the browser: Alt and ← goes back.
  if (!moved || event.altKey || event.ctrlKey || event.metaKey) {
    return
  }
  event.preventDefault()
  planeReadout(moved)
})
byId('loss').addEventListener('pointermove', event => {
  const box = byId('loss').getBoundingClientRect()
  const n = Math.round(((event.clientX - box.left) / box.width) * EPOCHS)
  showLossAt(Math.min(EPOCHS, Math.max(0, n)))
})
byId('loss').addEventListener('pointerleave', () => showLossAt(undefined))

// `?__theme=dark` or `light` wins over the theme of the system.
const theme = new URLSearchParams(location.search).get('__theme')
if (theme === 'dark' || theme === 'light') {
  document.documentElement.dataset.theme = theme
}
matchMedia('(prefers-color-scheme: dark)').addEventListener('change', drawPlane)

drawLossFrame()
draw()
