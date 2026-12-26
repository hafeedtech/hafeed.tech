The golden ratio is irrational, like $\sqrt{2}$, $e$ and $\pi$. It is even said to be "the most irrational" number of all. The phrase is puzzling: a number is irrational or it is not, and it is hard to see how it could be more so than its neighbour. Yet it has a precise meaning, which a few calculations are enough to understand, apart from one theorem that we will take for granted.

To get there, we need to know what an irrational number is, prove that there are infinitely many, tell algebraic numbers from transcendental ones, then write numbers with something other than decimals: as continued fractions. First-year university mathematics is enough almost everywhere. The only notion that usually comes later, that of a countable set, is recalled along the way.

## What is an irrational number?

A real number is **rational** if it is the quotient of two integers:

$$
x \in \mathbb{Q} \iff \exists (p, q) \in \mathbb{Z} \times \mathbb{N}^*, \; x = \frac{p}{q}
$$

All other real numbers are **irrational**. Their set is written $\mathbb{R} \setminus \mathbb{Q}$. Here $\mathbb{N}$ contains 0, and $\mathbb{N}^*$ does not.

The difference shows in the decimals. A real number is rational exactly when its decimal expansion ends up repeating itself, like $\frac{1}{7} = 0.142857\,142857\dots$ In one direction, just do the long division of $p$ by $q$: there are only $q$ possible remainders, so one of them eventually comes back, and the same digits come back with it. In the other direction, a shift makes the repeating part disappear:

$$
\begin{aligned}
x &= 0.123123123\dots \\
1000x - x &= 123 \\
x &= \frac{123}{999} = \frac{41}{333}
\end{aligned}
$$

So the decimals of an irrational number never become periodic. But this criterion proves nothing in practice: we may know trillions of decimals of $\pi$, and nothing in them rules out a period that starts just after the last one. To prove that a number is irrational, we need an argument.

## The square root of a prime number

