"""The files to publish hold what the training gives."""

import json
from pathlib import Path

import pytest

from pca import digits, model
from pca.export import export

ROOT = Path(__file__).parents[1]
PUBLISHED = ROOT / "models" / "pca-digits"


def test_the_published_files_are_those_the_code_writes(tmp_path):
    export(tmp_path)
    ours = model.load(tmp_path / "models/pca-digits/model.safetensors")
    theirs = model.load(PUBLISHED / "model.safetensors")
    assert ours.mean == pytest.approx(theirs.mean, abs=1e-5)
    assert ours.variances == pytest.approx(theirs.variances, abs=1e-3)
    # The last axes, along pixels that never change, are chosen freely.
    assert ours.components[:50] == pytest.approx(
        theirs.components[:50], abs=1e-4
    )
    for name in ("models/pca-digits/config.json", "space/images.json"):
        assert (tmp_path / name).read_text() == (ROOT / name).read_text()


def test_the_demo_has_the_published_model():
    published = (PUBLISHED / "model.safetensors").read_bytes()
    assert (ROOT / "space/model.safetensors").read_bytes() == published


def test_the_demo_shows_images_the_model_has_never_seen():
    images = json.loads((ROOT / "space/images.json").read_text())
    data = digits.load()
    assert images["labels"] == "".join(str(v) for v in data.test_labels)
    pixels = [int(c, 17) for c in images["pixels"]]
    assert pixels == data.test.astype(int).ravel().tolist()


def test_the_card_gives_the_numbers_of_the_model():
    card = (PUBLISHED / "README.md").read_text()
    rows = [
        [cell.strip() for cell in line.strip("|").split("|")]
        for line in card.splitlines()
        if line.startswith("|")
    ]
    for row in digits.study():
        assert [str(row.k), f"{row.kept:.1%}", f"{row.read:.1%}"] in rows
