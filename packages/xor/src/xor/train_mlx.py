"""The training loop in MLX."""

import mlx.core as mx
import mlx.nn as nn
import mlx.optimizers as optim

from xor.dataset import INPUTS, XOR
from xor.model_mlx import from_lists, predict
from xor.weights import SEED, initial_weights


def loss_fn(model, x, y):
    return nn.losses.binary_cross_entropy(model(x), y)


def train(model, epochs=1000, rate=0.5):
    x = mx.array(INPUTS, dtype=mx.float32)
    y = mx.array(XOR, dtype=mx.float32).reshape(-1, 1)
    optimizer = optim.SGD(learning_rate=rate)
    loss_and_grad = nn.value_and_grad(model, loss_fn)

    losses = []
    for _ in range(epochs):
        loss, grads = loss_and_grad(model, x, y)
        optimizer.update(model, grads)
        mx.eval(model.parameters(), loss)
        losses.append(loss.item())
    return losses


def main():
    model = from_lists(initial_weights(SEED))
    losses = train(model)
    print(f"loss {losses[0]:.4f} -> {losses[-1]:.4f}")
    for x, p in zip(INPUTS, predict(model, INPUTS), strict=True):
        print(x, f"{p:.4f}")


if __name__ == "__main__":
    main()
