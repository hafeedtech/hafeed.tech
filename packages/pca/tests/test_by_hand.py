"""The five grades, whose results can be checked with a pencil."""

import math

import numpy as np
import pytest

from pca import by_hand
from pca.grades import GRADES

ROOT5 = math.sqrt(5)


def test_the_means_and_the_covariance_are_those_of_the_article():
    means, centered = by_hand.center(GRADES)
    assert means == [12, 11]
    assert centered == [[-4, -2], [-2, 1], [0, -1], [2, -1], [4, 3]]
    assert by_hand.covariance(centered) == [[10, 4], [4, 4]]


def test_the_axes_are_the_eigenvectors():
    pca = by_hand.fit(GRADES, 2)
    assert pca.variances == pytest.approx([12, 2])
    assert pca.axes[0] == pytest.approx([2 / ROOT5, 1 / ROOT5])
    assert pca.axes[1] == pytest.approx([-1 / ROOT5, 2 / ROOT5])


def test_one_number_per_student_then_back_to_two_grades():
    pca = by_hand.fit(GRADES, 1)
    scores = by_hand.project(pca, GRADES)
    assert [s[0] * ROOT5 for s in scores] == pytest.approx([-10, -3, -1, 3, 11])
    rebuilt = by_hand.rebuild(pca, scores)
    # The first student is on the axis: nothing is lost.
    assert rebuilt[0] == pytest.approx([8, 9])
    assert rebuilt[1] == pytest.approx([10.8, 10.4])
    # What is lost is the variance of the axis that was dropped.
    lost = sum(
        (a - b) ** 2
        for p, q in zip(GRADES, rebuilt, strict=True)
        for a, b in zip(p, q, strict=True)
    )
    assert lost / (len(GRADES) - 1) == pytest.approx(2)


def test_no_direction_has_more_variance_than_the_first_axis():
    _, centered = by_hand.center(GRADES)
    matrix = by_hand.covariance(centered)
    found = [
        by_hand.variance_along(matrix, [math.cos(a), math.sin(a)])
        for a in (math.pi * k / 180 for k in range(180))
    ]
    assert max(found) <= 12 + 1e-12
    assert found.index(max(found)) == 27  # degrees: the axis is at 26.57
    assert min(found) >= 2 - 1e-12


def test_the_search_does_not_depend_on_the_most_spread_variable():
    # The first variable varies most, yet the longest axis ignores it: a
    # search that starts from that variable never leaves it.
    matrix = [[3, 0, 0], [0, 2, 1.9], [0, 1.9, 2]]
    value, axis = by_hand.longest_axis(matrix)
    assert value == pytest.approx(3.9)
    assert axis == pytest.approx([0, math.sqrt(0.5), math.sqrt(0.5)], abs=1e-9)


def test_there_is_no_axis_without_variance():
    with pytest.raises(ValueError, match="no variance"):
        by_hand.fit([(1, 2), (1, 2), (1, 2)], 1)


@pytest.mark.parametrize(
    "points",
    [
        [(1, 2), (2, 4), (3, 6)],
        [(0, 0), (1, 3), (2, 6), (5, 15)],
        [(8, 8), (10, 10), (12, 12), (14, 14), (16, 16)],
    ],
)
def test_rounding_is_not_taken_for_an_axis(points):
    # One grade tells the other: a single axis holds everything, and what is
    # left in the matrix is rounding.
    pca = by_hand.fit(points, 1)
    rebuilt = by_hand.rebuild(pca, by_hand.project(pca, points))
    assert np.allclose(rebuilt, points)
    with pytest.raises(ValueError, match="no variance"):
        by_hand.fit(points, 2)


def test_the_program_prints_what_the_article_shows(capsys):
    by_hand.main()
    printed = capsys.readouterr().out
    assert "axis 1  [0.894, 0.447]  variance 12.00  85.7 %" in printed
    assert "axis 2  [-0.447, 0.894]  variance  2.00  14.3 %" in printed
