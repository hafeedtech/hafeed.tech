"""The network in MLX."""

import mlx.core as mx
import mlx.nn as nn
from mlx.utils import tree_flatten

# MLX computes on the GPU unless told otherwise. For four examples of two
# numbers the CPU is faster, and keeps the full precision of a float32.
mx.set_default_device(mx.cpu)


class XorNet(nn.Module):
    def __init__(self):
        super().__init__()
        self.hidden = nn.Linear(2, 2)
        self.output = nn.Linear(2, 1)

    def __call__(self, x):
        h = mx.tanh(self.hidden(x))
        return self.output(h)


def predict(model, inputs):
    logits = model(mx.array(inputs, dtype=mx.float32))
    return mx.sigmoid(logits).squeeze(-1).tolist()


def save(model, path):
    model.save_weights(str(path))


def load(path):
    model = XorNet()
    model.load_weights(str(path))
    return model


def from_lists(weights):
    model = XorNet()
    model.load_weights([(name, mx.array(v)) for name, v in weights.items()])
    return model


def to_lists(model):
    return {name: v.tolist() for name, v in tree_flatten(model.parameters())}
