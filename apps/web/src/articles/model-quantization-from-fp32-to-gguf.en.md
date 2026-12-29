On Hugging Face, the same model often exists in several versions. Take Llama 3.1 8B: Meta publishes the original, then others publish their own, a bit like forks on GitHub. You can tell them by their names, which often end in GGUF, AWQ or GPTQ.

These versions are above all lighter. The original weighs 16 GB; the `Q4_K_M` version, 5 GB. It is still the same model, but its numbers are written with less precision, to take up less room. This is called **quantization**.

The idea is simple, but it comes with a lot of acronyms. This article explains them one by one, with an example worked out by hand and a glossary at the end. To find your way around, you only need to know which question each one answers:

| Question | Possible answers |
| --- | --- |
| How is each number written? | FP32, FP16, BF16, INT8, INT4, NF4 |
| How were the new numbers chosen? | GPTQ, AWQ, k-quants |
| Which file are they stored in? | GGUF, safetensors |

## A model is a list of numbers

A language model is made of **weights**, numbers that were set during training. Llama 3.1 8B has eight billion of them: that is what “8B” means, with *B* for *billion*. These weights are almost everything the file contains.

A number is written with **bits**, zeros and ones. Eight bits make a **byte**. The size of a model, in bytes, is therefore a simple multiplication:

$$
\text{size} = \text{number of weights} \times \frac{\text{bits per weight}}{8}
$$

For Llama 3.1 8B, this gives:

| Written in | Bits per weight | Size |
| --- | --- | --- |
| FP32 | 32 | 32.1 GB |
| FP16 or BF16 | 16 | 16.1 GB |
| INT8 | 8 | 8.0 GB |
| INT4 | 4 | 4.0 GB |

Divide the bits by four and you divide the size by four. The model then fits in a smaller memory, and it often answers faster: to write each word, the machine has to read almost all the weights again, and that reading is usually what slows it down.

## FP32, FP16, BF16: numbers with a decimal point

**FP** stands for *floating point*. It is scientific notation, in binary. In decimal, we write $-1500 = -1.5 \times 10^{3}$: a sign, some digits, and a power of 10. A floating-point number does the same, with a power of 2:

$$
\text{number} = (-1)^{\text{sign}} \times \text{mantissa} \times 2^{\text{exponent}}
$$

It stores the three side by side:

- the **sign**: one bit. If it is 0, $(-1)^0 = 1$ and the number is positive; if it is 1, $(-1)^1 = -1$ and it is negative;
- the **exponent**: the power 2 is raised to, hence the order of magnitude. It turns negative for small numbers, like 0.01. The more bits it has, the larger and the smaller the numbers you can write;
- the **mantissa**: the digits of the number. The more bits it has, the more precise the number.

### The mantissa, and where the point goes

The mantissa holds all the digits, those before the point as well as those after it. But the point is always in the same place: right after the first 1. The exponent says how many places to shift it to get the number back. Hence the name, *floating* point.

Take 6.5. In binary, it is written 110.1: one 4, one 2, no 1, then one half. We bring the point back to just after the first 1, two places to the left: the mantissa is 1.101 and the exponent is 2. After the point, the digits are worth a half, a quarter, an eighth, and so on:

$$
\begin{aligned}
\text{mantissa} &= 1 + \frac{1}{2} + \frac{0}{4} + \frac{1}{8} = 1.625 \\
6.5 &= (-1)^0 \times 1.625 \times 2^2
\end{aligned}
$$

So there is always a 1 before the point. No need to store it: the file keeps only the digits after it, and they are the ones counted as mantissa bits. A small share of the bit combinations escapes this rule: it is used to write zero, the numbers closest to zero, infinity, and the result of an impossible computation (NaN).

### Why 2, and not 10?

Because the digits are bits. In decimal, shifting the point by one place multiplies or divides by 10; in binary, by 2. To add two numbers, you first have to bring them to the same exponent. With powers of 2, shifting bits is enough, which a chip does very fast. With powers of 10, it would take a real multiplication. The free 1 before the point comes from there too: in binary, a first digit that is not 0 has to be 1.

