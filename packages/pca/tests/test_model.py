"""The same analysis with NumPy, against ours and against scikit-learn."""

import numpy as np
import pytest
from sklearn.decomposition import PCA as Reference

from pca import by_hand, model
from pca.digits import load as load_digits
from pca.grades import GRADES
from pca.penguins import load as load_penguins

FITS = [model.fit, model.fit_svd]


def standard_penguins():
    return model.standardize(load_penguins().values)


@pytest.mark.parametrize("fit", FITS)
def test_the_two_ways_agree_with_the_pencil(fit):
    pca = fit(np.array(GRADES, dtype=float))
    assert pca.variances == pytest.approx([12, 2])
    root5 = np.sqrt(5)
    assert pca.components[0] == pytest.approx([2 / root5, 1 / root5])
    assert pca.components[1] == pytest.approx([-1 / root5, 2 / root5])


@pytest.mark.parametrize("fit", FITS)
def test_the_two_ways_agree_with_scikit_learn(fit):
    x = standard_penguins()
    ours, theirs = fit(x), Reference().fit(x)
    assert ours.variances == pytest.approx(theirs.explained_variance_)
    # An axis has no direction of its own: u and -u are the same one.
    cosines = np.abs((ours.components * theirs.components_).sum(axis=1))
    assert cosines == pytest.approx(np.ones(4))


def test_our_version_finds_the_same_axes_on_the_penguins():
    x = standard_penguins()
    ours, numpy = by_hand.fit(x.tolist(), 3), model.fit(x)
    assert ours.variances == pytest.approx(numpy.variances[:3])
    assert np.array(ours.axes) == pytest.approx(numpy.components[:3], abs=1e-5)


@pytest.mark.parametrize("fit", FITS)
def test_the_axes_are_perpendicular_and_the_largest_number_is_positive(fit):
    pca = fit(standard_penguins())
    assert pca.components @ pca.components.T == pytest.approx(np.eye(4))
    peaks = np.abs(pca.components).argmax(axis=1)
    assert (pca.components[np.arange(4), peaks] > 0).all()


def test_every_axis_gives_the_data_back_and_fewer_lose_the_variance_dropped():
    x = standard_penguins()
    pca = model.fit(x)
    assert model.rebuild(pca, model.project(pca, x)) == pytest.approx(x)
    for k in (0, 1, 3):
        rebuilt = model.rebuild(pca, model.project(pca, x, k))
        lost = ((x - rebuilt) ** 2).sum() / (len(x) - 1)
        assert lost == pytest.approx(pca.variances[k:].sum())


def test_the_new_variables_are_not_correlated():
    x = standard_penguins()
    pca = model.fit(x)
    covariance = np.cov(model.project(pca, x), rowvar=False)
    assert covariance == pytest.approx(np.diag(pca.variances))


@pytest.mark.parametrize("constant", [5.0, 0.1, 3.7])
def test_a_column_that_never_changes_is_left_at_zero(constant):
    # The mean of 0.1 is rounded: its deviation is tiny, not zero.
    x = np.array([[1.0, constant], [2.0, constant], [3.0, constant]])
    assert model.standardize(x) == pytest.approx(
        np.array([[-1, 0], [0, 0], [1, 0]])
    )


def test_a_saved_model_is_the_same_once_loaded(tmp_path):
    pca = model.fit(load_digits().train)
    model.save(pca, tmp_path / "model.safetensors")
    back = model.load(tmp_path / "model.safetensors")
    assert back.mean == pytest.approx(pca.mean, abs=1e-6)
    assert back.components == pytest.approx(pca.components, abs=1e-6)
    assert back.variances == pytest.approx(pca.variances, rel=1e-6, abs=1e-6)
