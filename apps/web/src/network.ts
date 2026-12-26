// Neural networks for the articles: a fenced block ```network
// title="caption" alt="description" draws a directed graph, circles in
// columns and the arrows between them. The block is read once into the
// geometry below, which the view draws (`networkView`, styles `.network*`):
// circles and arrows in one SVG, and what must keep its size on a phone
// (names, weights, biases) in HTML placed over it.
//
// One instruction per line:
//
//   layer: Inputs | x_1, x_2       a column: its name, and its nodes from
//                                  top to bottom. The first one holds the
//                                  inputs, the others the neurons
//   edge: x_1 -> h_1 | w_{11}      an arrow, and its weight if it has one
//   bias: h_1 | b_1                what is written under a neuron
//
// Nodes, weights and biases are short formulas in LaTeX (src/math.ts),
// without their `$`. A node is called by the name its layer gives it.
//
// The French and English versions of a network hold the same instructions
// and differ only by the names of the layers (`networkShape`).

import { Array, Option, pipe } from 'effect'

import { type MathNodes, mathErrors, parseMath } from './math'

// Where a word goes, in percent of the drawing.
type Place = Readonly<{ left: number; top: number }>

type Written = Place & Readonly<{ nodes: MathNodes }>

export type NetworkNode = Written &
  Readonly<{ name: string; x: number; y: number; isInput: boolean }>

export type NetworkEdge = Readonly<{
  // The line, up to the base of the arrow head.
  path: string
  head: string
}>

export type Network = Readonly<{
  width: number
  height: number
  radius: number
  layers: ReadonlyArray<Readonly<{ name: string; left: number }>>
  nodes: ReadonlyArray<NetworkNode>
  edges: ReadonlyArray<NetworkEdge>
  weights: ReadonlyArray<Written>
  biases: ReadonlyArray<Written>
  // The instructions that could not be read, as they are written.
  errors: ReadonlyArray<string>
  shape: unknown
}>

const RADIUS = 30
// Between the centres of two columns, and of two nodes of a column.
const COLUMN_GAP = 200
const ROW_GAP = 130
// Around the centres: under the last row there is a bias to write.
const MARGIN = 36
const MARGIN_BOTTOM = 72
const BIAS_OFFSET = 50
const HEAD_LENGTH = 12
const HEAD_HALF_WIDTH = 5

const INSTRUCTION = /^(layer|edge|bias)\s*:\s*([^|]*)(?:\|(.*))?$/
const ARROW = /^(\S+)\s*->\s*(\S+)$/

const round = (value: number): number => Math.round(value * 100) / 100

// Lengths go through a square root, which every engine rounds the same way:
// the page rendered at build time and the one in the browser agree.
const arrow = (from: NetworkNode, to: NetworkNode): NetworkEdge => {
  const length = Math.sqrt((to.x - from.x) ** 2 + (to.y - from.y) ** 2)
  const ux = (to.x - from.x) / length
  const uy = (to.y - from.y) / length
  const point = (along: number, aside: number): string =>
    `${round(from.x + ux * along - uy * aside)} ${round(from.y + uy * along + ux * aside)}`
  const tip = length - RADIUS
  const base = tip - HEAD_LENGTH
  return {
    path: `M${point(RADIUS, 0)}L${point(base, 0)}`,
    head: `M${point(tip, 0)}L${point(base, HEAD_HALF_WIDTH)}L${point(base, -HEAD_HALF_WIDTH)}Z`,
  }
}

type Link = Readonly<{
  from: NetworkNode
  to: NetworkNode
  weight: Option.Option<MathNodes>
}>

const areCrossing = (one: Link, other: Link): boolean =>
  one.from.x === other.from.x &&
  one.to.x === other.to.x &&
  (one.from.y - other.from.y) * (one.to.y - other.to.y) < 0

