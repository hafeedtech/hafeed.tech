// The page of the demo computes the analysis again, in the browser. These
// tests hold it to the Python code: `node --test tests/space.test.mjs`.
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'

import {
  BEST_ANGLE,
  GRADES,
  covariance,
  keptAt,
  nearest,
  project,
  readImages,
  readModel,
  rebuild,
  rootMeanSquare,
  shadowOf,
  varianceAlong,
} from '../space/pca.js'

const file = name => readFileSync(new URL(`../space/${name}`, import.meta.url))
const bytes = file('model.safetensors')
const model = readModel(
  bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength),
)
const images = readImages(JSON.parse(file('images.json')))

const near = (actual, expected, tolerance = 1e-4) =>
  assert.ok(
    Math.abs(actual - expected) <= tolerance,
    `${actual} is not within ${tolerance} of ${expected}`,
  )

test('the five students are those of the package', () => {
  const python = readFileSync(
    new URL('../src/pca/grades.py', import.meta.url),
    'utf8',
  )
  const pairs = [...python.matchAll(/\((\d+), (\d+)\)/g)]
  assert.deepEqual(
    GRADES,
    pairs.map(([, a, b]) => [Number(a), Number(b)]),
  )
  assert.deepEqual(covariance, [
    [10, 4],
    [4, 4],
  ])
})

test('the variance along an angle peaks at the first axis', () => {
  near(varianceAlong(0), 10, 1e-9)
  near(varianceAlong(90), 4, 1e-9)
  const exact = (Math.atan2(1, 2) * 180) / Math.PI
  near(varianceAlong(exact), 12, 1e-9)
  near(varianceAlong(exact + 90), 2, 1e-9)
  assert.equal(BEST_ANGLE, 27)
  for (let angle = 0; angle < 180; angle++) {
    assert.ok(varianceAlong(angle) <= varianceAlong(BEST_ANGLE))
  }
})

test('a shadow is on the axis, at a right angle from its point', () => {
  for (const angle of [0, 27, 90, 140]) {
    const way = [
      Math.cos((angle * Math.PI) / 180),
      Math.sin((angle * Math.PI) / 180),
    ]
    for (const point of GRADES) {
      const shadow = shadowOf(point, angle)
      const [dx, dy] = [point[0] - shadow[0], point[1] - shadow[1]]
      near(dx * way[0] + dy * way[1], 0, 1e-9)
      const [mx, my] = [shadow[0] - 12, shadow[1] - 11]
      near(mx * way[1] - my * way[0], 0, 1e-9)
    }
  }
})

test('the page reads the published file', () => {
  assert.equal(model.mean.length, 64)
  assert.equal(model.components.length, 64)
  assert.equal(model.components[0].length, 64)
  assert.equal(model.variances.length, 64)
  assert.equal(images.length, 360)
  assert.ok(images.every(({ pixels }) => pixels.length === 64))
  assert.ok(images.every(({ pixels }) => pixels.every(v => v >= 0 && v <= 16)))
})

// What src/pca gives for these images of the test.
const PYTHON = [
  {
    index: 0,
    label: 2,
    scores: [-13.5405695, 3.7193106, -30.9715951, 3.6680572],
    gaps: [
      [0, 5.0937878],
      [2, 4.7818127],
      [16, 1.8940101],
    ],
  },
  {
    index: 137,
    label: 9,
    scores: [-2.5154382, 2.9108594, 26.944667, -9.7321261],
    gaps: [
      [0, 5.397853],
      [2, 5.376389],
      [16, 2.4806063],
    ],
  },
  {
    index: 359,
    label: 8,
    scores: [-0.496745, -7.3870348, -9.9492507, -7.7509312],
    gaps: [
      [0, 3.8926711],
      [2, 3.7810584],
      [16, 1.7552496],
    ],
  },
]

test('an image has the same scores and the same losses as in Python', () => {
  for (const { index, label, scores, gaps } of PYTHON) {
    const { pixels, label: read } = images[index]
    assert.equal(read, label)
    const found = project(model, pixels, 64)
    scores.forEach((score, i) => near(found[i], score))
    for (const [k, gap] of gaps) {
      const rebuilt = rebuild(model, project(model, pixels, k))
      near(rootMeanSquare(pixels, rebuilt), gap)
    }
  }
})

test('no axis is the average image, every axis gives the image back', () => {
  const { pixels } = images[0]
  assert.deepEqual(rebuild(model, []), [...model.mean])
  near(rootMeanSquare(pixels, rebuild(model, project(model, pixels, 64))), 0)
})

test('the share of the variance grows from nothing to everything', () => {
  assert.equal(keptAt(model, 0), 0)
  const python = [
    [1, 0.1473622],
    [2, 0.2822975],
    [16, 0.8509296],
    [32, 0.9664055],
  ]
  python.forEach(([k, share]) => near(keptAt(model, k), share, 1e-5))
  near(keptAt(model, 64), 1, 1e-6)
})

test('a click on the map picks the closest image', () => {
  const places = [
    [0, 0],
    [10, 0],
    [0, 10],
  ]
  assert.equal(nearest(places, [6, 1]), 1)
  assert.equal(nearest(places, [1, 1]), 0)
})

test('nothing that needs the model is offered before it is there', () => {
  const page = file('index.html').toString()
  for (const id of ['size', 'previous', 'next', 'random']) {
    const [tag] = page.match(new RegExp(`<[a-z]+[^>]*id="${id}"[^>]*>`))
    assert.match(tag, /\sdisabled/, id)
  }
  for (const id of ['pictures', 'axes-block', 'map-block']) {
    const [tag] = page.match(new RegExp(`<[a-z]+[^>]*id="${id}"[^>]*>`)) ?? ['']
    assert.match(tag, /\shidden/, id)
  }
})

test('the map keeps the click: what it redraws takes no pointer', () => {
  const style = file('style.css').toString()
  assert.match(style, /\.map \* \{\s*pointer-events: none;/)
})
