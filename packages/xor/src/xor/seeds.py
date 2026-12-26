"""How often does the network learn XOR? It depends on where it starts."""

from collections import Counter
from concurrent.futures import ProcessPoolExecutor
from functools import partial

from xor.backprop import forward, train
from xor.dataset import INPUTS, XOR
from xor.weights import initial_weights


def knows_xor(weights):
    return [round(forward(weights, x)[1]) for x in INPUTS] == XOR


def has_learned(seed, hidden):
    return knows_xor(train(initial_weights(seed, hidden))[0])


def set_apart(weights):
    """The input each hidden neuron separates from the three others."""
    alone = []
    for j in range(len(weights["hidden.bias"])):
        signs = [forward(weights, x)[0][j] > 0 for x in INPUTS]
        alone += [
            x for x, s in zip(INPUTS, signs, strict=True) if signs.count(s) == 1
        ]
    return tuple(sorted(alone))


def solution(seed):
    weights, _ = train(initial_weights(seed))
    return set_apart(weights) if knows_xor(weights) else None


def in_parallel(function, starts):
    with ProcessPoolExecutor() as pool:
        return list(pool.map(function, range(starts), chunksize=25))


def successes(hidden, starts=1000):
    return sum(in_parallel(partial(has_learned, hidden=hidden), starts))


def solutions(starts=1000):
    """With two hidden neurons, what the networks that succeed have found."""
    found = Counter(in_parallel(solution, starts))
    del found[None]
    return dict(found)


def main():
    for hidden in (2, 3, 4):
        print(f"{hidden} hidden neurons: {successes(hidden)} / 1000")
    print()
    for inputs, count in sorted(solutions().items()):
        print(f"{count} networks of 2 set apart {inputs[0]} and {inputs[1]}")


if __name__ == "__main__":
    main()
