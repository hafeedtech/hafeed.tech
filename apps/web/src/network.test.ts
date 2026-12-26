import { describe, expect, test } from '@effect/vitest'

import { mathText } from './math'
import { networkShape, parseNetwork } from './network'

const LINES = [
  'layer: Entrées | x_1, x_2',
  'layer: Couche cachée | h_1, h_2',
  'layer: Sortie | p',
  'edge: x_1 -> h_1 | w_{11}',
  'edge: x_2 -> h_1 | w_{12}',
  'edge: x_1 -> h_2 | w_{21}',
  'edge: x_2 -> h_2',
  'edge: h_1 -> p | v_1',
  'bias: h_1 | b_1',
  'bias: p | c',
]

const network = parseNetwork(LINES)

// The numbers of a path, two by two.
const points = (path: string): ReadonlyArray<readonly [number, number]> =>
  Array.from(path.matchAll(/(-?[\d.]+) (-?[\d.]+)/g), ([, x, y]) => [
    Number(x),
    Number(y),
  ])

const nodeCalled = (name: string) => {
  const node = network.nodes.find(({ nodes }) => mathText(nodes) === name)
  if (node === undefined) {
    throw new Error(`no node ${name}`)
  }
  return node
}

const distance = (
  [x, y]: readonly [number, number],
  node: Readonly<{ x: number; y: number }>,
): number => Math.hypot(x - node.x, y - node.y)

describe('networks', () => {
  test('layers go from left to right, their neurons from top to bottom', () => {
    expect(network.errors).toEqual([])
    expect(network.layers.map(layer => layer.name)).toEqual([
      'Entrées',
      'Couche cachée',
      'Sortie',
    ])
    const [x1, x2, h1, h2, p] = ['x_1', 'x_2', 'h_1', 'h_2', 'p'].map(
      nodeCalled,
    )
    expect(x1?.x).toBe(x2?.x)
    expect(x1?.x).toBeLessThan(h1?.x ?? 0)
    expect(h1?.x).toBeLessThan(p?.x ?? 0)
    expect(h1?.y).toBeLessThan(h2?.y ?? 0)
    // The name of a layer is above its column.
    expect(network.layers.map(layer => layer.left)).toEqual([
      x1?.left,
      h1?.left,
      p?.left,
    ])
    // A layer with fewer neurons is centred on the others.
    expect(p?.y).toBe(((h1?.y ?? 0) + (h2?.y ?? 0)) / 2)
  })

  test('the first layer holds inputs, the others neurons', () => {
    expect(network.nodes.map(node => node.isInput)).toEqual([
      true,
      true,
      false,
      false,
      false,
    ])
  })

  test('an edge is an arrow from the rim of a circle to the rim of the next', () => {
    expect(network.edges).toHaveLength(5)
    const [first] = network.edges
    const [start, end] = points(first?.path ?? '')
    const [tip] = points(first?.head ?? '')
    if (start === undefined || end === undefined || tip === undefined) {
      throw new Error('the edge has no points')
    }
    expect(distance(start, nodeCalled('x_1'))).toBeCloseTo(network.radius, 1)
    // The tip touches the circle, and the line stops at the base of the head.
    expect(distance(tip, nodeCalled('h_1'))).toBeCloseTo(network.radius, 1)
    expect(distance(end, nodeCalled('h_1'))).toBeGreaterThan(network.radius)
  })

  test('weights are written on their edges, two crossing ones apart', () => {
    expect(network.weights.map(({ nodes }) => mathText(nodes))).toEqual([
      'w_11',
      'w_12',
      'w_21',
      'v_1',
    ])
    const [, upwards, downwards] = network.weights
    // The two edges cross halfway: there, one weight would hide the other.
    expect(
      Math.abs((upwards?.top ?? 0) - (downwards?.top ?? 0)),
    ).toBeGreaterThan(10)
  })

  test('a bias is written under its neuron', () => {
    expect(network.biases.map(({ nodes }) => mathText(nodes))).toEqual([
      'b_1',
      'c',
    ])
    const [bias] = network.biases
    const h1 = nodeCalled('h_1')
    expect(bias?.left).toBe(h1.left)
    expect(bias?.top).toBeGreaterThan(h1.top)
  })

  test('everything is inside the drawing', () => {
    ;[...network.nodes, ...network.weights, ...network.biases].forEach(
      ({ left, top }) => {
        expect(left).toBeGreaterThan(0)
        expect(left).toBeLessThan(100)
        expect(top).toBeGreaterThan(0)
        expect(top).toBeLessThan(100)
      },
    )
  })

  test('what cannot be read is reported, never dropped in silence', () => {
    ;[
      'neuron: a',
      'layer: Vide |',
      'layer: Double | x_1',
      'edge: x_1 h_1',
      'edge: x_1 -> h_9 | w',
      'edge: x_1 -> x_1 | w',
      'edge: x_1 -> h_1 | \\inconnu',
      'bias: h_9 | b',
      // Written twice, one would hide the other.
      'edge: x_1 -> h_1 | a',
      'edge: h_1 -> x_1 | a',
      'bias: h_1 | b_2',
      'bias: h_1 |',
    ].forEach(line => {
      expect(parseNetwork([...LINES, line]).errors, line).toEqual([line])
    })
  })

  test('two languages share a shape when only the names of layers differ', () => {
    const translated = LINES.map(line =>
      line.replace('Entrées', 'Inputs').replace('Sortie', 'Output'),
    )
    expect(networkShape(parseNetwork(translated))).toEqual(
      networkShape(network),
    )
    expect(networkShape(parseNetwork(LINES.slice(0, -1)))).not.toEqual(
      networkShape(network),
    )
  })
})
