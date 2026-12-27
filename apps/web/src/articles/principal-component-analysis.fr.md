Une image de 8 pixels sur 8, c'est 64 nombres. Pour un chiffre écrit à la main, la plupart ne servent à rien : les bords sont souvent blancs, et un pixel ressemble à ses voisins. Avec 16 nombres bien choisis, on reconstruit une image où le chiffre se reconnaît encore. Toute la question est dans « bien choisis ».

L'**analyse en composantes principales** (ACP, en anglais PCA pour *principal component analysis*) répond à cette question depuis 1901. C'est une méthode de **réduction de dimension** : elle décrit les mêmes données avec moins de nombres. Elle cherche les directions dans lesquelles les données varient le plus, garde les premières, et oublie les autres. Nous la construirons sur cinq élèves et deux notes, où tout se calcule à la main, puis sur dix élèves et trois notes, après un rappel des notions de statistiques et d'algèbre linéaire dont elle a besoin. Puis nous l'appliquerons à 342 manchots et à 1797 chiffres manuscrits. Tout le code est [sur GitHub](https://github.com/hafeedtech/hafeed.tech/tree/main/packages/pca), le modèle des chiffres est [sur Hugging Face](https://huggingface.co/hafeedtech/pca-digits), et une [démo interactive](https://huggingface.co/spaces/hafeedtech/pca) permet de chercher l'axe soi-même et de reconstruire des chiffres.

## Cinq élèves, deux notes

Voici les notes sur 20 de cinq élèves, en mathématiques et en physique :

| Élève | Mathématiques | Physique |
| --- | --- | --- |
| A | 8 | 9 |
| B | 10 | 12 |
| C | 12 | 10 |
| D | 14 | 10 |
| E | 16 | 14 |

Imaginons qu'on ne puisse garder qu'**un seul nombre** par élève. Lequel ? La note de mathématiques seule oublie la physique. La moyenne des deux est une idée, mais pourquoi leur donner le même poids ?

Un bon résumé doit distinguer les élèves autant que possible. Si tous obtenaient presque le même nombre, il ne dirait rien d'eux. Il faut donc chercher la combinaison des deux notes qui **étale** le plus les élèves. Pour la trouver, il faut savoir mesurer un étalement, puis décrire une direction : des statistiques, puis de l'algèbre linéaire.

## Rappels de probabilités et de statistiques

### La moyenne et l'espérance

La **moyenne** de $n$ valeurs est leur somme divisée par leur nombre :

$$
\bar{x} = \frac{1}{n} \sum_{i=1}^{n} x_i
$$

Ici, $\bar{x} = 12$ en mathématiques et $\bar{y} = 11$ en physique.

En probabilités, on ne part pas d'une liste de valeurs, mais d'une **variable aléatoire** $X$, un nombre qui dépend du hasard. Son **espérance** $E(X)$ est la moyenne de ses valeurs possibles, chacune comptée selon sa probabilité. Pour un dé équilibré, elle vaut $3{,}5$. Les probabilités décrivent le mécanisme, les statistiques n'en voient qu'un **échantillon** et tentent de remonter au mécanisme : $\bar{x}$ est une estimation de $E(X)$, meilleure quand $n$ grandit.

### La variance et l'écart-type

La **variance** mesure l'étalement : c'est la moyenne des carrés des écarts à la moyenne. Le carré empêche les écarts positifs et négatifs de s'annuler. Pour une variable aléatoire, puis pour un échantillon :

$$
\begin{aligned}
\operatorname{Var}(X) &= E\left( \left(X - E(X)\right)^2 \right) \\
s_x^2 &= \frac{1}{n - 1} \sum_{i=1}^{n} (x_i - \bar{x})^2
\end{aligned}
$$

Pourquoi $n - 1$ et pas $n$ ? Parce que $\bar{x}$ est calculée sur les mêmes valeurs, et tombe donc un peu trop près d'elles : en divisant par $n$, on sous-estimerait la variance en moyenne. Diviser par $n - 1$ corrige exactement ce biais. Pour l'ACP, ce choix ne change pas les axes, seulement l'échelle des variances.

En mathématiques, les écarts à la moyenne sont $-4$, $-2$, $0$, $2$ et $4$. Leurs carrés font 40, et la variance vaut $\frac{40}{4} = 10$. En physique, les écarts sont $-2$, $1$, $-1$, $-1$ et $3$, et la variance vaut $\frac{16}{4} = 4$. L'**écart-type** est la racine carrée de la variance ; il a la même unité que les données, soit environ $3{,}2$ points en mathématiques et $2$ en physique.

### La loi normale, pour voir ces nombres

Beaucoup de grandeurs se répartissent à peu près selon une courbe en cloche : la **loi normale**, ou gaussienne. Deux nombres la décrivent entièrement, son espérance $\mu = E(X)$ et sa variance $\sigma^2 = \operatorname{Var}(X)$ :

$$
f(x) = \frac{1}{\sigma \sqrt{2\pi}} \exp\left( -\frac{(x - \mu)^2}{2\sigma^2} \right)
$$

Cette **densité** ne donne pas la probabilité d'une valeur, mais celle d'un intervalle : c'est l'aire sous la courbe entre ses deux bornes. L'aire totale vaut 1. Supposons que les notes de mathématiques suivent cette loi, et estimons $\mu$ par la moyenne, 12, et $\sigma^2$ par la variance, 10 :

```plot title="La moyenne et l'écart-type sur une gaussienne" alt="Une courbe en cloche, avec la note de mathématiques en abscisse, de 2 à 22, et la densité en ordonnée. Son sommet, à environ 0,126, est au-dessus de la moyenne, 12, marquée par un trait vertical. Deux doubles flèches horizontales partent de la moyenne et rejoignent la courbe, l'une à gauche, à 8,8, l'autre à droite, à 15,2 : chacune mesure un écart-type, 3,2. Entre ces deux valeurs, l'aire sous la courbe est teintée ; elle vaut 68 % de l'aire totale. Sur l'axe, cinq points pleins marquent les notes des élèves : 8, 10, 12, 14 et 16. Trois sont dans la partie teintée."
size: 640 360
x: 2 22 | note de mathématiques
y: 0 0.15 | densité
xticks: 4 8.838=8,8 12 15.162=15,2 20
yticks: 0 0.05=0,05 0.1=0,1
area: exp(-(x - 12)^2 / 20) / sqrt(20 * pi) | 8.838 15.162
vline dotted: 12
curve: exp(-(x - 12)^2 / 20) / sqrt(20 * pi)
span: (8.838, 0.0765) (12, 0.0765)
span: (12, 0.0765) (15.162, 0.0765)
dots: (8, 0) (10, 0) (12, 0) (14, 0) (16, 0)
label middle: (12, 0.137) moyenne : 12
label end: (8.3, 0.0765) écart-type : 3,2
label: (15.7, 0.0765) écart-type : 3,2
label middle: (12, 0.03) 68 % de l'aire
```

La courbe est le mécanisme supposé, les cinq points sont l'échantillon. L'espérance est le centre de la cloche. L'écart-type va du centre au point d'inflexion, là où la courbe, d'abord bombée, commence à se creuser : c'est la longueur de chaque flèche. L'aire teintée est la probabilité d'être à moins d'un écart-type du centre, donc d'avoir ici une note entre 8,8 et 15,2. Elle vaut environ 68 % sur toute gaussienne, et 95 % à moins de deux écarts-types.

La variance règle la largeur. Comme l'aire reste égale à 1, une cloche plus large est aussi plus basse :

```plot title="Deux variances, deux largeurs" alt="Deux courbes en cloche, avec la note en abscisse et la densité en ordonnée. Celle de la physique, en tirets, est centrée sur 11 ; sa variance est 4, et elle est étroite et haute, avec un sommet à environ 0,2. Celle des mathématiques, en trait plein, est centrée sur 12 ; sa variance est 10, et elle est plus large et plus basse, avec un sommet à environ 0,126."
size: 640 360
x: 2 22 | note
y: 0 0.22 | densité
xticks: 4 8 12 16 20
yticks: 0 0.1=0,1 0.2=0,2
curve: exp(-(x - 12)^2 / 20) / sqrt(20 * pi)
curve dashed: exp(-(x - 11)^2 / 8) / sqrt(8 * pi)
label: (12.6, 0.18) physique
label: (15.3, 0.09) mathématiques
```

La gaussienne n'est ici qu'une image. Des notes ne la suivent jamais exactement, ne serait-ce que parce qu'elles s'arrêtent à 0 et à 20. L'ACP ne la suppose pas non plus : elle n'utilise que les moyennes, les variances et les covariances.

### La covariance et la corrélation

La **covariance** dit si deux variables varient ensemble. On multiplie, pour chaque élève, ses deux écarts à la moyenne :

$$
s_{xy} = \frac{1}{n - 1} \sum_{i=1}^{n} (x_i - \bar{x})(y_i - \bar{y})
$$

Le produit est positif quand un élève est du même côté de la moyenne dans les deux matières, négatif quand il est de part et d'autre, et nul quand il est à la moyenne dans l'une des deux, comme C. Ici, la somme fait $8 - 2 + 0 - 2 + 12 = 16$ et la covariance vaut 4 : les bons en mathématiques sont plutôt bons en physique.

Une covariance dépend des unités. Divisée par les deux écarts-types, elle devient la **corrélation**, qui n'en a plus et reste entre -1 et 1 :

$$
r = \frac{s_{xy}}{s_x\,s_y} = \frac{4}{\sqrt{10} \times \sqrt{4}} \approx 0{,}63
$$

Avec deux variables, la gaussienne devient une colline. Vue de dessus, ses lignes de niveau sont des ellipses, dessinées ici avec les moyennes, les variances et la covariance de nos élèves :

```plot title="La covariance, vue de dessus" alt="Les cinq élèves, avec les mathématiques en abscisse et la physique en ordonnée. Deux traits pointillés passent par les moyennes, 12 et 11, et découpent le plan en quatre quarts. Les quarts en haut à droite et en bas à gauche portent un signe plus, les deux autres un signe moins. A et E sont dans les quarts positifs, B et D dans les quarts négatifs, C est sur le trait vertical. Deux ellipses emboîtées, centrées sur le point moyen, penchent vers le haut à droite."
size: 520 440
x: 4 20 | mathématiques
y: 4 18 | physique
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

Les signes sont ceux du produit des deux écarts : A et E tirent la covariance vers le haut, B et D vers le bas. L'ellipse penche parce que la covariance n'est pas nulle. Avec une corrélation nulle, ses axes seraient parallèles à ceux du graphique ; avec une corrélation de 1, elle s'aplatirait en un segment. Son grand axe est justement ce que l'ACP va chercher.

Deux variables corrélées se répètent en partie. C'est cette répétition que l'ACP va exploiter : sans elle, deux variables n'auraient rien à mettre en commun.

### La matrice de covariance

On range le tout dans un tableau : les variances sur la diagonale, les covariances ailleurs. C'est la **matrice de covariance** :

$$
C = \begin{pmatrix} s_x^2 & s_{xy} \\ s_{xy} & s_y^2 \end{pmatrix} = \begin{pmatrix} 10 & 4 \\ 4 & 4 \end{pmatrix}
$$

Avec $d$ variables, elle a $d$ lignes et $d$ colonnes. Elle est **symétrique**, puisque la covariance de $x$ et $y$ est celle de $y$ et $x$. En Python, sans bibliothèque :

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

La fonction `center` déplace l'origine au point moyen : chaque élève est maintenant décrit par ses écarts à la moyenne. L'ACP commence toujours par là.

### Dix élèves, trois matières

Ajoutons cinq élèves, F à J, et une troisième matière, le français :

| Élève | Maths | Physique | Français |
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

Qu'est-ce qui agrandit la matrice ? Pas les élèves. Avec dix élèves et deux matières, elle a toujours deux lignes et deux colonnes, et les nouvelles notes sont choisies pour qu'elle ne change même pas. Plus d'élèves donnent une meilleure estimation, pas une plus grande matrice. C'est la troisième **matière** qui ajoute une ligne et une colonne. En notant $z$ la note de français, dont la moyenne est 12 :

$$
\begin{aligned}
C &= \begin{pmatrix} s_x^2 & s_{xy} & s_{xz} \\ s_{xy} & s_y^2 & s_{yz} \\ s_{xz} & s_{yz} & s_z^2 \end{pmatrix} \\
&= \begin{pmatrix} 10 & 4 & 2 \\ 4 & 4 & 1 \\ 2 & 1 & 8 \end{pmatrix}
\end{aligned}
$$

Les trois variances sont sur la diagonale : 10, 4 et 8. Chaque paire de matières a sa covariance, écrite deux fois. Le coin en haut à gauche est la matrice d'avant. Le français varie presque autant que les mathématiques, mais il leur est peu lié : la corrélation n'est que de $\frac{2}{\sqrt{10} \times \sqrt{8}} \approx 0{,}22$.

Nous garderons la petite matrice pour les calculs à la main, et nous reviendrons à la grande quand l'algorithme sera écrit.

## Rappels d'algèbre linéaire

### Vecteurs, produit scalaire et projection

Un élève est un point du plan, ou un **vecteur** : une liste de deux nombres. Une image de 64 pixels est de même un vecteur de $\mathbb{R}^{64}$. On ne sait pas dessiner cet espace, mais les formules y sont les mêmes que dans le plan. La **dimension** d'un espace est le nombre de coordonnées qu'il faut pour y placer un point : 2 pour le plan, 64 pour celui des images.

Le **produit scalaire** de deux vecteurs multiplie leurs coordonnées deux à deux et additionne. La **norme** d'un vecteur est sa longueur, donnée par le théorème de Pythagore :

$$
\begin{aligned}
u \cdot v &= \sum_{j=1}^{d} u_j v_j \\
\lVert u \rVert &= \sqrt{u \cdot u}
\end{aligned}
$$

Deux vecteurs sont **perpendiculaires**, ou orthogonaux, quand leur produit scalaire est nul. Un vecteur de longueur 1 est dit **unitaire** : il ne sert qu'à indiquer une direction.

C'est tout ce qu'il faut pour projeter. Si $u$ est unitaire, le nombre $u \cdot v$ dit jusqu'où va $v$ dans la direction $u$, et le point $(u \cdot v)\,u$ est l'ombre de $v$ sur l'axe, sa **projection** orthogonale. Projeter, c'est résumer un vecteur par un seul nombre.

### Matrices

Une **matrice** est un tableau de nombres, et surtout une transformation : multipliée par un vecteur, elle en donne un autre. Chaque coordonnée du résultat est le produit scalaire d'une ligne de la matrice avec le vecteur. Essayons avec notre matrice de covariance et deux vecteurs :

$$
\begin{aligned}
\begin{pmatrix} 10 & 4 \\ 4 & 4 \end{pmatrix} \begin{pmatrix} 1 \\ 0 \end{pmatrix} &= \begin{pmatrix} 10 \\ 4 \end{pmatrix} \\
\begin{pmatrix} 10 & 4 \\ 4 & 4 \end{pmatrix} \begin{pmatrix} 2 \\ 1 \end{pmatrix} &= \begin{pmatrix} 24 \\ 12 \end{pmatrix} = 12 \begin{pmatrix} 2 \\ 1 \end{pmatrix}
\end{aligned}
$$

La **transposée** $A^\top$ d'une matrice échange ses lignes et ses colonnes. Un vecteur étant une colonne, $u^\top v$ est une autre écriture du produit scalaire $u \cdot v$.

### Valeurs propres et vecteurs propres

Le second calcul est remarquable. Le vecteur $(1, 0)$ a changé de direction, mais $(2, 1)$ a gardé la sienne : la matrice l'a seulement allongé, douze fois. Un vecteur non nul que la matrice ne fait qu'étirer est un **vecteur propre** (eigenvector), et le facteur est sa **valeur propre** (eigenvalue) :

$$
C\,u = \lambda\,u
$$

Pour les trouver, on écrit que $C - \lambda I$ écrase le vecteur $u$ sur zéro, où $I$ est la matrice identité, qui ne change rien. Il faut pour cela que son déterminant soit nul. Pour une matrice à deux lignes, c'est le produit des deux nombres de la diagonale, moins le produit des deux autres :

$$
\begin{aligned}
(10 - \lambda)(4 - \lambda) - 4 \times 4 &= 0 \\
\lambda^2 - 14\lambda + 24 &= 0 \\
(\lambda - 12)(\lambda - 2) &= 0
\end{aligned}
$$

Les valeurs propres sont donc $\lambda_1 = 12$ et $\lambda_2 = 2$. Les vecteurs propres correspondants, ramenés à la longueur 1, sont :

$$
\begin{aligned}
e_1 &= \frac{1}{\sqrt{5}} \begin{pmatrix} 2 \\ 1 \end{pmatrix} \approx \begin{pmatrix} 0{,}894 \\ 0{,}447 \end{pmatrix} \\
e_2 &= \frac{1}{\sqrt{5}} \begin{pmatrix} -1 \\ 2 \end{pmatrix} \approx \begin{pmatrix} -0{,}447 \\ 0{,}894 \end{pmatrix}
\end{aligned}
$$

Ils sont perpendiculaires, et ce n'est pas un hasard. Le **théorème spectral** dit que toute matrice symétrique réelle à $d$ lignes possède $d$ vecteurs propres unitaires, perpendiculaires deux à deux. Ils forment un nouveau repère de l'espace, tourné par rapport à l'ancien. C'est le résultat que nous admettrons ici.

## L'ACP : chercher l'axe le plus long

### La variance le long d'une direction

Revenons à la question de départ, avec un changement de notation : $x_i$ désigne désormais l'élève entier, le vecteur de ses notes, et $\bar{x}$ le point moyen, $(12, 11)$. Les variances $s_x^2$ et $s_y^2$ restent celles des deux matières. Résumer un élève $x_i$ par un nombre, c'est choisir une direction unitaire $u$ et prendre sa projection, son **score** :

$$
t_i = u \cdot (x_i - \bar{x})
$$

Quelle est la variance des scores ? Leur moyenne est nulle, puisque les données sont centrées. En développant les carrés, on retrouve les variances et la covariance :

$$
\begin{aligned}
\frac{1}{n - 1} \sum_{i=1}^{n} t_i^2 &= s_x^2\,u_1^2 + 2\,s_{xy}\,u_1 u_2 + s_y^2\,u_2^2 \\
&= u^\top C\,u
\end{aligned}
$$

La matrice de covariance ne contient donc pas seulement la variance des deux notes : elle donne celle de **toutes** leurs combinaisons. Faisons tourner l'axe d'un demi-tour et regardons :

```plot title="La variance des scores selon l'angle de l'axe" alt="Une courbe en forme de vague, pour un angle de 0 à 180 degrés. La variance part de 10 à 0 degré, qui est l'axe des mathématiques, monte à son maximum, 12, vers 27 degrés, descend à 4 à 90 degrés, l'axe de la physique, atteint son minimum, 2, vers 117 degrés, puis remonte à 10 à 180 degrés."
size: 640 360
x: 0 180 | angle de l'axe, en degrés
y: 0 14 | variance
xticks: 0 45 90 135 180
yticks: 0 2 4 10 12
curve: 7 + 3 * cos(pi * x / 90) + 4 * sin(pi * x / 90)
dots: (26.57, 12) (116.57, 2)
dots open: (0, 10) (90, 4)
label: (31, 12.7) premier axe
label middle: (116.57, 0.7) second axe
label: (4, 8.8) mathématiques
label: (94, 4.3) physique
```

Le maximum est 12, le minimum est 2. Ce sont les valeurs propres.

### Pourquoi les vecteurs propres

On range les valeurs propres de la plus grande à la plus petite. Comme les vecteurs propres $e_1, \dots, e_d$ forment un repère, toute direction unitaire s'y décompose : $u = a_1 e_1 + \dots + a_d e_d$, avec $a_1^2 + \dots + a_d^2 = 1$. Chaque vecteur propre est simplement étiré par $C$, et les produits entre deux vecteurs propres différents sont nuls. Il reste :

$$
\begin{aligned}
\forall u, \quad \lVert u \rVert = 1 \implies u^\top C\,u &= \sum_{j=1}^{d} \lambda_j a_j^2 \\
&\leq \lambda_1 \sum_{j=1}^{d} a_j^2 = \lambda_1
\end{aligned}
$$

Aucune direction ne fait mieux que $\lambda_1$, et $u = e_1$ l'atteint. **Le premier axe est le vecteur propre de la plus grande valeur propre, et cette valeur est la variance qu'il porte.** Le même raisonnement, limité aux directions perpendiculaires à $e_1$, donne $e_2$ pour le deuxième axe, et ainsi de suite.

Voilà d'où vient le nom de la méthode. Les scores le long du premier axe forment une nouvelle variable, la première **composante principale** ; ceux du deuxième forment la deuxième. L'usage appelle souvent « composante » l'axe lui-même. Nous dirons « axe » pour la direction et « score » pour le nombre. Réduire la dimension, c'est garder les premiers axes, et un score par axe.

La somme des valeurs propres est égale à la somme des variances de départ : ici, $12 + 2 = 10 + 4 = 14$. L'ACP ne crée ni ne perd de variance, elle la répartit autrement. Le premier axe en porte $\frac{12}{14} \approx 86$ %, contre 71 % pour la note de mathématiques seule.

```plot title="Les cinq élèves et leur premier axe" alt="Un nuage de cinq points, avec les mathématiques en abscisse et la physique en ordonnée. Une droite montante passe par le point moyen (12, 11), avec une pente d'un demi. Depuis chaque élève, un trait pointillé perpendiculaire rejoint la droite en un point creux, sa projection. L'élève A, en (8, 9), est exactement sur la droite. Les projections des autres sont (10,8 ; 10,4), (11,6 ; 10,8), (13,2 ; 11,6) et (16,4 ; 13,2)."
size: 480 400
x: 6 18 | mathématiques
y: 6 16 | physique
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

### Étaler le plus, c'est perdre le moins

On peut poser la question à l'envers : quel axe déforme le moins les données quand on les projette dessus ? La réponse est la même. Entre le point moyen, un élève et sa projection, il y a un triangle rectangle. Pythagore donne, en notant $r_i$ la distance de l'élève à l'axe :

$$
\lVert x_i - \bar{x} \rVert^2 = t_i^2 + r_i^2
$$

Le membre de gauche ne dépend pas de l'axe. Quand la somme des $t_i^2$ augmente, celle des $r_i^2$ diminue d'autant. Maximiser la variance gardée, c'est minimiser l'erreur. C'est d'ailleurs ainsi que Karl Pearson pose le problème en 1901 : trouver la droite ou le plan qui passe au plus près d'un nuage de points. Harold Hotelling retrouve la méthode en 1933, par la variance, et lui donne son nom.

Ce n'est pas une régression linéaire. La régression mesure l'erreur à la verticale, parce qu'elle prédit une variable à partir de l'autre. L'ACP la mesure perpendiculairement à l'axe : les deux notes y jouent le même rôle.

## Écrire l'algorithme

Il reste à trouver les vecteurs propres sans résoudre une équation de degré $d$. La **méthode de la puissance itérée** (power iteration) tient en une phrase : prendre un vecteur au hasard, le multiplier par la matrice, le ramener à la longueur 1, recommencer.

En partant de $(1, 0)$, on obtient (0,928 ; 0,371), puis (0,901 ; 0,435), puis (0,895 ; 0,445). Le vecteur propre $e_1$ se dessine déjà. La raison : à chaque multiplication, la part de $e_1$ est étirée 12 fois et celle de $e_2$ seulement 2 fois. L'écart entre les deux se creuse d'un facteur 6 à chaque tour.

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

Le départ est tiré au hasard pour une bonne raison : un vecteur choisi d'avance pourrait être perpendiculaire à l'axe cherché, et ne jamais l'atteindre. La graine du tirage est fixe, pour que le programme affiche toujours la même chose. Le signe final, lui, est une convention, puisque $u$ et $-u$ désignent le même axe.

Pour l'axe suivant, on retire de la matrice la variance déjà trouvée, puis on relance la même recherche :

$$
C' = C - \lambda_1\,e_1 e_1^\top
$$

Attention à l'ordre : $e_1^\top e_1$ est un nombre, mais $e_1 e_1^\top$ est une matrice, dont chaque case est le produit de deux coordonnées de $e_1$.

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

Reste à passer des données aux scores, et des scores aux données. Pour revenir, on repart de la moyenne et on ajoute chaque axe multiplié par son score :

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

Avec les $d$ axes, on retrouve les données, aux arrondis près. Avec $k$ axes, on perd ce que portaient les autres. Si une variable est une combinaison linéaire exacte des autres, il y a moins de $d$ axes à trouver : au-delà, il ne reste que des arrondis, et `fit` s'arrête sur une erreur. Voici le résultat pour nos élèves :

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

L'élève A revient intact, parce qu'il était sur l'axe. L'élève B, meilleur en physique qu'en mathématiques, revient avec 10,8 et 10,4 : son profil particulier était sur l'axe que nous avons abandonné.

Le premier score ressemble à une moyenne pondérée des deux notes, où les mathématiques comptent double. C'est un « niveau général ». Le second oppose la physique aux mathématiques : c'est un « profil ». Personne n'a demandé ces deux notions, mais attention : l'ACP donne des axes, et c'est nous qui les nommons.

### De trois matières à deux nombres

Revenons aux dix élèves. Avec trois matières, l'équation des valeurs propres est de degré 3, mais l'algorithme ne change pas :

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

Les valeurs propres sont 13, 7 et 2, et leur somme est bien $10 + 4 + 8 = 22$. Le premier axe a trois coordonnées positives : c'est encore un niveau général. Le deuxième oppose le français aux deux matières scientifiques. Le troisième est le « profil » de tout à l'heure, la physique contre les mathématiques, et il ne porte plus que 9 % de la variance. Sans lui, on passe de la dimension 3 à la dimension 2. Deux nombres par élève gardent encore $\frac{20}{22} \approx 91$ % de la variance, et la classe tient sur un dessin :

```plot title="Dix élèves, trois matières, deux nombres" alt="Dix points, avec le score sur l'axe 1, le niveau général, en abscisse et le score sur l'axe 2, le français contre les sciences, en ordonnée. F est seul tout à gauche, en (-7,3 ; 0). A est en haut à gauche, en (-3,3 ; 3,7), et E en bas à droite, en (4,1 ; -2,9). H est tout en bas, en (-1,6 ; -4,7). D et G sont confondus en (2,4 ; 2,2)."
size: 640 480
x: -8.5 6 | axe 1 (59 %)
y: -6 5 | axe 2 (32 %)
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

On lit d'un coup d'œil que F a le niveau le plus faible, et que A est meilleur en français qu'en sciences. On voit aussi ce qui se perd. D et G sont au même point, alors que D a 14 et 10 dans les deux matières scientifiques, et G 12 et 14 : ce qui les sépare est tout entier sur le troisième axe.

## Des manchots : attention aux unités

Passons à de vraies données. Le jeu [Palmer Penguins](https://doi.org/10.5281/zenodo.3960218) décrit 344 manchots de trois espèces, observés dans l'archipel Palmer, en Antarctique. Nous gardons les 342 qui ont été mesurés. On connaît pour chacun la longueur et l'épaisseur du bec, la longueur de l'aile et la masse. Peut-on résumer ces quatre mesures en deux nombres ? Appliquons l'ACP telle quelle, puis après une correction que nous allons expliquer :

```text title="uv run python -m pca.penguins"
raw             bill length   bill depth      flipper    body mass
axis 1 99.99 %        0.004       -0.001        0.015        1.000
axis 2  0.01 %        0.308       -0.090        0.947       -0.016
standardized    bill length   bill depth      flipper    body mass
axis 1 68.84 %        0.455       -0.400        0.576        0.548
axis 2 19.31 %        0.597        0.798        0.002        0.084
```

Le premier résultat a l'air merveilleux : un seul axe garde 99,99 % de la variance ! Il ne vaut rien. Cet axe est la masse, à presque rien près. Elle est en grammes, et son écart-type est de 802 ; celui de l'épaisseur du bec, en millimètres, est de 2. Sa variance écrase les autres pour une simple question d'unité. Passons la masse en kilogrammes : c'est elle qui disparaît, et l'axe devient presque la longueur de l'aile, avec 92 % de la variance. Les manchots, eux, n'ont pas changé.

La correction est la **standardisation** : on divise chaque variable par son écart-type, après l'avoir centrée.

$$
z = \frac{x - \bar{x}}{s_x}
$$

Chaque variable a alors une variance de 1 et part avec le même poids. La matrice de covariance devient la matrice des corrélations. Le premier axe ne porte plus que 69 % de la variance, mais il dit quelque chose : il réunit l'aile, la masse et la longueur du bec, et compte l'épaisseur du bec en négatif. C'est à peu près la taille du manchot. Le second axe est la taille du bec, longueur et épaisseur ensemble, presque sans l'aile ni la masse.

```plot title="342 manchots résumés par deux nombres" alt="Un nuage de 342 points, avec le score sur l'axe 1 en abscisse et le score sur l'axe 2 en ordonnée. Les manchots papous, en points pleins, forment un groupe à part, à droite, autour de (2,0 ; -0,4). Les manchots Adélie, en points pleins, sont à gauche, autour de (-1,5 ; -0,1). Les manchots à jugulaire, en points creux, sont au-dessus d'eux, autour de (-0,4 ; 1,0), et les deux groupes se recouvrent en partie."
size: 640 560
x: -3.25 4.25 | axe 1 (69 % de la variance)
y: -2.75 3.25 | axe 2 (19 %)
xticks: -2 0 2 4
yticks: -2 -1 0 1 2 3
dots: (-1.8, 0) (-1.3, -0.4) (-1.4, -0.2) (-1.9, 0) (-1.9, 0.8) (-1.8, -0.4) (-0.8, 0.5) (-1.8, -0.8) (-1.2, 1) (-1.7, -0.8) (-1.7, -0.7) (-1.8, -0.2) (-1.9, 1) (-1.6, 0.6) (-1.7, -0.6) (-1.6, 0.1) (-0.8, 1.3) (-2.3, -0.6) (-1, 2) (-2.4, -0.3) (-2.1, -0.1) (-1.8, -0.1) (-1.5, -0.3) (-1.6, -0.6) (-1.9, -0.3) (-1.8, 0.2) (-1.7, -0.2) (-2.7, -0.2) (-1.7, 0.3) (-1.9, -0.8) (-1.9, -0.4) (-1.6, -0.3) (-1.5, 0.3) (-1.4, -1) (-1.4, 1.1) (-2.4, 0.1) (-1.1, 0.4) (-1, 0.1) (-2.3, -0.4) (-0.6, 1.1) (-2, -1) (-0.9, 0.2) (-1.9, 0.4) (-2.6, -0.1) (-1.8, -0.6) (-1.4, 1.5) (-1.1, 0.3) (-0.8, 0.7) (-2.4, -0.8) (-1.3, 0.3) (-1.5, -0.5) (-1.2, 0.3) (-2.2, -1.2) (-1.5, 0) (-2, -1.1) (-1.1, 1.3) (-1.6, -0.8) (-0.9, 0.1) (-2.2, -1) (-1.3, -1.4) (-1.2, 0.5) (-1.8, -1.2) (-0.6, 0.7) (-2.1, -0.5) (-1.3, 0) (-1, -0.5) (-0.4, 0.9) (-0.6, 0.4) (-0.9, -0.5) (-1.9, 0.1) (-1.4, -1.3) (-0.9, 0.6) (0, 0.1) (-1.5, -0.1) (-1.6, 0.9) (-1.8, 0.1) (-1.8, -0.3) (-1.5, 0.2) (-1.3, -0.6) (-0.2, 0.1) (-2, -1.2) (-1, -0.1) (-1.9, -0.9) (-0.3, 0.4) (-1.6, -0.1) (-0.7, 0.2) (-2.5, -1.7) (-1.6, -0.7) (-1.8, -1.3) (-1.5, 0.5) (-2, -0.2) (-0.8, -0.6) (-1.7, 0.5) (-2, -0.8) (-0.2, 0.7) (-0.7, -0.9) (-0.6, 1.5) (-0.7, 0.8) (-1.7, 0.9) (-0.6, 0.3) (-1.7, -1.1) (-1.6, 0.2) (-1.9, -1.6) (-0.9, 0.4) (-1.6, -0.5) (-0.6, 0.2) (0.1, 0.3) (-1.7, -0.4) (-1.1, 0.7) (-1.7, -0.3) (-0.7, -0.1) (-1.7, -0.5) (-1, -0.2) (-1.1, 0.8) (-1.6, -1.1) (-0.8, -0.2) (-1.2, -0.5) (-1.4, -0.4) (-2, -2.1) (-1.7, -1) (-1.1, 0.1) (-2.1, -0.4) (-1.5, -0.7) (-1.3, -0.3) (-1.6, -0.9) (1.6, -1.3) (2.9, 0.5) (1.6, -0.7) (2.6, 0) (2.2, -0.5) (1.6, -1.2) (1.5, -0.8) (2, -0.3) (1.2, -1.6) (1.8, -0.3) (1.3, -1.7) (2.2, 0.3) (1.7, -1.2) (2.5, -0.4) (1, -0.8) (2.5, 0.2) (0.9, -1.7) (3.1, 0) (2.5, -0.2) (2.8, -0.3) (1.8, -0.9) (1.4, -0.8) (1.6, -0.2) (1.9, -1.7) (1.8, -0.5) (1.2, -1.1) (2.3, -0.3) (1.6, -0.6) (2.6, 0.1) (2.2, -0.3) (1.2, -1.3) (1.5, -0.9) (3.8, 1.9) (2.1, 0.3) (1.6, -1.5) (1.5, 0.2) (1.1, -1.4) (1.8, 0.1) (0.7, -1.6) (2.7, 0.3) (1.3, -1.2) (1.9, -0.2) (2.6, 0.4) (1.8, -1.3) (2.6, 0.3) (2, -1.4) (1.7, -0.3) (1.6, -0.8) (2.5, -0.6) (1.2, -1) (2.5, -0.1) (1.9, -0.8) (1, -1.3) (1.9, -0.6) (0.9, -1.1) (2.8, 0.1) (1.1, -1.2) (1.5, -1.1) (3.4, 0.7) (2.8, 0.7) (2.9, 0.4) (2.8, 0) (1.7, -0.4) (1.9, -0.3) (2.1, -0.1) (2, -0.6) (1.6, -0.5) (2.9, 0.2) (2.8, 0.6) (2.4, 0) (1.7, -0.5) (2.7, 0.4) (2.5, 0.3) (2.6, 1) (2.7, -0.3) (2.8, 1) (1.9, -0.4) (2.1, -0.6) (1.3, -0.6) (2.4, 0.6) (3.1, 1.4) (1.7, -0.2) (2.9, -0.2) (1.9, -0.9) (1.9, 0) (1, -1.2) (2.7, 0.6) (1.1, -1.3) (2, -0.2) (2.1, 0) (3.1, 0.3) (1.2, -0.8) (2.9, 0.6) (1.6, -1) (3.5, 0.9) (1.5, -0.4) (2, -1) (1.8, -0.8) (2.8, 0.3) (1.7, -0.7) (2, 0.4)
dots open: (-0.8, 0.5) (-0.4, 1.6) (-0.5, 1.6) (-1.2, 0.7) (-0.3, 2) (-0.3, 0.4) (-1.6, 0.6) (-0.1, 1.2) (-0.5, 0.9) (-0.4, 1.9) (-0.5, 0.5) (-0.6, 2.1) (-0.8, 0.3) (0.4, 1.3) (-0.7, 0.1) (0, 1.7) (-0.8, 1.8) (-0.1, 1.7) (-1, 0.8) (0.1, 1) (-1.4, -0.2) (-0.6, 0.6) (-1.4, -0.4) (0.1, 1.6) (-0.3, 1.1) (-0.2, 1.3) (-0.7, 0.5) (0.6, 2.2) (-1.4, -0.7) (0.2, 2.6) (-1.2, -0.4) (0.3, 1.4) (-0.5, 1.2) (0.1, 0.2) (-0.4, 0.8) (0.7, 2.4) (-1, -0.1) (0.1, 1.5) (-0.5, 1.5) (-0.5, 0) (-0.1, 1) (0.5, 1.3) (-0.6, 0.9) (0.4, 1.6) (-0.9, 1.4) (0, 0.6) (-0.2, 0.1) (-0.6, 0.2) (0, 1.8) (-1.3, -0.2) (-0.3, 1.5) (-0.8, -0.2) (0, 1.3) (-1.1, 1) (0.2, 1.8) (-0.4, 0.1) (0.6, 2.3) (-0.7, 0.3) (-0.4, 1) (0.5, 1.5)
label middle: (-2.3, -2.45) Adélie
label middle: (-1.4, 2.75) à jugulaire
label middle: (3, -1.6) papous
```

L'algorithme n'a jamais su qu'il y avait trois espèces. Nous les avons marquées après coup. Les papous se détachent, parce que ce qui varie le plus d'un manchot à l'autre, la taille, est aussi ce qui les distingue. C'est une bonne surprise, pas une garantie : les deux autres espèces, elles, se recouvrent en partie.

Pourquoi l'épaisseur du bec compte-t-elle en négatif ? Dans chaque espèce, une grande aile va plutôt avec un bec épais : la corrélation va de 0,31 à 0,71. Sur l'ensemble, elle est de -0,58, parce que les papous ont à la fois les plus grandes ailes et les becs les plus minces. L'ACP a vu le mélange, pas les groupes. Une corrélation peut ainsi changer de signe quand on réunit des groupes : c'est le **paradoxe de Simpson**.

Faut-il toujours standardiser ? Oui quand les variables ont des unités différentes. Non, en général, quand elles partagent la même, comme les pixels d'une image : un pixel qui varie peu porte alors souvent peu d'information, et le grossir reviendrait surtout à amplifier du bruit.

### Combien d'axes garder

Il n'y a pas de règle exacte, mais trois usages courants :

- fixer une **part de variance** : pour les manchots, deux axes en gardent 88 %, trois en gardent 97 % ;
- chercher le **coude** : on trace les valeurs propres dans l'ordre, et on s'arrête quand la courbe s'aplatit ;
- regarder **ce qu'on en fait** : si les scores servent ensuite à un autre modèle, on garde le nombre d'axes qui lui donne ses meilleurs résultats sur des données de validation.

Pour dessiner, la question ne se pose pas : on en garde deux, et on écrit sur les axes la part qu'ils portent.

## Des chiffres : 64 nombres ou 16

Dernier exemple, celui de l'introduction. Le jeu [Optical Recognition of Handwritten Digits](https://doi.org/10.24432/C50P49) contient des chiffres écrits à la main. Nous prenons les 1797 images que fournit scikit-learn. Chacune a 8 pixels sur 8, et chaque pixel vaut de 0 à 16.

Nous calculons les axes sur les 1437 premières images, et nous mettons les 360 dernières de côté. Cela compte, même sans étiquettes : la moyenne et les axes sont appris. Les mesurer sur les images qui ont servi à les calculer donnerait, en général, un résultat un peu trop flatteur.

```plot title="La part de la variance gardée selon le nombre d'axes" alt="Une courbe qui monte vite puis s'aplatit, pour un nombre d'axes de 0 à 64, sur les images d'entraînement. Un axe garde 15 % de la variance, deux 28 %, cinq 55 %, dix 74 %, seize 85 %, vingt et un 90 %, trente-deux 97 %, et au-delà de quarante axes la courbe est presque à 100 %. Une droite en tirets marque 90 %."
size: 640 360
x: 0 64 | nombre d'axes gardés
y: 0 105 | variance (%)
xticks: 0 8 16 32 48 64
yticks: 0 25 50 75 100
line: (0, 0) (1, 14.7) (2, 28.2) (3, 40.0) (4, 48.7) (5, 54.6) (6, 59.6) (7, 63.9) (8, 67.5) (9, 70.8) (10, 73.9) (11, 76.3) (12, 78.7) (13, 80.5) (14, 82.2) (15, 83.7) (16, 85.1) (17, 86.4) (18, 87.6) (19, 88.6) (20, 89.5) (21, 90.4) (22, 91.2) (23, 91.9) (24, 92.7) (28, 95.0) (32, 96.6) (36, 97.9) (40, 98.8) (48, 99.9) (64, 100.0)
hline dashed: 90
dots: (16, 85.1) (21, 90.4)
label: (18, 69) 16 axes : 85 %
label: (23, 82.5) 21 axes : 90 %
```

Que perd-on vraiment ? Voici deux mesures, sur les 360 images que l'ACP n'a jamais vues : la part de variance gardée, et la part des images dont on retrouve le bon chiffre à partir des seuls scores. Pour lire un chiffre, on cherche les trois images d'entraînement dont les scores sont les plus proches, et elles votent.

| Nombres gardés | Variance gardée | Chiffres reconnus |
| --- | --- | --- |
| 2 | 29,3 % | 57,8 % |
| 5 | 53,2 % | 90,3 % |
| 10 | 72,7 % | 93,6 % |
| 16 | 83,5 % | 95,3 % |
| 32 | 96,3 % | 96,4 % |
| 64 | 100,0 % | 96,7 % |

Avec 16 nombres au lieu de 64, on reconnaît 95,3 % des chiffres, contre 96,7 % avec tous les pixels. Les 1797 images demanderaient 115 008 nombres. Avec 16 axes, il en faut 29 840, en comptant la moyenne et les axes : presque quatre fois moins.

Avec deux nombres seulement, on ne reconnaît que 57,8 % des chiffres. C'est peu, mais bien plus que les 10 % du hasard, et l'image reconstruite n'est pourtant qu'une tache floue. La [démo](https://huggingface.co/spaces/hafeedtech/pca) montre les deux : la carte des 360 images selon leurs deux premiers scores, et l'image qui se précise à mesure qu'on ajoute des axes.

Chaque axe est d'ailleurs une image, lui aussi : 64 nombres, positifs ou négatifs, qui ajoutent de l'encre à certains pixels et en retirent à d'autres. Un chiffre reconstruit est l'image moyenne, plus un dosage de ces images. Le modèle publié ne contient rien d'autre : la moyenne, les axes et leurs variances, dans un fichier de 17 ko.

## En pratique, avec NumPy

On n'écrit pas sa puissance itérée tous les jours. NumPy sait calculer les vecteurs propres d'une matrice symétrique, avec `eigh` :

```python title="packages/pca/src/pca/model.py"
def fit(x):
    """From the eigenvectors of the covariance matrix."""
    matrix = np.cov(x, rowvar=False)
    variances, vectors = np.linalg.eigh(matrix)  # the smallest first
    # Rounding can leave a variance of zero slightly below zero.
    variances = variances[::-1].clip(min=0)
    return PCA(x.mean(axis=0), oriented(vectors.T[::-1]), variances)
```

### Le chemin de la SVD

Il existe une autre route, qui évite de former la matrice de covariance. Rangeons les données centrées dans une matrice $X$, une ligne par exemple. Alors $C = \frac{1}{n - 1} X^\top X$. La **décomposition en valeurs singulières** (SVD) écrit $X$ comme un produit de trois matrices :

$$
X = U S V^\top
$$

Les colonnes de $U$ et celles de $V$ sont unitaires et perpendiculaires entre elles, et $S$ ne contient que des nombres positifs ou nuls $s_1, s_2, \dots$ sur sa diagonale. En remplaçant $X$ dans $C$, les $U$ disparaissent, puisque $U^\top U$ est la matrice identité :

$$
C = \frac{1}{n - 1} V S^2 V^\top
$$

Les colonnes de $V$ sont donc les axes, et les variances se lisent sur $S$ :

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

L'avantage est la précision : former $X^\top X$ met les valeurs singulières au carré, et les plus petites peuvent se perdre dans les arrondis. La SVD apporte aussi une garantie, démontrée par Carl Eckart et Gale Young en 1936 : de toutes les façons de résumer $X$ avec $k$ axes, l'ACP est celle dont l'erreur, mesurée en carrés, est la plus petite.

Quatre versions, celle écrite à la main, les deux de NumPy et celle de scikit-learn, doivent donc trouver les mêmes variances. Sur les manchots standardisés :

```text title="uv run python -m pca.compare"
axis       by hand          eigh           SVD  scikit-learn
   1    2.75375512    2.75375512    2.75375512    2.75375512
   2    0.77251675    0.77251675    0.77251675    0.77251675
   3    0.36523591    0.36523591    0.36523591    0.36523591
   4    0.10849222    0.10849222    0.10849222    0.10849222
```

Elles s'accordent sur les huit décimales affichées. Dans un vrai projet, on prend celle de scikit-learn, `sklearn.decomposition.PCA`, qui centre les données toute seule, mais ne les standardise pas. Elle choisit sa route selon la forme des données : la matrice de covariance et `eigh` quand il y a bien plus de lignes que de colonnes, comme ici, une SVD sinon. L'option `svd_solver="full"` impose la SVD complète.

## Ce que l'ACP ne voit pas

L'ACP est rapide, demande peu de choix, et donne toujours une réponse. C'est aussi son danger.

**Variance ne veut pas dire importance.** L'ACP garde ce qui varie, pas ce qui compte pour vous. Prenons deux groupes inventés, très étirés dans le même sens :

```plot title="Deux groupes que le premier axe confond" alt="Douze points inventés, en deux rangées horizontales de six. Les points pleins sont vers y = 1, les points creux vers y = -1, et les deux rangées s'étendent de x = -5 à x = 5. Le premier axe, une droite en tirets, est presque horizontal et passe entre les deux rangées : projetés dessus, les points des deux groupes se mélangent."
size: 640 320
x: -6.5 6.5 | x
y: -3.25 3.25 | y
xticks: -5 0 5
yticks: -1 0 1
curve dashed: -0.0157 * x
dots: (-5, 1.2) (-3, 0.8) (-1, 1.1) (1, 0.9) (3, 1.2) (5, 0.8)
dots open: (-5, -0.8) (-3, -1.2) (-1, -0.9) (1, -1.1) (3, -0.8) (5, -1.2)
label middle: (0, 2) groupe 1
label middle: (0, -2.3) groupe 2
label end: (6.4, -0.65) axe 1
```

Le premier axe porte 92 % de la variance, et projeter dessus mélange les deux groupes. Tout ce qui les distingue est dans les 8 % jetés. Quand on connaît les groupes et qu'on veut les séparer, il faut une méthode qui les utilise, comme l'analyse discriminante linéaire.

**Elle ne connaît que les lignes droites.** Des points enroulés en spirale n'ont pas d'axe qui les déroule. L'ACP à noyau, t-SNE ou UMAP savent suivre des formes courbes. Les deux dernières servent surtout à dessiner : les distances entre groupes éloignés n'y veulent pas dire grand-chose.

**Elle est sensible aux valeurs extrêmes.** Les écarts comptent au carré. Une seule erreur de saisie, un élève noté 160 au lieu de 16, suffit à faire pivoter le premier axe.

**Ses axes sont des mélanges.** « La longueur de l'aile » se comprend, « $0{,}58$ fois l'aile plus $0{,}55$ fois la masse » et deux autres termes, moins. Si l'on doit expliquer chaque variable, mieux vaut parfois en choisir quelques-unes.

### Et les réseaux de neurones ?

Un **auto-encodeur** est un réseau qui doit rendre son entrée après l'avoir fait passer par une couche plus étroite. Sans fonction d'activation, et avec l'erreur au carré pour perte, le meilleur qu'il puisse faire est de retrouver le sous-espace de l'ACP, comme l'ont montré Pierre Baldi et Kurt Hornik en 1989. Avec des activations, il peut apprendre des résumés courbes. Si ces mots sont nouveaux, l'article [Du perceptron à XOR](/writing/from-the-perceptron-to-xor) les explique un par un.

## En résumé

- L'ACP remplace des variables corrélées par des axes perpendiculaires, rangés de celui qui varie le plus à celui qui varie le moins. Ne garder que les premiers réduit la dimension.
- Ces axes sont les vecteurs propres de la matrice de covariance. Chaque valeur propre est la variance portée par son axe.
- Garder le plus de variance et reconstruire avec le moins d'erreur sont un seul et même problème.
- On centre toujours. On standardise quand les unités diffèrent, sinon la variable aux plus grands nombres gagne.
- Seize nombres sur 64 suffisent pour reconnaître 95 % des chiffres d'un jeu simple.
- Les axes sont ce qui varie, pas forcément ce qui compte.

## Sources

- Karl Pearson, [On lines and planes of closest fit to systems of points in space](https://doi.org/10.1080/14786440109462720) (Philosophical Magazine, 1901).
- Harold Hotelling, [Analysis of a complex of statistical variables into principal components](https://doi.org/10.1037/h0071325) (Journal of Educational Psychology, 1933).
- Carl Eckart et Gale Young, [The approximation of one matrix by another of lower rank](https://doi.org/10.1007/BF02288367) (Psychometrika, 1936).
- Pierre Baldi et Kurt Hornik, [Neural networks and principal component analysis: Learning from examples without local minima](https://doi.org/10.1016/0893-6080%2889%2990014-2) (Neural Networks, 1989).
- Kristen Gorman, Tony Williams et William Fraser, [Ecological sexual dimorphism and environmental variability within a community of Antarctic penguins](https://doi.org/10.1371/journal.pone.0090081) (PLoS ONE, 2014), l'étude d'où viennent les mesures des manchots.
- Allison Horst, Alison Hill et Kristen Gorman, [palmerpenguins](https://doi.org/10.5281/zenodo.3960218) (2020, CC0), le jeu de données.
- E. Alpaydin et C. Kaynak, [Optical Recognition of Handwritten Digits](https://doi.org/10.24432/C50P49) (UCI Machine Learning Repository, 1998, CC BY 4.0).
- La documentation de [NumPy](https://numpy.org/doc/stable/reference/routines.linalg.html) et celle de [scikit-learn](https://scikit-learn.org/stable/modules/decomposition.html#pca). Le code de l'article a été exécuté avec NumPy 2.5.5, scikit-learn 1.10.0 et Python 3.13.
