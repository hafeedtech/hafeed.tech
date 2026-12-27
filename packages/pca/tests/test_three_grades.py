"""Ten students, three grades: a matrix of three rows, from three to two."""

import math

import numpy as np
import pytest

from pca import by_hand, model, three_grades
from pca.grades import GRADES, THREE_GRADES


def test_the_first_five_students_are_those_of_the_two_grades():
    assert [grades[:2] for grades in THREE_GRADES[:5]] == GRADES
    assert len(THREE_GRADES) == 10


def test_the_size_of_the_matrix_follows_the_subjects_not_the_students():
    two = [grades[:2] for grades in THREE_GRADES]
    assert by_hand.covariance(by_hand.center(two)[1]) == [[10, 4], [4, 4]]
    means, centered = by_hand.center(THREE_GRADES)
    assert means == [12, 11, 12]
    assert by_hand.covariance(centered) == [[10, 4, 2], [4, 4, 1], [2, 1, 8]]


def test_the_three_axes_are_the_eigenvectors():
    pca = by_hand.fit(THREE_GRADES, 3)
    assert pca.variances == pytest.approx([13, 7, 2])
    expected = [
        [v / math.sqrt(6) for v in (2, 1, 1)],
        [v / math.sqrt(30) for v in (-2, -1, 5)],
        [v / math.sqrt(5) for v in (-1, 2, 0)],
    ]
    for axis, exact in zip(pca.axes, expected, strict=True):
        assert axis == pytest.approx(exact, abs=1e-9)
    reference = model.fit(np.array(THREE_GRADES, dtype=float))
    assert reference.variances == pytest.approx([13, 7, 2])
    assert np.allclose(reference.components, pca.axes)


def test_the_program_prints_what_the_article_shows(capsys):
    three_grades.main()
    printed = capsys.readouterr().out
    assert "axis 1  [0.816, 0.408, 0.408]  variance 13.00  59.1 %" in printed
    assert "axis 2  [-0.365, -0.183, 0.913]  variance  7.00  31.8 %" in printed
    assert "axis 3  [-0.447, 0.894, 0.000]  variance  2.00   9.1 %" in printed
    assert (
        len([line for line in printed.splitlines() if "back to" in line]) == 10
    )