This has a price: 0.1 does not come out exactly. In binary it is written 0.000110011…, without end, as one third is written 0.333… in decimal. So it has to be rounded, even in FP32.

### What changes from one format to another

The formats differ only in how they share out their bits:

| Format | Sign + exponent + mantissa | Largest number |
| --- | --- | --- |
| FP32 | 1 + 8 + 23 | about $3.4 \times 10^{38}$ |
| FP16 | 1 + 5 + 10 | 65,504 |
| BF16 | 1 + 8 + 7 | about $3.4 \times 10^{38}$ |

**FP32** is *single precision*, for a long time the usual format of neural networks. It is also called *full precision*. It keeps about seven significant digits.

**FP16** is *half precision*. It keeps about three digits, but goes no higher than 65,504. Beyond that, the number becomes “infinity”, and the computation is lost.

**BF16**, for *brain floating point*, comes from the Google Brain team. It made the opposite choice: the exponent of FP32, hence the same orders of magnitude, and a shorter mantissa. You get a BF16 by keeping only the first half of an FP32, give or take the rounding.

Here is what two numbers become in each format:

| Format | 0.1 becomes | 100,000 becomes |
| --- | --- | --- |
| FP32 | 0.100000001 | 100,000 |
| FP16 | 0.09998 | infinity |
| BF16 | 0.1001 | 99,840 |

FP16 is more precise, BF16 reaches further. When training a model, a small rounding is better than an infinity: that is why many recent models, Llama 3.1 included, are published in BF16. So the “original” model that gets compressed is often BF16, not FP32.

There is also an **FP8**, on eight bits, in two variants whose names give the split: E4M3 (four bits of exponent, three of mantissa) and E5M2.

### Between two values, a gap

Real numbers are continuous: between any two of them, there are always others. Floating-point numbers are not. Sixteen bits give only 65,536 combinations, so at most 65,536 values. Between two neighbours, there is nothing.

And these gaps are not all the same width. Imagine a tiny format, with two bits of mantissa. The mantissa can only be 1, 1.25, 1.5 or 1.75. Multiply these four values by 1, then by 2, then by 4: each time, they spread twice as far apart.

```plot title="With two bits of mantissa, the gap doubles at each power of 2" alt="A number line from 1 to 8, with one dot per possible value. From 1 to 2, the dots are 0.25 apart: 1, 1.25, 1.5 and 1.75. From 2 to 4, 0.5 apart: 2, 2.5, 3 and 3.5. From 4 to 8, 1 apart: 4, 5, 6, 7, then 8. Dotted vertical lines mark the powers of 2. Between the dots, there is no value at all."
size: 640 170
x: 0.6 8.4
y: -0.5 1
xticks: 1 2 4 8
yticks:
hline: 0
vline dotted: 1
vline dotted: 2
vline dotted: 4
vline dotted: 8
dots: (1, 0) (1.25, 0) (1.5, 0) (1.75, 0) (2, 0) (2.5, 0) (3, 0) (3.5, 0) (4, 0) (5, 0) (6, 0) (7, 0) (8, 0)
label middle: (1.5, 0.55) 0.25
label middle: (3, 0.55) gap 0.5
label middle: (6, 0.55) gap 1
```

Real formats do the same, with more values. FP16 has ten bits of mantissa: it has 1,024 values between 1 and 2, 1,024 again between 2 and 4, and another 1,024 between 4 and 8. The gap doubles at each power of 2:

| From | To | Gap in FP16 | Gap in BF16 |
| --- | --- | --- | --- |
| 1 | 2 | 0.001 | 0.008 |
| 1,024 | 2,048 | 1 | 8 |
| 32,768 | 65,536 | 32 | 256 |

A number that falls into a gap is rounded to the nearest value. That is what happened to 100,000 in BF16: at that height, the gap is 512. Its two neighbours are 99,840 and 100,352, and the first is the closer one.

For a model, this works out well: most of the weights are close to zero, where the values are the most tightly packed. Writing a weight as a floating-point number is therefore already rounding it to a grid, but an uneven one. What follows takes up the idea with an even grid, and far fewer values.

