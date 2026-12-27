An image of 8 by 8 pixels is 64 numbers. For a handwritten digit, most of them are useless: the edges are often blank, and a pixel looks like its neighbours. With 16 well-chosen numbers, we can rebuild an image in which the digit is still recognisable. The whole question lies in "well-chosen".

Answering it has been the job of **principal component analysis** (PCA, known in French as ACP, for *analyse en composantes principales*) since 1901. It is a method of **dimensionality reduction**: it describes the same data with fewer numbers. It looks for the directions along which data vary most, keeps the first ones and forgets the others. We will build it on five students and two grades, where everything can be computed by hand, then on ten students and three grades, after a refresher on the statistics and linear algebra it needs. Then we will apply it to 342 penguins and to 1797 handwritten digits. All the code is [on GitHub](https://github.com/hafeedtech/hafeed.tech/tree/main/packages/pca), the model of the digits is [on Hugging Face](https://huggingface.co/hafeedtech/pca-digits), and an [interactive demo](https://huggingface.co/spaces/hafeedtech/pca) lets you look for the axis yourself and rebuild digits.

## Five students, two grades

Here are the grades of five students, out of 20, in mathematics and in physics:

| Student | Mathematics | Physics |
| --- | --- | --- |
| A | 8 | 9 |
| B | 10 | 12 |
| C | 12 | 10 |
| D | 14 | 10 |
| E | 16 | 14 |

Suppose we may keep only **one number** per student. Which one? The mathematics grade alone forgets physics. The average of the two is an idea, but why give them the same weight?

A good summary must tell the students apart as much as possible. If they all got nearly the same number, it would say nothing about them. So we must look for the combination of the two grades that **spreads** the students the most. To find it, we have to measure a spread, then describe a direction: some statistics, then some linear algebra.

## A refresher on probability and statistics

### The mean and the expected value

The **mean** of $n$ values is their sum divided by how many they are:

$$
\bar{x} = \frac{1}{n} \sum_{i=1}^{n} x_i
$$

Here, $\bar{x} = 12$ in mathematics and $\bar{y} = 11$ in physics.

In probability, we do not start from a list of values but from a **random variable** $X$, a number that depends on chance. Its **expected value** $E(X)$ is the average of its possible values, each counted according to its probability. For a fair die, it is $3.5$. Probability describes the mechanism; statistics only sees a **sample** of it and tries to work back to the mechanism: $\bar{x}$ is an estimate of $E(X)$, and a better one as $n$ grows.

### The variance and the standard deviation

The **variance** measures the spread: it is the mean of the squared deviations from the mean. Squaring keeps positive and negative deviations from cancelling out. For a random variable, then for a sample:

$$
\begin{aligned}
\operatorname{Var}(X) &= E\left( \left(X - E(X)\right)^2 \right) \\
s_x^2 &= \frac{1}{n - 1} \sum_{i=1}^{n} (x_i - \bar{x})^2
\end{aligned}
$$

Why $n - 1$ and not $n$? Because $\bar{x}$ is computed from the same values, and so falls a little too close to them: dividing by $n$ would underestimate the variance on average. Dividing by $n - 1$ corrects exactly that bias. For PCA, this choice does not change the axes, only the scale of the variances.

In mathematics, the deviations from the mean are $-4$, $-2$, $0$, $2$ and $4$. Their squares add up to 40, and the variance is $\frac{40}{4} = 10$. In physics, the deviations are $-2$, $1$, $-1$, $-1$ and $3$, and the variance is $\frac{16}{4} = 4$. The **standard deviation** is the square root of the variance; it has the same unit as the data, about $3.2$ points in mathematics and $2$ in physics.

### The normal distribution, to see these numbers

Many quantities are spread roughly along a bell-shaped curve: the **normal distribution**, or Gaussian. Two numbers describe it completely, its expected value $\mu = E(X)$ and its variance $\sigma^2 = \operatorname{Var}(X)$:

$$
f(x) = \frac{1}{\sigma \sqrt{2\pi}} \exp\left( -\frac{(x - \mu)^2}{2\sigma^2} \right)
$$

This **density** does not give the probability of a value, but that of an interval: it is the area under the curve between its two ends. The total area is 1. Suppose that the mathematics grades follow this distribution, and let us estimate $\mu$ by the mean, 12, and $\sigma^2$ by the variance, 10:

```plot title="The mean and the standard deviation on a Gaussian" alt="A bell-shaped curve, with the mathematics grade across, from 2 to 22, and the density upwards. Its top, at about 0.126, is above the mean, 12, marked by a vertical line. Two horizontal double arrows start from the mean and reach the curve, one on the left, at 8.8, the other on the right, at 15.2: each measures one standard deviation, 3.2. Between these two values, the area under the curve is tinted; it is 68% of the total area. On the axis, five full dots mark the grades of the students: 8, 10, 12, 14 and 16. Three are in the tinted part."
size: 640 360
x: 2 22 | mathematics grade
y: 0 0.15 | density
xticks: 4 8.838=8.8 12 15.162=15.2 20
yticks: 0 0.05 0.1
area: exp(-(x - 12)^2 / 20) / sqrt(20 * pi) | 8.838 15.162
vline dotted: 12
curve: exp(-(x - 12)^2 / 20) / sqrt(20 * pi)
span: (8.838, 0.0765) (12, 0.0765)
span: (12, 0.0765) (15.162, 0.0765)
dots: (8, 0) (10, 0) (12, 0) (14, 0) (16, 0)
label middle: (12, 0.137) mean: 12
label end: (8.3, 0.0765) std. dev.: 3.2
label: (15.7, 0.0765) std. dev.: 3.2
label middle: (12, 0.03) 68% of the area
```

The curve is the assumed mechanism, the five dots are the sample. The expected value is the centre of the bell. The standard deviation goes from the centre to the inflection point, where the curve stops bending downwards and starts to bend upwards: it is the length of each arrow. The tinted area is the probability of being less than one standard deviation away from the centre, which here means a grade between 8.8 and 15.2. It is about 68% on any Gaussian, and 95% within two standard deviations.

The variance sets the width. As the area remains equal to 1, a wider bell is also a lower one:

```plot title="Two variances, two widths" alt="Two bell-shaped curves, with the grade across and the density upwards. That of physics, dashed, is centred on 11; its variance is 4, and it is narrow and high, with a top at about 0.2. That of mathematics, in a solid line, is centred on 12; its variance is 10, and it is wider and lower, with a top at about 0.126."
size: 640 360
x: 2 22 | grade
y: 0 0.22 | density
xticks: 4 8 12 16 20
yticks: 0 0.1 0.2
curve: exp(-(x - 12)^2 / 20) / sqrt(20 * pi)
curve dashed: exp(-(x - 11)^2 / 8) / sqrt(8 * pi)
label: (12.6, 0.18) physics
label: (15.3, 0.09) mathematics
```

The Gaussian is only a picture here. Grades never follow it exactly, if only because they stop at 0 and at 20. PCA does not assume it either: it only uses the means, the variances and the covariances.

### The covariance and the correlation

The **covariance** says whether two variables vary together. For each student, we multiply the two deviations from the mean:

$$
s_{xy} = \frac{1}{n - 1} \sum_{i=1}^{n} (x_i - \bar{x})(y_i - \bar{y})
$$

The product is positive when a student is on the same side of the mean in both subjects, negative when they are on opposite sides, and zero when they are at the mean in one of the two, like C. Here, the sum is $8 - 2 + 0 - 2 + 12 = 16$ and the covariance is 4: those who are good at mathematics tend to be good at physics.

A covariance depends on the units. Divided by both standard deviations, it becomes the **correlation**, which has none and stays between -1 and 1:

$$
r = \frac{s_{xy}}{s_x\,s_y} = \frac{4}{\sqrt{10} \times \sqrt{4}} \approx 0.63
$$

With two variables, the Gaussian becomes a hill. Seen from above, its contour lines are ellipses, drawn here with the means, the variances and the covariance of our students:

```plot title="The covariance, seen from above" alt="The five students, with mathematics across and physics upwards. Two dotted lines go through the means, 12 and 11, and cut the plane into four quarters. The top right and bottom left quarters carry a plus sign, the other two a minus sign. A and E are in the positive quarters, B and D in the negative ones, C is on the vertical line. Two nested ellipses, centred on the mean point, lean towards the top right."
size: 520 440
x: 4 20 | mathematics
y: 4 18 | physics
xticks: 4 8 12 16 20
yticks: 4 8 11 14 18
vline dotted: 12
hline dotted: 11
curve: 11 + 0.4 * (x - 12) + sqrt(2.4 - 0.24 * (x - 12)^2) | 8.838 15.162
curve: 11 + 0.4 * (x - 12) - sqrt(2.4 - 0.24 * (x - 12)^2) | 8.838 15.162
curve: 11 + 0.4 * (x - 12) + sqrt(9.6 - 0.24 * (x - 12)^2) | 5.676 18.324
curve: 11 + 0.4 * (x - 12) - sqrt(9.6 - 0.24 * (x - 12)^2) | 5.676 18.324
dots: (8, 9) (10, 12) (12, 10) (14, 10) (16, 14)
label: (8.3, 8.6) A
label end: (9.7, 12.4) B
label: (12.3, 9.6) C
label: (14.3, 9.6) D
label: (16.3, 14.4) E
label middle: (19, 17) +
label middle: (5, 5) +
label middle: (5, 17) −
label middle: (19, 5) −
```

The signs are those of the product of the two deviations: A and E pull the covariance up, B and D pull it down. The ellipse leans because the covariance is not zero. With a correlation of zero, its axes would be parallel to those of the plot; with a correlation of 1, it would flatten into a segment. Its long axis is precisely what PCA is going to look for.

Two correlated variables partly repeat each other. That repetition is what PCA exploits: without it, two variables would have nothing to share.

### The covariance matrix

We put everything in one table: the variances on the diagonal, the covariances elsewhere. This is the **covariance matrix**:

$$
C = \begin{pmatrix} s_x^2 & s_{xy} \\ s_{xy} & s_y^2 \end{pmatrix} = \begin{pmatrix} 10 & 4 \\ 4 & 4 \end{pmatrix}
$$

With $d$ variables, it has $d$ rows and $d$ columns. It is **symmetric**, since the covariance of $x$ and $y$ is that of $y$ and $x$. In Python, without a library:

```python title="packages/pca/src/pca/by_hand.py"
def dot(a, b):
    return sum(x * y for x, y in zip(a, b, strict=True))


def center(points):
    """The mean of each variable, and the points seen from there."""
    means = [sum(column) / len(points) for column in zip(*points, strict=True)]
    centered = [
        [value - mean for value, mean in zip(point, means, strict=True)]
        for point in points
    ]
    return means, centered


def covariance(centered):
    """How each pair of variables varies together: a symmetric matrix."""
    columns = list(zip(*centered, strict=True))
    return [[dot(a, b) / (len(centered) - 1) for b in columns] for a in columns]
```

The function `center` moves the origin to the mean point: each student is now described by their deviations from the mean. PCA always starts there.

### Ten students, three subjects

Let us add five students, F to J, and a third subject, French:

| Student | Maths | Physics | French |
| --- | --- | --- | --- |
| A | 8 | 9 | 14 |
| B | 10 | 12 | 9 |
| C | 12 | 10 | 14 |
| D | 14 | 10 | 15 |
| E | 16 | 14 | 11 |
| F | 6 | 8 | 9 |
| G | 12 | 14 | 15 |
| H | 13 | 10 | 7 |
| I | 14 | 11 | 13 |
| J | 15 | 12 | 13 |

What makes the matrix larger? Not the students. With ten students and two subjects, it still has two rows and two columns, and the new grades are chosen so that it does not even change. More students give a better estimate, not a larger matrix. It is the third **subject** that adds a row and a column. Writing $z$ for the French grade, whose mean is 12:

$$
\begin{aligned}
C &= \begin{pmatrix} s_x^2 & s_{xy} & s_{xz} \\ s_{xy} & s_y^2 & s_{yz} \\ s_{xz} & s_{yz} & s_z^2 \end{pmatrix} \\
&= \begin{pmatrix} 10 & 4 & 2 \\ 4 & 4 & 1 \\ 2 & 1 & 8 \end{pmatrix}
\end{aligned}
$$

The three variances are on the diagonal: 10, 4 and 8. Each pair of subjects has its covariance, written twice. The top left corner is the matrix we had before. French varies almost as much as mathematics, but has little to do with it: the correlation is only $\frac{2}{\sqrt{10} \times \sqrt{8}} \approx 0.22$.

We will keep the small matrix for the computations by hand, and come back to the large one when the algorithm is written.

## A refresher on linear algebra

### Vectors, dot product and projection

A student is a point of the plane, or a **vector**: a list of two numbers. In the same way, an image of 64 pixels is a vector of $\mathbb{R}^{64}$. Nobody can draw that space, but the formulas are the same there as in the plane. The **dimension** of a space is the number of coordinates it takes to place a point in it: 2 for the plane, 64 for the space of the images.

The **dot product** of two vectors multiplies their coordinates pair by pair and adds up the results. The **norm** of a vector is its length, given by the Pythagorean theorem:

$$
\begin{aligned}
u \cdot v &= \sum_{j=1}^{d} u_j v_j \\
\lVert u \rVert &= \sqrt{u \cdot u}
\end{aligned}
$$

Two vectors are **perpendicular**, or orthogonal, when their dot product is zero. A vector of length 1 is called a **unit** vector: all it does is point in a direction.

That is all we need to project. If $u$ is a unit vector, the number $u \cdot v$ says how far $v$ goes in the direction $u$, and the point $(u \cdot v)\,u$ is the shadow of $v$ on the axis, its orthogonal **projection**. To project is to sum up a vector in a single number.

### Matrices

A **matrix** is a table of numbers, and above all a transformation: multiplied by a vector, it gives another one. Each coordinate of the result is the dot product of a row of the matrix with the vector. Let us try our covariance matrix on two vectors:

$$
\begin{aligned}
\begin{pmatrix} 10 & 4 \\ 4 & 4 \end{pmatrix} \begin{pmatrix} 1 \\ 0 \end{pmatrix} &= \begin{pmatrix} 10 \\ 4 \end{pmatrix} \\
\begin{pmatrix} 10 & 4 \\ 4 & 4 \end{pmatrix} \begin{pmatrix} 2 \\ 1 \end{pmatrix} &= \begin{pmatrix} 24 \\ 12 \end{pmatrix} = 12 \begin{pmatrix} 2 \\ 1 \end{pmatrix}
\end{aligned}
$$

The **transpose** $A^\top$ of a matrix swaps its rows and its columns. As a vector is a column, $u^\top v$ is another way to write the dot product $u \cdot v$.

### Eigenvalues and eigenvectors

The second result is remarkable. The vector $(1, 0)$ changed direction, but $(2, 1)$ kept its own: the matrix only made it longer, twelve times. A non-zero vector that the matrix merely stretches is an **eigenvector**, and the factor is its **eigenvalue**:

$$
C\,u = \lambda\,u
$$

To find them, we write that $C - \lambda I$ crushes the vector $u$ to zero, where $I$ is the identity matrix, which changes nothing. That requires its determinant to be zero. For a matrix with two rows, it is the product of the two numbers on the diagonal, minus the product of the other two:

$$
\begin{aligned}
(10 - \lambda)(4 - \lambda) - 4 \times 4 &= 0 \\
\lambda^2 - 14\lambda + 24 &= 0 \\
(\lambda - 12)(\lambda - 2) &= 0
\end{aligned}
$$

So the eigenvalues are $\lambda_1 = 12$ and $\lambda_2 = 2$. The matching eigenvectors, brought back to length 1, are:

$$
\begin{aligned}
e_1 &= \frac{1}{\sqrt{5}} \begin{pmatrix} 2 \\ 1 \end{pmatrix} \approx \begin{pmatrix} 0.894 \\ 0.447 \end{pmatrix} \\
e_2 &= \frac{1}{\sqrt{5}} \begin{pmatrix} -1 \\ 2 \end{pmatrix} \approx \begin{pmatrix} -0.447 \\ 0.894 \end{pmatrix}
\end{aligned}
$$

They are perpendicular, and that is no accident. The **spectral theorem** says that every real symmetric matrix with $d$ rows has $d$ unit eigenvectors, each perpendicular to all the others. They form a new frame of the space, rotated from the old one. This is the result we will accept without proof here.

## PCA: looking for the longest axis

### The variance along a direction

Back to the first question, with a change of notation: $x_i$ now stands for the whole student, the vector of their grades, and $\bar{x}$ for the mean point, $(12, 11)$. The variances $s_x^2$ and $s_y^2$ are still those of the two subjects. Summing up a student $x_i$ in one number means choosing a unit direction $u$ and taking the projection, the **score** of the student:

$$
t_i = u \cdot (x_i - \bar{x})
$$

What is the variance of the scores? Their mean is zero, since the data are centred. Expanding the squares brings back the variances and the covariance:

$$
\begin{aligned}
\frac{1}{n - 1} \sum_{i=1}^{n} t_i^2 &= s_x^2\,u_1^2 + 2\,s_{xy}\,u_1 u_2 + s_y^2\,u_2^2 \\
&= u^\top C\,u
\end{aligned}
$$

So the covariance matrix does not only hold the variance of the two grades: it gives that of **all** their combinations. Let us turn the axis by half a turn and watch:

```plot title="The variance of the scores by the angle of the axis" alt="A wave-shaped curve, for an angle from 0 to 180 degrees. The variance starts at 10 at 0 degrees, which is the axis of mathematics, climbs to its maximum, 12, near 27 degrees, goes down to 4 at 90 degrees, the axis of physics, reaches its minimum, 2, near 117 degrees, then climbs back to 10 at 180 degrees."
size: 640 360
x: 0 180 | angle of the axis, in degrees
y: 0 14 | variance
xticks: 0 45 90 135 180
yticks: 0 2 4 10 12
curve: 7 + 3 * cos(pi * x / 90) + 4 * sin(pi * x / 90)
dots: (26.57, 12) (116.57, 2)
dots open: (0, 10) (90, 4)
label: (31, 12.7) first axis
label middle: (116.57, 0.7) second axis
label: (4, 8.8) mathematics
label: (94, 4.3) physics
```

The maximum is 12, the minimum is 2. They are the eigenvalues.

### Why the eigenvectors

We sort the eigenvalues from the largest to the smallest. As the eigenvectors $e_1, \dots, e_d$ form a frame, any unit direction can be written in it: $u = a_1 e_1 + \dots + a_d e_d$, with $a_1^2 + \dots + a_d^2 = 1$. Each eigenvector is merely stretched by $C$, and the products of two different eigenvectors are zero. What remains is:

$$
\begin{aligned}
\forall u, \quad \lVert u \rVert = 1 \implies u^\top C\,u &= \sum_{j=1}^{d} \lambda_j a_j^2 \\
&\leq \lambda_1 \sum_{j=1}^{d} a_j^2 = \lambda_1
\end{aligned}
$$

No direction does better than $\lambda_1$, and $u = e_1$ reaches it. **The first axis is the eigenvector of the largest eigenvalue, and that value is the variance it carries.** The same reasoning, restricted to the directions perpendicular to $e_1$, gives $e_2$ for the second axis, and so on.

This is where the method gets its name. The scores along the first axis form a new variable, the first **principal component**; those along the second form the second one. The axis itself is often called a "component" too. We will say "axis" for the direction and "score" for the number. To reduce the dimension is to keep the first axes, and one score per axis.

The sum of the eigenvalues equals the sum of the original variances: here, $12 + 2 = 10 + 4 = 14$. PCA neither creates nor loses variance, it shares it out differently. The first axis carries $\frac{12}{14} \approx 86$% of it, against 71% for the mathematics grade alone.

```plot title="The five students and their first axis" alt="A cloud of five points, with mathematics across and physics upwards. A rising line goes through the mean point (12, 11), with a slope of one half. From each student, a dotted segment perpendicular to the line meets it at a hollow point, their projection. Student A, at (8, 9), is exactly on the line. The projections of the others are (10.8, 10.4), (11.6, 10.8), (13.2, 11.6) and (16.4, 13.2)."
size: 480 400
x: 6 18 | mathematics
y: 6 16 | physics
xticks: 8 10 12 14 16
yticks: 8 10 12 14
curve: 11 + (x - 12) / 2
line dotted: (10, 12) (10.8, 10.4)
line dotted: (12, 10) (11.6, 10.8)
line dotted: (14, 10) (13.2, 11.6)
line dotted: (16, 14) (16.4, 13.2)
dots: (8, 9) (10, 12) (12, 10) (14, 10) (16, 14)
dots open: (10.8, 10.4) (11.6, 10.8) (13.2, 11.6) (16.4, 13.2)
label: (7.7, 9.5) A
label: (9.7, 12.6) B
label: (11.9, 9.2) C
label: (13.9, 9.2) D
label: (15.7, 14.6) E
```

### To spread the most is to lose the least

The question can be asked the other way round: which axis distorts the data least when they are projected onto it? The answer is the same. The mean point, a student and their projection make a right triangle. Writing $r_i$ for the distance from the student to the axis, Pythagoras gives:

$$
\lVert x_i - \bar{x} \rVert^2 = t_i^2 + r_i^2
$$

The left-hand side does not depend on the axis. When the sum of the $t_i^2$ goes up, that of the $r_i^2$ goes down by as much. To maximise the variance kept is to minimise the error. That is in fact how Karl Pearson states the problem in 1901: find the line or the plane that passes closest to a cloud of points. Harold Hotelling comes to the method again in 1933, through the variance, and gives it its name.

This is not a linear regression. A regression measures the error vertically, because it predicts one variable from the other. PCA measures it at a right angle to the axis: both grades play the same part.

## Writing the algorithm

We still have to find the eigenvectors without solving an equation of degree $d$. The method of **power iteration** fits in one sentence: take a random vector, multiply it by the matrix, bring it back to length 1, start again.

Starting from $(1, 0)$, we get (0.928, 0.371), then (0.901, 0.435), then (0.895, 0.445). The eigenvector $e_1$ is already taking shape. The reason: at each multiplication, the part along $e_1$ is stretched 12 times and the one along $e_2$ only twice. The gap between them widens by a factor of 6 at every turn.

```python title="packages/pca/src/pca/by_hand.py"
def normalize(u):
    length = math.sqrt(dot(u, u))
    if length == 0:
        raise ValueError("there is no variance left to look for")
    return [value / length for value in u]


def longest_axis(matrix, tolerance=1e-12, limit=10_000):
    """Apply the matrix to a vector until its direction stops changing."""
    draw = random.Random(0)
    u = normalize([draw.gauss(0, 1) for _ in matrix])
    for _ in range(limit):
        previous, u = u, normalize(times(matrix, u))
        if math.dist(u, previous) < tolerance:
            break
    # u and -u are the same axis: we keep the one whose largest number is
    # positive.
    if max(u, key=abs) < 0:
        u = [-value for value in u]
    return variance_along(matrix, u), u
```

The start is drawn at random for a good reason: a vector chosen in advance could be perpendicular to the axis we are after, and never reach it. The seed of the draw is fixed, so that the program always prints the same thing. The final sign is a convention, since $u$ and $-u$ name the same axis.

For the next axis, we take the variance already found out of the matrix, then run the same search again:

$$
C' = C - \lambda_1\,e_1 e_1^\top
$$

Mind the order: $e_1^\top e_1$ is a number, but $e_1 e_1^\top$ is a matrix, in which each entry is the product of two coordinates of $e_1$.

```python title="packages/pca/src/pca/by_hand.py"
def without(matrix, variance, u):
    """The matrix once the variance along the axis u is taken out."""
    return [
        [c - variance * a * b for c, b in zip(row, u, strict=True)]
        for row, a in zip(matrix, u, strict=True)
    ]


def fit(points, k):
    means, centered = center(points)
    matrix = covariance(centered)
    total = sum(row[i] for i, row in enumerate(matrix))
    axes, variances = [], []
    for _ in range(k):
        variance, u = longest_axis(matrix)
        if variance < 1e-12 * total:  # what is left is rounding
            raise ValueError("there is no variance left to look for")
        axes.append(u)
        variances.append(variance)
        matrix = without(matrix, variance, u)
    return PCA(means, axes, variances)
```

What remains is to go from the data to the scores, and from the scores to the data. To come back, we start from the mean and add each axis multiplied by its score:

$$
x_i \approx \bar{x} + \sum_{j=1}^{k} t_{ij}\,e_j
$$

```python title="packages/pca/src/pca/by_hand.py"
def project(pca, points):
    """From d variables to k scores, one per axis."""
    return [
        [
            dot([v - m for v, m in zip(point, pca.means, strict=True)], u)
            for u in pca.axes
        ]
        for point in points
    ]


def rebuild(pca, scores):
    """From k scores back to d variables, as well as they allow."""
    return [
        [
            mean + dot(row, [u[i] for u in pca.axes])
            for i, mean in enumerate(pca.means)
        ]
        for row in scores
    ]
```

With all $d$ axes, we get the data back, up to rounding. With $k$ axes, we lose what the others carried. If one variable is an exact linear combination of the others, there are fewer than $d$ axes to find: past them only rounding is left, and `fit` stops with an error. Here is the result for our students:

```text title="uv run python -m pca.by_hand"
means  [12.0, 11.0]
covariance  [[10.0, 4.0], [4.0, 4.0]]
axis 1  [0.894, 0.447]  variance 12.00  85.7 %
axis 2  [-0.447, 0.894]  variance  2.00  14.3 %
(8, 9)    score  -4.47  back to (8.0, 9.0)
(10, 12)  score  -1.34  back to (10.8, 10.4)
(12, 10)  score  -0.45  back to (11.6, 10.8)
(14, 10)  score   1.34  back to (13.2, 11.6)
(16, 14)  score   4.92  back to (16.4, 13.2)
```

Student A comes back intact, because they were on the axis. Student B, better at physics than at mathematics, comes back with 10.8 and 10.4: what was particular about them was on the axis we gave up.

The first score looks like a weighted average of the two grades, in which mathematics counts double. It is a "general level". The second sets physics against mathematics: it is a "profile". Nobody asked for these two notions, but beware: PCA gives axes, and we are the ones who name them.

### From three subjects to two numbers

Back to the ten students. With three subjects, the equation of the eigenvalues is of degree 3, but the algorithm does not change:

```text title="uv run python -m pca.three_grades"
axis 1  [0.816, 0.408, 0.408]  variance 13.00  59.1 %
axis 2  [-0.365, -0.183, 0.913]  variance  7.00  31.8 %
axis 3  [-0.447, 0.894, 0.000]  variance  2.00   9.1 %
A (8, 9, 14)    scores -3.27  3.65  back to ( 8.0,  9.0, 14.0)
B (10, 12, 9)   scores -2.45 -2.19  back to (10.8, 10.4,  9.0)
C (12, 10, 14)  scores  0.41  2.01  back to (11.6, 10.8, 14.0)
D (14, 10, 15)  scores  2.45  2.19  back to (13.2, 11.6, 15.0)
E (16, 14, 11)  scores  4.08 -2.92  back to (16.4, 13.2, 11.0)
F (6, 8, 9)     scores -7.35  0.00  back to ( 6.0,  8.0,  9.0)
G (12, 14, 15)  scores  2.45  2.19  back to (13.2, 11.6, 15.0)
H (13, 10, 7)   scores -1.63 -4.75  back to (12.4, 11.2,  7.0)
I (14, 11, 13)  scores  2.04  0.18  back to (13.6, 11.8, 13.0)
J (15, 12, 13)  scores  3.27 -0.37  back to (14.8, 12.4, 13.0)
```

The eigenvalues are 13, 7 and 2, and their sum is indeed $10 + 4 + 8 = 22$. The first axis has three positive coordinates: it is a general level again. The second sets French against the two scientific subjects. The third is the "profile" we met before, physics against mathematics, and it now carries only 9% of the variance. Without it, we go from dimension 3 to dimension 2. Two numbers per student still keep $\frac{20}{22} \approx 91$% of the variance, and the class fits in one drawing:

```plot title="Ten students, three subjects, two numbers" alt="Ten points, with the score on axis 1, the general level, across and the score on axis 2, French against science, upwards. F is alone on the far left, at (-7.3, 0). A is at the top left, at (-3.3, 3.7), and E at the bottom right, at (4.1, -2.9). H is at the very bottom, at (-1.6, -4.7). D and G are one and the same point, at (2.4, 2.2)."
size: 640 480
x: -8.5 6 | axis 1 (59%)
y: -6 5 | axis 2 (32%)
xticks: -8 -4 0 4
yticks: -4 0 4
dots: (-3.27, 3.65) (-2.45, -2.19) (0.41, 2.01) (2.45, 2.19) (4.08, -2.92) (-7.35, 0) (-1.63, -4.75) (2.04, 0.18) (3.27, -0.37)
label middle: (-3.27, 4.35) A
label middle: (-2.45, -1.49) B
label middle: (0.41, 2.71) C
label middle: (2.45, 2.89) D, G
label middle: (4.08, -2.22) E
label middle: (-7.35, 0.7) F
label middle: (-1.63, -4.05) H
label middle: (2.04, 0.88) I
label middle: (3.5, -1.07) J
```

One glance shows that F has the lowest level, and that A is better at French than at science. It also shows what gets lost. D and G are at the same point, although D has 14 and 10 in the two scientific subjects, and G has 12 and 14: what separates them is entirely on the third axis.

## Penguins: mind the units

On to real data. The [Palmer Penguins](https://doi.org/10.5281/zenodo.3960218) dataset describes 344 penguins of three species, observed in the Palmer Archipelago, in Antarctica. We keep the 342 that were measured. For each one, we know the length and the depth of the bill, the length of the flipper and the body mass. Can these four measurements be summed up in two numbers? Let us apply PCA as it is, then after a correction that we are about to explain:

```text title="uv run python -m pca.penguins"
raw             bill length   bill depth      flipper    body mass
axis 1 99.99 %        0.004       -0.001        0.015        1.000
axis 2  0.01 %        0.308       -0.090        0.947       -0.016
standardized    bill length   bill depth      flipper    body mass
axis 1 68.84 %        0.455       -0.400        0.576        0.548
axis 2 19.31 %        0.597        0.798        0.002        0.084
```

The first result looks wonderful: a single axis keeps 99.99% of the variance! It is worthless. That axis is the mass, and almost nothing else. It is in grams, and its standard deviation is 802; that of the depth of the bill, in millimetres, is 2. Its variance crushes the others for a mere question of units. Put the mass in kilograms: it is the one that vanishes, and the axis becomes nearly the length of the flipper, with 92% of the variance. The penguins themselves have not changed.

The correction is to **standardize**: we divide each variable by its standard deviation, after centring it.

$$
z = \frac{x - \bar{x}}{s_x}
$$

Each variable then has a variance of 1 and starts with the same weight. The covariance matrix becomes the matrix of correlations. The first axis now carries only 69% of the variance, but it says something: it gathers the flipper, the mass and the length of the bill, and counts the depth of the bill as a negative. It is roughly the size of the penguin. The second axis is the size of the bill, length and depth together, almost without the flipper or the mass.

```plot title="342 penguins summed up in two numbers" alt="A cloud of 342 points, with the score on axis 1 across and the score on axis 2 upwards. The gentoo penguins, as full dots, form a group of their own on the right, around (2.0, -0.4). The Adelie penguins, as full dots, are on the left, around (-1.5, -0.1). The chinstrap penguins, as hollow dots, are above them, around (-0.4, 1.0), and the two groups partly overlap."
size: 640 560
x: -3.25 4.25 | axis 1 (69% of the variance)
y: -2.75 3.25 | axis 2 (19%)
xticks: -2 0 2 4
yticks: -2 -1 0 1 2 3
dots: (-1.8, 0) (-1.3, -0.4) (-1.4, -0.2) (-1.9, 0) (-1.9, 0.8) (-1.8, -0.4) (-0.8, 0.5) (-1.8, -0.8) (-1.2, 1) (-1.7, -0.8) (-1.7, -0.7) (-1.8, -0.2) (-1.9, 1) (-1.6, 0.6) (-1.7, -0.6) (-1.6, 0.1) (-0.8, 1.3) (-2.3, -0.6) (-1, 2) (-2.4, -0.3) (-2.1, -0.1) (-1.8, -0.1) (-1.5, -0.3) (-1.6, -0.6) (-1.9, -0.3) (-1.8, 0.2) (-1.7, -0.2) (-2.7, -0.2) (-1.7, 0.3) (-1.9, -0.8) (-1.9, -0.4) (-1.6, -0.3) (-1.5, 0.3) (-1.4, -1) (-1.4, 1.1) (-2.4, 0.1) (-1.1, 0.4) (-1, 0.1) (-2.3, -0.4) (-0.6, 1.1) (-2, -1) (-0.9, 0.2) (-1.9, 0.4) (-2.6, -0.1) (-1.8, -0.6) (-1.4, 1.5) (-1.1, 0.3) (-0.8, 0.7) (-2.4, -0.8) (-1.3, 0.3) (-1.5, -0.5) (-1.2, 0.3) (-2.2, -1.2) (-1.5, 0) (-2, -1.1) (-1.1, 1.3) (-1.6, -0.8) (-0.9, 0.1) (-2.2, -1) (-1.3, -1.4) (-1.2, 0.5) (-1.8, -1.2) (-0.6, 0.7) (-2.1, -0.5) (-1.3, 0) (-1, -0.5) (-0.4, 0.9) (-0.6, 0.4) (-0.9, -0.5) (-1.9, 0.1) (-1.4, -1.3) (-0.9, 0.6) (0, 0.1) (-1.5, -0.1) (-1.6, 0.9) (-1.8, 0.1) (-1.8, -0.3) (-1.5, 0.2) (-1.3, -0.6) (-0.2, 0.1) (-2, -1.2) (-1, -0.1) (-1.9, -0.9) (-0.3, 0.4) (-1.6, -0.1) (-0.7, 0.2) (-2.5, -1.7) (-1.6, -0.7) (-1.8, -1.3) (-1.5, 0.5) (-2, -0.2) (-0.8, -0.6) (-1.7, 0.5) (-2, -0.8) (-0.2, 0.7) (-0.7, -0.9) (-0.6, 1.5) (-0.7, 0.8) (-1.7, 0.9) (-0.6, 0.3) (-1.7, -1.1) (-1.6, 0.2) (-1.9, -1.6) (-0.9, 0.4) (-1.6, -0.5) (-0.6, 0.2) (0.1, 0.3) (-1.7, -0.4) (-1.1, 0.7) (-1.7, -0.3) (-0.7, -0.1) (-1.7, -0.5) (-1, -0.2) (-1.1, 0.8) (-1.6, -1.1) (-0.8, -0.2) (-1.2, -0.5) (-1.4, -0.4) (-2, -2.1) (-1.7, -1) (-1.1, 0.1) (-2.1, -0.4) (-1.5, -0.7) (-1.3, -0.3) (-1.6, -0.9) (1.6, -1.3) (2.9, 0.5) (1.6, -0.7) (2.6, 0) (2.2, -0.5) (1.6, -1.2) (1.5, -0.8) (2, -0.3) (1.2, -1.6) (1.8, -0.3) (1.3, -1.7) (2.2, 0.3) (1.7, -1.2) (2.5, -0.4) (1, -0.8) (2.5, 0.2) (0.9, -1.7) (3.1, 0) (2.5, -0.2) (2.8, -0.3) (1.8, -0.9) (1.4, -0.8) (1.6, -0.2) (1.9, -1.7) (1.8, -0.5) (1.2, -1.1) (2.3, -0.3) (1.6, -0.6) (2.6, 0.1) (2.2, -0.3) (1.2, -1.3) (1.5, -0.9) (3.8, 1.9) (2.1, 0.3) (1.6, -1.5) (1.5, 0.2) (1.1, -1.4) (1.8, 0.1) (0.7, -1.6) (2.7, 0.3) (1.3, -1.2) (1.9, -0.2) (2.6, 0.4) (1.8, -1.3) (2.6, 0.3) (2, -1.4) (1.7, -0.3) (1.6, -0.8) (2.5, -0.6) (1.2, -1) (2.5, -0.1) (1.9, -0.8) (1, -1.3) (1.9, -0.6) (0.9, -1.1) (2.8, 0.1) (1.1, -1.2) (1.5, -1.1) (3.4, 0.7) (2.8, 0.7) (2.9, 0.4) (2.8, 0) (1.7, -0.4) (1.9, -0.3) (2.1, -0.1) (2, -0.6) (1.6, -0.5) (2.9, 0.2) (2.8, 0.6) (2.4, 0) (1.7, -0.5) (2.7, 0.4) (2.5, 0.3) (2.6, 1) (2.7, -0.3) (2.8, 1) (1.9, -0.4) (2.1, -0.6) (1.3, -0.6) (2.4, 0.6) (3.1, 1.4) (1.7, -0.2) (2.9, -0.2) (1.9, -0.9) (1.9, 0) (1, -1.2) (2.7, 0.6) (1.1, -1.3) (2, -0.2) (2.1, 0) (3.1, 0.3) (1.2, -0.8) (2.9, 0.6) (1.6, -1) (3.5, 0.9) (1.5, -0.4) (2, -1) (1.8, -0.8) (2.8, 0.3) (1.7, -0.7) (2, 0.4)
dots open: (-0.8, 0.5) (-0.4, 1.6) (-0.5, 1.6) (-1.2, 0.7) (-0.3, 2) (-0.3, 0.4) (-1.6, 0.6) (-0.1, 1.2) (-0.5, 0.9) (-0.4, 1.9) (-0.5, 0.5) (-0.6, 2.1) (-0.8, 0.3) (0.4, 1.3) (-0.7, 0.1) (0, 1.7) (-0.8, 1.8) (-0.1, 1.7) (-1, 0.8) (0.1, 1) (-1.4, -0.2) (-0.6, 0.6) (-1.4, -0.4) (0.1, 1.6) (-0.3, 1.1) (-0.2, 1.3) (-0.7, 0.5) (0.6, 2.2) (-1.4, -0.7) (0.2, 2.6) (-1.2, -0.4) (0.3, 1.4) (-0.5, 1.2) (0.1, 0.2) (-0.4, 0.8) (0.7, 2.4) (-1, -0.1) (0.1, 1.5) (-0.5, 1.5) (-0.5, 0) (-0.1, 1) (0.5, 1.3) (-0.6, 0.9) (0.4, 1.6) (-0.9, 1.4) (0, 0.6) (-0.2, 0.1) (-0.6, 0.2) (0, 1.8) (-1.3, -0.2) (-0.3, 1.5) (-0.8, -0.2) (0, 1.3) (-1.1, 1) (0.2, 1.8) (-0.4, 0.1) (0.6, 2.3) (-0.7, 0.3) (-0.4, 1) (0.5, 1.5)
label middle: (-2.3, -2.45) Adelie
label middle: (-1.4, 2.75) chinstrap
label middle: (3, -1.6) gentoo
```

The algorithm never knew that there were three species. We marked them afterwards. The gentoos stand apart because what varies most from one penguin to another, its size, is also what distinguishes them. That is a pleasant surprise, not a guarantee: the other two species do partly overlap.

Why does the depth of the bill count as a negative? Within each species, a long flipper tends to go with a deep bill: the correlation goes from 0.31 to 0.71. Over all of them, it is -0.58, because gentoos have both the longest flippers and the thinnest bills. PCA saw the mixture, not the groups. A correlation can thus change its sign when groups are put together: this is **Simpson's paradox**.

Should we always standardize? Yes when the variables have different units. Generally not when they share the same one, like the pixels of an image: a pixel that varies little then often carries little information, and enlarging it would mostly amplify noise.

### How many axes to keep

There is no exact rule, but there are three common habits:

- set a **share of the variance**: for the penguins, two axes keep 88% of it, three keep 97%;
- look for the **elbow**: plot the eigenvalues in order, and stop when the curve flattens;
- look at **what they are for**: if the scores then feed another model, keep the number of axes that gives it its best results on validation data.

To draw a picture, the question does not arise: we keep two, and write on the axes the share they carry.

## Digits: 64 numbers or 16

Last example, that of the introduction. The [Optical Recognition of Handwritten Digits](https://doi.org/10.24432/C50P49) dataset holds digits written by hand. We take the 1797 images that come with scikit-learn. Each one is 8 pixels by 8, and each pixel goes from 0 to 16.

We compute the axes from the first 1437 images, and put the last 360 aside. It matters, even without labels: the mean and the axes are learned. Measuring them on the images they were computed from would, in general, give a result that is a little too flattering.

```plot title="The share of the variance kept, by the number of axes" alt="A curve that climbs fast then flattens, for a number of axes from 0 to 64, on the training images. One axis keeps 15% of the variance, two keep 28%, five 55%, ten 74%, sixteen 85%, twenty-one 90%, thirty-two 97%, and beyond forty axes the curve is almost at 100%. A dashed line marks 90%."
size: 640 360
x: 0 64 | number of axes kept
y: 0 105 | variance (%)
xticks: 0 8 16 32 48 64
yticks: 0 25 50 75 100
line: (0, 0) (1, 14.7) (2, 28.2) (3, 40.0) (4, 48.7) (5, 54.6) (6, 59.6) (7, 63.9) (8, 67.5) (9, 70.8) (10, 73.9) (11, 76.3) (12, 78.7) (13, 80.5) (14, 82.2) (15, 83.7) (16, 85.1) (17, 86.4) (18, 87.6) (19, 88.6) (20, 89.5) (21, 90.4) (22, 91.2) (23, 91.9) (24, 92.7) (28, 95.0) (32, 96.6) (36, 97.9) (40, 98.8) (48, 99.9) (64, 100.0)
hline dashed: 90
dots: (16, 85.1) (21, 90.4)
label: (18, 69) 16 axes: 85%
label: (23, 82.5) 21 axes: 90%
```

What do we really lose? Here are two measures, on the 360 images that PCA has never seen: the share of the variance kept, and the share of the images whose digit is found from the scores alone. To read a digit, we look for the three training images with the closest scores, and they vote.

| Numbers kept | Variance kept | Digits recognised |
| --- | --- | --- |
| 2 | 29.3% | 57.8% |
| 5 | 53.2% | 90.3% |
| 10 | 72.7% | 93.6% |
| 16 | 83.5% | 95.3% |
| 32 | 96.3% | 96.4% |
| 64 | 100.0% | 96.7% |

With 16 numbers instead of 64, 95.3% of the digits are recognised, against 96.7% with all the pixels. The 1797 images would take 115,008 numbers. With 16 axes, they take 29,840, the mean and the axes included: almost four times fewer.

With only two numbers, no more than 57.8% of the digits are recognised. That is not much, but far more than the 10% of chance, and yet the rebuilt image is only a blur. The [demo](https://huggingface.co/spaces/hafeedtech/pca) shows both: the map of the 360 images by their first two scores, and the image that sharpens as axes are added.

Each axis is in fact an image too: 64 numbers, positive or negative, that add ink to some pixels and remove it from others. A rebuilt digit is the average image, plus a blend of these images. The published model holds nothing else: the mean, the axes and their variances, in a file of 17 kB.

## In practice, with NumPy

Nobody writes their own power iteration every day. NumPy can compute the eigenvectors of a symmetric matrix, with `eigh`:

```python title="packages/pca/src/pca/model.py"
def fit(x):
    """From the eigenvectors of the covariance matrix."""
    matrix = np.cov(x, rowvar=False)
    variances, vectors = np.linalg.eigh(matrix)  # the smallest first
    # Rounding can leave a variance of zero slightly below zero.
    variances = variances[::-1].clip(min=0)
    return PCA(x.mean(axis=0), oriented(vectors.T[::-1]), variances)
```

### The SVD route

There is another route, which avoids building the covariance matrix. Let us put the centred data in a matrix $X$, one row per example. Then $C = \frac{1}{n - 1} X^\top X$. The **singular value decomposition** (SVD) writes $X$ as a product of three matrices:

$$
X = U S V^\top
$$

The columns of $U$ and those of $V$ are unit vectors, perpendicular to one another, and $S$ only holds numbers that are positive or zero, $s_1, s_2, \dots$, on its diagonal. Replacing $X$ in $C$, the $U$ disappear, since $U^\top U$ is the identity matrix:

$$
C = \frac{1}{n - 1} V S^2 V^\top
$$

So the columns of $V$ are the axes, and the variances can be read on $S$:

$$
\forall j, \quad \lambda_j = \frac{s_j^2}{n - 1}
$$

```python title="packages/pca/src/pca/model.py"
def fit_svd(x):
    """From the singular values of the centered data, without the matrix."""
    mean = x.mean(axis=0)
    _, s, axes = np.linalg.svd(x - mean, full_matrices=False)
    return PCA(mean, oriented(axes), s**2 / (len(x) - 1))
```

The benefit is precision: building $X^\top X$ squares the singular values, and the smallest ones may be lost in rounding. The SVD also brings a guarantee, proved by Carl Eckart and Gale Young in 1936: of all the ways to sum up $X$ with $k$ axes, PCA is the one whose error, measured in squares, is the smallest.

So four versions, the one written by hand, the two of NumPy and that of scikit-learn, must find the same variances. On the standardized penguins:

```text title="uv run python -m pca.compare"
axis       by hand          eigh           SVD  scikit-learn
   1    2.75375512    2.75375512    2.75375512    2.75375512
   2    0.77251675    0.77251675    0.77251675    0.77251675
   3    0.36523591    0.36523591    0.36523591    0.36523591
   4    0.10849222    0.10849222    0.10849222    0.10849222
```

They agree on the eight decimals shown. In a real project, take that of scikit-learn, `sklearn.decomposition.PCA`, which centres the data by itself but does not standardize them. It chooses its route by the shape of the data: the covariance matrix and `eigh` when there are many more rows than columns, as here, an SVD otherwise. The option `svd_solver="full"` forces the full SVD.

## What PCA does not see

PCA is fast, asks for few choices, and always gives an answer. That is also its danger.

**Variance does not mean importance.** PCA keeps what varies, not what matters to you. Take two invented groups, both stretched in the same direction:

```plot title="Two groups that the first axis confuses" alt="Twelve invented points, in two horizontal rows of six. The full dots are near y = 1, the hollow ones near y = -1, and both rows go from x = -5 to x = 5. The first axis, a dashed line, is almost horizontal and passes between the two rows: projected onto it, the points of the two groups mix."
size: 640 320
x: -6.5 6.5 | x
y: -3.25 3.25 | y
xticks: -5 0 5
yticks: -1 0 1
curve dashed: -0.0157 * x
dots: (-5, 1.2) (-3, 0.8) (-1, 1.1) (1, 0.9) (3, 1.2) (5, 0.8)
dots open: (-5, -0.8) (-3, -1.2) (-1, -0.9) (1, -1.1) (3, -0.8) (5, -1.2)
label middle: (0, 2) group 1
label middle: (0, -2.3) group 2
label end: (6.4, -0.65) axis 1
```

The first axis carries 92% of the variance, and projecting onto it mixes the two groups. All that tells them apart is in the 8% thrown away. When the groups are known and the goal is to separate them, it takes a method that uses them, such as linear discriminant analysis.

**It only knows straight lines.** Points rolled up in a spiral have no axis that unrolls them. Kernel PCA, t-SNE or UMAP can follow curved shapes. The last two are mostly for drawing: distances between groups that are far apart do not mean much there.

**It is sensitive to extreme values.** Deviations count squared. A single typing error, a student graded 160 instead of 16, is enough to swing the first axis round.

**Its axes are mixtures.** "The length of the flipper" is easy to understand; "$0.58$ times the flipper plus $0.55$ times the mass" and two other terms, less so. If each variable has to be explained, it may be better to pick a few of them.

### And neural networks?

An **autoencoder** is a network that must give back its input after passing it through a narrower layer. Without an activation function, and with the squared error as its loss, the best it can do is find the subspace of PCA, as Pierre Baldi and Kurt Hornik showed in 1989. With activations, it can learn curved summaries. If these words are new, the article [From the perceptron to XOR](/writing/from-the-perceptron-to-xor) explains them one by one.

## In short

- PCA replaces correlated variables with perpendicular axes, sorted from the one that varies most to the one that varies least. Keeping only the first ones reduces the dimension.
- These axes are the eigenvectors of the covariance matrix. Each eigenvalue is the variance carried by its axis.
- Keeping the most variance and rebuilding with the least error are one and the same problem.
- Always centre. Standardize when the units differ, or the variable with the largest numbers wins.
- Sixteen numbers out of 64 are enough to recognise 95% of the digits of a simple dataset.
- The axes are what varies, not necessarily what matters.

## Sources

- Karl Pearson, [On lines and planes of closest fit to systems of points in space](https://doi.org/10.1080/14786440109462720) (Philosophical Magazine, 1901).
- Harold Hotelling, [Analysis of a complex of statistical variables into principal components](https://doi.org/10.1037/h0071325) (Journal of Educational Psychology, 1933).
- Carl Eckart and Gale Young, [The approximation of one matrix by another of lower rank](https://doi.org/10.1007/BF02288367) (Psychometrika, 1936).
- Pierre Baldi and Kurt Hornik, [Neural networks and principal component analysis: Learning from examples without local minima](https://doi.org/10.1016/0893-6080%2889%2990014-2) (Neural Networks, 1989).
- Kristen Gorman, Tony Williams and William Fraser, [Ecological sexual dimorphism and environmental variability within a community of Antarctic penguins](https://doi.org/10.1371/journal.pone.0090081) (PLoS ONE, 2014), the study the measurements of the penguins come from.
- Allison Horst, Alison Hill and Kristen Gorman, [palmerpenguins](https://doi.org/10.5281/zenodo.3960218) (2020, CC0), the dataset.
- E. Alpaydin and C. Kaynak, [Optical Recognition of Handwritten Digits](https://doi.org/10.24432/C50P49) (UCI Machine Learning Repository, 1998, CC BY 4.0).
- The documentation of [NumPy](https://numpy.org/doc/stable/reference/routines.linalg.html) and that of [scikit-learn](https://scikit-learn.org/stable/modules/decomposition.html#pca). The code of the article was run with NumPy 2.5.5, scikit-learn 1.10.0 and Python 3.13.
