A large language model has hundreds of billions of parameters. The one in this article has nine. It can only do one thing, answer a question of logic that has four cases, but it learned to do it the way the large ones do: by making mistakes, measuring its error, and reducing it a little at every step.

At this size, nothing is hidden. We can write down every formula, follow a computation by hand and read what the network has learned. We start with the perceptron, the artificial neuron of 1958, and with the small function that defeated it, XOR. We then build the network that succeeds, with its backpropagation, first without any library, then with MLX and PyTorch. The mathematics assumes you know what a derivative is; the rest is explained along the way. All the code is [on GitHub](https://github.com/hafeedtech/hafeed.tech/tree/main/packages/xor), and the two trained models are on Hugging Face: [xor-mlx](https://huggingface.co/hafeedtech/xor-mlx) and [xor-pytorch](https://huggingface.co/hafeedtech/xor-pytorch). An [interactive demo](https://huggingface.co/spaces/hafeedtech/xor) lets you run the network in the browser, and train it again.

## The XOR function

XOR, short for *exclusive or*, means one or the other, but not both. It is the "or" of "soup or salad". It is also the two-way switch of a corridor, where two switches control the same lamp: flipping either of them, whichever it is, changes the state of the lamp.

The function takes two bits and returns one. Since it has only four possible inputs, we can write it out in full: this is its **truth table**, shown here next to those of AND and OR.

| $x_1$ | $x_2$ | AND | OR | XOR |
| --- | --- | --- | --- | --- |
| 0 | 0 | 0 | 0 | **0** |
| 0 | 1 | 0 | 1 | **1** |
| 1 | 0 | 0 | 1 | **1** |
| 1 | 1 | 1 | 1 | **0** |

In mathematics it is written with a circled plus, $\oplus$. In logic, it is defined with "and" ($\land$), "or" ($\lor$) and "not" ($\lnot$):

$$
x_1 \oplus x_2 = (x_1 \land \lnot x_2) \lor (\lnot x_1 \land x_2)
$$

It can also be computed with numbers. For all $x_1$ and $x_2$ in $\{0, 1\}$:

$$
x_1 \oplus x_2 = x_1 + x_2 - 2\,x_1 x_2
$$

The last term is the heart of the problem. AND and OR are obtained by comparing a sum with a threshold. For XOR, that is not enough: here it takes a product, which depends on the two inputs together.

One last equality will be useful at the end. XOR is OR, except when both inputs are 1:

$$
x_1 \oplus x_2 = (x_1 \lor x_2) \land \lnot (x_1 \land x_2)
$$

## The perceptron, a neuron with a threshold

In 1958, the psychologist Frank Rosenblatt published a model inspired by the biological neuron: the **perceptron**. In its simplest form, it takes a weighted sum of its inputs and compares it with a threshold:

$$
r = \begin{cases} 1 \quad \text{if } w_1 x_1 + w_2 x_2 + b > 0 \\ 0 \quad \text{otherwise} \end{cases}
$$

The numbers $w_1$ and $w_2$ are the **weights**: they say how much each input counts, and in which direction. The number $b$ is the **bias**: it sets how easily the neuron fires. Weights and bias are the **parameters** of the model, the part that learning will change.

What was new with Rosenblatt is that no human chooses these numbers. We show the neuron an example whose answer $y$ is known, compare it with its own answer $r$, and correct:

$$
\begin{aligned}
w_i &\leftarrow w_i + (y - r)\,x_i \\
b &\leftarrow b + (y - r)
\end{aligned}
$$

If the answer is right, nothing moves. If it should have said 1 and said 0, the weights of the active inputs go up; in the opposite case, they go down. In Python:

```python title="packages/xor/src/xor/perceptron.py"
def predict(neuron, x):
    total = sum(w * v for w, v in zip(neuron.weights, x, strict=True))
    return 1 if total + neuron.bias > 0 else 0


def train(targets, epochs=100):
    neuron = Perceptron()
    for _ in range(epochs):
        mistakes = 0
        for x, y in zip(INPUTS, targets, strict=True):
            error = y - predict(neuron, x)  # -1, 0 or 1
            neuron.weights = [
                w + error * v for w, v in zip(neuron.weights, x, strict=True)
            ]
            neuron.bias += error
            mistakes += abs(error)
        neuron.errors.append(mistakes)
        if mistakes == 0:
            break
    return neuron
```

One pass over all the examples is called an **epoch**. We repeat until an epoch has no mistake, or up to a hundred times. Here is what it gives on our three functions:

```text title="uv run python -m xor.perceptron"
AND  epochs   6  answers [0, 0, 0, 1]
OR   epochs   4  answers [0, 1, 1, 1]
XOR  epochs 100  answers [1, 1, 0, 0]
```

AND is learned in six epochs, OR in four. With XOR, the perceptron goes round in circles. From the third epoch on, it gets each of the four examples wrong at the moment it is shown, and the four corrections cancel out: the weights and the bias end the epoch with the values they had when it began. With a thousand epochs, nothing changes.

### Why it never will

The expression $w_1 x_1 + w_2 x_2 + b = 0$ is the equation of a line. So a perceptron cuts the plane in two: it answers 1 on one side, 0 on the other. Let us place the four inputs in the plane.

```plot title="The four cases of XOR, and a line that fails" alt="A square whose corners are the four inputs. The solid dots, (0, 1) and (1, 0), are where XOR is 1; the hollow dots, (0, 0) and (1, 1), are where XOR is 0. Dots with the same value are at the two ends of a diagonal. A dashed line, with equation x1 + x2 = 0.5, does isolate (0, 0), but leaves the two solid dots on the same side as the hollow dot (1, 1)."
size: 480 400
x: -0.5 1.7 | x₁
y: -0.5 1.5 | x₂
xticks: 0 1
yticks: 0 1
curve dashed: 0.5 - x | -0.5 1
dots: (0, 1) (1, 0)
dots open: (0, 0) (1, 1)
label: (0.07, 1.13) XOR = 1
label: (1.07, 0.13) XOR = 1
label: (1.07, 1.13) XOR = 0
label end: (-0.07, -0.13) XOR = 0
```

No line separates the solid dots from the hollow ones. We say that XOR is not **linearly separable**. The proof takes four lines. If a perceptron for XOR existed, its parameters would satisfy:

$$
\begin{cases}
b \leq 0 \\
w_2 + b > 0 \\
w_1 + b > 0 \\
w_1 + w_2 + b \leq 0
\end{cases}
$$

Add the two middle lines: $w_1 + w_2 + 2b > 0$. Add the first and the last: $w_1 + w_2 + 2b \leq 0$. The two contradict each other, so no such perceptron exists.

In 1969, in their book *Perceptrons*, Marvin Minsky and Seymour Papert studied limits of this kind, far beyond XOR. They knew that neurons arranged in several layers escape them; what was missing was a practical way to train them. The ingredient would be backpropagation. Seppo Linnainmaa described its principle in 1970, without mentioning neurons, and a paper by David Rumelhart, Geoffrey Hinton and Ronald Williams made it popular in 1986.

## The vocabulary, before going further

A **model** is a function that has parameters. It takes an input $x$ and returns a prediction, and its parameters decide what it predicts. It has two lives:

- **training**: the parameters are adjusted from examples. This is the long and expensive phase;
- **inference**: the parameters are frozen, and the model is used on an input. When an assistant answers a question, it is doing inference.

The **dataset** is the set of examples. What it contains decides the kind of learning:

- **supervised**: each example comes with its correct answer, the label. Emails marked "spam" or "normal", photos with the name of what they show. This is our case, since the truth table gives the answers;
- **unsupervised**: no answer is given, and the model looks for structure in the data. Grouping customers who are alike, spotting an unusual transaction;
- **self-supervised**: the answer is hidden in the data itself. This is how a language model learns to predict the next word of a text whose continuation is known;
- **reinforcement**: no examples, but attempts. An agent acts, receives a reward or a penalty, and learns to get more rewards. This is how a program learns to play chess against itself.

Finally, the **hyperparameters** are the settings that learning does not change: the number of neurons, the length of the training, the size of the steps. We are the ones who choose them.

### Our dataset

It fits in a few lines. It holds four examples, each with two inputs and one label:

```python title="packages/xor/src/xor/dataset.py"
INPUTS = [(0, 0), (0, 1), (1, 0), (1, 1)]

AND = [0, 0, 0, 1]
OR = [0, 1, 1, 1]
XOR = [0, 1, 1, 0]
```

Normally, some of the examples are set aside to check that the model can answer cases it has never seen: this is **generalization**. A model that recites its examples and knows nothing about the others is **overfitting**. XOR is a special case: the four examples are all there is, so there is nothing to set aside, and knowing everything by heart is exactly what we ask.

## A network of nine parameters

Since one line is not enough, let us take two. Between the inputs and the output we place a **hidden layer** of two neurons; a last neuron combines their answers.

```network title="The network: two inputs, two hidden neurons, one output" alt="A directed graph, from left to right. The inputs x1 and x2 each send an arrow to each of the two hidden neurons, h1 and h2: four arrows, with the weights w11, w12, w21 and w22. The hidden neurons each send an arrow to the output p, with the weights v1 and v2. Under each neuron is its bias: b1, b2 and c."
layer: Inputs | x_1, x_2
layer: Hidden layer | h_1, h_2
layer: Output | p
edge: x_1 -> h_1 | w_{11}
edge: x_2 -> h_1 | w_{12}
edge: x_1 -> h_2 | w_{21}
edge: x_2 -> h_2 | w_{22}
edge: h_1 -> p | v_1
edge: h_2 -> p | v_2
bias: h_1 | b_1
bias: h_2 | b_2
bias: p | c
```

The inputs, dashed, compute nothing. Each arrow carries a weight, which multiplies what goes through, and each neuron adds its bias, written under it. In $w_{12}$, the first digit is that of the neuron, the second that of the input.

Each hidden neuron takes its weighted sum, then passes it through a function, the **activation function**. Here it is the hyperbolic tangent, written $\tanh$, which brings any number between -1 and 1:

$$
\begin{cases}
h_1 = \tanh(w_{11} x_1 + w_{12} x_2 + b_1) \\
h_2 = \tanh(w_{21} x_1 + w_{22} x_2 + b_2)
\end{cases}
$$

The output does the same with $h_1$ and $h_2$, and another activation, the sigmoid $\sigma$:

$$
\begin{cases}
z = v_1 h_1 + v_2 h_2 + c \\
p = \sigma(z)
\end{cases}
$$

The sigmoid turns any number into a number between 0 and 1:

$$
\sigma(z) = \frac{1}{1 + e^{-z}}
$$

Let us count: four weights and two biases in the hidden layer, two weights and one bias for the output. Nine parameters. The number $z$, before the sigmoid, is called a **logit**; $p$ reads as the probability that the answer is 1.

```plot title="The two activation functions" alt="Two S-shaped curves, for z from -5 to 5. The hyperbolic tangent, a solid line, rises from -1 to 1 and goes through 0 at z = 0. The sigmoid, dashed, rises more gently from 0 to 1 and goes through 1/2 at z = 0."
x: -5 5 | z
y: -1.25 1.25 | activation
xticks: -4 -2 0 2 4
yticks: -1 -0.5=−1/2 0 0.5=1/2 1
curve: (exp(x) - exp(-x)) / (exp(x) + exp(-x))
curve dashed: 1 / (1 + exp(-x))
label: (-1.2, -0.95) tanh(z)
label end: (-1.4, 0.42) σ(z)
```

Why these curves? First, because something has to be curved. Without an activation, the output would be a weighted sum of weighted sums, which is still a single weighted sum, and so a single line: stacking layers would achieve nothing. Second, because they are smooth. The threshold of the perceptron jumps from 0 to 1 at once, and its derivative is zero everywhere else. A smooth curve, on the other hand, says in which direction to correct and by how much.

### Inference by hand

Computing $p$ from $x$ is called the **forward pass**, and it is all that inference does. In Python, without any library:

```python title="packages/xor/src/xor/backprop.py"
def sigmoid(z):
    return 1 / (1 + math.exp(-z))


def forward(weights, x):
    """From the inputs to the hidden values, then to the probability."""
    h = [
        math.tanh(w[0] * x[0] + w[1] * x[1] + b)
        for w, b in zip(
            weights["hidden.weight"], weights["hidden.bias"], strict=True
        )
    ]
    v, c = weights["output.weight"][0], weights["output.bias"][0]
    return h, sigmoid(sum(vj * hj for vj, hj in zip(v, h, strict=True)) + c)
```

Let us follow one example before any training. The initial weights are small numbers drawn at random (values rounded to four decimals). For the input $(1, 0)$, the weights of $x_2$ are multiplied by zero and disappear:

$$
\begin{aligned}
h_1 &= \tanh(0.4871 + 0.0159) \approx 0.4645 \\
h_2 &= \tanh(-0.1123 - 0.1344) \approx -0.2419 \\
z &= 0.4014 \, h_1 - 0.2782 \, h_2 - 0.0331 \\
&\approx 0.2206 \\
p &= \sigma(z) \approx 0.5549
\end{aligned}
$$

The right answer is 1, and the network says roughly "one chance in two". That is to be expected: it does not know anything yet.

## Measuring the error

To improve, it needs a grade. The **loss** sums up in one number how wrong the model is: zero if it is perfect, larger if it is bad. For a yes or no answer, we use the **binary cross-entropy**:

$$
\ell(p, y) = -\left( y \ln p + (1 - y) \ln(1 - p) \right)
$$

Since $y$ is 0 or 1, only one of the two terms counts. If the answer is 1, the loss is $-\ln p$: almost nothing if $p$ is close to 1, and more and more as $p$ gets close to 0. Being wrong with confidence is expensive. In our example, $-\ln 0.5549 \approx 0.5890$.

The loss of the network is the average over the $N = 4$ examples. It depends on the nine parameters, which we gather in a vector $\theta$. With $p^{(k)}$ the prediction for example number $k$, and $y^{(k)}$ its right answer:

$$
L(\theta) = \frac{1}{N} \sum_{k=1}^{N} \ell\left(p^{(k)}, y^{(k)}\right)
$$

A model that answers $\frac{1}{2}$ to everything has a loss of $\ln 2 \approx 0.693$. Ours starts at $0.695$: it is no better than tossing a coin. To **train** is to look for the parameters that make $L(\theta)$ as small as possible.

## Going down the slope

Imagine a single parameter $w$. The derivative of the loss says what happens if we increase it a little: positive, the loss goes up; negative, it goes down. So we only have to move against the derivative, and start again:

$$
w \leftarrow w - \eta\,\frac{\mathrm{d}L}{\mathrm{d}w}
$$

The number $\eta$ is the **learning rate**, which sets the size of the steps.

```plot title="Gradient descent on a very simple function" alt="The parabola L(w) = w², shaped like a valley, with its bottom at w = 0. Five dots go down its left side, with a learning rate of 0.2: w = -2, then -1.2, then -0.72, then -0.43, then -0.26. The steps get shorter as the slope gets gentler."
x: -2.5 2.5 | w
y: -0.5 5 | L(w)
xticks: -2 -1 0 1 2
yticks: 0 1 2 3 4 5
curve: x^2
dots: (-2, 4) (-1.2, 1.44) (-0.72, 0.5184) (-0.432, 0.1866) (-0.2592, 0.0672)
label: (-1.85, 4.1) start
label: (-1.05, 1.6) step 1
label: (-0.6, 0.85) step 2
```

With nine parameters, we compute nine derivatives, one per parameter, keeping the other eight fixed: these are the **partial derivatives**. Put together, they form the **gradient**:

$$
\nabla L(\theta) = \left( \frac{\partial L}{\partial w_{11}}, \frac{\partial L}{\partial w_{12}}, \dots, \frac{\partial L}{\partial v_2}, \frac{\partial L}{\partial c} \right)
$$

The gradient points in the direction in which the loss increases fastest. We take a step the opposite way, on all nine parameters at once:

$$
\theta \leftarrow \theta - \eta\,\nabla L(\theta)
$$

This is **gradient descent**. We still have to compute these nine derivatives.

## Backpropagation

The loss depends on $p$, which depends on $z$, which depends on $h_1$ and $h_2$, which depend on the weights. To differentiate such a chain, we multiply the derivatives of its links: this is the chain rule. **Backpropagation** applies this rule starting from the end, so that each step reuses what has just been computed.

Let us take a single example. **First link**, from the loss to the logit. We need two derivatives:

$$
\begin{aligned}
\frac{\partial \ell}{\partial p} &= \frac{p - y}{p\,(1 - p)} \\
\frac{\partial p}{\partial z} &= p\,(1 - p)
\end{aligned}
$$

Their product simplifies, and this is the reason why the sigmoid and the cross-entropy are married:

$$
\delta = \frac{\partial \ell}{\partial z} = p - y
$$

The error of the network, quite simply: what it said, minus what it should have said.

**Second link**, the parameters of the output. Since $z = v_1 h_1 + v_2 h_2 + c$, we have for $j$ equal to 1 or 2:

$$
\begin{aligned}
\frac{\partial \ell}{\partial v_j} &= \delta\,h_j \\
\frac{\partial \ell}{\partial c} &= \delta
\end{aligned}
$$

**Third link**, the hidden layer. The error crosses it backwards, multiplied by the weight $v_j$ of the arrow that $h_j$ had followed on the way forward, then by the derivative of the activation. That of the hyperbolic tangent is $1 - \tanh^2$, so here $1 - h_j^2$. Let $\delta_j$ be the derivative of $\ell$ with respect to the weighted sum of hidden neuron $j$, the one that goes into its hyperbolic tangent:

$$
\delta_j = \delta\,v_j \left(1 - h_j^2\right)
$$

That sum depends on its weights as $z$ depended on its own. With $w_{ji}$ the weight of neuron $j$ for the input $x_i$, we conclude as in the previous step ($\forall$ reads "for all"):

$$
\forall i, j \in \{1, 2\}, \quad
\begin{aligned}
\frac{\partial \ell}{\partial w_{ji}} &= \delta_j\,x_i \\
\frac{\partial \ell}{\partial b_j} &= \delta_j
\end{aligned}
$$

Nine derivatives, and hardly any computation: everything follows from $\delta$, $\delta_1$ and $\delta_2$. That is the point of starting from the end. The gradient of $L$ is the average of these gradients over the four examples.

Back to our example, where $p \approx 0.5549$ and $y = 1$:

$$
\begin{aligned}
\delta &= 0.5549 - 1 = -0.4451 \\
\frac{\partial \ell}{\partial v_1} &= \delta\,h_1 \approx -0.2067 \\
\frac{\partial \ell}{\partial w_{11}} &= \delta\,v_1 \left(1 - h_1^2\right) x_1 \approx -0.1401
\end{aligned}
$$

Both derivatives are negative: increasing $v_1$ or $w_{11}$ would reduce the error on this example. With $\eta = 0.5$, a step on this example alone would take $v_1$ from $0.4014$ to $0.5047$. The full computation is nothing more than these formulas, translated:

```python title="packages/xor/src/xor/backprop.py"
def gradients(weights, inputs, targets):
    """The slope of the loss along each parameter, by the chain rule."""
    size, n = len(weights["hidden.bias"]), len(inputs)
    v = weights["output.weight"][0]
    dw = [[0.0, 0.0] for _ in range(size)]
    db, dv, dc = [0.0] * size, [0.0] * size, 0.0
    for x, y in zip(inputs, targets, strict=True):
        h, p = forward(weights, x)
        delta = (p - y) / n
        dc += delta
        for j in range(size):
            dv[j] += delta * h[j]
            delta_j = delta * v[j] * (1 - h[j] ** 2)
            db[j] += delta_j
            for i in range(2):
                dw[j][i] += delta_j * x[i]
    return {
        "hidden.weight": dw,
        "hidden.bias": db,
        "output.weight": [dv],
        "output.bias": [dc],
    }
```

### Checking a gradient

A wrong sign in a derivative crashes nothing: the network learns badly, and says nothing. Fortunately there is a simple check. Nudge a parameter by a hair $\varepsilon$ in each direction, and see how much the loss changes:

$$
\frac{\partial L}{\partial \theta_i} \approx \frac{L(\theta_i + \varepsilon) - L(\theta_i - \varepsilon)}{2\,\varepsilon}
$$

The tests of the package do it for every parameter, from ten different initial networks. The formulas above and this measurement agree to within $10^{-8}$.

## Training

Everything is ready. An **epoch** is one pass over the whole dataset, and each epoch goes through four moves: predict, measure the loss, compute the gradient, take a step.

```python title="packages/xor/src/xor/backprop.py"
def descend(value, slope, rate):
    """One step down the slope, through nested lists of numbers."""
    if isinstance(value, list):
        return [descend(v, s, rate) for v, s in zip(value, slope, strict=True)]
    return value - rate * slope


def train(weights, targets=XOR, epochs=1000, rate=0.5):
    weights = copy.deepcopy(weights)
    losses = []
    for _ in range(epochs):
        losses.append(loss(weights, INPUTS, targets))
        slopes = gradients(weights, INPUTS, targets)
        weights = {
            name: descend(weights[name], slopes[name], rate) for name in weights
        }
    return weights, losses
```

Here we show all four examples at once, so an epoch takes a single step. With millions of examples, such a step would cost too much: the dataset is cut into packets, the **mini-batches**, and we take one step per packet. The gradient of each packet is a slightly noisy estimate of the true one, hence the name **stochastic gradient descent** (SGD).

A thousand epochs with a rate of $0.5$ take about a hundredth of a second, and the loss goes from $0.695$ to $0.008$. It does not go down steadily:

```plot title="The loss during training, from two different starts" alt="Two loss curves over 1000 epochs. The first, a solid line, starts at 0.695 and stays above 0.66 for fifty epochs, falls between epochs 100 and 300, then slowly gets close to zero: it ends at 0.008. The second, dashed, starts at 0.74, goes down too, but hardly moves after epoch 300 and ends at 0.35."
x: 0 1000 | epoch
y: 0 0.8 | loss
xticks: 0 200 400 600 800 1000
yticks: 0 0.2 0.4 0.6 0.8
line: (1, 0.695) (25, 0.683) (50, 0.661) (75, 0.616) (100, 0.561) (125, 0.511) (150, 0.449) (175, 0.337) (200, 0.215) (225, 0.140) (250, 0.099) (275, 0.075) (300, 0.059) (350, 0.042) (400, 0.032) (500, 0.022) (600, 0.016) (700, 0.013) (800, 0.011) (900, 0.009) (1000, 0.008)
line dashed: (1, 0.740) (25, 0.688) (50, 0.668) (75, 0.616) (100, 0.527) (125, 0.456) (150, 0.417) (175, 0.396) (200, 0.384) (225, 0.376) (250, 0.371) (275, 0.367) (300, 0.365) (350, 0.361) (400, 0.358) (500, 0.355) (600, 0.353) (700, 0.352) (800, 0.351) (900, 0.350) (1000, 0.350)
label middle: (650, 0.41) seed 3: stuck
label middle: (650, 0.075) seed 0: learned
```

### When learning gets stuck

The second curve is the story of a failure. Same network, same code, same settings: only the initial weights differ, drawn with another **seed**. That network answers $(0, 0)$ and $(0, 1)$ correctly, and says "one chance in two" to the other two. It is stuck: sixty times more epochs change nothing, the loss approaches $\frac{\ln 2}{2} \approx 0.347$ and never goes lower. To watch it get stuck, choose seed 3 in the [demo](https://huggingface.co/spaces/hafeedtech/xor).

Is that rare? No. Out of a thousand different starts, with the same settings:

```text title="uv run python -m xor.seeds"
2 hidden neurons: 680 / 1000
3 hidden neurons: 959 / 1000
4 hidden neurons: 999 / 1000
```

With two hidden neurons, the bare minimum, almost one start in three fails. With four, one in a thousand. A network wider than necessary has more ways out of a dead end, and that is one of the reasons why the networks trained in practice are so generous with parameters. We keep two neurons, so that we can read the result, and a seed that succeeds.

The start does have to be random. If the two hidden neurons began with the same weights and the same bias, and counted equally in the output ($v_1 = v_2$), they would always receive the same gradient, and would stay identical forever: one neuron for the price of two.

## What the network has learned

A network of nine parameters can be read. Here is what the two hidden neurons compute at the end:

$$
\begin{cases}
h_1 = \tanh(3.67\,x_1 + 3.68\,x_2 - 1.74) \\
h_2 = \tanh(-2.74\,x_1 - 2.74\,x_2 + 4.01)
\end{cases}
$$

The first is positive as soon as one of the two inputs is 1: it is OR. The second is positive except when both are 1: it is "not AND", which electronics engineers call NAND. And on our four inputs, the output, $p = \sigma(5.58\,h_1 + 5.67\,h_2 - 5.02)$, only exceeds $\frac{1}{2}$ when both are positive: it is AND. In other words, the network has found the formula from the beginning:

$$
x_1 \oplus x_2 = (x_1 \lor x_2) \land \lnot (x_1 \land x_2)
$$

Nobody gave it that formula. Each hidden neuron drew its line, and the output keeps the band between the two.

```plot title="The two lines found by the network" alt="The four inputs of XOR in the plane, with two parallel lines going down. The first, a solid line, that of the neuron h1, passes between (0, 0) and the two solid dots. The second, dashed, that of the neuron h2, passes between the solid dots and (1, 1). The two points where XOR is 1, (0, 1) and (1, 0), are alone in the band between the two lines."
size: 480 400
x: -0.5 1.7 | x₁
y: -0.5 1.5 | x₂
xticks: 0 1
yticks: 0 1
curve: (1.7423 - 3.6696 * x) / 3.6753
curve dashed: (4.0129 - 2.7361 * x) / 2.7371
dots: (0, 1) (1, 0)
dots open: (0, 0) (1, 1)
label end: (-0.12, 0.42) h₁: OR
label: (0.42, 1.25) h₂: NAND
```

It is not the only solution, but training only ever finds two. Out of the 680 starts that succeed, 281 find this one: one neuron sets $(0, 0)$ apart, the other $(1, 1)$. The other 399 find the very first formula of this article: one neuron sets $(1, 0)$ apart, the other $(0, 1)$, and the output joins the two.

## The same model in MLX and in PyTorch

Writing the derivatives by hand is instructive with nine parameters, and unthinkable with a billion. Libraries take care of it: we write the forward pass, and they work out the gradient from it. This is **automatic differentiation**. [PyTorch](https://pytorch.org/) is the most widely used, in research as in production. [MLX](https://github.com/ml-explore/mlx) is Apple's, designed for the chips of its Macs.

### The model

`nn.Linear(2, 2)` is a layer of two neurons with two inputs: its weights and its biases, without the activation. In MLX:

```python title="packages/xor/src/xor/model_mlx.py"
class XorNet(nn.Module):
    def __init__(self):
        super().__init__()
        self.hidden = nn.Linear(2, 2)
        self.output = nn.Linear(2, 1)

    def __call__(self, x):
        h = mx.tanh(self.hidden(x))
        return self.output(h)
```

And in PyTorch:

```python title="packages/xor/src/xor/model_torch.py"
class XorNet(nn.Module):
    def __init__(self):
        super().__init__()
        self.hidden = nn.Linear(2, 2)
        self.output = nn.Linear(2, 1)

    def forward(self, x):
        h = torch.tanh(self.hidden(x))
        return self.output(h)
```

You have to look for the differences: `__call__` on one side, `forward` on the other, and the prefix of `tanh`. Both models return the logit $z$, without the sigmoid, because the loss function applies it itself, in a more precise form.

### The training loop

This is where the two philosophies part ways. In MLX:

```python title="packages/xor/src/xor/train_mlx.py"
def loss_fn(model, x, y):
    return nn.losses.binary_cross_entropy(model(x), y)


def train(model, epochs=1000, rate=0.5):
    x = mx.array(INPUTS, dtype=mx.float32)
    y = mx.array(XOR, dtype=mx.float32).reshape(-1, 1)
    optimizer = optim.SGD(learning_rate=rate)
    loss_and_grad = nn.value_and_grad(model, loss_fn)

    losses = []
    for _ in range(epochs):
        loss, grads = loss_and_grad(model, x, y)
        optimizer.update(model, grads)
        mx.eval(model.parameters(), loss)
        losses.append(loss.item())
    return losses
```

And in PyTorch:

```python title="packages/xor/src/xor/train_torch.py"
def train(model, epochs=1000, rate=0.5):
    x = torch.tensor(INPUTS, dtype=torch.float32)
    y = torch.tensor(XOR, dtype=torch.float32).reshape(-1, 1)
    optimizer = torch.optim.SGD(model.parameters(), lr=rate)
    loss_fn = nn.BCEWithLogitsLoss()

    losses = []
    for _ in range(epochs):
        optimizer.zero_grad()
        loss = loss_fn(model(x), y)
        loss.backward()
        optimizer.step()
        losses.append(loss.item())
    return losses
```

The four moves are there, with two real differences.

- **Where the gradient goes.** MLX transforms a function: from `loss_fn`, `nn.value_and_grad` makes a new function that returns the loss and the gradient. PyTorch records the computations as they happen, and `loss.backward()` walks back through them to store each derivative in the `.grad` attribute of its parameter. Since they add up there, they have to be reset at every turn, with `zero_grad()`. Forgetting it is a classic mistake.
- **When the computation happens.** PyTorch computes each line when it reads it. MLX is lazy: it notes what there is to do and only computes when asked for a result. That is the role of `mx.eval`, at the end of the loop.

The **optimizer** is the object that takes the step. SGD applies the formula of this article; Adam, more common for large networks, adapts the size of the step to each parameter.

### And inference

Once the model is trained, there is no loss and no gradient any more. We apply the sigmoid to the logit, and that is all. In PyTorch, `torch.no_grad()` says not to record anything, since we will not walk back through the computation:

```python title="packages/xor/src/xor/model_torch.py"
def predict(model, inputs):
    with torch.no_grad():
        logits = model(torch.tensor(inputs, dtype=torch.float32))
    return torch.sigmoid(logits).squeeze(-1).tolist()
```

Both models give the same answers, to three decimals: $0.010$ for $(0, 0)$, $0.994$ for $(0, 1)$ and $(1, 0)$, and $0.011$ for $(1, 1)$. Rounded, this is XOR.

## The comparison

To compare, we have to start from the same point. The three versions, the one written by hand, MLX and PyTorch, are given the same initial weights here. If the formulas of this article are right, they must follow the same path:

```text title="uv run python -m xor.compare"
epoch      by hand          MLX      PyTorch
    1   0.69486005   0.69486004   0.69486004
  100   0.56091493   0.56091493   0.56091499
  200   0.21542543   0.21542540   0.21542546
  300   0.05945930   0.05945929   0.05945934
  500   0.02153410   0.02153404   0.02153408
 1000   0.00800462   0.00800459   0.00800471
```

After a thousand epochs, the losses agree to within $10^{-7}$. This is the gap we expect: Python computes with 64-bit numbers, the two libraries with 32-bit numbers, which have about seven significant digits.

As for speed, the ranking is surprising. On a Mac with an M5 chip, for a thousand epochs:

| Version | Time (ms) |
| --- | --- |
| Python, no library | about 10 |
| PyTorch, processor | about 60 |
| MLX, processor | about 100 |
| MLX, graphics processor | about 230 |

This does not mean that Python is fast. At this scale, we are not measuring the computation, we are measuring what surrounds it: preparing the arrays, noting the operations, sending the work to the chip. These costs are almost the same for nine parameters as for millions, and it is on large networks that libraries, and graphics processors, pay them back a hundredfold.

### A surprise about precision

The first version of this comparison did not add up. MLX was off from the other two by $7 \times 10^{-4}$, thousands of times more than expected. The cause: by default, MLX computes on the graphics processor, and on the M5 chip its matrix products go through the neural accelerators, which [trade precision for speed](https://github.com/ml-explore/mlx/issues/3534). With the environment variable `MLX_ENABLE_TF32=0`, or on the processor, the gap goes back to $10^{-7}$.

For a large network, this gap is lost in the noise of training, and the speed is well worth it. To compare two implementations, we had to know about it. So the package makes MLX compute on the processor.

### Two models, one format

The weights are saved in the safetensors format, a simple catalogue of named arrays. Since both libraries give linear layers the same names and the same dimensions, the model trained by MLX loads in PyTorch, and the other way round. Both are published, with the code to use them:

- [hafeedtech/xor-mlx](https://huggingface.co/hafeedtech/xor-mlx), trained with MLX;
- [hafeedtech/xor-pytorch](https://huggingface.co/hafeedtech/xor-pytorch), trained with PyTorch.

Each file weighs less than 400 bytes, 36 of them for the nine numbers. The rest describes the arrays: their names, their dimensions.

## What about large models?

Replace nine with hundreds of billions, and the four lines of the dataset with a large part of the texts of the web. The architecture changes, with layers of another kind. But everything we have seen is still there: weighted sums, activations, a loss (a cross-entropy, there too), a gradient computed by backpropagation, and a step down the slope, repeated a very large number of times.

What gets lost is the reading. We were able to say "this neuron does OR". At a large scale, understanding what each neuron does is a field of research in its own right.

## In short

- XOR is 1 when its two inputs differ. No line separates its cases, so a perceptron alone cannot learn it.
- Two hidden neurons and a non-linear activation are enough: nine parameters.
- The loss measures the error, the gradient says how each parameter affects it, and gradient descent takes a small step the opposite way, epoch after epoch.
- Backpropagation computes all the derivatives starting from the end. It begins with $p - y$, the error of the network.
- Training depends on the starting point: with two hidden neurons, almost one attempt in three fails.
- MLX and PyTorch compute the gradient for us, and find the same thing as our formulas.

## Sources

- Frank Rosenblatt, [The Perceptron: A Probabilistic Model for Information Storage and Organization in the Brain](https://doi.org/10.1037/h0042519) (Psychological Review, 1958).
- Marvin Minsky and Seymour Papert, *Perceptrons: An Introduction to Computational Geometry* (MIT Press, 1969).
- David Rumelhart, Geoffrey Hinton and Ronald Williams, [Learning representations by back-propagating errors](https://doi.org/10.1038/323533a0) (Nature, 1986).
- Jürgen Schmidhuber, [Deep Learning in Neural Networks: An Overview](https://arxiv.org/abs/1404.7828) (2014), for the history of backpropagation and the work of Seppo Linnainmaa.
- The documentation of [MLX](https://ml-explore.github.io/mlx/) and that of [PyTorch](https://docs.pytorch.org/docs/stable/). The code of this article was run with MLX 0.33.0, PyTorch 2.16.0 and Python 3.13.
