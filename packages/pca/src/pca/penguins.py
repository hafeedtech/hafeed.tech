"""342 penguins, four measures: why the unit of a variable matters."""

import csv
from dataclasses import dataclass
from importlib.resources import files

import numpy as np

from pca import model

SPECIES = ["Adelie", "Chinstrap", "Gentoo"]
MEASURES = {
    "bill length": "bill_length_mm",
    "bill depth": "bill_depth_mm",
    "flipper": "flipper_length_mm",
    "body mass": "body_mass_g",
}


@dataclass
class Penguins:
    values: np.ndarray
    names: list[str]
    species: np.ndarray


@dataclass
class Analysis:
    ratios: np.ndarray
    axes: np.ndarray
    scores: np.ndarray


def load():
    """The penguins whose four measures are known: two of them have none."""
    text = files("pca").joinpath("penguins.csv").read_text(encoding="utf-8")
    rows = [
        row
        for row in csv.DictReader(text.splitlines())
        if all(row[column] != "NA" for column in MEASURES.values())
    ]
    return Penguins(
        np.array([[float(row[c]) for c in MEASURES.values()] for row in rows]),
        list(MEASURES),
        np.array([row["species"] for row in rows]),
    )


def analyse(standard):
    values = load().values
    x = model.standardize(values) if standard else values
    pca = model.fit(x)
    return Analysis(
        pca.variances / pca.variances.sum(),
        pca.components,
        model.project(pca, x, 2),
    )


def main():
    for name, standard in [("raw", False), ("standardized", True)]:
        result = analyse(standard)
        print(f"{name:14}" + "".join(f"{m:>13}" for m in MEASURES))
        for i in range(2):
            axis = "".join(f"{weight + 0:13.3f}" for weight in result.axes[i])
            print(f"axis {i + 1} {100 * result.ratios[i]:5.2f} %{axis}")


if __name__ == "__main__":
    main()
