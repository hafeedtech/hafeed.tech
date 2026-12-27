// The page of the demo computes the network again, in the browser. These tests
// hold it to the Python code: `node --test tests/space.test.mjs`.
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'

import {
  INPUTS,
  forward,
  gateOf,
  initialWeights,
  isStuck,
  knowsXor,
  loss,
  movePoint,
  neurons,
  parameters,
  roles,
  train,
} from '../space/network.js'

// What src/xor gives for these seeds, after 1000 epochs at a rate of 0.5.
const PYTHON = [
  {
    seed: 0,
    initial: [
      0.4870860536043755, 0.3648026151120298, -0.11232874762687406,
      -0.34094320139667067, 0.015944863871463877, -0.1344434321363206,
      0.4013518135953238, -0.27815781032537273, -0.033096904838577745,
    ],
    first: 0.6948600546099365,
    last: 0.008004618908392944,
    learned: true,
    answers: [
      0.009964293145288017, 0.9944326994269077, 0.9944265981915789,
      0.010733588653312847,
    ],
  },
  {
    seed: 1,
    initial: [
      -0.5170870448647804, 0.4913455028026006, 0.37303364356652313,
      -0.34638470564456525, -0.006455761745629118, -0.07143042119679055,
      0.21438483798498598, 0.40831647894965206, -0.5743692806116901,
    ],
    first: 0.736709052188966,
    last: 0.007516066871455229,
    learned: true,
    answers: [
      0.005588550466189624, 0.9902387292384313, 0.9901971740418111,
      0.004752063903670497,
    ],
  },
  {
    seed: 3,
    initial: [
      -0.3705739781881387, 0.06254957026679031, -0.1839111671842567,
      0.14696512798507366, 0.17779535913527988, -0.6144349797227663,
      -0.68848442894043, 0.4772533527824132, -0.3403248166679731,
    ],
    first: 0.7403100608270177,
    last: 0.3500031507013708,
    learned: false,
    answers: [
      0.0035343859437406908, 0.9960104851494794, 0.4986099049771123,
      0.5016868679285581,
    ],
  },
  {
    seed: 42,
    initial: [
      0.19717926933739927, -0.6717362319454582, -0.31815658909871125,
      -0.39143912802917274, 0.334420798181579, 0.2498908115778553,
      0.5546256635338098, -0.5841567049851426, -0.11041922152650252,
    ],
    first: 0.6958160501190983,
    last: 0.3499759724823914,
    learned: false,
    answers: [
      0.002883961897051123, 0.49906083399867807, 0.9953838970252011,
      0.5020945010167509,
    ],
  },
  {
    seed: 123456789,
    initial: [
      0.19997066913797368, 0.059664635129300425, 0.6974548673620535,
      0.4854318270161808, 0.4408583493073579, -0.14541833377619973,
      0.618145829656142, 0.2674315367878327, -0.145507742552496,
    ],
    first: 0.697105238633142,
    last: 0.007691127478764425,
    learned: true,
    answers: [
      0.009594291777981545, 0.9946453486207774, 0.9946454818655874,
      0.010294994241874023,
    ],
  },
]

const close = (actual, expected, tolerance, message) =>
  assert.ok(
    Math.abs(actual - expected) < tolerance,
    `${message}: ${actual} instead of ${expected}`,
  )

test('a seed draws the same initial weights as in Python', () => {
  for (const { seed, initial } of PYTHON) {
    const drawn = parameters(initialWeights(seed))
    assert.equal(drawn.length, 9)
    drawn.forEach((value, index) =>
      close(value, initial[index], 1e-15, `seed ${seed}, parameter ${index}`),
    )
  }
})

test('training follows the same path as in Python', () => {
  for (const { seed, first, last, learned, answers } of PYTHON) {
    const start = initialWeights(seed)
    close(loss(start), first, 1e-12, `first loss of seed ${seed}`)
    const end = train(start, 1000)
    // Python writes down the loss before each step: its last one is the 999th.
    close(loss(train(start, 999)), last, 1e-9, `last loss of seed ${seed}`)
    assert.equal(knowsXor(end), learned, `seed ${seed}`)
    INPUTS.forEach((x, index) =>
      close(forward(end, x).p, answers[index], 1e-9, `seed ${seed}, ${x}`),
    )
    assert.deepEqual(start, initialWeights(seed), 'training changes no weight')
  }
})

