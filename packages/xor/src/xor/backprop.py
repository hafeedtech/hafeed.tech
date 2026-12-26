"""The same network with no library: every derivative is written by hand."""

import copy
import math

from xor.dataset import INPUTS, XOR
from xor.weights import SEED, initial_weights


def sigmoid(z):
    return 1 / (1 + math.exp(-z))


def forward(weights, x):
    """From the inputs to the hidden values, then to the probability."""
    h = [
        math.tanh(w[0] * x[0] + w[1] * x[1] + b)
        for w, b in zip(
            weights["hidden.weight"], weights["hidden.bias"], strict=True
        )
    ]
    v, c = weights["output.weight"][0], weights["output.bias"][0]
    return h, sigmoid(sum(vj * hj for vj, hj in zip(v, h, strict=True)) + c)


def loss(weights, inputs, targets):
    """Binary cross-entropy, averaged over the examples."""
    total = 0.0
    for x, y in zip(inputs, targets, strict=True):
        _, p = forward(weights, x)
        total -= math.log(p if y == 1 else 1 - p)
    return total / len(inputs)


def gradients(weights, inputs, targets):
    """The slope of the loss along each parameter, by the chain rule."""
    size, n = len(weights["hidden.bias"]), len(inputs)
    v = weights["output.weight"][0]
    dw = [[0.0, 0.0] for _ in range(size)]
    db, dv, dc = [0.0] * size, [0.0] * size, 0.0
    for x, y in zip(inputs, targets, strict=True):
        h, p = forward(weights, x)
        delta = (p - y) / n
        dc += delta
        for j in range(size):
            dv[j] += delta * h[j]
            delta_j = delta * v[j] * (1 - h[j] ** 2)
            db[j] += delta_j
            for i in range(2):
                dw[j][i] += delta_j * x[i]
    return {
        "hidden.weight": dw,
        "hidden.bias": db,
        "output.weight": [dv],
        "output.bias": [dc],
    }


def descend(value, slope, rate):
    """One step down the slope, through nested lists of numbers."""
    if isinstance(value, list):
        return [descend(v, s, rate) for v, s in zip(value, slope, strict=True)]
    return value - rate * slope


def train(weights, targets=XOR, epochs=1000, rate=0.5):
    weights = copy.deepcopy(weights)
    losses = []
    for _ in range(epochs):
        losses.append(loss(weights, INPUTS, targets))
        slopes = gradients(weights, INPUTS, targets)
        weights = {
            name: descend(weights[name], slopes[name], rate) for name in weights
        }
    return weights, losses


def main():
    weights, losses = train(initial_weights(SEED))
    print(f"loss {losses[0]:.4f} -> {losses[-1]:.4f}")
    for x in INPUTS:
        print(x, f"{forward(weights, x)[1]:.4f}")


if __name__ == "__main__":
    main()