The irrationality of $\sqrt{2}$ is often the first proof by contradiction one meets. The same reasoning holds for the square root of any prime number. I published it in a gist, [Irrationality of Square Roots of Prime Numbers](https://gist.github.com/hafeedtech/419349b235fda7dc6f40f18752ff8ec4); here is the proof.

It rests on two reminders. A natural number $p$ is **prime** if it is different from 1 and has no divisor other than 1 and itself. We write $\mathbb{P}$ for the set of prime numbers. For every $p \in \mathbb{N}$:

$$
p \in \mathbb{P} \iff \begin{cases}
p \neq 1 \\
\forall (a, b) \in \mathbb{N}^2, \\
\quad p = ab \implies a = 1 \text{ or } b = 1
\end{cases}
$$

And every integer $n \geq 2$ can be written in only one way, up to the order of the factors, as a product of powers of distinct prime numbers:

$$
n = p_1^{a_1} p_2^{a_2} \cdots p_k^{a_k}, \quad \begin{cases}
p_1, \dots, p_k \in \mathbb{P} \text{ distinct} \\
a_1, \dots, a_k \in \mathbb{N}^*
\end{cases}
$$

The exponent of a prime number that does not appear in it is 0. For $n = 1$, all the exponents are zero.

### The proof

Let $p \in \mathbb{P}$. Suppose, for contradiction, that $\sqrt{p}$ is rational. Since it is positive, we can write it as:

$$
\exists (a, b) \in (\mathbb{N}^*)^2, \; \sqrt{p} = \frac{a}{b}
$$

Squaring gives $a^2 = p\,b^2$. Let $\alpha$ and $\beta$ be the exponents of $p$ in the factorizations of $a$ and $b$, possibly zero. We set these factors apart:

$$
a = p^{\alpha} m, \quad b = p^{\beta} n
$$

where $p$ appears neither in the factorization of $m$ nor in that of $n$. Squaring doubles every exponent and brings in no new prime number: so $p$ is neither in $m^2$ nor in $n^2$. The equality $a^2 = p\,b^2$ becomes:

$$
p^{2\alpha} m^2 = p^{2\beta + 1} n^2
$$

This is the same integer, written in two ways. Since the factorization is unique, the exponent of $p$ is the same on both sides: $2\alpha = 2\beta + 1$. An integer would be both even and odd, which is absurd. Therefore:

$$
\forall p \in \mathbb{P}, \quad \sqrt{p} \in \mathbb{R} \setminus \mathbb{Q}
$$

We did not need the fraction to be in lowest terms: the parity of the exponents is enough. And the argument goes further. If an integer $n \in \mathbb{N}^*$ is not a perfect square, one of its prime factors has an odd exponent, and the same contradiction arises on that factor. So the square root of an integer is either an integer or an irrational number.

### There are infinitely many

There are infinitely many prime numbers. The proof is Euclid's, which I also put in [a gist](https://gist.github.com/hafeedtech/2b083eb4930f58ff37d33fc740eb54b6): if $p_1, \dots, p_n$ were the only ones, the number $p_1 p_2 \cdots p_n + 1$ would have a prime divisor $p_i$, which would also divide the product, and hence their difference, which is 1. That is impossible.

Two distinct prime numbers have distinct square roots. So the $\sqrt{p}$ form an infinite family of irrational numbers. If that was all we wanted, one irrational number would have been enough: the numbers $\sqrt{2} + n$, for $n \in \mathbb{N}$, are all irrational, because if one of them were rational, $\sqrt{2}$ would be too, by subtraction.

### There are more of them than rational numbers

The rational numbers are infinitely many too, and between two distinct real numbers there are always numbers of both kinds. One might expect an even split. Cantor shows that it is nothing of the sort.

A set is **countable** if all its elements can be put in a list, numbered by the integers. That is the case of $\mathbb{Q}$: sort the fractions in lowest terms $\frac{p}{q}$ by the value of $\lvert p \rvert + q$, and there are only finitely many for each value. It is not the case of $\mathbb{R}$. Given a list of real numbers between 0 and 1, we build a number that is not in it: its $n$-th decimal is 5, unless that of the $n$-th number of the list is already a 5, in which case we write 4. This number differs from each of the others by at least one decimal, and since it contains no 0 and no 9, it has only one decimal expansion. This is the diagonal argument, detailed in [a third gist](https://gist.github.com/hafeedtech/a2dbca01978564ec5fc1605f2ab36185).

If the irrational numbers were countable, $\mathbb{R}$, the union of two countable sets, would be countable too. So they are not: there are strictly more irrational numbers than rational ones. The rational numbers even take up as little room as we like. Let $\varepsilon > 0$. We cover the $n$-th rational number of the list, for $n \geq 1$, with an interval of length $\frac{\varepsilon}{2^n}$: the total length is at most $\varepsilon$. In this sense, we say that **almost all** real numbers are irrational.

## The famous ones

- $\sqrt{2} \approx 1.414$ is the diagonal of a square of side 1. It is the first irrational number known; tradition credits its discovery to the Pythagoreans, in the 5th century BC.
- $\varphi = \frac{1 + \sqrt{5}}{2} \approx 1.618$ is the golden ratio, the positive solution of $x^2 = x + 1$. If it were rational, $\sqrt{5} = 2\varphi - 1$ would be too; but 5 is prime.
- $e \approx 2.718$ is the base of the exponential. Euler proves its irrationality in 1737.
- $\pi \approx 3.142$ is the ratio of the circumference of a circle to its diameter. Lambert proves its irrationality in 1761.
- $\log_{10} 2 \approx 0.301$ gives way in one line. If it were $\frac{p}{q}$, with $p$ and $q$ in $\mathbb{N}^*$, we would have $10^p = 2^q$; but 5 divides the left-hand side and not the right-hand one.
- $\zeta(3) \approx 1.202$ is the sum of the reciprocals of the cubes. We have to wait for Apéry, in 1978, to know that it is irrational. The function $\zeta$ is at the heart of [another article](/writing/from-the-factorial-to-the-riemann-hypothesis).

Others still hold out. Euler's constant $\gamma \approx 0.577$, the limit of $1 + \frac{1}{2} + \dots + \frac{1}{n} - \ln n$, is most likely irrational, but nobody knows how to prove it.

### The proof for $e$

This one, due to Fourier, is within reach of a first-year student. We start from the series of the exponential and its partial sums:

$$
e = \sum_{k=0}^{+\infty} \frac{1}{k!}, \quad S_n = \sum_{k=0}^{n} \frac{1}{k!}
$$

It converges very fast. For $n \geq 1$, we factor $\frac{1}{(n+1)!}$ out of the remainder. We then bound what follows by a geometric series of ratio $\frac{1}{n+1}$:

$$
\begin{aligned}
0 < e - S_n &< \frac{1}{(n+1)!} \sum_{j=0}^{+\infty} \frac{1}{(n+1)^j} \\
&= \frac{1}{(n+1)!} \times \frac{n+1}{n} = \frac{1}{n \times n!}
\end{aligned}
$$

Now suppose $e = \frac{p}{q}$, with $p$ and $q$ in $\mathbb{N}^*$. We take $n = q$ and multiply by $q!$:

$$
0 < q!\,(e - S_q) < \frac{1}{q} \leq 1
$$

But $q!\,e = p\,(q-1)!$ is an integer, and so is $q!\,S_q$, since $k!$ divides $q!$ for every $k \leq q$. Their difference would be an integer strictly between 0 and 1: there is none.

The idea is worth remembering. Between a rational number $\frac{a}{b}$ and another fraction $\frac{p}{q}$, the gap is $\frac{\lvert aq - bp \rvert}{bq}$, hence at least $\frac{1}{bq}$: a rational number does not let fractions come too close. But $S_n$, with denominator $n!$, is within $\frac{1}{n \times n!}$ of $e$. If $e$ were a rational number with denominator $b$, the gap would be at least $\frac{1}{b \times n!}$: that is impossible as soon as $n \geq b$. This idea will come back several times.

## Algebraic or transcendental

Irrational numbers are not all alike. $\sqrt{2}$ is not a fraction, but a very simple equation defines it: $x^2 - 2 = 0$. A number is **algebraic** if it is a root of a non-zero polynomial with integer coefficients:

$$
\exists P \in \mathbb{Z}[X] \setminus \{0\}, \quad P(x) = 0
$$

Its **degree** is the smallest possible degree for such a polynomial.

- The rational numbers are the algebraic numbers of degree 1: $\frac{p}{q}$ is a root of $qX - p$.
- $\sqrt{2}$ and $\varphi$ have degree 2: they are roots of $X^2 - 2$ and of $X^2 - X - 1$.
- $\sqrt{2} + \sqrt{3}$ has degree 4: it is a root of $X^4 - 10X^2 + 1$, and we take for granted that no polynomial of lower degree will do.

A number is **transcendental** if it is not algebraic: no polynomial equation with integer coefficients reaches it. Since a rational number is algebraic, a transcendental real number is always irrational. The converse is false, and $\sqrt{2}$ is enough to see it.

### The first transcendental number

In 1844, Liouville proves that there are some, by noticing that an algebraic number does not let fractions come too close either. If $\alpha$ is an algebraic real number of degree $d \geq 2$, then:

$$
\begin{aligned}
&\exists C > 0, \; \forall (p, q) \in \mathbb{Z} \times \mathbb{N}^*, \\
&\left| \alpha - \frac{p}{q} \right| \geq \frac{C}{q^d}
\end{aligned}
$$

The proof comes down to the mean value inequality. Let $P$ be a polynomial of degree $d$ with integer coefficients that has $\alpha$ as a root. It has no rational root. Otherwise, we could divide it by $X - \frac{p}{q}$ and clear the denominators. The quotient would still vanish at $\alpha$, which is not rational since $d \geq 2$, and $\alpha$ would have a degree strictly lower than $d$. So the number $q^d P\left(\frac{p}{q}\right)$ is a non-zero integer, whose absolute value is at least 1. Let $M$ be the maximum of $\lvert P' \rvert$ on $[\alpha - 1, \alpha + 1]$. If $\frac{p}{q}$ is in this interval:

$$
\frac{1}{q^d} \leq \left| P\left(\frac{p}{q}\right) - P(\alpha) \right| \leq M \left| \alpha - \frac{p}{q} \right|
$$

Otherwise, the gap is more than 1, hence more than $\frac{1}{q^d}$. The smaller of the two numbers 1 and $\frac{1}{M}$ will do for $C$.

It remains to build a number that breaks this inequality for all degrees at once. In 1851, Liouville takes 1s that are further and further apart, at positions $1!$, $2!$, $3!$, $4!$, and so on:

$$
\begin{aligned}
L &= \sum_{k=1}^{+\infty} \frac{1}{10^{k!}} \\
&= 0.110001000000000000000001\dots
\end{aligned}
$$

Its decimals are not periodic, so $L$ is irrational. Cutting the sum at rank $n$ gives a fraction $\frac{p}{q}$ with denominator $q = 10^{n!}$. The first term left out is $\frac{1}{10^{(n+1)!}} = \frac{1}{q^{n+1}}$, and the following ones are negligible next to it:

$$
0 < L - \frac{p}{q} < \frac{2}{q^{n+1}}
$$

If $L$ were algebraic of degree $d$, we would have $\frac{C}{q^d} < \frac{2}{q^{n+1}}$, hence $q^{n+1-d} < \frac{2}{C}$ for every $n$. But the left-hand side tends to infinity with $n$. The number $L$ is transcendental.

### Almost all of them, and yet

In 1874, Cantor takes up the question again by counting. There are countably many non-zero polynomials with integer coefficients, and each has only finitely many roots: the algebraic numbers are countable. So almost all real numbers, in the same sense as above, are transcendental. But proving it for a given number is another matter. Hermite manages it for $e$ in 1873, Lindemann for $\pi$ in 1882.

This last result settles a problem more than two thousand years old, squaring the circle. To construct with straightedge and compass a square of the same area as a disc of radius 1 is to construct the length $\sqrt{\pi}$. But every constructible length is algebraic, as Wantzel established in 1837, and if $\sqrt{\pi}$ were, its square $\pi$ would be too. The construction is impossible.

What about $e + \pi$ and $e\pi$? At least one of the two is transcendental. Indeed, $e$ and $\pi$ are the roots of the polynomial

$$
X^2 - (e + \pi)\,X + e\pi
$$

and we take for granted that the roots of a polynomial with algebraic coefficients are algebraic. If $e + \pi$ and $e\pi$ both were, $e$ and $\pi$ would therefore be too. But which one is transcendental? The expected answer is "both". It follows from a general conjecture of the 1960s, Schanuel's. On 12 December 2026, OpenAI made public a proof of it written by an AI, with a formal version in Lean. Andrew Sutherland, of MIT, [ran the checks again](https://math.mit.edu/~drew/schanuel/): all the formal statements pass them. He points out that they do not tell whether those statements match what the written proof claims. At the date of this article, 26 December 2026, I have found no trace of a complete reading of the proof by a mathematician. Caution is still in order.

## Continued fractions

Decimal notation depends on an arbitrary choice, base 10. There is a notation that does not. Take $\frac{43}{30}$. We set the integer part aside, turn what is left upside down, and start again:

$$
\begin{aligned}
\frac{43}{30} &= 1 + \cfrac{1}{\cfrac{30}{13}} = 1 + \cfrac{1}{2 + \cfrac{4}{13}} \\
&= 1 + \cfrac{1}{2 + \cfrac{1}{3 + \cfrac{1}{4}}}
\end{aligned}
$$

This is a **continued fraction**. Since all the numerators are 1, it is enough to write down the successive integers, between brackets, with a semicolon after the integer part:

$$
\frac{43}{30} = [1; 2, 3, 4]
$$

The integers 1, 2, 3 and 4 are the **partial quotients**. They are exactly the quotients of Euclid's algorithm applied to 43 and 30:

$$
\begin{aligned}
43 &= 1 \times 30 + 13 \\
30 &= 2 \times 13 + 4 \\
13 &= 3 \times 4 + 1 \\
4 &= 4 \times 1 + 0
\end{aligned}
$$

For any real number $x$, the recipe is the same:

$$
\begin{cases}
x_0 = x \\
\forall n \in \mathbb{N}, \quad a_n = \lfloor x_n \rfloor, \quad x_{n+1} = \dfrac{1}{x_n - a_n}
\end{cases}
$$

We stop if $x_n$ is an integer. For a rational number, Euclid's algorithm ends, so the expansion is finite. Conversely, a finite expansion can be computed back into a fraction. Hence a new criterion, simpler than the one with decimals: all that matters is whether the expansion stops.

> A real number is irrational if and only if its continued fraction expansion is infinite.

We then write $x = [a_0; a_1, a_2, a_3, \dots]$, where all the integers $a_n$ are at least 1 from $a_1$ onwards.

### Some remarkable expansions

Let us start with the golden ratio. Dividing $\varphi^2 = \varphi + 1$ by $\varphi$ gives $\varphi = 1 + \frac{1}{\varphi}$. Since $1 < \varphi < 2$, its integer part is 1. So what is left is $\frac{1}{\varphi}$, and its reciprocal is $\varphi$ itself: the recipe gives 1 again at every step, forever:

$$
\varphi = 1 + \cfrac{1}{1 + \cfrac{1}{1 + \cfrac{1}{1 + \ddots}}}
$$

That is, $\varphi = [1; 1, 1, 1, \dots]$: nothing but 1s. For $\sqrt{2}$, we start from $(\sqrt{2} - 1)(\sqrt{2} + 1) = 1$. The integer part of $\sqrt{2}$ is 1, and the reciprocal of what is left is $\sqrt{2} + 1$, whose integer part is 2, and what is left is $\sqrt{2} - 1$ again. We are going round in circles:

$$
\begin{aligned}
\sqrt{2} &= 1 + \cfrac{1}{2 + \cfrac{1}{2 + \cfrac{1}{2 + \ddots}}} \\
&= [1; 2, 2, 2, \dots]
\end{aligned}
$$

These two expansions are infinite: here is a second proof that $\varphi$ and $\sqrt{2}$ are irrational, without prime numbers. We draw a line over the part that repeats, and the list goes on:

$$
\begin{aligned}
\varphi &= [\overline{1}] \\
\sqrt{2} &= [1; \overline{2}] \\
\sqrt{3} &= [1; \overline{1, 2}] \\
e &= [2; 1, 2, 1, 1, 4, 1, 1, 6, 1, \dots] \\
\pi &= [3; 7, 15, 1, 292, 1, 1, 1, 2, \dots]
\end{aligned}
$$

A theorem of Lagrange, from 1770, says that the expansion is periodic from some point on exactly when the number is algebraic of degree 2. That of $e$ is not periodic, but it is regular: after the initial 2, we read 1, 2, 1, then 1, 4, 1, then 1, 6, 1. In that of $\pi$, nobody has ever found any rule at all.

### The convergents

Cutting the expansion after $a_n$ gives a fraction $\frac{p_n}{q_n}$, the $n$-th **convergent** of $x$. It is computed step by step, which is proved by induction. For $n \geq 2$:

$$
\begin{cases}
p_0 = a_0, \quad q_0 = 1 \\
p_1 = a_1 a_0 + 1, \quad q_1 = a_1 \\
p_n = a_n p_{n-1} + p_{n-2} \\
q_n = a_n q_{n-1} + q_{n-2}
\end{cases}
$$

For $\pi$, the first ones are 3, then $\frac{22}{7}$, $\frac{333}{106}$ and $\frac{355}{113}$. For $\varphi$, where all the $a_n$ are 1, the recurrence is Fibonacci's, and the convergents are the quotients of two consecutive terms of his sequence.

```plot title="The convergents of the golden ratio" alt="Eight points, one for each convergent of the golden ratio, for n from 0 to 7: 1, 2, 3/2, 5/3, 8/5, 13/8, 21/13 and 34/21. They are in turn below and above a dashed horizontal line, at height 1.618, and come closer to it at every step; from the fifth one on, they can hardly be told from the line."
x: -0.5 7.5 | n
y: 0.8 2.2 | pₙ/qₙ
xticks: 0 1 2 3 4 5 6 7
yticks: 1 1.5 2
hline dashed: 1.618034
dots: (0, 1) (1, 2) (2, 1.5) (3, 1.666667) (4, 1.6) (5, 1.625) (6, 1.615385) (7, 1.619048)
label: (0.15, 1.04) 1
label: (1.15, 2) 2
label: (2.1, 1.44) 3/2
label middle: (3, 1.76) 5/3
label middle: (4, 1.51) 8/5
label middle: (5, 1.72) 13/8
label middle: (6, 1.52) 21/13
label middle: (7, 1.72) 34/21
label end: (0.6, 1.7) φ ≈ 1.618
```

There is no doing better, and we will take it for granted: for $n \geq 1$, no fraction with a denominator less than or equal to $q_n$ is closer to $x$ than $\frac{p_n}{q_n}$. And the error can be computed exactly. Take $x$ irrational, so that $x_{n+1}$ always exists. The recurrence still holds if we replace $a_{n+1}$ by $x_{n+1}$ itself, fractional part included, and we then get $x$ back:

$$
x = \frac{x_{n+1}\,p_n + p_{n-1}}{x_{n+1}\,q_n + q_{n-1}}
$$

We subtract $\frac{p_n}{q_n}$. In the numerator there remains $p_{n-1} q_n - p_n q_{n-1}$, which is always 1 or $-1$, by a straightforward induction. So, for $n \geq 1$:

$$
\left| x - \frac{p_n}{q_n} \right| = \frac{1}{q_n^2} \times \cfrac{1}{x_{n+1} + \cfrac{q_{n-1}}{q_n}}
$$

Everything is there. Since $x_{n+1} > 1$, the error is less than $\frac{1}{q_n^2}$. But the $q_n$ are integers, strictly increasing from $q_1$ on: the convergents tend to $x$, and that is what the dots of an infinite continued fraction mean.

The formula also says which convergents are the best. The error is $\frac{1}{q_n^2}$ divided by a number between $a_{n+1}$ and $a_{n+1} + 2$, because $x_{n+1} < a_{n+1} + 1$ and $q_{n-1} \leq q_n$. The larger the next partial quotient, the better the convergent. In $\pi$, the 292 comes just after $\frac{355}{113}$: this fraction gives six correct decimals with a three-digit denominator. Zu Chongzhi already knew it in China in the 5th century.

## Why the golden ratio is the most irrational

To be "very irrational" is to be poorly approximated by fractions. According to the formula, that takes small partial quotients. The smallest possible one is 1, and in $\varphi$ there is nothing but 1s. No convergent is an especially lucky one.

This resistance can be measured. For the golden ratio, $x_{n+1}$ is always $\varphi$, and the ratio $\frac{q_{n-1}}{q_n}$ of two Fibonacci terms tends to $\frac{1}{\varphi}$. Since $\varphi + \frac{1}{\varphi} = 2\varphi - 1 = \sqrt{5}$:

$$
q_n^2 \left| \varphi - \frac{p_n}{q_n} \right| \underset{n \to +\infty}{\to} \frac{1}{\sqrt{5}} \approx 0.447
$$

This product measures how good a fraction is, once its denominator is taken into account: the smaller it is, the better the bargain. The figure compares it for $\varphi$ and for $\pi$.

```plot title="What the convergents of φ and π are worth" alt="For n from 0 to 6, the error of the n-th convergent multiplied by the square of its denominator. The full dots, those of the golden ratio, are at 0.618, 0.382, 0.472, 0.438, 0.451, 0.446 and 0.448: they gather around a dashed line at height 1 over the square root of 5, that is 0.447. The hollow dots, those of pi, jump about without any rule: 0.142, 0.062, 0.935, 0.003, 0.633, 0.366 and 0.538. The lowest, almost at zero, is that of 355/113."
x: -0.5 6.5 | n
y: 0 1 | qₙ² × error
xticks: 0 1 2 3 4 5 6
yticks: 0 0.2 0.4 0.6 0.8 1
hline dashed: 0.447214
dots: (0, 0.618) (1, 0.382) (2, 0.4721) (3, 0.4377) (4, 0.4508) (5, 0.4458) (6, 0.4477)
dots open: (0, 0.1416) (1, 0.062) (2, 0.9351) (3, 0.0034) (4, 0.6332) (5, 0.3659) (6, 0.5381)
label: (0.15, 0.68) φ (full dots)
label: (2.15, 0.93) π (hollow dots)
label: (1.15, 0.08) 22/7
label: (3.15, 0.05) 355/113
label middle: (3.2, 0.53) 1/√5
```

### Hurwitz's theorem

In 1891, Hurwitz shows that this $\sqrt{5}$ is a threshold. Every irrational number $x$, without exception, has infinitely many fractions $\frac{p}{q}$ such that:

$$
\left| x - \frac{p}{q} \right| < \frac{1}{\sqrt{5}\,q^2}
$$

We will take this part for granted. The other is proved with Liouville's idea: for $\varphi$, $\sqrt{5}$ cannot be replaced by a larger constant $c$, because only finitely many fractions are then left. Let $\psi = \frac{1 - \sqrt{5}}{2}$ be the other root of $X^2 - X - 1$. For every fraction $\frac{p}{q}$:

$$
\begin{aligned}
\left| \frac{p}{q} - \varphi \right| \times \left| \frac{p}{q} - \psi \right| &= \frac{\left| p^2 - pq - q^2 \right|}{q^2} \\
&\geq \frac{1}{q^2}
\end{aligned}
$$

Indeed, the numerator is an integer, and it is not zero since $\varphi$ and $\psi$ are irrational. Now suppose that $\frac{p}{q}$ approximates $\varphi$ to within $\frac{1}{c\,q^2}$. Since $\varphi - \psi = \sqrt{5}$, the distance from $\frac{p}{q}$ to $\psi$ is at most $\sqrt{5} + \frac{1}{c\,q^2}$. Substituting:

$$
\frac{1}{q^2} < \frac{1}{c\,q^2} \left( \sqrt{5} + \frac{1}{c\,q^2} \right)
$$

So $c - \sqrt{5} < \frac{1}{c\,q^2}$. If $c > \sqrt{5}$, this bounds $q$, and for each $q$ there are only finitely many possible $p$. That is what we were after: every irrational number can be approximated at least as well as $\varphi$, and $\varphi$ no better than that. This is the sense in which it is the most irrational.

### Two caveats

It is not alone in this place. For a number whose expansion ends up containing nothing but 1s, the computation of the limit gives $\frac{1}{\sqrt{5}}$ again, and we take for granted that $\sqrt{5}$ cannot be improved there either; $\varphi$ is the simplest of these numbers. For all other irrational numbers, we also take for granted that $\sqrt{5}$ can be replaced by $\sqrt{8}$ in the theorem. That is the second step, and $\sqrt{2}$, with its 2s, is on it.

And "more irrational" does not mean "more transcendental". It is rather the opposite that is striking. Liouville's number is transcendental because fractions approximate it extraordinarily well. The golden ratio, a mere root of a quadratic equation, is among those they approximate worst.

### In a sunflower

This property can be seen with the naked eye. In 1979, Vogel proposes a model of the heart of a sunflower: the $n$-th seed is at a distance from the centre proportional to $\sqrt{n}$, and we always turn by the same angle from one seed to the next. If this angle is a fraction $\frac{p}{q}$ of a turn, in lowest terms, the seeds line up on $q$ rays, with empty space between them. An angle too close to a fraction with a small denominator is hardly better: with $\pi$ turns, the seeds follow $\frac{22}{7}$ and draw seven arms, which the small gap between the two numbers bends into spirals. To fill all the room, we need an angle that fractions approximate poorly for the size of their denominator.

```plot title="A hundred and twenty seeds, two angles" alt="Two discs of 120 points side by side. On the left, we turn by pi turns between two seeds: since pi is very close to 22/7, the seeds line up on seven spiral arms, separated by wide gaps. On the right, we turn by phi turns: the seeds fill the whole disc evenly, with no gaps or separate arms; only finer spirals can be made out."
size: 640 330
x: 0.95 3.05
y: 0.96 2.04
xticks:
yticks:
dots: (1.526, 1.562) (1.488, 1.587) (1.437, 1.562) (1.425, 1.497) (1.476, 1.441) (1.559, 1.448) (1.609, 1.524) (1.578, 1.616) (1.481, 1.652) (1.388, 1.595) (1.373, 1.482) (1.455, 1.395)
dots: (1.580, 1.405) (1.653, 1.513) (1.613, 1.642) (1.484, 1.694) (1.359, 1.623) (1.334, 1.478) (1.434, 1.363) (1.590, 1.370) (1.686, 1.499) (1.644, 1.657) (1.492, 1.727) (1.339, 1.650)
dots: (1.301, 1.479) (1.412, 1.340) (1.595, 1.339) (1.712, 1.482) (1.674, 1.667) (1.503, 1.755) (1.324, 1.676) (1.272, 1.485) (1.390, 1.321) (1.594, 1.310) (1.734, 1.463) (1.702, 1.672)
dots: (1.517, 1.779) (1.315, 1.703) (1.246, 1.494) (1.366, 1.307) (1.590, 1.283) (1.752, 1.443) (1.729, 1.672) (1.534, 1.800) (1.309, 1.729) (1.222, 1.507) (1.341, 1.297) (1.582, 1.257)
dots: (1.766, 1.421) (1.755, 1.669) (1.553, 1.819) (1.307, 1.755) (1.201, 1.522) (1.316, 1.290) (1.571, 1.234) (1.777, 1.398) (1.780, 1.663) (1.573, 1.834) (1.308, 1.781) (1.182, 1.539)
dots: (1.291, 1.286) (1.558, 1.212) (1.786, 1.374) (1.804, 1.655) (1.595, 1.847) (1.312, 1.806) (1.165, 1.558) (1.265, 1.286) (1.543, 1.191) (1.792, 1.349) (1.827, 1.643) (1.619, 1.858)
dots: (1.319, 1.831) (1.150, 1.579) (1.240, 1.287) (1.525, 1.173) (1.795, 1.323) (1.849, 1.630) (1.643, 1.866) (1.328, 1.855) (1.137, 1.602) (1.214, 1.292) (1.505, 1.156) (1.796, 1.297)
dots: (1.869, 1.613) (1.669, 1.872) (1.340, 1.878) (1.127, 1.625) (1.189, 1.299) (1.484, 1.141) (1.794, 1.271) (1.889, 1.595) (1.695, 1.875) (1.354, 1.901) (1.118, 1.651) (1.164, 1.308)
dots: (1.461, 1.127) (1.789, 1.244) (1.906, 1.575) (1.722, 1.876) (1.370, 1.922) (1.112, 1.677) (1.140, 1.320) (1.436, 1.116) (1.783, 1.218) (1.922, 1.553) (1.749, 1.874) (1.389, 1.942)
dots: (1.108, 1.704) (1.116, 1.334) (1.410, 1.107) (1.774, 1.192) (1.937, 1.530) (1.776, 1.871) (1.409, 1.961) (1.106, 1.731) (1.094, 1.350) (1.383, 1.099) (1.762, 1.167) (1.949, 1.505)
dots: (2.470, 1.502) (2.505, 1.588) (2.543, 1.474) (2.419, 1.544) (2.578, 1.579) (2.474, 1.433) (2.450, 1.626) (2.609, 1.490) (2.386, 1.483) (2.555, 1.648) (2.541, 1.400) (2.377, 1.601)
dots: (2.645, 1.562) (2.412, 1.404) (2.480, 1.688) (2.626, 1.424) (2.331, 1.523) (2.624, 1.653) (2.492, 1.351) (2.382, 1.671) (2.687, 1.505) (2.342, 1.420) (2.543, 1.722) (2.600, 1.355)
dots: (2.304, 1.592) (2.690, 1.618) (2.418, 1.333) (2.426, 1.735) (2.696, 1.427) (2.282, 1.473) (2.624, 1.722) (2.539, 1.301) (2.313, 1.674) (2.739, 1.550) (2.335, 1.352) (2.501, 1.776)
dots: (2.668, 1.345) (2.248, 1.553) (2.704, 1.685) (2.453, 1.274) (2.360, 1.753) (2.757, 1.460) (2.260, 1.407) (2.595, 1.785) (2.604, 1.275) (2.248, 1.649) (2.769, 1.613) (2.356, 1.284)
dots: (2.440, 1.811) (2.737, 1.362) (2.209, 1.494) (2.692, 1.756) (2.511, 1.231) (2.288, 1.745) (2.804, 1.514) (2.263, 1.334) (2.543, 1.837) (2.677, 1.272) (2.193, 1.601) (2.777, 1.687)
dots: (2.401, 1.225) (2.366, 1.824) (2.800, 1.403) (2.190, 1.420) (2.656, 1.822) (2.583, 1.207) (2.218, 1.713) (2.834, 1.586) (2.290, 1.261) (2.473, 1.873) (2.753, 1.294) (2.151, 1.533)
dots: (2.761, 1.765) (2.466, 1.178) (2.286, 1.814) (2.852, 1.464) (2.194, 1.340) (2.598, 1.879) (2.665, 1.204) (2.156, 1.659) (2.843, 1.668) (2.339, 1.195) (2.391, 1.888) (2.824, 1.338)
dots: (2.129, 1.452) (2.722, 1.839) (2.546, 1.150) (2.208, 1.781) (2.887, 1.542) (2.221, 1.258) (2.522, 1.921) (2.749, 1.225) (2.108, 1.587) (2.829, 1.754) (2.408, 1.140) (2.303, 1.881)
dots: (2.884, 1.403) (2.129, 1.363) (2.661, 1.905) (2.635, 1.142) (2.136, 1.726) (2.902, 1.632) (2.271, 1.182) (2.433, 1.944) (2.830, 1.269) (2.078, 1.499) (2.792, 1.839) (2.494, 1.103)
dots: (2.215, 1.850) (2.929, 1.486) (2.153, 1.272) (2.582, 1.957) (2.729, 1.158) (2.078, 1.650) (2.894, 1.727) (2.342, 1.117) (2.336, 1.943) (2.901, 1.335) (2.071, 1.402) (2.731, 1.916)
label middle: (1.5, 1) π turns
label middle: (2.5, 1) φ turns
```

Turning by $\varphi$ turns amounts to turning by $\varphi - 1$ of a turn, about $222.5$ degrees, or $137.5$ degrees the other way: this is the **golden angle**, which is found, roughly, in many plants. The spirals that can still be made out on the right join seeds whose ranks differ by 13, 21 or 34: these are denominators of convergents of $\varphi$. No plant computes anything. In 1992, Douady and Couder showed that this angle appears by itself when each new shoot settles where the previous ones repel it least.

## In short

- An irrational number is not the quotient of two integers; its decimals never become periodic, and its continued fraction never stops.
- The square root of a prime number is irrational, because an exponent cannot be both even and odd. So there are infinitely many irrational numbers, and the diagonal argument shows that there are even strictly more of them than rational ones.
- A transcendental number is a root of no non-zero polynomial with integer coefficients. That is the case of $e$, of $\pi$ and of almost all real numbers, but not of $\sqrt{2}$ or $\varphi$.
- Cutting a continued fraction gives the best approximations of a number, all the better when the next partial quotient is large.
- The golden ratio has nothing but 1s: it is the one that fractions approximate worst. In that sense, it is the most irrational of all, on a par with those whose expansion ends like its own.

## Sources

- The gists of the article: [Irrationality of Square Roots of Prime Numbers](https://gist.github.com/hafeedtech/419349b235fda7dc6f40f18752ff8ec4), [There are infinitely many primes](https://gist.github.com/hafeedtech/2b083eb4930f58ff37d33fc740eb54b6) and [Cantor's diagonal argument](https://gist.github.com/hafeedtech/a2dbca01978564ec5fc1605f2ab36185).
- G. H. Hardy and E. M. Wright, *An Introduction to the Theory of Numbers* (Oxford University Press), for continued fractions, Hurwitz's theorem and Liouville numbers.
- Ivan Niven, *A simple proof that π is irrational* (Bulletin of the American Mathematical Society, 1947), one page, with first-year integrals.
- Helmut Vogel, *A better way to construct the sunflower head* (Mathematical Biosciences, 1979), and Stéphane Douady and Yves Couder, *Phyllotaxis as a physical self-organized growth process* (Physical Review Letters, 1992).
- Andrew Sutherland, [Schanuel's conjecture: verification status](https://math.mit.edu/~drew/schanuel/) (December 2026), and the [OpenAI repository](https://github.com/openai/math) that holds the announced proof.
