// The page: an axis to turn, a digit to rebuild, and the map of all of them.
// The mathematics is in pca.js.
import {
  BEST_ANGLE,
  GRADES,
  MEANS,
  TOTAL_VARIANCE,
  directionAt,
  keptAt,
  nearest,
  project,
  readImages,
  readModel,
  rebuild,
  rootMeanSquare,
  shadowOf,
  varianceAlong,
} from './pca.js'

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
const number = (value, digits = 1) =>
  // What rounds to zero has no sign.
  (Number(value.toFixed(digits)) + 0).toFixed(digits).replace('-', '−')
const percent = share => `${Math.round(100 * share)}%`

// `?__theme=dark` or `light` wins over the theme of the system.
const theme = new URLSearchParams(location.search).get('__theme')
if (theme === 'dark' || theme === 'light') {
  document.documentElement.dataset.theme = theme
}

// THE AXIS. The two grades have the same scale: a right angle must look like
// one. The means are at the centre, and the frame is 12 points wide.

const CENTRE = 200
const SCALE = 400 / 12
const toCloud = ([maths, physics]) => [
  CENTRE + (maths - MEANS[0]) * SCALE,
  CENTRE - (physics - MEANS[1]) * SCALE,
]

const lineBetween = (className, a, b) =>
  svg('line', { class: className, x1: a[0], y1: a[1], x2: b[0], y2: b[1] })

const cloudGrid = () =>
  [8, 10, 12, 14, 16].flatMap(grade => {
    const [x] = toCloud([grade, 0])
    const [, y] = toCloud([0, grade])
    return [
      lineBetween('grid', [x, 0], [x, 400]),
      lineBetween('grid', [0, y], [400, y]),
      svg('text', { x: x + 4, y: 395 }, grade),
      svg('text', { x: 4, y: y - 5 }, grade),
    ]
  })

const drawCloud = angle => {
  const [ux, uy] = directionAt(angle)
  const end = way => [CENTRE + way * ux * 400, CENTRE - way * uy * 400]
  const pairs = GRADES.map(point => [
    toCloud(point),
    toCloud(shadowOf(point, angle)),
  ])
  const cloud = byId('cloud')
  cloud.replaceChildren(
    ...cloudGrid(),
    svg('text', { x: 396, y: 377, 'text-anchor': 'end' }, 'mathematics'),
    svg('text', { x: 4, y: 14 }, 'physics'),
    lineBetween('axis', end(-1), end(1)),
    ...pairs.map(([point, shadow]) => lineBetween('loss', point, shadow)),
    ...pairs.map(([, [cx, cy]]) =>
      svg('circle', { class: 'shadow', cx, cy, r: 5 }),
    ),
    ...pairs.map(([[cx, cy]]) =>
      svg('circle', { class: 'student', cx, cy, r: 7 }),
    ),
  )
  cloud.setAttribute(
    'aria-label',
    `Five students placed by their grades in mathematics and physics, and an axis at ${angle}° on which each one has a shadow.`,
  )
}

const CURVE_TOP = 14
const drawCurveFrame = () => {
  const frame = byId('curve')
  const points = Array.from(
    { length: 181 },
    (_, angle) => `${angle} ${CURVE_TOP - varianceAlong(angle)}`,
  )
  frame.querySelector('svg').replaceChildren(
    ...[0, 2, 12].map(value =>
      svg('line', {
        x1: 0,
        x2: 180,
        y1: CURVE_TOP - value,
        y2: CURVE_TOP - value,
      }),
    ),
    svg('path', { class: 'curve', d: `M${points.join('L')}` }),
  )
  const tick = (text, style) => {
    const element = html('span', text)
    element.className = 'tick'
    element.style.cssText = style
    return element
  }
  const mark = html('span')
  mark.className = 'mark'
  frame.append(
    ...[0, 2, 12].map(value =>
      tick(
        value,
        `right: calc(100% + 0.5rem); top: ${100 - (100 * value) / CURVE_TOP}%; transform: translateY(-50%)`,
      ),
    ),
    ...[0, 45, 90, 135, 180].map(value =>
      tick(
        `${value}°`,
        `left: ${value / 1.8}%; top: calc(100% + 0.5rem); transform: translateX(-50%)`,
      ),
    ),
    mark,
  )
}