## INT8 and INT4: rounding to a grid

**INT** stands for *integer*. With 8 bits, you count from −128 to 127, which is 256 values. With 4 bits, from −8 to 7: sixteen values, not one more.

But the weights of a model are small numbers with a decimal point, like 0.42 or −0.17. To write them with integers, we lay down a grid of evenly spaced values, and replace each weight with the number of the nearest mark. The gap between two marks is called the **scale**, written $s$.

### An example by hand

Take eight weights, and four bits. The largest one, ignoring its sign, is 0.70. We want it to land on 7, the largest integer available:

$$
s = \frac{0.70}{7} = 0.10
$$

What remains is to divide each weight $w$ by the scale and round. To read the weight back, we do the reverse and multiply the integer $q$ by the scale:

$$
q = \text{round}\left(\frac{w}{s}\right) \qquad \text{then} \qquad w \approx s \times q
$$

| Weight | ÷ 0.10 | Integer | Back | Error |
| --- | --- | --- | --- | --- |
| 0.42 | 4.2 | **4** | 0.40 | 0.02 |
| −0.17 | −1.7 | **−2** | −0.20 | 0.03 |
| 0.03 | 0.3 | **0** | 0.00 | 0.03 |
| −0.70 | −7.0 | **−7** | −0.70 | 0.00 |
| 0.24 | 2.4 | **2** | 0.20 | 0.04 |
| 0.11 | 1.1 | **1** | 0.10 | 0.01 |
| −0.36 | −3.6 | **−4** | −0.40 | 0.04 |
| 0.58 | 5.8 | **6** | 0.60 | 0.02 |

That is all there is to quantization. We store only the integers and the scale. Reading the weights back is called **dequantizing** them, and what was lost on the way is the **quantization error**. It never exceeds half a step, here 0.05.

```plot title="Each weight joins the nearest step" alt="A staircase rising from left to right, with the original weight on the horizontal axis and the weight read back on the vertical axis, from −0.8 to 0.8. Each step is 0.1 wide and 0.1 high. A dashed line, where the weight read back would equal the original weight, runs through the staircase. The eight weights of the example are dots sitting on the steps, very close to the line."
size: 560 440
x: -0.8 0.8 | original weight
y: -0.8 0.8 | read back
xticks: -0.7=−0.7 -0.35=−0.35 0 0.35=0.35 0.7=0.7
yticks: -0.7=−0.7 -0.4=−0.4 0 0.4=0.4 0.7=0.7
curve dashed: x
steps: floor(10 * x + 0.5) / 10 | -0.749 0.749
dots: (0.42, 0.4) (-0.17, -0.2) (0.03, 0) (-0.7, -0.7) (0.24, 0.2) (0.11, 0.1) (-0.36, -0.4) (0.58, 0.6)
```

### Why weights are cut into blocks

Change a single weight: 7.0 instead of 0.58. The scale becomes $\frac{7.0}{7} = 1$, and almost all the other weights round to 0. A single **extreme value** (outlier) has wiped out its neighbours.

The remedy is not to share one scale between too many weights. The model is cut into small **blocks** (or groups), often of 32 weights, and each gets its own. An extreme value now only damages its block. This choice is called the **granularity**: one scale for a whole array (*per-tensor*), per row or column (*per-channel*), or per block (*per-group*).

The scales take up a little room. A block of 32 weights on 4 bits, with a scale on 16 bits, really costs:

$$
\frac{32 \times 4 + 16}{32} = 4.5 \text{ bits per weight}
$$

That is why people talk about **bits per weight** (or bpw), and why this number is rarely a round one.

### Symmetric or asymmetric

Our grid is centred on zero: it is **symmetric**. If all the values lie between 0 and 1, half of the integers are wasted. An **asymmetric** grid shifts to cover just what is needed. A second number is then stored, the **zero-point**: the integer that stands for the value 0. Some formats store the smallest value of the block instead, which amounts to the same thing.

