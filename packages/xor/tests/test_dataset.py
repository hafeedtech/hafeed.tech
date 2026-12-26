from xor.dataset import AND, INPUTS, OR, XOR


def test_the_table_lists_every_input_once():
    assert sorted(INPUTS) == [(0, 0), (0, 1), (1, 0), (1, 1)]


def test_the_targets_follow_the_operators_of_python():
    for (a, b), both, either, exclusive in zip(
        INPUTS, AND, OR, XOR, strict=True
    ):
        assert both == (a & b)
        assert either == (a | b)
        assert exclusive == (a ^ b)


def test_the_formulas_of_xor_agree():
    for (a, b), y in zip(INPUTS, XOR, strict=True):
        assert (a + b) % 2 == y
        assert a + b - 2 * a * b == y
        assert ((a and not b) or (not a and b)) == bool(y)
