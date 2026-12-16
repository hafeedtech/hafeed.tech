On 20 November 2026, a proof of the Riemann hypothesis was announced: seventeen million lines written with an AI, and checked by a program. The question was a hundred and sixty-seven years old, and a million dollars still awaits whoever settles it. To understand what it says, though, we have to start much lower down: at the factorial, the one from school.

The road is three extensions long. The factorial, defined on the natural numbers $\mathbb{N}$, extends to the real numbers $\mathbb{R}$ and then to the complex numbers $\mathbb{C}$: that is the Gamma function. A very simple sum, that of the $\frac{1}{n^s}$, extends in the same way: that is the zeta function. And the Riemann hypothesis says where zeta vanishes. This article assumes first-year university mathematics: series, improper integrals, complex numbers. The rest is explained along the way, including what a root is.

## The factorial

For $n \in \mathbb{N}^*$, the factorial of $n$ is the product of the integers from 1 to $n$:

$$
n! = 1 \times 2 \times 3 \times \dots \times n
$$

It counts the ways of ordering $n$ objects: $n$ choices for the first, $n-1$ for the second, and so on. There are $3! = 6$ ways to line up three books on a shelf, and $52! \approx 8 \times 10^{67}$ ways to shuffle a deck of cards.

Everything is in one starting point and one recurrence relation:

$$
\begin{cases}
0! = 1 \\
\forall n \in \mathbb{N}, \quad (n+1)! = (n+1) \times n!
\end{cases}
$$

The convention $0! = 1$ is not arbitrary. There is exactly one way to order zero objects, which is to do nothing, and it is the only value the recurrence allows: $1! = 1 \times 0!$.

The factorial grows faster than any exponential. Stirling's formula gives its order of magnitude:

$$
n! \underset{n \to +\infty}{\sim} \sqrt{2\pi n} \left(\frac{n}{e}\right)^n
$$

The symbol $\sim$ says that the ratio of the two sides tends to 1 as $n$ tends to infinity. For $n = 10$, the formula gives 3,598,696 instead of 3,628,800: less than 1% off. It already shows $\pi$ and $e$, which nothing in a product of integers announced. That is the sign that the factorial hides a richer function.

## Extending the factorial: the Gamma function

What would the factorial of $\frac{1}{2}$ be? The question makes no sense for a product of integers. It does if we look for a function defined on the real numbers, which agrees with the factorial on the integers and keeps its recurrence. In 1729, Euler finds one. We write it today as an integral:

$$
\Gamma(x) = \int_0^{+\infty} t^{x-1} e^{-t} \,\mathrm{d}t
$$

The integral converges for every $x \in \mathbb{R}_+^*$, that is, every positive real number. At $+\infty$, the exponential beats any power of $t$. At 0, the integrand is equivalent to $t^{x-1}$, which is integrable exactly when $x > 0$.

An integration by parts gives the recurrence. We differentiate $t^x$ and integrate $e^{-t}$:

$$
\begin{aligned}
\Gamma(x+1) &= \left[ -t^x e^{-t} \right]_0^{+\infty} + x \int_0^{+\infty} t^{x-1} e^{-t} \,\mathrm{d}t \\
&= x\,\Gamma(x)
\end{aligned}
$$

The bracket vanishes at both ends. Since $\Gamma(1) = \int_0^{+\infty} e^{-t} \,\mathrm{d}t = 1$, a straightforward induction gives:

$$
\forall n \in \mathbb{N}, \quad \Gamma(n+1) = n!
$$

The shift by one is a historical accident, due to Legendre, and we live with it.

We can now answer the question. The change of variable $t = u^2$ turns $\Gamma\left(\frac{1}{2}\right)$ into the Gaussian integral:

$$
\begin{aligned}
\Gamma\left(\frac{1}{2}\right) &= \int_0^{+\infty} \frac{e^{-t}}{\sqrt{t}} \,\mathrm{d}t \\
&= 2 \int_0^{+\infty} e^{-u^2} \,\mathrm{d}u = \sqrt{\pi}
\end{aligned}
$$