const axisVerdict = angle => {
  if (angle === BEST_ANGLE) {
    return 'This is the first axis: no direction does better.'
  }
  if (angle === BEST_ANGLE + 90) {
    return 'This is the second axis, the worst choice if only one is kept.'
  }
  return ''
}

const drawAxis = () => {
  const angle = byId('angle').valueAsNumber
  const variance = varianceAlong(angle)
  drawCloud(angle)
  const mark = byId('curve').querySelector('.mark')
  mark.style.left = `${angle / 1.8}%`
  mark.style.top = `${100 - (100 * variance) / CURVE_TOP}%`
  const kept = `variance ${number(variance)} out of ${number(TOTAL_VARIANCE)}, or ${percent(variance / TOTAL_VARIANCE)}`
  byId('angle').setAttribute('aria-valuetext', `${angle}°, ${kept}`)
  byId('axis-readout').replaceChildren(
    `At ${angle}°: ${kept}. `,
    html('strong', axisVerdict(angle)),
  )
}

const turnTo = event => {
  const box = byId('cloud').getBoundingClientRect()
  const x = event.clientX - box.left - box.width / 2
  const y = box.height / 2 - (event.clientY - box.top)
  // An axis has two ends: 180° more is the same one.
  const degrees = Math.round((Math.atan2(y, x) * 180) / Math.PI)
  byId('angle').value = (degrees + 360) % 180
  drawAxis()
}

byId('angle').addEventListener('input', drawAxis)
byId('best').addEventListener('click', () => {
  byId('angle').value = BEST_ANGLE
  drawAxis()
  byId('status').textContent = byId('axis-readout').textContent
})
byId('cloud').addEventListener('pointerdown', event => {
  byId('cloud').setPointerCapture(event.pointerId)
  turnTo(event)
})
byId('cloud').addEventListener('pointermove', event => {
  if (byId('cloud').hasPointerCapture(event.pointerId)) {
    turnTo(event)
  }
})

drawCurveFrame()
drawAxis()

// THE DIGITS

const AXES_SHOWN = 8

const pixelRects = opacityOf =>
  Array.from({ length: 64 }, (_, i) =>
    svg('rect', {
      x: i % 8,
      y: Math.floor(i / 8),
      width: 1,
      height: 1,
      'fill-opacity': opacityOf(i).toFixed(3),
    }),
  )

// Ink goes from 0 to 16; a rebuilt image can go slightly beyond.
const inkRects = pixels =>
  pixelRects(i => Math.min(1, Math.max(0, pixels[i] / 16)))

// An axis has numbers of both signs: its zero is half ink.
const axisRects = axis => {
  const largest = Math.max(...axis.map(Math.abs))
  return pixelRects(i => 0.5 + axis[i] / largest / 2)
}

const MAP = { width: 640, height: 480, margin: 24 }

const placesOf = scores => {
  const scale = (axis, size) => {
    const values = scores.map(s => s[axis])
    const [low, high] = [Math.min(...values), Math.max(...values)]
    const room = size - 2 * MAP.margin
    return value => MAP.margin + ((value - low) / (high - low)) * room
  }
  const [x, y] = [scale(0, MAP.width), scale(1, MAP.height)]
  return scores.map(([a, b]) => [x(a), MAP.height - y(b)])
}

