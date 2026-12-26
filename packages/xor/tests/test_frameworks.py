"""The three implementations, from the same weights, must tell one story."""

import pytest
from safetensors import safe_open

from xor import backprop
from xor.dataset import INPUTS, XOR
from xor.weights import SEED, initial_weights, parameters

mx = pytest.importorskip("mlx.core")

from xor import model_mlx, model_torch, train_mlx, train_torch  # noqa: E402

MODULES = [(model_mlx, train_mlx), (model_torch, train_torch)]
NAMES = ["mlx", "torch"]


@pytest.fixture(params=MODULES, ids=NAMES)
def modules(request):
    return request.param


def test_the_model_has_nine_parameters(modules):
    model, _ = modules
    weights = model.to_lists(model.XorNet())
    assert len(parameters(weights)) == 9


def test_weights_survive_a_round_trip(modules):
    model, _ = modules
    net = model.from_lists(initial_weights(SEED))
    assert parameters(model.to_lists(net)) == pytest.approx(
        parameters(initial_weights(SEED)), abs=1e-7
    )


def test_it_learns_xor(modules):
    model, training = modules
    net = model.from_lists(initial_weights(SEED))
    losses = training.train(net)
    assert losses[-1] < 0.01
    assert [round(p) for p in model.predict(net, INPUTS)] == XOR


def test_it_follows_the_gradient_written_by_hand(modules):
    model, training = modules
    net = model.from_lists(initial_weights(SEED))
    losses = training.train(net)
    expected, expected_losses = backprop.train(initial_weights(SEED))
    assert losses == pytest.approx(expected_losses, abs=1e-6)
    assert parameters(model.to_lists(net)) == pytest.approx(
        parameters(expected), abs=1e-5
    )


@pytest.mark.parametrize(
    ("writer", "reader"),
    [(model_mlx, model_torch), (model_torch, model_mlx)],
    ids=["mlx-to-torch", "torch-to-mlx"],
)
def test_one_reads_the_file_the_other_wrote(tmp_path, writer, reader):
    path = tmp_path / "model.safetensors"
    net = writer.from_lists(initial_weights(SEED))
    writer.save(net, path)
    with safe_open(path, framework="pt") as file:
        assert set(file.keys()) == {
            "hidden.weight",
            "hidden.bias",
            "output.weight",
            "output.bias",
        }
    assert reader.predict(reader.load(path), INPUTS) == pytest.approx(
        writer.predict(net, INPUTS), abs=1e-6
    )