The factorial of $\frac{1}{2}$ is therefore:

$$
\Gamma\left(\frac{3}{2}\right) = \frac{1}{2}\,\Gamma\left(\frac{1}{2}\right) = \frac{\sqrt{\pi}}{2} \approx 0.886
$$

So that is where the $\pi$ in Stirling's formula came from.

```plot title="The Gamma function on the real axis" alt="The curve of Gamma goes through the points (1, 1), (2, 1), (3, 2) and (4, 6), that is, through the factorials 0!, 1!, 2! and 3!, and through the point (3/2, 0.886). To the right of zero it comes down from infinity, reaches a minimum near x = 1.46 and then climbs very fast. To the left of zero it has one branch between consecutive integers, negative and positive in turn, and goes to infinity at 0, -1, -2, -3 and -4."
x: -4.5 4.5 | x
y: -6 8 | Γ(x)
xticks: -4 -3 -2 -1 0 1 2 3 4
yticks: -6 -4 -2 0 2 4 6 8
curve: gamma(x)
dots: (1, 1) (2, 1) (3, 2) (4, 6)
dots: (1.5, 0.886)
label end: (3.85, 6) 3! = 6
label: (3.2, 1.7) 2! = 2
label middle: (1.6, 2.6) 0! = 1! = 1
label middle: (1.5, -0.9) Γ(3/2) ≈ 0.886
```

### Left of zero

The integral diverges for $x \leq 0$, but the recurrence reads the other way too: $\Gamma(x) = \frac{\Gamma(x+1)}{x}$. The right-hand side makes sense for $-1 < x < 0$, which defines $\Gamma$ on that interval; then on $-2 < x < -1$, and so on. At 0, the division sends the function to infinity, and the defect spreads to every negative integer. These points are the **poles** of $\Gamma$. The figure also shows what $\Gamma$ never does: vanish.

### In the complex plane

Nothing forces $x$ to stay real. For $z \in \mathbb{C}$ and $t \in \mathbb{R}_+^*$, we set $t^{z-1} = e^{(z-1)\ln t}$, whose modulus is $t^{\operatorname{Re}(z)-1}$. So the integral converges as soon as $\operatorname{Re}(z) > 0$, by the same argument, and the recurrence extends it to $\mathbb{C} \setminus \{0, -1, -2, \dots\}$, the plane minus the poles.

On this domain, $\Gamma$ is differentiable with respect to the complex variable. Such functions, called **holomorphic**, are rigid in a way that functions of a real variable never are: two holomorphic functions on the same connected domain, which agree on a small disc or even on a segment, agree everywhere. A function given on a piece of the plane therefore has at most one holomorphic extension to a given domain. This is **analytic continuation**, and it is what allows us to speak of the extension of $\Gamma$, and soon of that of zeta, with a definite article.

## The zeta function

Now take another classic sum, known in France as the Riemann series:

$$
\zeta(s) = \sum_{n=1}^{\infty} \frac{1}{n^s}
$$

It converges for $s > 1$ and diverges for $s \leq 1$: for $s = 1$, it is the harmonic series. In 1735 Euler computes the value $\zeta(2) = \frac{\pi^2}{6}$, one more unexpected $\pi$. Two years later, he discovers what makes this function so interesting: it factors over the prime numbers.

$$
\zeta(s) = \prod_{p \text{ prime}} \frac{1}{1 - p^{-s}}
$$

The idea of the proof takes two lines. Each factor is the sum of a geometric series, $1 + p^{-s} + p^{-2s} + \dots$ Expanding the product gives the $n^{-s}$ for all the integers $n$, each once and only once, because every integer can be written in only one way as a product of primes. The sum runs over all the integers, the product over the primes alone: any information about $\zeta$ becomes information about the primes. A first example: if there were finitely many of them, the product would stay bounded as $s$ tends to 1, whereas the sum tends to infinity. So there are infinitely many primes.

