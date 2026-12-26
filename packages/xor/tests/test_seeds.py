from xor.backprop import train
from xor.seeds import has_learned, set_apart, solutions, successes
from xor.weights import SEED, initial_weights


def test_some_starts_get_stuck_with_two_neurons():
    assert has_learned(seed=0, hidden=2)
    assert not has_learned(seed=3, hidden=2)


def test_it_counts_the_starts_that_learn():
    assert successes(hidden=2, starts=8) == 5


def test_it_says_which_input_each_neuron_sets_apart():
    # OR leaves (0, 0) alone, NAND leaves (1, 1) alone.
    weights, _ = train(initial_weights(SEED))
    assert set_apart(weights) == ((0, 0), (1, 1))


def test_it_counts_the_solutions():
    assert solutions(starts=8) == {
        ((0, 0), (1, 1)): 3,
        ((0, 1), (1, 0)): 2,
    }
