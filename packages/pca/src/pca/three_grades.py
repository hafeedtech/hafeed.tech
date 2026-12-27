"""Ten students, three grades: from three numbers each to two."""

from pca import by_hand
from pca.grades import THREE_GRADES


def main():
    pca = by_hand.fit(THREE_GRADES, 3)
    total = sum(pca.variances)
    for i, (u, variance) in enumerate(
        zip(pca.axes, pca.variances, strict=True), 1
    ):
        # Adding 0 turns the -0.0 of a rounding into 0.
        axis = ", ".join(f"{round(value, 3) + 0:.3f}" for value in u)
        share = f"{100 * variance / total:4.1f} %"
        print(f"axis {i}  [{axis}]  variance {variance:5.2f}  {share}")

    two = by_hand.fit(THREE_GRADES, 2)
    scores = by_hand.project(two, THREE_GRADES)
    for name, grades, score, back in zip(
        "ABCDEFGHIJ",
        THREE_GRADES,
        scores,
        by_hand.rebuild(two, scores),
        strict=True,
    ):
        rebuilt = ", ".join(f"{value:4.1f}" for value in back)
        print(
            f"{name} {grades!s:12}  scores {score[0]:5.2f} {score[1]:5.2f}"
            f"  back to ({rebuilt})"
        )


if __name__ == "__main__":
    main()
