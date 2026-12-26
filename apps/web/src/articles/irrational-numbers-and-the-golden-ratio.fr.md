Le nombre d'or est irrationnel, comme $\sqrt{2}$, $e$ et $\pi$. On lit même qu'il est « le plus irrationnel » de tous. L'expression intrigue : un nombre est irrationnel ou il ne l'est pas, et l'on voit mal comment il le serait plus que son voisin. Elle a pourtant un sens précis, que quelques calculs suffisent à comprendre, à un théorème près que nous admettrons.

Pour y arriver, il faut savoir ce qu'est un irrationnel, prouver qu'il en existe une infinité, distinguer les nombres algébriques des transcendants, puis écrire les nombres autrement qu'avec des décimales : en fractions continues. Le programme de première année de classes préparatoires suffit presque partout. La seule notion de deuxième année, celle d'ensemble dénombrable, est rappelée en route.

## Qu'est-ce qu'un nombre irrationnel ?

Un nombre réel est **rationnel** s'il est le quotient de deux entiers :

$$
x \in \mathbb{Q} \iff \exists (p, q) \in \mathbb{Z} \times \mathbb{N}^*, \; x = \frac{p}{q}
$$

Tous les autres réels sont **irrationnels**. Leur ensemble se note $\mathbb{R} \setminus \mathbb{Q}$. Ici, $\mathbb{N}$ contient 0, et $\mathbb{N}^*$ en est privé.

La différence se lit dans les décimales. Un réel est rationnel exactement quand son développement décimal finit par se répéter, comme $\frac{1}{7} = 0{,}142857\,142857\dots$ Dans un sens, il suffit de poser la division de $p$ par $q$ : il n'y a que $q$ restes possibles, donc l'un d'eux finit par revenir, et les mêmes chiffres reviennent avec lui. Dans l'autre sens, un décalage fait disparaître la partie qui se répète :

$$
\begin{aligned}
x &= 0{,}123123123\dots \\
1000x - x &= 123 \\
x &= \frac{123}{999} = \frac{41}{333}
\end{aligned}
$$

Les décimales d'un irrationnel ne deviennent donc jamais périodiques. Mais ce critère ne démontre rien en pratique : on a beau connaître des milliers de milliards de décimales de $\pi$, rien n'empêche, à les voir, qu'une période commence juste après la dernière. Pour prouver qu'un nombre est irrationnel, il faut un raisonnement.

## La racine carrée d'un nombre premier

L'irrationalité de $\sqrt{2}$ est souvent la première démonstration par l'absurde que l'on rencontre. Le même raisonnement vaut pour la racine carrée de n'importe quel nombre premier. Je l'ai publié dans un gist, [Irrationality of Square Roots of Prime Numbers](https://gist.github.com/hafeedtech/419349b235fda7dc6f40f18752ff8ec4) ; en voici la démonstration.

Elle repose sur deux rappels. Un entier naturel $p$ est **premier** s'il est différent de 1 et n'a pas d'autre diviseur que 1 et lui-même. On note $\mathbb{P}$ l'ensemble des nombres premiers. Pour tout $p \in \mathbb{N}$ :

$$
p \in \mathbb{P} \iff \begin{cases}
p \neq 1 \\
\forall (a, b) \in \mathbb{N}^2, \\
\quad p = ab \implies a = 1 \text{ ou } b = 1
\end{cases}
$$

Et tout entier $n \geq 2$ s'écrit d'une seule façon, à l'ordre près des facteurs, comme un produit de puissances de nombres premiers distincts :

$$
n = p_1^{a_1} p_2^{a_2} \cdots p_k^{a_k}, \quad \begin{cases}
p_1, \dots, p_k \in \mathbb{P} \text{ distincts} \\
a_1, \dots, a_k \in \mathbb{N}^*
\end{cases}
$$

L'exposant d'un nombre premier qui n'apparaît pas dans cette écriture est 0. Pour $n = 1$, tous les exposants sont nuls.

### La démonstration

Soit $p \in \mathbb{P}$. Supposons, par l'absurde, que $\sqrt{p}$ est rationnel. Comme il est strictement positif, on peut l'écrire :

$$
\exists (a, b) \in (\mathbb{N}^*)^2, \; \sqrt{p} = \frac{a}{b}
$$

En élevant au carré, $a^2 = p\,b^2$. Notons $\alpha$ et $\beta$ les exposants de $p$ dans les décompositions de $a$ et de $b$, éventuellement nuls. On isole ces facteurs :

