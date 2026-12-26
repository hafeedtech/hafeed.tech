"""Rosenblatt's perceptron: one neuron, a threshold, and no derivative."""

from dataclasses import dataclass, field

from xor.dataset import AND, INPUTS, OR, XOR


@dataclass
class Perceptron:
    weights: list[float] = field(default_factory=lambda: [0.0, 0.0])
    bias: float = 0.0
    # How many of the four answers were wrong, epoch after epoch.
    errors: list[int] = field(default_factory=list)


def predict(neuron, x):
    total = sum(w * v for w, v in zip(neuron.weights, x, strict=True))
    return 1 if total + neuron.bias > 0 else 0


def train(targets, epochs=100):
    neuron = Perceptron()
    for _ in range(epochs):
        mistakes = 0
        for x, y in zip(INPUTS, targets, strict=True):
            error = y - predict(neuron, x)  # -1, 0 or 1
            neuron.weights = [
                w + error * v for w, v in zip(neuron.weights, x, strict=True)
            ]
            neuron.bias += error
            mistakes += abs(error)
        neuron.errors.append(mistakes)
        if mistakes == 0:
            break
    return neuron


def main():
    for name, targets in [("AND", AND), ("OR", OR), ("XOR", XOR)]:
        neuron = train(targets)
        answers = [predict(neuron, x) for x in INPUTS]
        print(f"{name:3}  epochs {len(neuron.errors):3}  answers {answers}")


if __name__ == "__main__":
    main()