For $s \in \mathbb{C}$, the modulus of $n^{-s}$ is $n^{-\operatorname{Re}(s)}$. The series therefore converges absolutely on the half-plane $\operatorname{Re}(s) > 1$, where $\zeta$ is holomorphic. It is Riemann who, in 1859, thinks of looking at it there, and of trying to get out of that half-plane.

### Where Gamma meets zeta

The two functions of this article are linked. In the integral that defines $\Gamma(s)$, the change of variable $t = nu$ brings out $n^{-s}$:

$$
\frac{\Gamma(s)}{n^s} = \int_0^{+\infty} u^{s-1} e^{-nu} \,\mathrm{d}u
$$

We sum over $n$. On the left appears $\zeta(s)$; on the right, a geometric series, since $\sum_{n \geq 1} e^{-nu} = \frac{1}{e^u - 1}$. For $\operatorname{Re}(s) > 1$:

$$
\Gamma(s)\,\zeta(s) = \int_0^{+\infty} \frac{u^{s-1}}{e^u - 1} \,\mathrm{d}u
$$

The extension of the factorial sits at the heart of zeta. It is with formulas of this family that Riemann extended $\zeta$.

### Getting out of the half-plane

A first step needs nothing more than alternating series. We flip every other sign:

$$
\eta(s) = \sum_{n=1}^{\infty} \frac{(-1)^{n-1}}{n^s} = \left(1 - 2^{1-s}\right) \zeta(s)
$$

The equality holds because $\zeta(s) - \eta(s)$ keeps only the even terms, counted twice: it is $2 \times 2^{-s}\,\zeta(s)$. Now the alternating series converges on a larger domain, the whole half-plane $\operatorname{Re}(s) > 0$. Dividing gives $\zeta$ on that half-plane, except at $s = 1$, where it has a pole. At the other points where $1 - 2^{1-s}$ vanishes, $\eta$ vanishes too and the quotient still makes sense.

The rest of the plane comes from a symmetry that Riemann proves in 1859, the **functional equation**:

$$
\zeta(s) = 2^s \pi^{s-1} \sin\left(\frac{\pi s}{2}\right) \Gamma(1-s)\,\zeta(1-s)
$$

It ties the values of $\zeta$ at $s$ and at $1-s$, two points symmetric about $\frac{1}{2}$. If $\operatorname{Re}(s) \leq 0$, then $\operatorname{Re}(1-s) \geq 1$ and the whole right-hand side is known from the previous step: the formula defines $\zeta(s)$. At 0, where the sine vanishes and $\zeta(1-s)$ has its pole, we take the limit: $\zeta(0) = -\frac{1}{2}$. The zeta function is now defined and holomorphic on $\mathbb{C} \setminus \{1\}$, the whole complex plane except 1.

We can then compute values that the series never reaches. At $s = -1$, the equation gives:

$$
\begin{aligned}
\zeta(-1) &= \frac{1}{2} \times \frac{1}{\pi^2} \times (-1) \times \Gamma(2) \times \zeta(2) \\
&= -\frac{1}{12}
\end{aligned}
$$

This is the exact meaning of the famous "equality" $1 + 2 + 3 + \dots = -\frac{1}{12}$: the series does diverge, and $-\frac{1}{12}$ is the value at $-1$ of the function that extends it.

```plot title="The zeta function on the real axis" alt="To the right of 1, the curve of zeta comes down from infinity and approaches 1 from above, going through the point (2, 1.645). At 1 it has a pole: just left of 1 it plunges to minus infinity. Between 0 and 1 it is negative and goes through the point (0, -1/2). Left of 0 it stays very close to the axis, which it crosses at -2, -4 and -6: these are the trivial zeros."
x: -7.5 4.5 | s
y: -3 4 | ζ(s)
xticks: -6 -4 -2 0 1 2 4
yticks: -3 -2 -1 0 1 2 3 4
vline dashed: 1
curve: zeta(x)
dots: (-6, 0) (-4, 0) (-2, 0)
dots: (0, -0.5) (2, 1.645)
label middle: (-4, 0.55) trivial zeros
label end: (-0.25, -0.75) ζ(0) = −1/2
label: (2.2, 1.95) ζ(2) = π²/6
label: (1.15, -2.3) pole at 1
```