## The methods: better than plain rounding

For the weights, rounding to the nearest value is usually enough at 8 bits. At 4 bits, you do better by correcting the errors, or by protecting the weights that matter. Two families first:

- **PTQ** (post-training quantization): a model that is already trained gets quantized. It is quick, and it is the case of almost every file you download;
- **QAT** (quantization-aware training): the rounding is simulated during training, and the model learns to live with it. It costs more, and is usually more faithful at very few bits.

You can also quantize the **activations**, the numbers that flow through the model while it answers. They are harder to round than the weights, because they contain extreme values, and they depend on the text it receives. To learn their usual values, the model is given a few sample texts to read: this is **calibration**. “W8A8” thus means weights and activations on 8 bits, “W4A16” weights on 4 bits and activations on 16.

Here are the names you will meet most often. The first four are methods, the last three are ways of writing numbers:

| Name | The idea |
| --- | --- |
| **LLM.int8()** | Everything in 8 bits, except the rare extreme values, left in 16 bits |
| **SmoothQuant** | Shift the difficulty from the activations to the weights, which are easier to round |
| **GPTQ** | After each rounding, correct the remaining weights to make up for the error |
| **AWQ** | Use the activations to find the 1% or so of weights that matter most, and protect them |
| **NF4** | Sixteen values packed close to zero, where most weights are, instead of an even grid |
| **MXFP4** | Tiny 4-bit floating-point numbers, in blocks of 32 that share a scale |
| **BitNet b1.58** | A model trained with only three values: −1, 0 and 1 |

The “1.58” in BitNet is not a version number: choosing between three values takes $\log_2 3 \approx 1.58$ bits.

As for **QLoRA**, it is not a way to distribute a model but to adapt it to your own data (fine-tuning). The model is frozen in NF4, and only small matrices added alongside it are trained, in 16 bits. Its authors adapted a model of 65 billion parameters this way on a single 48 GB card.

## GGUF: the file

