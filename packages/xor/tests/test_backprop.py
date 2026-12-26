import math

import pytest

from xor.backprop import forward, gradients, loss, train
from xor.dataset import INPUTS, XOR
from xor.weights import SEED, initial_weights, parameters


def test_the_network_has_nine_parameters():
    assert len(parameters(initial_weights(SEED))) == 9


def test_a_network_that_does_not_know_has_a_loss_of_ln_2():
    zeros = {
        "hidden.weight": [[0.0, 0.0], [0.0, 0.0]],
        "hidden.bias": [0.0, 0.0],
        "output.weight": [[0.0, 0.0]],
        "output.bias": [0.0],
    }
    assert forward(zeros, (0, 1))[1] == 0.5
    assert loss(zeros, INPUTS, XOR) == pytest.approx(math.log(2))


def nudged(weights, index, step):
    """The same weights, with one of them moved by `step`."""
    flat = parameters(weights)
    flat[index] += step
    size = len(weights["hidden.bias"])
    return {
        "hidden.weight": [flat[2 * j : 2 * j + 2] for j in range(size)],
        "hidden.bias": flat[2 * size : 3 * size],
        "output.weight": [flat[3 * size : 4 * size]],
        "output.bias": flat[4 * size :],
    }


@pytest.mark.parametrize("hidden", [2, 3])
@pytest.mark.parametrize("seed", range(5))
def test_the_gradient_is_the_slope_of_the_loss(seed, hidden):
    weights = initial_weights(seed, hidden)
    slopes = parameters(gradients(weights, INPUTS, XOR))
    step = 1e-6
    for index, slope in enumerate(slopes):
        above = loss(nudged(weights, index, step), INPUTS, XOR)
        below = loss(nudged(weights, index, -step), INPUTS, XOR)
        assert slope == pytest.approx((above - below) / (2 * step), abs=1e-8)


def test_it_learns_xor():
    weights, losses = train(initial_weights(SEED))
    assert losses[-1] < 0.01
    assert [round(forward(weights, x)[1]) for x in INPUTS] == XOR


def test_training_leaves_the_initial_weights_alone():
    weights = initial_weights(SEED)
    train(weights, epochs=3)
    assert weights == initial_weights(SEED)