## What is a root?

Before going further, a word about the word. A **root** of a function $f$, also called a **zero**, is a value $x$ where it vanishes: $f(x) = 0$. On a graph, it is a point where the curve touches the horizontal axis.

The polynomial $x^2 - 2$ has two roots, $\sqrt{2}$ and $-\sqrt{2}$. The polynomial $x^2 + 1$ has none in $\mathbb{R}$, since a square is never negative there. It has two in $\mathbb{C}$: $i$ and $-i$. The fundamental theorem of algebra says there is no need to go any further: every non-constant polynomial with complex coefficients has a complex root.

$$
\forall P \in \mathbb{C}[X] \text{ non-constant}, \; \exists\, r \in \mathbb{C}, \; P(r) = 0
$$

Step by step, a polynomial of degree $n$ therefore has $n$ roots $r_1, \dots, r_n$ in $\mathbb{C}$, counted with multiplicity, and it factors:

$$
P(x) = a\,(x - r_1)(x - r_2) \cdots (x - r_n)
$$

```plot title="Two polynomials and their real roots" alt="Two parabolas of the same shape. The first, that of x² - 2, crosses the horizontal axis at two points, -1.414 and 1.414: these are its two real roots, minus the square root of 2 and the square root of 2. The second, that of x² + 1, drawn dashed, stays above the axis and never touches it: it has no real root."
x: -2.6 2.6 | x
y: -3 5 | y
xticks: -2 -1 0 1 2
yticks: -2 0 2 4
curve: x^2 - 2
curve dashed: x^2 + 1
dots: (-1.414, 0) (1.414, 0)
label end: (-1.6, -0.55) −√2
label: (1.6, -0.55) √2
label: (1.95, 1.0) x² − 2
label: (-1.25, 3.4) x² + 1
```

This formula says something remarkable: to know the roots of a polynomial is to know all of it, up to a constant. Euler had the nerve to apply the idea to functions that are not polynomials. The sine vanishes at every multiple of $\pi$, and it can be written as an infinite product over its zeros:

$$
\sin(\pi x) = \pi x \prod_{n=1}^{\infty} \left(1 - \frac{x^2}{n^2}\right)
$$

This is the principle to keep for what follows: the zeros of a holomorphic function that does not grow too fast determine it almost entirely. To know where $\zeta$ vanishes is to know $\zeta$, and with it the primes it encodes.

## The zeros of zeta

Let us look for them, region by region.

On the half-plane $\operatorname{Re}(s) > 1$, there are none. The Euler product converges there, and none of its factors is zero.

On the half-plane $\operatorname{Re}(s) < 0$, the functional equation answers. On its right-hand side, $\Gamma(1-s)$ and $\zeta(1-s)$ do not vanish: the only factor that can is the sine, zero when $s$ is an even integer. So the zeta function vanishes at $-2, -4, -6, \dots$ and nowhere else in that half-plane:

$$
\forall k \in \mathbb{N}^*, \quad \zeta(-2k) = 0
$$

These points are called the **trivial zeros**, because they are found without effort.

That leaves the **critical strip**, where $0 \leq \operatorname{Re}(s) \leq 1$. The function $\zeta$ vanishes there infinitely many times, and there nothing is simple. These **non-trivial** zeros obey two symmetries. If $\rho$ is one, so is its conjugate $\overline{\rho}$, since $\zeta$ takes real values on the real axis, and so is $1 - \rho$, by the functional equation. So they come in pairs on either side of the real axis, and on either side of the line $\operatorname{Re}(s) = \frac{1}{2}$, the **critical line**. Unless they are on that line.

