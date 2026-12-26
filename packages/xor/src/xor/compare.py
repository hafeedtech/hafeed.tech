"""One starting point, three implementations: do they tell the same story?"""

import time

import mlx.core as mx

from xor import backprop, model_mlx, model_torch, train_mlx, train_torch
from xor.weights import SEED, initial_weights


def timed(run):
    start = time.perf_counter()
    losses = run()
    return losses, 1000 * (time.perf_counter() - start)


def by_hand():
    return backprop.train(initial_weights(SEED))[1]


def with_mlx():
    return train_mlx.train(model_mlx.from_lists(initial_weights(SEED)))


def with_mlx_on_gpu():
    device = mx.default_device()
    mx.set_default_device(mx.gpu)
    try:
        return with_mlx()
    finally:
        mx.set_default_device(device)


def with_torch():
    return train_torch.train(model_torch.from_lists(initial_weights(SEED)))


def main():
    runs = {
        "by hand": by_hand,
        "MLX": with_mlx,
        "PyTorch": with_torch,
        "MLX, GPU": with_mlx_on_gpu,
    }
    for run in runs.values():
        run()  # The first run of a library also pays for its start-up.
    results = {name: timed(run) for name, run in runs.items()}

    names = ["by hand", "MLX", "PyTorch"]
    print("epoch" + "".join(f"{name:>13}" for name in names))
    for epoch in (1, 100, 200, 300, 500, 1000):
        row = (f"{results[name][0][epoch - 1]:13.8f}" for name in names)
        print(f"{epoch:5}" + "".join(row))

    expected = results["by hand"][0]
    print()
    for name, (losses, milliseconds) in results.items():
        gap = max(abs(a - b) for a, b in zip(losses, expected, strict=True))
        print(f"{name:9} gap {gap:.0e}  {milliseconds:4.0f} ms")


if __name__ == "__main__":
    main()
