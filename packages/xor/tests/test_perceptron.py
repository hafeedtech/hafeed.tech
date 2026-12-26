import pytest

from xor.dataset import AND, INPUTS, OR, XOR
from xor.perceptron import predict, train


@pytest.mark.parametrize("targets", [AND, OR])
def test_it_learns_what_a_line_can_separate(targets):
    result = train(targets)
    assert result.errors[-1] == 0
    assert [predict(result, x) for x in INPUTS] == targets


def test_it_never_learns_xor():
    result = train(XOR, epochs=1000)
    assert len(result.errors) == 1000
    assert min(result.errors) > 0
