"""The network in PyTorch."""

import torch
from safetensors.torch import load_file, save_file
from torch import nn


class XorNet(nn.Module):
    def __init__(self):
        super().__init__()
        self.hidden = nn.Linear(2, 2)
        self.output = nn.Linear(2, 1)

    def forward(self, x):
        h = torch.tanh(self.hidden(x))
        return self.output(h)


def predict(model, inputs):
    with torch.no_grad():
        logits = model(torch.tensor(inputs, dtype=torch.float32))
    return torch.sigmoid(logits).squeeze(-1).tolist()


def save(model, path):
    save_file(model.state_dict(), path, metadata={"format": "pt"})


def load(path):
    model = XorNet()
    model.load_state_dict(load_file(path))
    return model


def from_lists(weights):
    model = XorNet()
    model.load_state_dict({n: torch.tensor(v) for n, v in weights.items()})
    return model


def to_lists(model):
    return {name: v.tolist() for name, v in model.state_dict().items()}
