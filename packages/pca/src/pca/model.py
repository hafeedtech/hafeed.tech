"""The same analysis with NumPy, in two ways, and the file that holds it."""

from dataclasses import dataclass

import numpy as np
from safetensors.numpy import load_file, save_file


@dataclass
class PCA:
    mean: np.ndarray  # d numbers
    components: np.ndarray  # one axis per row, the longest first
    variances: np.ndarray  # the variance along each axis


def oriented(axes):
    """Each axis turned so that its largest number is positive."""
    peaks = np.abs(axes).argmax(axis=1)
    signs = np.sign(axes[np.arange(len(axes)), peaks])
    return axes * signs[:, None]


def fit(x):
    """From the eigenvectors of the covariance matrix."""
    matrix = np.cov(x, rowvar=False)
    variances, vectors = np.linalg.eigh(matrix)  # the smallest first
    # Rounding can leave a variance of zero slightly below zero.
    variances = variances[::-1].clip(min=0)
    return PCA(x.mean(axis=0), oriented(vectors.T[::-1]), variances)


def fit_svd(x):
    """From the singular values of the centered data, without the matrix."""
    mean = x.mean(axis=0)
    _, s, axes = np.linalg.svd(x - mean, full_matrices=False)
    return PCA(mean, oriented(axes), s**2 / (len(x) - 1))


def project(pca, x, k=None):
    return (x - pca.mean) @ pca.components[:k].T


def rebuild(pca, scores):
    return pca.mean + scores @ pca.components[: scores.shape[1]]


def standardize(x):
    """Each variable with a mean of 0 and a standard deviation of 1."""
    deviation = x.std(axis=0, ddof=1)
    # A variable that never changes has nothing to be divided by. Its deviation
    # may be tiny rather than zero, once the mean is rounded: ask the values.
    constant = np.ptp(x, axis=0) == 0
    return (x - x.mean(axis=0)) / np.where(constant, 1, deviation)


def save(pca, path):
    tensors = {
        "mean": pca.mean,
        "components": pca.components,
        "explained_variance": pca.variances,
    }
    save_file(
        {
            name: np.ascontiguousarray(value, dtype=np.float32)
            for name, value in tensors.items()
        },
        path,
    )


def load(path):
    tensors = load_file(path)
    return PCA(
        tensors["mean"], tensors["components"], tensors["explained_variance"]
    )
