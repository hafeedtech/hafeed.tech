"""The files to publish hold what the training gives."""

import json
from pathlib import Path

import pytest

from xor.dataset import INPUTS, XOR

pytest.importorskip("mlx.core")

from xor import model_mlx, model_torch  # noqa: E402
from xor.compare import main as compare  # noqa: E402
from xor.export import FOLDERS, export  # noqa: E402

MODELS = Path(__file__).parents[1] / "models"
READERS = {"xor-mlx": model_mlx, "xor-pytorch": model_torch}


def test_export_writes_the_weights_and_the_configuration(tmp_path):
    export(tmp_path, epochs=5)
    for name in FOLDERS:
        assert (tmp_path / name / "model.safetensors").is_file()
        config = json.loads((tmp_path / name / "config.json").read_text())
        assert config["epochs"] == 5
        assert config["parameters"] == 9


@pytest.mark.parametrize("name", READERS)
def test_the_models_of_the_repository_know_xor(name):
    model = READERS[name]
    net = model.load(MODELS / name / "model.safetensors")
    answers = model.predict(net, INPUTS)
    assert [round(p) for p in answers] == XOR
    assert all(abs(p - y) < 0.02 for p, y in zip(answers, XOR, strict=True))
    card = (MODELS / name / "README.md").read_text()
    # The card shows the answers of the file that is next to it.
    for p in answers:
        assert f"{p:.3f}" in card


def test_compare_prints_the_three_losses(capsys):
    compare()
    lines = capsys.readouterr().out.splitlines()
    assert lines[0].split() == ["epoch", "by", "hand", "MLX", "PyTorch"]
    epochs = [line.split()[0] for line in lines[1:] if line[:5].strip()]
    assert epochs[0] == "1"
    assert "1000" in epochs
