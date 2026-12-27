"""The numbers the article gives for the penguins and the digits."""

import numpy as np
import pytest

from pca import compare, digits, model, penguins


def test_the_penguins_that_were_not_measured_are_left_out():
    data = penguins.load()
    assert data.values.shape == (342, 4)
    assert data.names == ["bill length", "bill depth", "flipper", "body mass"]
    count = {
        name: int((data.species == name).sum()) for name in penguins.SPECIES
    }
    assert count == {"Adelie": 151, "Chinstrap": 68, "Gentoo": 123}
    assert not np.isnan(data.values).any()


def test_in_grams_the_mass_takes_the_first_axis():
    raw = penguins.analyse(standard=False)
    assert raw.ratios[0] == pytest.approx(0.9999, abs=5e-5)
    assert np.abs(raw.axes[0]).argmax() == 3
    assert raw.axes[0][3] > 0.999


def test_in_kilograms_the_flipper_takes_it():
    x = penguins.load().values / [1, 1, 1, 1000]
    pca = model.fit(x)
    assert pca.variances[0] / pca.variances.sum() == pytest.approx(
        0.92, abs=5e-3
    )
    assert pca.components[0][2] == pytest.approx(0.96, abs=5e-3)


def test_bills_and_flippers_change_sign_once_the_species_are_mixed():
    data = penguins.load()

    def correlation(rows):
        depth, flipper = data.values[rows, 1], data.values[rows, 2]
        return np.corrcoef(depth, flipper)[0, 1]

    assert correlation(data.species != "") == pytest.approx(-0.58, abs=5e-3)
    within = [correlation(data.species == name) for name in penguins.SPECIES]
    assert within == pytest.approx([0.31, 0.58, 0.71], abs=5e-3)


def test_once_standardized_the_first_axis_mixes_the_measures():
    standard = penguins.analyse(standard=True)
    assert standard.ratios == pytest.approx(
        [0.688, 0.193, 0.091, 0.027], abs=5e-4
    )
    assert standard.axes[0] == pytest.approx(
        [0.455, -0.400, 0.576, 0.548], abs=5e-4
    )


def test_the_digits_are_split_before_anything_is_learned():
    data = digits.load()
    assert data.train.shape == (1437, 64)
    assert data.test.shape == (360, 64)
    assert data.train.min() == 0 and data.train.max() == 16


def test_sixteen_numbers_are_enough_to_read_a_digit():
    rows = {row.k: row for row in digits.study((2, 16, 64))}
    assert rows[2].kept == pytest.approx(0.293, abs=5e-4)
    assert rows[16].kept == pytest.approx(0.835, abs=5e-4)
    assert rows[64].kept == pytest.approx(1)
    assert rows[2].read == pytest.approx(0.578, abs=5e-4)
    assert rows[16].read == pytest.approx(0.953, abs=5e-4)
    assert rows[64].read == pytest.approx(0.967, abs=5e-4)


@pytest.mark.parametrize("program", [compare, digits, penguins])
def test_each_program_prints_its_table(program, capsys):
    program.main()
    assert len(capsys.readouterr().out.splitlines()) >= 4


def test_the_four_versions_agree():
    for row in compare.variances().values():
        assert row == pytest.approx(compare.variances()["scikit-learn"])