const startDigits = (model, images) => {
  let index = 0
  const places = placesOf(images.map(({ pixels }) => project(model, pixels, 2)))

  const drawDigit = () => {
    const k = byId('size').valueAsNumber
    const { label, pixels } = images[index]
    const scores = project(model, pixels, 64)
    const rebuilt = rebuild(model, scores.slice(0, k))
    const gap = rootMeanSquare(pixels, rebuilt)
    const kept = percent(keptAt(model, k))

    byId('original').replaceChildren(...inkRects(pixels))
    byId('original').setAttribute('aria-label', `A handwritten ${label}`)
    byId('rebuilt').replaceChildren(...inkRects(rebuilt))
    const numbers = `${k} number${k === 1 ? '' : 's'}`
    byId('rebuilt').setAttribute(
      'aria-label',
      `The same ${label}, rebuilt from ${numbers}`,
    )
    byId('rebuilt-caption').textContent = `Rebuilt from ${numbers}`
    byId('size').setAttribute(
      'aria-valuetext',
      `${numbers}, ${kept} of the variance`,
    )
    byId('digit-readout').textContent =
      k === 0
        ? 'With no number at all, every digit is the average image.'
        : `Image ${index + 1} of ${images.length} is a ${label}. With ${numbers} out of 64, ${kept} of the variance of the training images is kept, and a pixel of this image is off by about ${number(gap)} on a scale of 16.`

    byId('axes').replaceChildren(
      ...model.components.slice(0, AXES_SHOWN).map((axis, i) => {
        const item = html('li')
        if (i >= k) {
          item.dataset.dropped = ''
        }
        item.append(
          svg(
            'svg',
            { class: 'picture', viewBox: '0 0 8 8', 'aria-hidden': 'true' },
            ...axisRects(axis),
          ),
          `Axis ${i + 1}`,
          html('strong', `× ${number(scores[i])}`),
        )
        if (i >= k) {
          const note = html('span', ' (dropped)')
          note.className = 'sr-only'
          item.append(note)
        }
        return item
      }),
    )
  }

  const boxAt = (i, isHover) => {
    const [x, y] = places[i]
    return svg('rect', {
      class: 'halo',
      x: x - 11,
      y: y - 12,
      width: 22,
      height: 24,
      'data-hover': isHover ? '' : undefined,
    })
  }

  const drawMap = hovered =>
    byId('map').replaceChildren(
      ...images.map(({ label }, i) =>
        svg('text', { x: places[i][0], y: places[i][1] }, label),
      ),
      boxAt(index, false),
      ...(hovered === undefined ? [] : [boxAt(hovered, true)]),
    )

  const show = next => {
    index = (next + images.length) % images.length
    drawDigit()
    drawMap()
    byId('status').textContent = byId('digit-readout').textContent
  }

  const closestTo = event => {
    const box = byId('map').getBoundingClientRect()
    return nearest(places, [
      ((event.clientX - box.left) / box.width) * MAP.width,
      ((event.clientY - box.top) / box.height) * MAP.height,
    ])
  }

  byId('map').setAttribute(
    'aria-label',
    'The 360 images as digits on a plane, placed by their scores on the first two axes. Images of the same digit are often close to each other, and the groups overlap.',
  )
  byId('size').addEventListener('input', drawDigit)
  byId('previous').addEventListener('click', () => show(index - 1))
  byId('next').addEventListener('click', () => show(index + 1))
  byId('random').addEventListener('click', () =>
    show(Math.floor(Math.random() * images.length)),
  )
  byId('map').addEventListener('click', event => show(closestTo(event)))
  byId('map').addEventListener('pointermove', event =>
    drawMap(closestTo(event)),
  )
  byId('map').addEventListener('pointerleave', () => drawMap())

  drawDigit()
  drawMap()

  // Until here the page offers nothing that needs the model.
  for (const id of ['size', 'previous', 'next', 'random']) {
    byId(id).disabled = false
  }
  for (const id of ['pictures', 'axes-block', 'map-block']) {
    byId(id).hidden = false
  }
}

const read = async (name, how) => {
  const answer = await fetch(name)
  if (!answer.ok) {
    throw new Error(`${name}: ${answer.status}`)
  }
  return answer[how]()
}

try {
  const [buffer, images] = await Promise.all([
    read('model.safetensors', 'arrayBuffer'),
    read('images.json', 'json'),
  ])
  startDigits(readModel(buffer), readImages(images))
} catch (error) {
  console.error(error)
  const message = 'The model could not be loaded. Reload the page to try again.'
  byId('digit-readout').textContent = message
  byId('status').textContent = message
}