export const parseNetwork = (lines: ReadonlyArray<string>): Network => {
  const errors: Array<string> = []
  const layers: Array<{ name: string; nodes: ReadonlyArray<string> }> = []
  const instructions = pipe(
    lines,
    Array.map(line => line.trim()),
    Array.filter(line => line !== ''),
    Array.map(line => {
      const [, kind = '', subject = '', rest = ''] =
        INSTRUCTION.exec(line) ?? []
      return { line, kind, subject: subject.trim(), rest: rest.trim() }
    }),
  )
  const isUnderstood = (source: string): boolean =>
    source !== '' && mathErrors(parseMath(source, false)).length === 0

  // The layers come first, wherever they are written.
  instructions.forEach(({ line, kind, subject, rest }) => {
    if (kind === '') {
      errors.push(line)
    } else if (kind === 'layer') {
      const names = Array.map(rest.split(','), name => name.trim())
      const known = layers.flatMap(layer => layer.nodes)
      if (
        names.every(isUnderstood) &&
        new Set([...known, ...names]).size === known.length + names.length
      ) {
        layers.push({ name: subject, nodes: names })
      } else {
        errors.push(line)
      }
    }
  })

  const rows = Math.max(1, ...Array.map(layers, layer => layer.nodes.length))
  const width = 2 * MARGIN + COLUMN_GAP * Math.max(0, layers.length - 1)
  const height = MARGIN + ROW_GAP * (rows - 1) + MARGIN_BOTTOM
  const place = (x: number, y: number): Place => ({
    left: round((x / width) * 100),
    top: round((y / height) * 100),
  })
  const nodes = Array.flatMap(layers, (layer, column) =>
    Array.map(layer.nodes, (name, row): NetworkNode => {
      const x = MARGIN + COLUMN_GAP * column
      const y = MARGIN + ROW_GAP * (row + (rows - layer.nodes.length) / 2)
      return {
        name,
        nodes: parseMath(name, false),
        x,
        y,
        ...place(x, y),
        isInput: column === 0,
      }
    }),
  )
  const nodeCalled = (name: string): Option.Option<NetworkNode> =>
    Array.findFirst(nodes, node => node.name === name)

  const links: Array<Link> = []
  const biases: Array<Written> = []
  // Two arrows between the same nodes, or two biases under one, would hide
  // each other.
  const areLinked = (one: string, other: string): boolean =>
    links.some(
      ({ from, to }) =>
        (from.name === one && to.name === other) ||
        (from.name === other && to.name === one),
    )
  const biased = new Set<string>()
  const shape: Array<string> = []
  instructions.forEach(({ line, kind, subject, rest }) => {
    if (kind === 'edge') {
      const [, start = '', end = ''] = ARROW.exec(subject) ?? []
      const from = nodeCalled(start)
      const to = nodeCalled(end)
      if (
        Option.isSome(from) &&
        Option.isSome(to) &&
        start !== end &&
        !areLinked(start, end) &&
        (rest === '' || isUnderstood(rest))
      ) {
        links.push({
          from: from.value,
          to: to.value,
          weight:
            rest === '' ? Option.none() : Option.some(parseMath(rest, false)),
        })
        shape.push(line)
      } else {
        errors.push(line)
      }
    } else if (kind === 'bias') {
      const maybeNode = nodeCalled(subject)
      if (
        Option.isSome(maybeNode) &&
        !biased.has(subject) &&
        isUnderstood(rest)
      ) {
        biased.add(subject)
        const { x, y } = maybeNode.value
        biases.push({
          nodes: parseMath(rest, false),
          ...place(x, y + BIAS_OFFSET),
        })
        shape.push(line)
      } else {
        errors.push(line)
      }
    }
  })

  return {
    width,
    height,
    radius: RADIUS,
    layers: Array.map(layers, ({ name }, column) => ({
      name,
      left: place(MARGIN + COLUMN_GAP * column, 0).left,
    })),
    nodes,
    edges: Array.map(links, ({ from, to }) => arrow(from, to)),
    // A weight sits in the middle of its edge, or before the point where
    // another edge crosses it.
    weights: Array.flatMap(links, link => {
      const along = links.some(other => areCrossing(link, other)) ? 0.3 : 0.5
      const { from, to } = link
      return Option.match(link.weight, {
        onNone: () => [],
        onSome: weight => [
          {
            nodes: weight,
            ...place(
              from.x + (to.x - from.x) * along,
              from.y + (to.y - from.y) * along,
            ),
          },
        ],
      })
    }),
    biases,
    errors,
    shape: [Array.map(layers, layer => layer.nodes), shape],
  }
}

export const networkShape = (network: Network): unknown => network.shape
