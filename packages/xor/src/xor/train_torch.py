"""The training loop in PyTorch."""

import torch
from torch import nn

from xor.dataset import INPUTS, XOR
from xor.model_torch import from_lists, predict
from xor.weights import SEED, initial_weights


def train(model, epochs=1000, rate=0.5):
    x = torch.tensor(INPUTS, dtype=torch.float32)
    y = torch.tensor(XOR, dtype=torch.float32).reshape(-1, 1)
    optimizer = torch.optim.SGD(model.parameters(), lr=rate)
    loss_fn = nn.BCEWithLogitsLoss()

    losses = []
    for _ in range(epochs):
        optimizer.zero_grad()
        loss = loss_fn(model(x), y)
        loss.backward()
        optimizer.step()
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