```plot title="The zeros of zeta in the complex plane" alt="The complex plane, with the real part of s along the horizontal axis and its imaginary part along the vertical one. A shaded vertical band, between real parts 0 and 1, is the critical strip; a dashed vertical line cuts it down the middle, at 1/2: this is the critical line. Ten non-trivial zeros sit exactly on that line, at heights 14.13, 21.02, 25.01, 30.42 and 32.94 and at their opposites. Three trivial zeros are on the real axis, at -2, -4 and -6, and a hollow dot at 1 marks the pole."
size: 640 520
x: -7 4 | Re(s)
y: -36 36 | Im(s)
xticks: -6 -4 -2 0 1 2 4
yticks: -30 -20 -10 0 10 20 30
band: 0 1
vline dashed: 0.5
dots: (0.5, 14.13) (0.5, 21.02) (0.5, 25.01) (0.5, 30.42) (0.5, 32.94)
dots: (0.5, -14.13) (0.5, -21.02) (0.5, -25.01) (0.5, -30.42) (0.5, -32.94)
dots: (-2, 0) (-4, 0) (-6, 0)
dots open: (1, 0)
label: (1.3, 14.13) 1/2 + 14.13 i
label: (1.3, 21.02) 1/2 + 21.02 i
label: (1.3, -14.13) 1/2 − 14.13 i
label middle: (-4, 5) trivial zeros
label: (1.3, -4) pole
label end: (-0.3, 31) critical line
label end: (-0.3, -31) critical strip
```

### The hypothesis

The first non-trivial zeros can be computed: $\frac{1}{2} + 14.13\,i$, then $\frac{1}{2} + 21.02\,i$, then $\frac{1}{2} + 25.01\,i$. All have the same real part. In his 1859 memoir, Riemann cautiously conjectures it. He writes, about a function whose real roots correspond to the zeros on the critical line (my translation from the German):

> It is very probable that all the roots are real. A rigorous proof of this would certainly be desirable; I have however set the search for one aside for the time being, after a few brief and fruitless attempts, since such a proof seemed unnecessary for the immediate purpose of my investigation.

This is the **Riemann hypothesis**: every zero of $\zeta$ in the critical strip has real part $\frac{1}{2}$.

$$
\forall \rho \in \mathbb{C}, \quad \begin{cases} \zeta(\rho) = 0 \\ 0 \leq \operatorname{Re}(\rho) \leq 1 \end{cases} \implies \operatorname{Re}(\rho) = \frac{1}{2}
$$

On the critical line, we can track $\zeta$ step by step: just plot the modulus of $\zeta\left(\frac{1}{2} + it\right)$ as $t$ grows. Each time the curve touches the axis, that is a zero.

```plot title="The modulus of zeta on the critical line" alt="The curve of the modulus of zeta at 1/2 + it, for t from 0 to 50. It starts at 1.46, comes down to about 0.5, climbs back to 1.55, then oscillates faster and faster between zero and peaks of uneven height, from 0.7 to 3.7. It touches the horizontal axis at ten points, each marked with a dot: t = 14.13, 21.02, 25.01, 30.42, 32.94, 37.59, 40.92, 43.33, 48.01 and 49.77. These are the first ten non-trivial zeros."
x: 0 50 | t
y: 0 4 | |ζ(1/2 + it)|
xticks: 0 10 20 30 40 50
yticks: 0 1 2 3 4
curve: zetaline(x)
dots: (14.13, 0) (21.02, 0) (25.01, 0) (30.42, 0) (32.94, 0)
dots: (37.59, 0) (40.92, 0) (43.33, 0) (48.01, 0) (49.77, 0)
```

For a hundred and sixty-seven years, the evidence piled up without making a proof. In 1896, Hadamard and de la Vallée Poussin show that no zero lies on the edge of the strip. In 1914, Hardy proves that infinitely many zeros are on the critical line; in 1942, Selberg, that they make up a positive proportion; in 1989, Conrey, that they are more than two in five. Computers, for their part, have checked that the first ten trillion zeros are all on it. But infinitely many zeros remained out of reach, and in mathematics ten trillion examples do not make a theorem. Hilbert had put the question on his list of 1900, and in 2000 the Clay Institute made it one of its seven Millennium Prize Problems, each worth a million dollars.

