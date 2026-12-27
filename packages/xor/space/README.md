---
title: XOR in nine parameters
emoji: 🧠
colorFrom: gray
colorTo: gray
sdk: static
app_file: index.html
pinned: true
license: agpl-3.0
short_description: Watch a nine-parameter neural network learn XOR
models:
  - hafeedtech/xor-mlx
  - hafeedtech/xor-pytorch
tags:
  - xor
  - perceptron
  - tutorial
---

# XOR, in nine parameters

Change the two inputs and read what each neuron answers, then train the
network again from another start and watch its loss go down, or get stuck.

Everything is computed in the page, with no server and no library. A seed
draws the same weights as the Python code of the
[package](https://github.com/hafeedtech/hafeed.tech/tree/main/packages/xor).
Every formula is explained in
[From the perceptron to XOR](https://hafeed.tech/writing/from-the-perceptron-to-xor/).
