---
license: agpl-3.0
tags:
  - pca
  - dimensionality-reduction
  - tutorial
---

# PCA on handwritten digits

A principal component analysis (PCA, _ACP_ in French) of handwritten digits of
8 by 8 pixels. It turns the 64 pixels of an image into as few numbers as you
like, and gives an image back from them. It was made for an article of
[hafeed.tech](https://hafeed.tech/writing/principal-component-analysis/), which
explains it from the mean to the eigenvectors. The code is on
[GitHub](https://github.com/hafeedtech/hafeed.tech/tree/main/packages/pca).

**[Try it in your browser](https://huggingface.co/spaces/hafeedtech/pca)**:
choose how many numbers to keep and watch the digit come back.

Measured on 360 images the model has never seen:

| Numbers kept | Variance kept | Digits read |
| ------------ | ------------- | ----------- |
| 2            | 29.3%         | 57.8%       |
| 5            | 53.2%         | 90.3%       |
| 10           | 72.7%         | 93.6%       |
| 16           | 83.5%         | 95.3%       |
| 32           | 96.3%         | 96.4%       |
| 64           | 100.0%        | 96.7%       |

"Digits read" is the share of the images that a vote of their three nearest
neighbours names correctly, when it sees only the numbers kept. That
classifier is not in this repository.

## Use

```python
import numpy as np
from huggingface_hub import hf_hub_download
from safetensors.numpy import load_file
from sklearn.datasets import load_digits

pca = load_file(hf_hub_download("hafeedtech/pca-digits", "model.safetensors"))
image = load_digits().data[-1]  # 64 pixels, from 0 to 16

k = 16
axes = pca["components"][:k]
scores = axes @ (image - pca["mean"])  # 64 numbers become 16
rebuilt = pca["mean"] + scores @ axes  # and 64 again
print(np.abs(image - rebuilt).mean())
```

| Tensor               | Shape    | Content                               |
| -------------------- | -------- | ------------------------------------- |
| `mean`               | (64,)    | the average image                     |
| `components`         | (64, 64) | one axis per row, the longest first   |
| `explained_variance` | (64,)    | the variance of the images along each |

## Training

The axes are the eigenvectors of the covariance matrix of the first 1437 images
of the digits that scikit-learn ships. The pixels share one unit, so they are
centered but not standardized. The sign of an axis means nothing: here, its
largest number is always positive.

## Limits

It is a teaching model. It knows images of 8 by 8 pixels, centered and scaled
like those of its dataset: resize another image without care and the result
means nothing. Three pixels never change in the training images, so the last
three axes have no variance.

## Data

[Optical Recognition of Handwritten Digits](https://doi.org/10.24432/C50P49), by
E. Alpaydin and C. Kaynak (UCI Machine Learning Repository, 1998), under
[CC BY 4.0](https://creativecommons.org/licenses/by/4.0/).