## Why the prime numbers?

Because the zeros of $\zeta$ govern how they are spread. Write $\pi(x)$ for the number of primes less than or equal to $x$. They thin out, at a rate that Gauss had guessed as a teenager: near a large number $t$, about one integer in $\ln t$ is prime. Hence an estimate of $\pi(x)$, the logarithmic integral:

$$
\operatorname{Li}(x) = \int_2^x \frac{\mathrm{d}t}{\ln t}
$$

The **prime number theorem**, proved in 1896 by the same Hadamard and de la Vallée Poussin, says that $\pi(x)$ is equivalent to $\operatorname{Li}(x)$ and also, more simply, to $\frac{x}{\ln x}$, as $x$ tends to infinity:

$$
\pi(x) \underset{x \to +\infty}{\sim} \operatorname{Li}(x) \underset{x \to +\infty}{\sim} \frac{x}{\ln x}
$$

```plot title="Counting the prime numbers" alt="Three curves for x from 0 to 100. The staircase of pi of x, which counts the primes, climbs one step at each prime and reaches 25 at x = 100. The curve of Li of x, dashed, starts from 0 at x = 2, crosses the first steps, then rises above the staircase from x = 8, follows it closely and reaches 29.1. The curve of x over ln x, dotted, crosses the staircase up to x = 13, then stays below and reaches 21.7."
x: 0 118 | x
y: 0 32 | y
xticks: 0 20 40 60 80 100
yticks: 0 10 20 30
steps: primepi(x) | 0 100
curve dashed: li(x) - li(2) | 2 100
curve dotted: x / ln(x) | 2.8 100
label: (101, 29.1) Li(x)
label: (101, 25) π(x)
label: (101, 21.7) x / ln x
```

The theorem gives the trend, not the precision. By how much does $\pi(x)$ stray from $\operatorname{Li}(x)$? Riemann found that the gap is a sum of waves, one per non-trivial zero: the zero $\rho$ contributes a term in $x^\rho$, whose size is $x^{\operatorname{Re}(\rho)}$. The further right a zero is in the strip, the stronger its wave. Since the zeros come in pairs around the critical line, the best we can hope for is that they are all on it: no wave is then larger than $\sqrt{x}$. It has been known since von Koch (1901) that the Riemann hypothesis is exactly equivalent to this:

$$
\pi(x) = \operatorname{Li}(x) + O\left(\sqrt{x}\,\ln x\right)
$$

In other words: the primes are spread as evenly as they possibly can be. Hundreds of theorems begin with "if the Riemann hypothesis is true", in number theory and in cryptography alike.

## November 2026: a machine-checked proof

The year had already brought a sign. In August, Anthropic announced that a research version of its model Claude had raised from 41.6% to 67.2% the proportion of zeros that can be proved to lie on the critical line, a result examined by two outside specialists. The company added that it did not expect these techniques to lead to the hypothesis itself.

On 20 November, Levent Alpöge, a mathematician at Anthropic, nevertheless announces a proof, found with Claude, of the Riemann hypothesis and of its generalisation to Dirichlet L-functions, cousins of $\zeta$. The note is four pages long. The proof itself is not a paper: it is a program of 175,187 files and 17.4 million lines, written in **Lean**.

Lean is a proof assistant. Statements and proofs are written in a formal language, and a small program, the kernel, checks every step of the reasoning down to the axioms. It does not get tired and cannot be talked round. For the Riemann hypothesis, the statement proved is short and was not written for the occasion: it is the definition `RiemannHypothesis` of Mathlib, the mathematics library of the Lean community.

