---
license: agpl-3.0
library_name: pytorch
tags:
  - xor
  - perceptron
  - tutorial
---

# XOR, in nine parameters (PyTorch)

XOR learned by a very small neural network: two
inputs, two hidden neurons (tanh), one output (sigmoid). It was trained with
PyTorch for an article of [hafeed.tech](https://hafeed.tech/writing/from-the-perceptron-to-xor/),
which explains it line by line. The code is on
[GitHub](https://github.com/hafeedtech/hafeed.tech/tree/main/packages/xor), and
the same network trained with MLX is
[xor-mlx](https://huggingface.co/hafeedtech/xor-mlx).

**[Try it in your browser](https://huggingface.co/spaces/hafeedtech/xor)**: change the inputs, read
the weights, and train the network again from another start.

| x1  | x2  | XOR | Answer of the model |
| --- | --- | --- | ------------------- |
| 0   | 0   | 0   | 0.010               |
| 0   | 1   | 1   | 0.994               |
| 1   | 0   | 1   | 0.994               |
| 1   | 1   | 0   | 0.011               |

## Use

```python
import torch
from huggingface_hub import hf_hub_download
from safetensors.torch import load_file

w = load_file(hf_hub_download("hafeedtech/xor-pytorch", "model.safetensors"))

x = torch.tensor([[0, 0], [0, 1], [1, 0], [1, 1]], dtype=torch.float32)
h = torch.tanh(x @ w["hidden.weight"].T + w["hidden.bias"])
p = torch.sigmoid(h @ w["output.weight"].T + w["output.bias"])
print(p.squeeze(-1))
```

The tensors have the same names and shapes in both repositories
(`hidden.weight`, `hidden.bias`, `output.weight`, `output.bias`), so MLX and
PyTorch can each read the file of the other.

## Training

The whole truth table at every step (4 examples), 1000 epochs of gradient
descent, learning rate 0.5, binary cross-entropy. The loss goes from 0.695 to
0.008. The initial weights are drawn with seed 0: about one start in three
never learns XOR with only two hidden neurons.

## Limits

It is a teaching model. It knows four inputs, and there is nothing else to
know: it was trained and checked on the same truth table. Its answers to
other inputs, such as (0.5, 0.5), mean nothing.
