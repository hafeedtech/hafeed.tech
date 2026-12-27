"""The whole analysis without a library: means, covariances, longest axes."""

import math
import random
from dataclasses import dataclass

from pca.grades import GRADES


@dataclass
class PCA:
    means: list[float]
    axes: list[list[float]]
    variances: list[float]


def dot(a, b):
    return sum(x * y for x, y in zip(a, b, strict=True))


def center(points):
    """The mean of each variable, and the points seen from there."""
    means = [sum(column) / len(points) for column in zip(*points, strict=True)]
    centered = [
        [value - mean for value, mean in zip(point, means, strict=True)]
        for point in points
    ]
    return means, centered


def covariance(centered):
    """How each pair of variables varies together: a symmetric matrix."""
    columns = list(zip(*centered, strict=True))
    return [[dot(a, b) / (len(centered) - 1) for b in columns] for a in columns]


def times(matrix, u):
    return [dot(row, u) for row in matrix]


def variance_along(matrix, u):
    return dot(u, times(matrix, u))


def normalize(u):
    length = math.sqrt(dot(u, u))
    if length == 0:
        raise ValueError("there is no variance left to look for")
    return [value / length for value in u]


def longest_axis(matrix, tolerance=1e-12, limit=10_000):
    """Apply the matrix to a vector until its direction stops changing."""
    draw = random.Random(0)
    u = normalize([draw.gauss(0, 1) for _ in matrix])
    for _ in range(limit):
        previous, u = u, normalize(times(matrix, u))
        if math.dist(u, previous) < tolerance:
            break
    # u and -u are the same axis: we keep the one whose largest number is
    # positive.
    if max(u, key=abs) < 0:
        u = [-value for value in u]
    return variance_along(matrix, u), u


def without(matrix, variance, u):
    """The matrix once the variance along the axis u is taken out."""
    return [
        [c - variance * a * b for c, b in zip(row, u, strict=True)]
        for row, a in zip(matrix, u, strict=True)
    ]


def fit(points, k):
    means, centered = center(points)
    matrix = covariance(centered)
    total = sum(row[i] for i, row in enumerate(matrix))
    axes, variances = [], []
    for _ in range(k):
        variance, u = longest_axis(matrix)
        if variance < 1e-12 * total:  # what is left is rounding
            raise ValueError("there is no variance left to look for")
        axes.append(u)
        variances.append(variance)
        matrix = without(matrix, variance, u)
    return PCA(means, axes, variances)


def project(pca, points):
    """From d variables to k scores, one per axis."""
    return [
        [
            dot([v - m for v, m in zip(point, pca.means, strict=True)], u)
            for u in pca.axes
        ]
        for point in points
    ]


def rebuild(pca, scores):
    """From k scores back to d variables, as well as they allow."""
    return [
        [
            mean + dot(row, [u[i] for u in pca.axes])
            for i, mean in enumerate(pca.means)
        ]
        for row in scores
    ]


def main():
    pca = fit(GRADES, 2)
    total = sum(pca.variances)
    print(f"means  {pca.means}")
    print(f"covariance  {covariance(center(GRADES)[1])}")
    for i, (u, variance) in enumerate(
        zip(pca.axes, pca.variances, strict=True), 1
    ):
        axis = ", ".join(f"{value:.3f}" for value in u)
        share = f"{100 * variance / total:.1f} %"
        print(f"axis {i}  [{axis}]  variance {variance:5.2f}  {share}")

    one = fit(GRADES, 1)
    scores = project(one, GRADES)
    for grades, score, back in zip(
        GRADES, scores, rebuild(one, scores), strict=True
    ):
        rebuilt = ", ".join(f"{value:.1f}" for value in back)
        print(f"{grades!s:8}  score {score[0]:6.2f}  back to ({rebuilt})")


if __name__ == "__main__":
    main()
