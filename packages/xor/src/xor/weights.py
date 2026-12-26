"""The starting point the three implementations share.

A network is written as plain lists, under the names MLX and PyTorch both
give to the parameters of a linear layer.
"""

import math
import random

SEED = 0


def initial_weights(seed, hidden=2):
    """Small random numbers, drawn as `nn.Linear` draws them: uniformly
    between -1/sqrt(n) and 1/sqrt(n), for a layer of n inputs."""
    draw = random.Random(seed)

    def row(inputs, length):
        bound = 1 / math.sqrt(inputs)
        return [draw.uniform(-bound, bound) for _ in range(length)]

    return {
        "hidden.weight": [row(2, 2) for _ in range(hidden)],
        "hidden.bias": row(2, hidden),
        "output.weight": [row(hidden, hidden)],
        "output.bias": row(hidden, 1),
    }


def parameters(weights):
    """Every number of the network, in one list."""
    return [
        *(w for row in weights["hidden.weight"] for w in row),
        *weights["hidden.bias"],
        *weights["output.weight"][0],
        *weights["output.bias"],
    ]
