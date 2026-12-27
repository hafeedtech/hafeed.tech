# XOR, in nine parameters

A perceptron that cannot learn XOR, then the small network that can: written
by hand in Python, then in MLX and in PyTorch, from the same initial weights.
It is the code of the article
[From the perceptron to XOR](https://hafeed.tech/writing/from-the-perceptron-to-xor/).
It is not part of the build of the site.

```text
src/xor/dataset.py       the truth table
src/xor/perceptron.py    Rosenblatt's perceptron: AND, OR, and its failure
src/xor/weights.py       the initial weights the three implementations share
src/xor/backprop.py      the network, its gradient written by hand
src/xor/model_mlx.py     the network in MLX, and its training
src/xor/train_mlx.py
src/xor/model_torch.py   the network in PyTorch, and its training
src/xor/train_torch.py
src/xor/compare.py       the three losses side by side
src/xor/seeds.py         how many starts learn XOR, out of 1000, and how
src/xor/export.py        writes models/
models/                  the files published on Hugging Face
space/                   the demo: the network, run and trained in a web page
```

## Running it

It needs [uv](https://docs.astral.sh/uv/), which installs Python and the
libraries, and a Mac with Apple silicon for the parts that use MLX.

```bash
cd packages/xor
uv run python -m xor.perceptron
uv run python -m xor.backprop
uv run python -m xor.train_mlx
uv run python -m xor.train_torch
uv run python -m xor.compare
uv run python -m xor.seeds
uv run pytest
```

`moon run xor:test` and `moon run xor:lint` run the checks from the root.

## The demo

`space/` is a static page, with no build and no library: `network.js` computes
the network, `app.js` draws it. A seed gives there the same numbers as in
Python, which `moon run xor:test-space` checks. To open it:

```bash
python3 -m http.server 4200 --bind 127.0.0.1 -d space
```

It is published as a Hugging Face Space,
[hafeedtech/xor](https://huggingface.co/spaces/hafeedtech/xor), whose card is
`space/README.md`. After a change:

```bash
hf upload hafeedtech/xor space . --type space
```

## Publishing the models

`export` trains both models again and writes their weights and configuration
next to their cards, in `models/`. Then, from this folder:

```bash
uv run python -m xor.export
hf upload hafeedtech/xor-mlx models/xor-mlx .
hf upload hafeedtech/xor-pytorch models/xor-pytorch .
```