$$
a = p^{\alpha} m, \quad b = p^{\beta} n
$$

où $p$ n'apparaît ni dans la décomposition de $m$ ni dans celle de $n$. Élever au carré double chaque exposant et ne fait apparaître aucun nouveau nombre premier : $p$ n'est donc ni dans $m^2$ ni dans $n^2$. L'égalité $a^2 = p\,b^2$ devient :

$$
p^{2\alpha} m^2 = p^{2\beta + 1} n^2
$$

C'est le même entier, écrit de deux façons. La décomposition étant unique, l'exposant de $p$ est le même des deux côtés : $2\alpha = 2\beta + 1$. Un entier serait à la fois pair et impair, ce qui est absurde. Donc :

$$
\forall p \in \mathbb{P}, \quad \sqrt{p} \in \mathbb{R} \setminus \mathbb{Q}
$$

On n'a pas eu besoin de supposer la fraction irréductible : la parité des exposants suffit. Et l'argument va plus loin. Si un entier $n \in \mathbb{N}^*$ n'est pas un carré parfait, l'un de ses facteurs premiers a un exposant impair, et la même contradiction apparaît sur ce facteur. La racine carrée d'un entier est donc soit un entier, soit un irrationnel.

### Il y en a une infinité

Il y a une infinité de nombres premiers. La démonstration est celle d'Euclide, que j'ai aussi mise dans [un gist](https://gist.github.com/hafeedtech/2b083eb4930f58ff37d33fc740eb54b6) : si $p_1, \dots, p_n$ étaient les seuls, le nombre $p_1 p_2 \cdots p_n + 1$ aurait un diviseur premier $p_i$, qui diviserait aussi le produit, donc leur différence, qui vaut 1. C'est impossible.

Deux nombres premiers distincts ont des racines carrées distinctes. Les $\sqrt{p}$ forment donc une infinité de nombres irrationnels. Si l'on ne cherchait que cette infinité, un seul irrationnel aurait suffi : les nombres $\sqrt{2} + n$, pour $n \in \mathbb{N}$, sont tous irrationnels, car si l'un d'eux était rationnel, $\sqrt{2}$ le serait par soustraction.

### Il y en a plus que de rationnels

Les rationnels aussi sont en nombre infini, et entre deux réels distincts il y a toujours des nombres des deux sortes. On pourrait croire à un partage équitable. Cantor montre qu'il n'en est rien.

Un ensemble est **dénombrable** si l'on peut ranger tous ses éléments dans une liste, numérotée par les entiers. C'est le cas de $\mathbb{Q}$ : on range les fractions irréductibles $\frac{p}{q}$ selon la valeur de $\lvert p \rvert + q$, et il n'y en a qu'un nombre fini pour chaque valeur. Ce n'est pas le cas de $\mathbb{R}$. Devant une liste de réels compris entre 0 et 1, on fabrique un nombre qui n'y est pas : sa $n$-ième décimale vaut 5, sauf si celle du $n$-ième nombre de la liste est déjà un 5, auquel cas on écrit 4. Ce nombre diffère de chacun des autres par au moins une décimale, et comme il ne contient ni 0 ni 9, il n'a qu'une seule écriture décimale. C'est l'argument de la diagonale, détaillé dans [un troisième gist](https://gist.github.com/hafeedtech/a2dbca01978564ec5fc1605f2ab36185).

Si les irrationnels étaient dénombrables, $\mathbb{R}$, réunion de deux ensembles dénombrables, le serait aussi. Ils ne le sont donc pas : il y a strictement plus d'irrationnels que de rationnels. Les rationnels occupent même une place aussi petite que l'on veut. Soit $\varepsilon > 0$. On recouvre le $n$-ième rationnel de la liste, pour $n \geq 1$, par un intervalle de longueur $\frac{\varepsilon}{2^n}$ : la longueur totale ne dépasse pas $\varepsilon$. On dit en ce sens que **presque tous** les réels sont irrationnels.

## Les irrationnels célèbres

- $\sqrt{2} \approx 1{,}414$ est la diagonale d'un carré de côté 1. C'est le premier irrationnel connu ; la tradition en attribue la découverte aux pythagoriciens, au Ve siècle avant notre ère.
- $\varphi = \frac{1 + \sqrt{5}}{2} \approx 1{,}618$ est le nombre d'or, la solution positive de $x^2 = x + 1$. S'il était rationnel, $\sqrt{5} = 2\varphi - 1$ le serait aussi ; or 5 est premier.
- $e \approx 2{,}718$ est la base de l'exponentielle. Euler prouve son irrationalité en 1737.
- $\pi \approx 3{,}142$ est le rapport de la circonférence d'un cercle à son diamètre. Lambert prouve son irrationalité en 1761.
- $\log_{10} 2 \approx 0{,}301$ cède en une ligne. S'il valait $\frac{p}{q}$, avec $p$ et $q$ dans $\mathbb{N}^*$, on aurait $10^p = 2^q$ ; mais 5 divise le membre de gauche et pas celui de droite.
- $\zeta(3) \approx 1{,}202$ est la somme des inverses des cubes. Il faut attendre Apéry, en 1978, pour savoir qu'elle est irrationnelle. La fonction $\zeta$ est au cœur d'[un autre article](/writing/from-the-factorial-to-the-riemann-hypothesis).

D'autres résistent encore. La constante d'Euler $\gamma \approx 0{,}577$, limite de $1 + \frac{1}{2} + \dots + \frac{1}{n} - \ln n$, est sans doute irrationnelle, mais personne ne sait le démontrer.

### La démonstration pour $e$

Celle-ci, due à Fourier, est à la portée d'une première année. On part de la série de l'exponentielle et de ses sommes partielles :

$$
e = \sum_{k=0}^{+\infty} \frac{1}{k!}, \quad S_n = \sum_{k=0}^{n} \frac{1}{k!}
$$

Elle converge très vite. Pour $n \geq 1$, on met $\frac{1}{(n+1)!}$ en facteur dans le reste. On majore ensuite ce qui suit par une série géométrique de raison $\frac{1}{n+1}$ :

$$
\begin{aligned}
0 < e - S_n &< \frac{1}{(n+1)!} \sum_{j=0}^{+\infty} \frac{1}{(n+1)^j} \\
&= \frac{1}{(n+1)!} \times \frac{n+1}{n} = \frac{1}{n \times n!}
\end{aligned}
$$

Supposons alors $e = \frac{p}{q}$, avec $p$ et $q$ dans $\mathbb{N}^*$. On prend $n = q$ et on multiplie par $q!$ :

$$
0 < q!\,(e - S_q) < \frac{1}{q} \leq 1
$$

Or $q!\,e = p\,(q-1)!$ est un entier, et $q!\,S_q$ aussi, puisque $k!$ divise $q!$ pour tout $k \leq q$. Leur différence serait un entier strictement compris entre 0 et 1 : il n'y en a pas.

L'idée est à retenir. Entre un rationnel $\frac{a}{b}$ et une autre fraction $\frac{p}{q}$, l'écart vaut $\frac{\lvert aq - bp \rvert}{bq}$, donc au moins $\frac{1}{bq}$ : un rationnel ne se laisse pas approcher de trop près. Or $S_n$, de dénominateur $n!$, est à moins de $\frac{1}{n \times n!}$ de $e$. Si $e$ était un rationnel de dénominateur $b$, l'écart serait d'au moins $\frac{1}{b \times n!}$ : c'est impossible dès que $n \geq b$. Cette idée reviendra plusieurs fois.

## Algébriques ou transcendants

Tous les irrationnels ne se ressemblent pas. $\sqrt{2}$ n'est pas une fraction, mais une équation très simple le définit : $x^2 - 2 = 0$. Un nombre est **algébrique** s'il est racine d'un polynôme non nul à coefficients entiers :

$$
\exists P \in \mathbb{Z}[X] \setminus \{0\}, \quad P(x) = 0
$$

Son **degré** est le plus petit degré possible pour un tel polynôme.

- Les rationnels sont les algébriques de degré 1 : $\frac{p}{q}$ est racine de $qX - p$.
- $\sqrt{2}$ et $\varphi$ sont de degré 2 : ils sont racines de $X^2 - 2$ et de $X^2 - X - 1$.
- $\sqrt{2} + \sqrt{3}$ est de degré 4 : il est racine de $X^4 - 10X^2 + 1$, et l'on admet qu'aucun polynôme de degré plus petit ne convient.

Un nombre est **transcendant** s'il n'est pas algébrique : aucune équation polynomiale à coefficients entiers ne l'atteint. Comme un rationnel est algébrique, un réel transcendant est toujours irrationnel. La réciproque est fausse, et $\sqrt{2}$ suffit à le voir.

### Le premier transcendant

En 1844, Liouville prouve qu'il en existe, en remarquant qu'un algébrique, lui non plus, ne se laisse pas approcher de trop près. Si $\alpha$ est un réel algébrique de degré $d \geq 2$, alors :

$$
\begin{aligned}
&\exists C > 0, \; \forall (p, q) \in \mathbb{Z} \times \mathbb{N}^*, \\
&\left| \alpha - \frac{p}{q} \right| \geq \frac{C}{q^d}
\end{aligned}
$$

La démonstration tient dans l'inégalité des accroissements finis. Soit $P$ un polynôme de degré $d$ à coefficients entiers dont $\alpha$ est racine. Il n'a pas de racine rationnelle. Sinon, on pourrait le diviser par $X - \frac{p}{q}$ et chasser les dénominateurs. Le quotient s'annulerait encore en $\alpha$, qui n'est pas rationnel puisque $d \geq 2$, et $\alpha$ serait de degré strictement inférieur à $d$. Le nombre $q^d P\left(\frac{p}{q}\right)$ est donc un entier non nul, de valeur absolue au moins égale à 1. Soit $M$ le maximum de $\lvert P' \rvert$ sur $[\alpha - 1, \alpha + 1]$. Si $\frac{p}{q}$ est dans cet intervalle :

$$
\frac{1}{q^d} \leq \left| P\left(\frac{p}{q}\right) - P(\alpha) \right| \leq M \left| \alpha - \frac{p}{q} \right|
$$

Sinon, l'écart dépasse 1, donc $\frac{1}{q^d}$. Le plus petit des deux nombres 1 et $\frac{1}{M}$ convient pour $C$.

Il reste à fabriquer un nombre qui viole cette inégalité pour tous les degrés à la fois. En 1851, Liouville prend des 1 de plus en plus espacés, aux rangs $1!$, $2!$, $3!$, $4!$, et ainsi de suite :

$$
\begin{aligned}
L &= \sum_{k=1}^{+\infty} \frac{1}{10^{k!}} \\
&= 0{,}110001000000000000000001\dots
\end{aligned}
$$

Ses décimales ne sont pas périodiques, donc $L$ est irrationnel. En coupant la somme au rang $n$, on obtient une fraction $\frac{p}{q}$ de dénominateur $q = 10^{n!}$. Le premier terme oublié vaut $\frac{1}{10^{(n+1)!}} = \frac{1}{q^{n+1}}$, et les suivants sont négligeables devant lui :

$$
0 < L - \frac{p}{q} < \frac{2}{q^{n+1}}
$$

Si $L$ était algébrique de degré $d$, on aurait $\frac{C}{q^d} < \frac{2}{q^{n+1}}$, donc $q^{n+1-d} < \frac{2}{C}$ pour tout $n$. Or le membre de gauche tend vers l'infini avec $n$. Le nombre $L$ est transcendant.

### Presque tous, et pourtant

En 1874, Cantor reprend la question par le dénombrement. Il y a une infinité dénombrable de polynômes non nuls à coefficients entiers, et chacun n'a qu'un nombre fini de racines : les algébriques sont dénombrables. Au même sens que plus haut, presque tous les réels sont donc transcendants. Mais le prouver pour un nombre donné est une autre affaire. Hermite y parvient pour $e$ en 1873, Lindemann pour $\pi$ en 1882.

Ce dernier résultat règle un problème vieux de plus de deux mille ans, la quadrature du cercle. Construire à la règle et au compas un carré de même aire qu'un disque de rayon 1, c'est construire la longueur $\sqrt{\pi}$. Or toute longueur constructible est algébrique, comme Wantzel l'a établi en 1837, et si $\sqrt{\pi}$ l'était, son carré $\pi$ le serait aussi. La construction est impossible.

Que dire de $e + \pi$ et de $e\pi$ ? L'un des deux au moins est transcendant. En effet, $e$ et $\pi$ sont les racines du polynôme

$$
X^2 - (e + \pi)\,X + e\pi
$$

et l'on admet que les racines d'un polynôme à coefficients algébriques sont algébriques. Si $e + \pi$ et $e\pi$ l'étaient tous les deux, $e$ et $\pi$ le seraient donc aussi. Mais lequel est transcendant ? La réponse attendue est « les deux ». Elle découle d'une conjecture générale des années 1960, celle de Schanuel. Le 12 décembre 2026, OpenAI en a rendu publique une preuve écrite par une IA, avec une version formelle en Lean. Andrew Sutherland, du MIT, a [relancé les vérifications](https://math.mit.edu/~drew/schanuel/) : tous les énoncés formels les passent. Il précise qu'elles ne disent pas si ces énoncés correspondent bien à ce que la preuve rédigée affirme. À la date de cet article, le 26 décembre 2026, je n'ai trouvé la trace d'aucune relecture complète de la démonstration par un mathématicien. La prudence reste donc de mise.

## Les fractions continues

L'écriture décimale dépend d'un choix arbitraire, la base 10. Il existe une écriture qui n'en dépend pas. Prenons $\frac{43}{30}$. On sépare la partie entière, on retourne ce qui reste, et on recommence :

$$
\begin{aligned}
\frac{43}{30} &= 1 + \cfrac{1}{\cfrac{30}{13}} = 1 + \cfrac{1}{2 + \cfrac{4}{13}} \\
&= 1 + \cfrac{1}{2 + \cfrac{1}{3 + \cfrac{1}{4}}}
\end{aligned}
$$

C'est une **fraction continue**. Comme tous les numérateurs valent 1, il suffit de noter les entiers successifs, entre crochets, avec un point-virgule après la partie entière :

$$
\frac{43}{30} = [1; 2, 3, 4]
$$

Les entiers 1, 2, 3 et 4 sont les **quotients partiels**. Ce sont exactement les quotients de l'algorithme d'Euclide appliqué à 43 et 30 :

$$
\begin{aligned}
43 &= 1 \times 30 + 13 \\
30 &= 2 \times 13 + 4 \\
13 &= 3 \times 4 + 1 \\
4 &= 4 \times 1 + 0
\end{aligned}
$$

Pour un réel $x$ quelconque, la recette est la même :

$$
\begin{cases}
x_0 = x \\
\forall n \in \mathbb{N}, \quad a_n = \lfloor x_n \rfloor, \quad x_{n+1} = \dfrac{1}{x_n - a_n}
\end{cases}
$$

On s'arrête si $x_n$ est entier. Pour un rationnel, l'algorithme d'Euclide se termine, donc le développement est fini. Réciproquement, un développement fini se recalcule en une fraction. D'où un nouveau critère, plus simple que celui des décimales : il suffit de savoir si le développement s'arrête.

> Un réel est irrationnel si et seulement si son développement en fraction continue est infini.

On écrit alors $x = [a_0; a_1, a_2, a_3, \dots]$, où tous les entiers $a_n$ valent au moins 1 à partir de $a_1$.

### Des écritures remarquables

Commençons par le nombre d'or. En divisant $\varphi^2 = \varphi + 1$ par $\varphi$, on trouve $\varphi = 1 + \frac{1}{\varphi}$. Comme $1 < \varphi < 2$, sa partie entière est 1. Le reste est donc $\frac{1}{\varphi}$, et son inverse est $\varphi$ lui-même : la recette redonne 1 à chaque étape, indéfiniment :

$$
\varphi = 1 + \cfrac{1}{1 + \cfrac{1}{1 + \cfrac{1}{1 + \ddots}}}
$$

Soit $\varphi = [1; 1, 1, 1, \dots]$ : que des 1. Pour $\sqrt{2}$, on part de $(\sqrt{2} - 1)(\sqrt{2} + 1) = 1$. La partie entière de $\sqrt{2}$ est 1, et l'inverse du reste est $\sqrt{2} + 1$, de partie entière 2, dont le reste est encore $\sqrt{2} - 1$. On tourne en rond :

$$
\begin{aligned}
\sqrt{2} &= 1 + \cfrac{1}{2 + \cfrac{1}{2 + \cfrac{1}{2 + \ddots}}} \\
&= [1; 2, 2, 2, \dots]
\end{aligned}
$$

Ces deux développements sont infinis : voilà une seconde preuve que $\varphi$ et $\sqrt{2}$ sont irrationnels, sans nombres premiers. On surligne la partie qui se répète, et la liste se poursuit :

$$
\begin{aligned}
\varphi &= [\overline{1}] \\
\sqrt{2} &= [1; \overline{2}] \\
\sqrt{3} &= [1; \overline{1, 2}] \\
e &= [2; 1, 2, 1, 1, 4, 1, 1, 6, 1, \dots] \\
\pi &= [3; 7, 15, 1, 292, 1, 1, 1, 2, \dots]
\end{aligned}
$$

Un théorème de Lagrange, de 1770, dit que le développement est périodique à partir d'un certain rang exactement quand le nombre est algébrique de degré 2. Celui de $e$ n'est pas périodique, mais il est régulier : après le 2 initial, on lit 1, 2, 1, puis 1, 4, 1, puis 1, 6, 1. Dans celui de $\pi$, personne n'a jamais trouvé la moindre règle.

### Les réduites

En coupant le développement après $a_n$, on obtient une fraction $\frac{p_n}{q_n}$, la $n$-ième **réduite** de $x$. Elle se calcule de proche en proche, ce qui se démontre par récurrence. Pour $n \geq 2$ :

$$
\begin{cases}
p_0 = a_0, \quad q_0 = 1 \\
p_1 = a_1 a_0 + 1, \quad q_1 = a_1 \\
p_n = a_n p_{n-1} + p_{n-2} \\
q_n = a_n q_{n-1} + q_{n-2}
\end{cases}
$$

Pour $\pi$, les premières sont 3, puis $\frac{22}{7}$, $\frac{333}{106}$ et $\frac{355}{113}$. Pour $\varphi$, où tous les $a_n$ valent 1, la récurrence est celle de Fibonacci, et les réduites sont les quotients de deux termes consécutifs de sa suite.

```plot title="Les réduites du nombre d'or" alt="Huit points, un par réduite du nombre d'or, pour n de 0 à 7 : 1, 2, 3/2, 5/3, 8/5, 13/8, 21/13 et 34/21. Ils sont tour à tour au-dessous et au-dessus d'une droite horizontale en tirets, à la hauteur 1,618, et s'en rapprochent à chaque pas ; à partir du cinquième, on ne les distingue presque plus de la droite."
x: -0.5 7.5 | n
y: 0.8 2.2 | pₙ/qₙ
xticks: 0 1 2 3 4 5 6 7
yticks: 1 1.5=1,5 2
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
label end: (0.6, 1.7) φ ≈ 1,618
```

On ne peut pas faire mieux, et nous l'admettrons : pour $n \geq 1$, aucune fraction de dénominateur inférieur ou égal à $q_n$ n'est plus proche de $x$ que $\frac{p_n}{q_n}$. Et l'erreur se calcule exactement. Prenons $x$ irrationnel, pour que $x_{n+1}$ existe toujours. La récurrence reste vraie si l'on met à la place de $a_{n+1}$ le nombre $x_{n+1}$ tout entier, avec sa partie décimale, et l'on retrouve alors $x$ lui-même :

$$
x = \frac{x_{n+1}\,p_n + p_{n-1}}{x_{n+1}\,q_n + q_{n-1}}
$$

On retranche $\frac{p_n}{q_n}$. Au numérateur il reste $p_{n-1} q_n - p_n q_{n-1}$, qui vaut toujours 1 ou $-1$, par une récurrence immédiate. Donc, pour $n \geq 1$ :

$$
\left| x - \frac{p_n}{q_n} \right| = \frac{1}{q_n^2} \times \cfrac{1}{x_{n+1} + \cfrac{q_{n-1}}{q_n}}
$$

Tout est là. Comme $x_{n+1} > 1$, l'erreur est inférieure à $\frac{1}{q_n^2}$. Or les $q_n$ sont des entiers strictement croissants à partir de $q_1$ : les réduites tendent vers $x$, et c'est ce que veulent dire les points de suspension d'une fraction continue infinie.

La formule dit aussi quelles réduites sont les meilleures. L'erreur est $\frac{1}{q_n^2}$ divisé par un nombre compris entre $a_{n+1}$ et $a_{n+1} + 2$, car $x_{n+1} < a_{n+1} + 1$ et $q_{n-1} \leq q_n$. Plus le quotient partiel qui suit est grand, meilleure est la réduite. Dans $\pi$, le 292 arrive juste après $\frac{355}{113}$ : cette fraction donne six décimales exactes avec un dénominateur de trois chiffres. Zu Chongzhi la connaissait déjà en Chine au Ve siècle.

## Pourquoi le nombre d'or est le plus irrationnel

Être « très irrationnel », c'est se laisser mal approcher par les fractions. D'après la formule, il faut pour cela des quotients partiels petits. Or le plus petit possible est 1, et dans $\varphi$ il n'y a que des 1. Aucune réduite n'y tombe particulièrement bien.

On peut chiffrer cette résistance. Pour le nombre d'or, $x_{n+1}$ vaut toujours $\varphi$, et le rapport $\frac{q_{n-1}}{q_n}$ de deux termes de Fibonacci tend vers $\frac{1}{\varphi}$. Comme $\varphi + \frac{1}{\varphi} = 2\varphi - 1 = \sqrt{5}$ :

$$
q_n^2 \left| \varphi - \frac{p_n}{q_n} \right| \underset{n \to +\infty}{\to} \frac{1}{\sqrt{5}} \approx 0{,}447
$$

Ce produit mesure la qualité d'une fraction, une fois son dénominateur pris en compte : plus il est petit, plus la fraction est une bonne affaire. La figure le compare pour $\varphi$ et pour $\pi$.

```plot title="Ce que valent les réduites de φ et de π" alt="Pour n de 0 à 6, l'erreur de la n-ième réduite multipliée par le carré de son dénominateur. Les points pleins, ceux du nombre d'or, valent 0,618, 0,382, 0,472, 0,438, 0,451, 0,446 et 0,448 : ils se serrent autour d'une droite en tirets à la hauteur 1 sur racine de 5, soit 0,447. Les points creux, ceux de pi, sautent sans règle : 0,142, 0,062, 0,935, 0,003, 0,633, 0,366 et 0,538. Le plus bas, presque à zéro, est celui de 355/113."
x: -0.5 6.5 | n
y: 0 1 | qₙ² × erreur
xticks: 0 1 2 3 4 5 6
yticks: 0 0.2=0,2 0.4=0,4 0.6=0,6 0.8=0,8 1
hline dashed: 0.447214
dots: (0, 0.618) (1, 0.382) (2, 0.4721) (3, 0.4377) (4, 0.4508) (5, 0.4458) (6, 0.4477)
dots open: (0, 0.1416) (1, 0.062) (2, 0.9351) (3, 0.0034) (4, 0.6332) (5, 0.3659) (6, 0.5381)
label: (0.15, 0.68) φ (points pleins)
label: (2.15, 0.93) π (points creux)
label: (1.15, 0.08) 22/7
label: (3.15, 0.05) 355/113
label middle: (3.2, 0.53) 1/√5
```

### Le théorème de Hurwitz

En 1891, Hurwitz montre que ce $\sqrt{5}$ est une frontière. Tout irrationnel $x$, sans exception, admet une infinité de fractions $\frac{p}{q}$ telles que :

$$
\left| x - \frac{p}{q} \right| < \frac{1}{\sqrt{5}\,q^2}
$$

Nous admettrons cette partie. L'autre se démontre avec l'idée de Liouville : pour $\varphi$, on ne peut pas remplacer $\sqrt{5}$ par une constante $c$ plus grande, car il ne reste alors qu'un nombre fini de fractions. Notons $\psi = \frac{1 - \sqrt{5}}{2}$ l'autre racine de $X^2 - X - 1$. Pour toute fraction $\frac{p}{q}$ :

$$
\begin{aligned}
\left| \frac{p}{q} - \varphi \right| \times \left| \frac{p}{q} - \psi \right| &= \frac{\left| p^2 - pq - q^2 \right|}{q^2} \\
&\geq \frac{1}{q^2}
\end{aligned}
$$

En effet, le numérateur est un entier, et il n'est pas nul puisque $\varphi$ et $\psi$ sont irrationnels. Supposons maintenant que $\frac{p}{q}$ approche $\varphi$ à moins de $\frac{1}{c\,q^2}$. Comme $\varphi - \psi = \sqrt{5}$, la distance de $\frac{p}{q}$ à $\psi$ est au plus $\sqrt{5} + \frac{1}{c\,q^2}$. On reporte :

$$
\frac{1}{q^2} < \frac{1}{c\,q^2} \left( \sqrt{5} + \frac{1}{c\,q^2} \right)
$$

Donc $c - \sqrt{5} < \frac{1}{c\,q^2}$. Si $c > \sqrt{5}$, cela borne $q$, et pour chaque $q$ il n'y a qu'un nombre fini de $p$ possibles. C'est ce que l'on cherchait : tous les irrationnels s'approchent au moins aussi bien que $\varphi$, et $\varphi$ ne s'approche pas mieux que cela. Voilà en quel sens il est le plus irrationnel.

### Deux nuances

Il n'est pas seul à cette place. Pour un nombre dont le développement finit par ne plus contenir que des 1, le calcul de la limite donne encore $\frac{1}{\sqrt{5}}$, et l'on admet que $\sqrt{5}$ ne peut pas non plus y être amélioré ; $\varphi$ est le plus simple de ces nombres. Pour tous les autres irrationnels, on admet aussi que l'on peut remplacer $\sqrt{5}$ par $\sqrt{8}$ dans le théorème. C'est la deuxième marche, et $\sqrt{2}$, avec ses 2, y est.

Et « plus irrationnel » ne veut pas dire « plus transcendant ». C'est même l'inverse qui frappe. Le nombre de Liouville est transcendant parce que des fractions l'approchent extraordinairement bien. Le nombre d'or, simple racine d'une équation du second degré, est de ceux qu'elles approchent le plus mal.

### Dans un tournesol

Cette propriété se voit à l'œil nu. En 1979, Vogel propose un modèle du cœur de tournesol : la $n$-ième graine est à une distance du centre proportionnelle à $\sqrt{n}$, et l'on tourne toujours du même angle d'une graine à la suivante. Si cet angle est une fraction irréductible $\frac{p}{q}$ de tour, les graines s'alignent sur $q$ rayons, avec du vide entre eux. Un angle trop proche d'une fraction de petit dénominateur ne vaut guère mieux : avec $\pi$ tours, les graines suivent $\frac{22}{7}$ et dessinent sept bras, que le petit écart entre les deux nombres courbe en spirale. Pour occuper toute la place, il faut un angle que les fractions approchent mal, compte tenu de leur dénominateur.

```plot title="Cent vingt graines, deux angles" alt="Deux disques de 120 points côte à côte. À gauche, on tourne de pi tours entre deux graines : comme pi est très proche de 22/7, les graines se rangent sur sept bras en spirale, séparés par de larges vides. À droite, on tourne de phi tours : les graines remplissent tout le disque régulièrement, sans vide ni bras séparés ; on y devine seulement des spirales plus fines."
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
label middle: (1.5, 1) π tours
label middle: (2.5, 1) φ tours
```

Tourner de $\varphi$ tours revient à tourner de $\varphi - 1$ tour, soit environ $222{,}5$ degrés, ou $137{,}5$ degrés dans l'autre sens : c'est l'**angle d'or**, que l'on mesure, à peu près, chez beaucoup de plantes. Les spirales que l'on devine encore à droite relient des graines dont les rangs diffèrent de 13, 21 ou 34 : ce sont des dénominateurs de réduites de $\varphi$. Aucune plante ne calcule quoi que ce soit. En 1992, Douady et Couder ont montré que cet angle apparaît de lui-même quand chaque nouvelle pousse se place là où les précédentes la repoussent le moins.

## En résumé

- Un irrationnel n'est pas le quotient de deux entiers ; ses décimales ne deviennent jamais périodiques, et sa fraction continue ne s'arrête jamais.
- La racine carrée d'un nombre premier est irrationnelle, parce qu'un exposant ne peut pas être à la fois pair et impair. Il y a donc une infinité d'irrationnels, et l'argument de la diagonale montre qu'il y en a même strictement plus que de rationnels.
- Un nombre transcendant n'est racine d'aucun polynôme non nul à coefficients entiers. C'est le cas de $e$, de $\pi$ et de presque tous les réels, mais pas de $\sqrt{2}$ ni de $\varphi$.
- Couper une fraction continue donne les meilleures approximations d'un nombre, d'autant meilleures que le quotient partiel suivant est grand.
- Le nombre d'or n'a que des 1 : c'est lui que les fractions approchent le plus mal. En ce sens, il est le plus irrationnel de tous, à égalité avec ceux dont le développement finit comme le sien.

## Sources

- Les gists de l'article : [Irrationality of Square Roots of Prime Numbers](https://gist.github.com/hafeedtech/419349b235fda7dc6f40f18752ff8ec4), [There are infinitely many primes](https://gist.github.com/hafeedtech/2b083eb4930f58ff37d33fc740eb54b6) et [Cantor's diagonal argument](https://gist.github.com/hafeedtech/a2dbca01978564ec5fc1605f2ab36185).
- G. H. Hardy et E. M. Wright, *An Introduction to the Theory of Numbers* (Oxford University Press), pour les fractions continues, le théorème de Hurwitz et les nombres de Liouville.
- Ivan Niven, *A simple proof that π is irrational* (Bulletin of the American Mathematical Society, 1947), une page, avec des intégrales de première année.
- Helmut Vogel, *A better way to construct the sunflower head* (Mathematical Biosciences, 1979), et Stéphane Douady et Yves Couder, *Phyllotaxis as a physical self-organized growth process* (Physical Review Letters, 1992).
- Andrew Sutherland, [Schanuel's conjecture: verification status](https://math.mit.edu/~drew/schanuel/) (décembre 2026), et le [dépôt d'OpenAI](https://github.com/openai/math) qui contient la preuve annoncée.