Many people have recompiled the whole thing, independently, with Lean's kernel and with other checkers. Their conclusions agree: everything is accepted, and the proof rests only on the three usual axioms of Lean. As early as 21 November, the Lean FRO and the Mathlib Initiative, which develop Lean and its library, certified in a [joint statement](https://leanprover-community.github.io/blog/posts/riemann-hypothesis/) that both the statement and the proof of the Riemann hypothesis are correct. On 25 November, Luke Sernau and colleagues at Anthropic, again with Claude, release a [condensed version](https://github.com/lsernau/grh-lean), about 113,000 lines instead of 17.4 million.

So, proved? Two senses of the word must be told apart.

- In the sense of formal logic, yes, provided the checkers are correct: Mathlib's statement follows from the axioms.
- In the sense mathematicians give it, not yet. As of this article, on 10 December 2026, no mathematician has read this proof through. No complete write-up for humans exists: the reading guides in progress, an outline of about fifty pages and a draft of more than 250 pages, written largely by AI models at Michael Rubinstein's initiative, still defer to the formal proof for the essentials. No journal has refereed it.

On 4 December, the Clay Institute [called it](https://www.claymath.org/news/millennium-prize-problems-update/) a moment of enormous historic significance and said it would follow the matter closely, without ruling on the prize. Its [rules](https://www.claymath.org/millennium-problems/rules/) require a publication, then two years' wait and the acceptance of the mathematical community.

The distinction matters. A proof serves to establish that a statement is true, and also to make clear why it is. The machine guarantees the first point with a certainty that no referee can match. The second is still to be done: drawing from these lines the ideas that had been missing since 1859, and that other mathematicians will reuse. According to the first reading guides, the argument goes through the arithmetic of imaginary quadratic fields, far from the complex analysis of this article.

## In short

- The factorial extends to a function of the complex plane, $\Gamma$, thanks to an integral and to the recurrence $\Gamma(z+1) = z\,\Gamma(z)$.
- The series of the $\frac{1}{n^s}$ extends likewise to the function $\zeta$, which encodes the primes through the Euler product.
- A root, or a zero, is a point where a function vanishes; the zeros of a holomorphic function that does not grow too fast determine it almost entirely.
- The Riemann hypothesis says that the non-trivial zeros of $\zeta$ all have real part $\frac{1}{2}$, which amounts to saying that the primes are spread as evenly as possible.
- Since November 2026, a formal, machine-checked proof of it exists. Its reading by humans has barely begun.

## Sources

- Bernhard Riemann, *Ueber die Anzahl der Primzahlen unter einer gegebenen Grösse* (1859); Harold M. Edwards, *Riemann's Zeta Function* (Academic Press, 1974), which gives an annotated English translation.
- Clay Mathematics Institute, [Riemann Hypothesis](https://www.claymath.org/millennium/riemann-hypothesis/), the presentation of the Millennium Prize Problem.
- Dave Platt and Tim Trudgian, [The Riemann hypothesis is true up to 3·10¹²](https://arxiv.org/abs/2004.09765) (2020), for the numerical verification.
- Anthropic, [research note on the zeros of the zeta function](https://www.anthropic.com/research/riemann-zeta) (10 August 2026), on the proportion of zeros on the critical line.
- Lean FRO and Mathlib Initiative, [Lean verification of the Riemann Hypothesis](https://leanprover-community.github.io/blog/posts/riemann-hypothesis/) (21 November 2026), the joint statement.
- Clay Mathematics Institute, [Millennium Prize Problems Update](https://www.claymath.org/news/millennium-prize-problems-update/) (4 December 2026), the institute's reaction.
- Michael Rubinstein, [Alpöge/Claude proof of the Generalized Riemann Hypothesis](https://www.math.uwaterloo.ca/~mrubinst/alpoge_claude_grh/), the independent checks and a reading guide in progress.
- Bartosz Naskręcki, [riemann-rev](https://github.com/nasqret/riemann-rev), a dashboard of who has checked what.
- Ahmad B. Hassanat, [The Riemann Proof Atlas](https://arxiv.org/abs/2612.08225) (December 2026), on organising the human review.
