"""Four ways to the same axes, on the standardized penguins."""

from sklearn.decomposition import PCA as Reference

from pca import by_hand, model, penguins

AXES = 4


def variances():
    x = model.standardize(penguins.load().values)
    return {
        "by hand": by_hand.fit(x.tolist(), AXES).variances,
        "eigh": model.fit(x).variances[:AXES].tolist(),
        "SVD": model.fit_svd(x).variances[:AXES].tolist(),
        "scikit-learn": Reference(AXES).fit(x).explained_variance_.tolist(),
    }


def main():
    columns = variances()
    print("axis" + "".join(f"{name:>14}" for name in columns))
    for i, row in enumerate(zip(*columns.values(), strict=True), 1):
        print(f"{i:4}" + "".join(f"{value:14.8f}" for value in row))


if __name__ == "__main__":
    main()