test('seed 0 is the published model', () => {
  const file = readFileSync(
    new URL('../models/xor-mlx/model.safetensors', import.meta.url),
  )
  const headerSize = Number(file.readBigUInt64LE(0))
  const header = JSON.parse(file.subarray(8, 8 + headerSize).toString())
  const published = [
    'hidden.weight',
    'hidden.bias',
    'output.weight',
    'output.bias',
  ].flatMap(name => {
    const [start, end] = header[name].data_offsets
    return Array.from({ length: (end - start) / 4 }, (_, index) =>
      file.readFloatLE(8 + headerSize + start + 4 * index),
    )
  })
  parameters(train(initialWeights(0), 1000)).forEach((value, index) =>
    close(value, published[index], 1e-3, `parameter ${index}`),
  )
})

test('a function of two bits has a name', () => {
  // The answers to (0, 0), (0, 1), (1, 0) and (1, 1).
  const truthTables = {
    'always off': [0, 0, 0, 0],
    'always on': [1, 1, 1, 1],
    'x₁': [0, 0, 1, 1],
    'x₂': [0, 1, 0, 1],
    'NOT x₁': [1, 1, 0, 0],
    'NOT x₂': [1, 0, 1, 0],
    AND: [0, 0, 0, 1],
    NAND: [1, 1, 1, 0],
    OR: [0, 1, 1, 1],
    NOR: [1, 0, 0, 0],
    XOR: [0, 1, 1, 0],
    XNOR: [1, 0, 0, 1],
    'x₁ AND NOT x₂': [0, 0, 1, 0],
    'x₂ AND NOT x₁': [0, 1, 0, 0],
    'x₁ OR NOT x₂': [1, 0, 1, 1],
    'x₂ OR NOT x₁': [1, 1, 0, 1],
  }
  assert.equal(Object.keys(truthTables).length, 16)
  for (const [name, answers] of Object.entries(truthTables)) {
    assert.equal(gateOf(answers), name)
  }
  assert.equal(gateOf([0, 0, 1, 0], 'h'), 'h₁ AND NOT h₂')
})

test('the trained network reads as the article says: OR, NAND, then AND', () => {
  assert.deepEqual(roles(train(initialWeights(0), 1000)), ['OR', 'NAND', 'AND'])
})

test('the output is read from the hidden neurons, not from the inputs', () => {
  assert.deepEqual(roles(train(initialWeights(4), 1000)), [
    'x₁ AND NOT x₂',
    'x₁ OR NOT x₂',
    'h₁ OR NOT h₂',
  ])
})

test('a start that never learns is told from one that is not done', () => {
  assert.equal(isStuck(train(initialWeights(3), 1000), 1000), true)
  assert.equal(isStuck(train(initialWeights(0), 1000), 1000), false)
  assert.equal(isStuck(initialWeights(0), 0), false)
})

test('the nine parameters are told neuron by neuron, with their values', () => {
  const net = train(initialWeights(0), 1000)
  const { h, p } = forward(net, [1, 0])
  const told = neurons(net, [1, 0])
  assert.deepEqual(
    told.map(({ name, from, value }) => [name, from, value]),
    [
      ['h₁', ['x₁', 'x₂'], h[0]],
      ['h₂', ['x₁', 'x₂'], h[1]],
      ['p', ['h₁', 'h₂'], p],
    ],
  )
  assert.deepEqual(
    told.map(({ weights, bias }) => [weights, bias]),
    [
      [net.w[0], net.b[0]],
      [net.w[1], net.b[1]],
      [net.v, net.c],
    ],
  )
})

test('an arrow key moves the point by a tenth, inside the plane', () => {
  assert.deepEqual(movePoint([1, 0], 'ArrowRight'), [1.1, 0])
  assert.deepEqual(movePoint([1, 0], 'ArrowLeft'), [0.9, 0])
  assert.deepEqual(movePoint([1, 0], 'ArrowUp'), [1, 0.1])
  assert.deepEqual(movePoint([1, 0], 'ArrowDown'), [1, -0.1])
  assert.deepEqual(movePoint([1.5, -0.5], 'ArrowRight'), [1.5, -0.5])
  assert.deepEqual(movePoint([1.5, -0.5], 'ArrowDown'), [1.5, -0.5])
  assert.deepEqual(movePoint([-0.5, 1.5], 'ArrowLeft'), [-0.5, 1.5])
  assert.deepEqual(movePoint([-0.5, 1.5], 'ArrowUp'), [-0.5, 1.5])
  // Steps do not add up their rounding errors.
  let point = [0, 0]
  for (let k = 0; k < 3; k++) {
    point = movePoint(point, 'ArrowRight')
  }
  assert.deepEqual(point, [0.3, 0])
  // From where a pointer left it, only the axis of the arrow moves.
  assert.deepEqual(movePoint([0.537, 0.218], 'ArrowRight'), [0.6, 0.218])
  assert.equal(movePoint([1, 0], 'Enter'), undefined)
})
