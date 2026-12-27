"""1797 handwritten digits of 8 by 8 pixels: how few numbers hold one?"""

from dataclasses import dataclass

import numpy as np
from sklearn.datasets import load_digits
from sklearn.neighbors import KNeighborsClassifier

from pca import model

TRAIN = 1437  # four images out of five; the last 360 are kept for the test


@dataclass
class Digits:
    train: np.ndarray
    train_labels: np.ndarray
    test: np.ndarray
    test_labels: np.ndarray


@dataclass
class Row:
    k: int
    kept: float  # the share of the variance of the test images
    read: float  # the share of them that three neighbours recognise


def load():
    x, y = load_digits(return_X_y=True)
    return Digits(x[:TRAIN], y[:TRAIN], x[TRAIN:], y[TRAIN:])


def study(sizes=(2, 5, 10, 16, 32, 64)):
    data = load()
    pca = model.fit(data.train)
    rows = []
    for k in sizes:
        train = model.project(pca, data.train, k)
        test = model.project(pca, data.test, k)
        lost = ((data.test - model.rebuild(pca, test)) ** 2).sum()
        total = ((data.test - pca.mean) ** 2).sum()
        reader = KNeighborsClassifier(3).fit(train, data.train_labels)
        rows.append(
            Row(
                k,
                float(1 - lost / total),
                float(reader.score(test, data.test_labels)),
            )
        )
    return rows


def main():
    print("numbers  variance kept  digits read")
    for row in study():
        kept, read = f"{row.kept:.1%}", f"{row.read:.1%}"
        print(f"{row.k:7}  {kept:>13}  {read:>11}")


if __name__ == "__main__":
    main()
