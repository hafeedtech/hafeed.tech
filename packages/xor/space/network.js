// The network of src/xor, for the browser: the same formulas, and the same
// random numbers, so that a seed gives here what it gives in Python.
// tests/space.test.mjs compares the two.

export const INPUTS = [
  [0, 0],
  [0, 1],
  [1, 0],
  [1, 1],
]
export const XOR = [0, 1, 1, 0]
export const EPOCHS = 1000
export const RATE = 0.5

// Python's `random.Random(seed)`: the Mersenne Twister, seeded by an integer.
const randomOf = seed => {
  const N = 624
  const state = new Uint32Array(N)
  const fill = value => {
    state[0] = value
    for (let i = 1; i < N; i++) {
      const last = state[i - 1] ^ (state[i - 1] >>> 30)
      state[i] = Math.imul(1812433253, last) + i
    }
  }
  fill(19650218)
  // The seed is a single word: seeds are below 2^32 here.
  let i = 1
  const next = () => {
    i += 1
    if (i >= N) {
      state[0] = state[N - 1]
      i = 1
    }
  }
  for (let k = 0; k < N; k++) {
    const last = state[i - 1] ^ (state[i - 1] >>> 30)
    state[i] = (state[i] ^ Math.imul(last, 1664525)) + (seed >>> 0)
    next()
  }
  for (let k = 0; k < N - 1; k++) {
    const last = state[i - 1] ^ (state[i - 1] >>> 30)
    state[i] = (state[i] ^ Math.imul(last, 1566083941)) - i
    next()
  }
  state[0] = 0x80000000

  let index = N
  const word = () => {
    if (index >= N) {
      for (let k = 0; k < N; k++) {
        const y = (state[k] & 0x80000000) | (state[(k + 1) % N] & 0x7fffffff)
        state[k] = state[(k + 397) % N] ^ (y >>> 1) ^ (y & 1 ? 0x9908b0df : 0)
      }
      index = 0
    }
    let y = state[index++]
    y ^= y >>> 11
    y ^= (y << 7) & 0x9d2c5680
    y ^= (y << 15) & 0xefc60000
    return (y ^ (y >>> 18)) >>> 0
  }
  return () => ((word() >>> 5) * 67108864 + (word() >>> 6)) / 2 ** 53
}

// A network: `w` and `b` for the hidden layer, `v` and `c` for the output.
export const initialWeights = seed => {
  const random = randomOf(seed)
  const bound = 1 / Math.sqrt(2)
  const draw = () => -bound + 2 * bound * random()
  const pair = () => [draw(), draw()]
  return { w: [pair(), pair()], b: pair(), v: pair(), c: draw() }
}

export const parameters = ({ w, b, v, c }) => [...w.flat(), ...b, ...v, c]

export const forward = ({ w, b, v, c }, x) => {
  const h = [0, 1].map(j => Math.tanh(w[j][0] * x[0] + w[j][1] * x[1] + b[j]))
  return { h, p: 1 / (1 + Math.exp(-(v[0] * h[0] + v[1] * h[1] + c))) }
}

// The same network told neuron by neuron: where each one gets its numbers, its
// weights and its bias, and its value for these inputs.
export const neurons = (net, x) => {
  const { h, p } = forward(net, x)
  const hidden = ['h₁', 'h₂'].map((name, j) => ({
    name,
    from: ['x₁', 'x₂'],
    weights: net.w[j],
    bias: net.b[j],
    value: h[j],
  }))
  return [
    ...hidden,
    { name: 'p', from: ['h₁', 'h₂'], weights: net.v, bias: net.c, value: p },
  ]
}

export const loss = net =>
  INPUTS.reduce((total, x, k) => {
    const { p } = forward(net, x)
    return total - Math.log(XOR[k] === 1 ? p : 1 - p)
  }, 0) / INPUTS.length

// One epoch: the gradient over the four examples, then a step against it.
export const step = net => {
  const next = {
    w: net.w.map(row => [...row]),
    b: [...net.b],
    v: [...net.v],
    c: net.c,
  }
  INPUTS.forEach((x, k) => {
    const { h, p } = forward(net, x)
    const delta = (RATE * (p - XOR[k])) / INPUTS.length
    next.c -= delta
    for (const j of [0, 1]) {
      const deltaJ = delta * net.v[j] * (1 - h[j] ** 2)
      next.v[j] -= delta * h[j]
      next.b[j] -= deltaJ
      next.w[j][0] -= deltaJ * x[0]
      next.w[j][1] -= deltaJ * x[1]
    }
  })
  return next
}

export const train = (net, epochs) => {
  let current = net
  for (let epoch = 0; epoch < epochs; epoch++) {
    current = step(current)
  }
  return current
}

export const knowsXor = net =>
  INPUTS.every((x, k) => Math.round(forward(net, x).p) === XOR[k])

export const isStuck = (net, epoch) => epoch >= EPOCHS && !knowsXor(net)

// The sixteen functions of two bits, by their answers to INPUTS.
const GATES = {
  '0000': 'always off',
  '0001': 'AND',
  '0010': 'x₁ AND NOT x₂',
  '0011': 'x₁',
  '0100': 'x₂ AND NOT x₁',
  '0101': 'x₂',
  '0110': 'XOR',
  '0111': 'OR',
  1000: 'NOR',
  1001: 'XNOR',
  1010: 'NOT x₂',
  1011: 'x₁ OR NOT x₂',
  1100: 'NOT x₁',
  1101: 'x₂ OR NOT x₁',
  1110: 'NAND',
  1111: 'always on',
}

export const gateOf = (answers, letter = 'x') =>
  GATES[answers.join('')].replaceAll('x', letter)

const isOn = value => (value > 0 ? 1 : 0)

// What each neuron computes, when it is read as on or off: the hidden ones
// from the inputs, the output from the hidden ones, fully on or fully off.
export const roles = net => [
  ...[0, 1].map(j => gateOf(INPUTS.map(x => isOn(forward(net, x).h[j])))),
  gateOf(
    INPUTS.map(([one, two]) =>
      isOn(net.v[0] * (2 * one - 1) + net.v[1] * (2 * two - 1) + net.c),
    ),
    'h',
  ),
]

// The plane of the inputs is drawn from -0.5 to 1.5 on both axes.
export const insidePlane = value => Math.min(1.5, Math.max(-0.5, value))

const ARROWS = {
  ArrowLeft: [-1, 0],
  ArrowRight: [1, 0],
  ArrowDown: [0, -1],
  ArrowUp: [0, 1],
}

// One step of a tenth, on the tenths; undefined for a key that is not an arrow.
export const movePoint = (point, key) =>
  ARROWS[key]?.map((way, axis) =>
    way === 0
      ? point[axis]
      : insidePlane(Math.round(10 * point[axis] + way) / 10),
  )
