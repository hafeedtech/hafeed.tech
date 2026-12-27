// The analysis of src/pca, for the browser: the same formulas, on the file
// that is published. tests/space.test.mjs holds it to the Python code.

const dot = (a, b) => a.reduce((sum, value, i) => sum + value * b[i], 0)

// THE FIVE STUDENTS: two grades out of twenty, mathematics then physics.

export const GRADES = [
  [8, 9],
  [10, 12],
  [12, 10],
  [14, 10],
  [16, 14],
]

export const MEANS = [0, 1].map(
  axis => GRADES.reduce((sum, grades) => sum + grades[axis], 0) / GRADES.length,
)

const centered = GRADES.map(grades => grades.map((v, i) => v - MEANS[i]))

export const covariance = [0, 1].map(i =>
  [0, 1].map(
    j =>
      dot(
        centered.map(p => p[i]),
        centered.map(p => p[j]),
      ) /
      (GRADES.length - 1),
  ),
)

export const TOTAL_VARIANCE = covariance[0][0] + covariance[1][1]

// The vector of length 1 at this angle, in degrees, from the first variable.
export const directionAt = angle => {
  const radians = (angle * Math.PI) / 180
  return [Math.cos(radians), Math.sin(radians)]
}

export const varianceAlong = angle => {
  const u = directionAt(angle)
  return dot(
    u,
    covariance.map(row => dot(row, u)),
  )
}

// The first axis, to the nearest degree.
export const BEST_ANGLE = Array.from({ length: 180 }, (_, angle) => angle)
  .toSorted((a, b) => varianceAlong(b) - varianceAlong(a))
  .at(0)

// Where a point falls on the axis that goes through the means.
export const shadowOf = (point, angle) => {
  const u = directionAt(angle)
  const score = dot(
    u,
    point.map((v, i) => v - MEANS[i]),
  )
  return MEANS.map((mean, i) => mean + score * u[i])
}

// THE DIGITS

// A safetensors file: the length of a header, the header in JSON, then the
// numbers, 32 bits each.
export const readModel = buffer => {
  const length = Number(new DataView(buffer).getBigUint64(0, true))
  const start = 8 + length
  const header = JSON.parse(
    new TextDecoder().decode(new Uint8Array(buffer, 8, length)),
  )
  const numbers = name => {
    const [from, to] = header[name].data_offsets
    return new Float32Array(buffer.slice(start + from, start + to))
  }
  const flat = numbers('components')
  const [rows, columns] = header.components.shape
  return {
    mean: numbers('mean'),
    components: Array.from({ length: rows }, (_, row) =>
      flat.slice(row * columns, (row + 1) * columns),
    ),
    variances: numbers('explained_variance'),
  }
}

const PIXELS = 64

// One character per pixel, from 0 to 16, in base 17.
export const readImages = ({ labels, pixels }) =>
  Array.from(labels, (label, i) => ({
    label: Number(label),
    pixels: Array.from(pixels.slice(i * PIXELS, (i + 1) * PIXELS), c =>
      parseInt(c, 17),
    ),
  }))

export const project = ({ mean, components }, pixels, k) => {
  const difference = pixels.map((value, i) => value - mean[i])
  return components.slice(0, k).map(axis => dot(difference, axis))
}

export const rebuild = ({ mean, components }, scores) =>
  Array.from(mean, (value, i) =>
    scores.reduce(
      (sum, score, axis) => sum + score * components[axis][i],
      value,
    ),
  )

export const rootMeanSquare = (a, b) =>
  Math.sqrt(a.reduce((sum, v, i) => sum + (v - b[i]) ** 2, 0) / a.length)

// The share of the variance of the training images on the first k axes.
export const keptAt = ({ variances }, k) => {
  const sum = values => values.reduce((total, v) => total + v, 0)
  return sum(variances.slice(0, k)) / sum(variances)
}

export const nearest = (places, [x, y]) => {
  const distances = places.map(([a, b]) => (a - x) ** 2 + (b - y) ** 2)
  return distances.indexOf(Math.min(...distances))
}