**GGUF** is not a quantization method. It is a file format, that of [llama.cpp](https://github.com/ggml-org/llama.cpp), the engine that runs models on an ordinary computer. Other tools read it too, such as Ollama and LM Studio. It takes its name from **GGML**, the computing library behind llama.cpp, and replaces the older GGML, GGMF and GGJT formats.

Its principle: everything is in a single file. Two exceptions: a very large model may be cut into pieces, and the part that reads images is separate (`mmproj`). From start to end, a GGUF file holds:

| Part | What it holds |
| --- | --- |
| Header | The “GGUF” signature, the version, the number of arrays |
| Metadata | The architecture, the vocabulary, the chat template |
| Index | For each array: name, shape, type, position |
| Weights | The numbers, which is almost the whole file |

Two useful consequences. The type is recorded array by array (an array of weights is called a **tensor**), so one file can mix several precisions. And a GGUF is not necessarily quantized: it can hold FP16 or BF16.

The other common format is **safetensors**, from Hugging Face. It contains only the tensors, and leaves the rest to neighbouring files (`config.json`, `tokenizer.json`). It is the usual format of original models and of GPTQ or AWQ versions. Its name comes from what it fixes: the older *pickle* files of Python could run code when opened.

### Reading a name like Q4_K_M

The name reads from left to right.

- **Q4**: quantized, mostly with 4-bit integers. You will find Q2 to Q8.
- **_0** or **_1**: the first generation. Blocks of 32 weights, with a scale (`_0`), or a scale and a minimum (`_1`). `Q4_0` belongs to it, and so does `Q8_0`, still widely used.
- **_K**: the **k-quants**, the next generation. Blocks are gathered into super-blocks of 256 weights, and the scales are themselves quantized, to take up less room.
- **_S**, **_M**, **_L**: small, medium, large. This is how rich the mix is. `Q4_K_S` uses 4 bits almost everywhere; `Q4_K_M` gives 6 bits to some of the most sensitive tensors.
- **IQ**: the **i-quants**, a family designed to go very low, to 4 bits and below. It picks its values from tables prepared in advance. It is usually finer at equal size, but sometimes slower. You will also see XS and XXS there, smaller still.

You will also see **imatrix**, for *importance matrix*. It is the calibration of llama.cpp: the model reads some texts, we note which weights matter most, and round those more carefully. It changes the quality, not the size.

Here are the main types for Llama 3.1 8B, from the llama.cpp documentation, where FP16 is called F16:

| Type | Bits per weight | Size |
| --- | --- | --- |
| F16 | 16.00 | 16.1 GB |
| Q8_0 | 8.50 | 8.5 GB |
| Q6_K | 6.56 | 6.6 GB |
| Q5_K_M | 5.70 | 5.7 GB |
| Q4_K_M | 4.89 | 4.9 GB |
| Q3_K_M | 4.00 | 4.0 GB |
| Q2_K | 3.16 | 3.2 GB |

So the digit in the name is a minimum: with the scales and the mix, `Q4_K_M` costs almost 5 bits per weight, and `Q2_K` more than 3.

## What do you really lose?

The loss is often measured with **perplexity**: how surprised the model is by a real text. The lower, the better. Here is how much it rises compared with FP16, on the first LLaMA 7B model. The lower a point, the closer the model has stayed to the original:

```plot title="The loss is tiny down to Q4, then soars at Q3 and Q2" alt="A curve that falls fast, then flattens. On the horizontal axis, the file size as a percentage of the FP16 file; on the vertical axis, the rise in perplexity as a percentage. The lower a point, the better the model. Q2_K, at 21% of the size: +14.7%. Q3_K_M, at 24%: +4.1%. Q4_K_M, at 29%: +0.9%. Q5_K_M, at 34%: +0.2%. Q6_K, at 40%, and Q8_0, at 52%: less than 0.1%."
size: 640 400
x: 16 58 | size, as % of the FP16 file
y: -3 17 | rise in perplexity (%)
xticks: 20 30 40 50
yticks: 0 5 10 15
line: (20.5, 14.73) (23.5, 4.13) (29.2, 0.91) (34.2, 0.24) (39.6, 0.07) (51.5, 0.01)
dots: (20.5, 14.73) (23.5, 4.13) (29.2, 0.91) (34.2, 0.24) (39.6, 0.07) (51.5, 0.01)
label: (21.5, 15) Q2_K
label: (24.5, 4.8) Q3_K_M
label: (29.2, 2.2) Q4_K_M
label middle: (34.2, -1.6) Q5_K_M
label middle: (40.4, 1.4) Q6_K
label middle: (51.5, 1.4) Q8_0
```

Read this curve from right to left, from the largest file to the smallest. Down to `Q5_K_M`, three times smaller than FP16, almost nothing is lost: perplexity rises by less than 0.3%. At `Q4_K_M`, the rise stays under 1%. After that, it soars: 4% at `Q3_K_M`, almost 15% at `Q2_K`.

These figures date from 2023 and from a single model: the shape is general, the values are not. Perplexity is also an average, which can hide a drop on a specific task, such as code, arithmetic or a less common language. The only test that counts is yours.

## Which one should you choose?

1. **Look at your memory.** Take a file one or two GB smaller than the memory of your graphics card, or, on a Mac, than two thirds of its memory.
2. **Start with Q4_K_M.** It is the usual compromise between size and quality.
3. **If there is room left, move up** to `Q5_K_M` or `Q6_K`. `Q8_0` is almost impossible to tell from the original.
4. **Avoid going below Q4.** For the same file size, a smaller model in 4 bits is usually the best choice.
5. **Always start from the original.** Quantizing a file that is already quantized adds up the errors.

The margin in the first point is mostly for the **KV cache**, where the model keeps what it has already read of the conversation. For Llama 3.1 8B, in 16 bits, it takes about 131 kB per *token* (a word or a piece of a word): 1.1 GB for 8,192 tokens, and 17 GB for the 131,072 it accepts at most, which is more than the model itself. The good news is that it can be quantized too.

As for speed, the llama.cpp documentation measures, on one and the same machine, 29 tokens per second in F16, 51 in `Q8_0` and 72 in `Q4_K_M`.

## The glossary

**The numbers**

- **FP32, FP16**: floating-point numbers on 32 and 16 bits. Single and half precision.
- **BF16**: 16 bits, with the orders of magnitude of FP32 and fewer digits.
- **FP8, MXFP4**: floating point on 8 and 4 bits. MX, for *microscaling*, means that each block has its own scale.
- **INT8, INT4**: integers on 8 and 4 bits, that is 256 and 16 values.
- **NF4**: 4 bits, with values packed closer together near zero.
- **Mixed precision**: several formats in one model or one computation.

**The process**

- **Scale**: the gap between two values of the grid.
- **Zero-point**: the integer that stands for 0 in an asymmetric grid.
- **Block** or **group**: the weights that share a scale.
- **Bits per weight** (bpw): the real cost of a weight, scales included.
- **PTQ, QAT**: quantizing after training, or taking it into account during training.
- **Calibration**: reading a few texts to learn which values matter.
- **Static, dynamic**: the scales of the activations are set in advance, or computed for each request.
- **Dequantize**: going back to a number with a decimal point, approximately.

**The files and the tools**

- **GGUF**: the format of llama.cpp, with everything in one file.
- **GGML**: the computing library behind llama.cpp, and an older format.
- **safetensors**: the format of Hugging Face, with the tensors alone.
- **k-quants, i-quants, imatrix**: the `_K` types, the `IQ` types, and the calibration of llama.cpp.
- **MLX**: Apple's computing library for its own chips, which has its own quantized models.
- **bitsandbytes**: the library that brings LLM.int8() and NF4 to PyTorch.

## In short

- To quantize is to round the weights to a grid: one integer per weight, one scale per block.
- FP16, BF16 and INT4 say how a number is written. GPTQ and AWQ say how it was chosen. GGUF and safetensors say where it is stored.
- In `Q4_K_M`, 4 is the number of bits, K the generation, M the mix.
- Down to Q5, you lose almost nothing. Q4 is the right compromise. Below that, you pay dearly.

## Sources

- The llama.cpp documentation on [quantization](https://github.com/ggml-org/llama.cpp/blob/master/tools/quantize/README.md), the source of the bits per weight and the speeds, and [the k-quants proposal](https://github.com/ggml-org/llama.cpp/pull/1684) (2023), the source of the perplexities, except that of `Q8_0`, taken from [this discussion](https://github.com/ggml-org/llama.cpp/discussions/2094).
- [The GGUF specification](https://github.com/ggml-org/ggml/blob/master/docs/gguf.md), and the Hugging Face pages on [GGUF](https://huggingface.co/docs/hub/gguf) and [safetensors](https://huggingface.co/docs/safetensors/index).
- Benoit Jacob et al., [Quantization and Training of Neural Networks for Efficient Integer-Arithmetic-Only Inference](https://arxiv.org/abs/1712.05877) (2017), for the scale and the zero-point.
- Tim Dettmers et al., [LLM.int8()](https://arxiv.org/abs/2208.07339) (2022) and [QLoRA](https://arxiv.org/abs/2305.14314) (2023).
- Tim Dettmers and Luke Zettlemoyer, [The case for 4-bit precision](https://arxiv.org/abs/2212.09720) (2022), which compares models of the same size in bits.
- Guangxuan Xiao et al., [SmoothQuant](https://arxiv.org/abs/2211.10438) (2022).
- Elias Frantar et al., [GPTQ](https://arxiv.org/abs/2210.17323) (2022).
- Ji Lin et al., [AWQ](https://arxiv.org/abs/2306.00978) (2023).
- Shuming Ma et al., [The Era of 1-bit LLMs](https://arxiv.org/abs/2402.17764) (2024), for BitNet b1.58.
- Paulius Micikevicius et al., [FP8 Formats for Deep Learning](https://arxiv.org/abs/2209.05433) (2022), and Bita Darvish Rouhani et al., [Microscaling Data Formats for Deep Learning](https://arxiv.org/abs/2310.10537) (2023).
