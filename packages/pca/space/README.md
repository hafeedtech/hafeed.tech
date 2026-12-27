---
title: PCA on handwritten digits
emoji: 📉
colorFrom: gray
colorTo: gray
sdk: static
app_file: index.html
pinned: true
license: agpl-3.0
short_description: Turn an axis by hand, then rebuild digits from few numbers
models:
  - hafeedtech/pca-digits
tags:
  - pca
  - dimensionality-reduction
  - tutorial
---

# Fewer numbers, almost the same data

Principal component analysis (PCA), in three steps: turn an axis until it is
the longest, rebuild a handwritten digit from a few numbers instead of 64, and
read the map that the first two numbers draw.

Everything is computed in the page, with no server and no library, from the
file of the model
[pca-digits](https://huggingface.co/hafeedtech/pca-digits). The Python code is
in the
[package](https://github.com/hafeedtech/hafeed.tech/tree/main/packages/pca),
and every formula is explained in
[Principal component analysis](https://hafeed.tech/writing/principal-component-analysis/).

## Data

`images.json` holds the last 360 images of the digits that scikit-learn ships,
which the model has never seen. They come from
[Optical Recognition of Handwritten Digits](https://doi.org/10.24432/C50P49),
by E. Alpaydin and C. Kaynak (UCI Machine Learning Repository, 1998), under
[CC BY 4.0](https://creativecommons.org/licenses/by/4.0/), and are written here
with one character per pixel.
