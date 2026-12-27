# Principal component analysis

PCA, from the mean to the eigenvectors: written by hand in Python on a few
students, then with NumPy on penguins and on handwritten digits. It is the code of
the article
[Principal component analysis](https://hafeed.tech/writing/principal-component-analysis/).
It is not part of the build of the site.

```text
src/pca/grades.py         five students, two grades; ten students, three grades
src/pca/by_hand.py        the whole analysis without a library
src/pca/three_grades.py   the same code on a matrix of three rows
src/pca/model.py          the same with NumPy, in two ways, and its file
src/pca/penguins.py       342 penguins: why the unit of a variable matters
src/pca/penguins.csv      their measures, as published
src/pca/digits.py         1797 digits: how few numbers hold an image
src/pca/compare.py        the four versions side by side
src/pca/export.py         writes models/ and what space/ reads
models/                   the files published on Hugging Face
space/                    the demo: an axis to turn, digits to rebuild
```

## Running it

It needs [uv](https://docs.astral.sh/uv/), which installs Python and the
libraries. The digits come with scikit-learn and the penguins are
in the package: nothing else is downloaded.

```bash
cd packages/pca
uv run python -m pca.by_hand
uv run python -m pca.three_grades
uv run python -m pca.penguins
uv run python -m pca.digits
uv run python -m pca.compare
uv run pytest
```

`moon run pca:test` and `moon run pca:lint` run the checks from the root.

## The demo

`space/` is a static page, with no build and no library: `pca.js` computes,
`app.js` draws. It reads the published file of the model, and
`moon run pca:test-space` checks that it gets the numbers of Python. To open
it:

```bash
python3 -m http.server 4201 --bind 127.0.0.1 -d space
```

## Publishing

`export` fits the model again and writes its file next to its card, in
`models/`, with a copy and the test images in `space/`. Then, from this folder:

```bash
uv run python -m pca.export
hf upload hafeedtech/pca-digits models/pca-digits .
hf upload hafeedtech/pca space . --type space
```

## Data

- [palmerpenguins](https://doi.org/10.5281/zenodo.3960218), by A. Horst, A. Hill
  and K. Gorman (2020), under
  [CC0](https://creativecommons.org/publicdomain/zero/1.0/): `penguins.csv` is
  their file, unchanged. The measures come from
  [Gorman, Williams and Fraser (2014)](https://doi.org/10.1371/journal.pone.0090081);
- [Optical Recognition of Handwritten Digits](https://doi.org/10.24432/C50P49),
  by E. Alpaydin and C. Kaynak (1998), read from scikit-learn; 360 of its images
  are in `space/images.json`. It is in the UCI Machine Learning Repository, under
  [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/).
