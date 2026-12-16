Le 20 novembre 2026, une preuve de l'hypothèse de Riemann a été annoncée : dix-sept millions de lignes écrites avec une IA, et vérifiées par un programme. La question avait cent soixante-sept ans, et un million de dollars attend toujours celui qui la résout. Pour comprendre ce qu'elle dit, il faut pourtant partir de beaucoup plus bas : de la factorielle, celle du lycée.

Le chemin tient en trois prolongements. La factorielle, définie sur les entiers naturels $\mathbb{N}$, s'étend aux réels $\mathbb{R}$ puis aux complexes $\mathbb{C}$ : c'est la fonction Gamma. Une somme toute simple, celle des $\frac{1}{n^s}$, s'étend de la même façon : c'est la fonction dzêta. Et l'hypothèse de Riemann dit où dzêta s'annule. Cet article suppose le programme de classes préparatoires : séries, intégrales généralisées, nombres complexes. Le reste est expliqué en route, y compris ce qu'est une racine.

## La factorielle

Pour $n \in \mathbb{N}^*$, la factorielle de $n$ est le produit des entiers de 1 à $n$ :

$$
n! = 1 \times 2 \times 3 \times \dots \times n
$$

Elle compte les façons de ranger $n$ objets : $n$ choix pour le premier, $n-1$ pour le deuxième, et ainsi de suite. Il y a $3! = 6$ façons de ranger trois livres sur une étagère, et $52! \approx 8 \times 10^{67}$ façons de battre un jeu de cartes.

Tout tient dans un point de départ et une relation de récurrence :

$$
\begin{cases}
0! = 1 \\
\forall n \in \mathbb{N}, \quad (n+1)! = (n+1) \times n!
\end{cases}
$$

La convention $0! = 1$ n'a rien d'arbitraire. Il y a exactement une façon de ranger zéro objet, qui est de ne rien faire, et c'est la seule valeur compatible avec la récurrence : $1! = 1 \times 0!$.

La factorielle croît plus vite que toute exponentielle. La formule de Stirling en donne l'ordre de grandeur :

$$
n! \underset{n \to +\infty}{\sim} \sqrt{2\pi n} \left(\frac{n}{e}\right)^n
$$

Le symbole $\sim$ dit que le quotient des deux membres tend vers 1 quand $n$ tend vers l'infini. Pour $n = 10$, la formule donne 3 598 696 au lieu de 3 628 800 : moins de 1 % d'écart. On y voit déjà $\pi$ et $e$, que rien n'annonçait dans un produit d'entiers. C'est le signe que la factorielle cache une fonction plus riche.

## Prolonger la factorielle : la fonction Gamma

Que vaudrait la factorielle de $\frac{1}{2}$ ? La question n'a pas de sens pour un produit d'entiers. Elle en prend un si l'on cherche une fonction définie sur les réels, qui coïncide avec la factorielle sur les entiers et qui garde sa récurrence. En 1729, Euler en trouve une. On l'écrit aujourd'hui avec une intégrale :

$$
\Gamma(x) = \int_0^{+\infty} t^{x-1} e^{-t} \,\mathrm{d}t
$$

L'intégrale converge pour tout $x \in \mathbb{R}_+^*$, c'est-à-dire tout réel strictement positif. En $+\infty$, l'exponentielle l'emporte sur toute puissance de $t$. En 0, la fonction à intégrer est équivalente à $t^{x-1}$, qui est intégrable exactement quand $x > 0$.

Une intégration par parties donne la récurrence. On dérive $t^x$ et on intègre $e^{-t}$ :

$$
\begin{aligned}
\Gamma(x+1) &= \left[ -t^x e^{-t} \right]_0^{+\infty} + x \int_0^{+\infty} t^{x-1} e^{-t} \,\mathrm{d}t \\
&= x\,\Gamma(x)
\end{aligned}
$$

Le crochet est nul aux deux bornes. Comme $\Gamma(1) = \int_0^{+\infty} e^{-t} \,\mathrm{d}t = 1$, une récurrence immédiate donne :

$$
\forall n \in \mathbb{N}, \quad \Gamma(n+1) = n!
$$

Le décalage d'une unité est un accident historique, dû à Legendre, et on vit avec.

On peut maintenant répondre à la question. Le changement de variable $t = u^2$ ramène $\Gamma\left(\frac{1}{2}\right)$ à l'intégrale de Gauss :

$$
\begin{aligned}
\Gamma\left(\frac{1}{2}\right) &= \int_0^{+\infty} \frac{e^{-t}}{\sqrt{t}} \,\mathrm{d}t \\
&= 2 \int_0^{+\infty} e^{-u^2} \,\mathrm{d}u = \sqrt{\pi}
\end{aligned}
$$

La factorielle de $\frac{1}{2}$ vaut donc :

$$
\Gamma\left(\frac{3}{2}\right) = \frac{1}{2}\,\Gamma\left(\frac{1}{2}\right) = \frac{\sqrt{\pi}}{2} \approx 0{,}886
$$

Voilà d'où venait le $\pi$ de la formule de Stirling.

```plot title="La fonction Gamma sur l'axe réel" alt="La courbe de Gamma passe par les points (1, 1), (2, 1), (3, 2) et (4, 6), c'est-à-dire par les factorielles 0!, 1!, 2! et 3!, et par le point (3/2, 0,886). À droite de zéro elle descend depuis l'infini, atteint un minimum vers x = 1,46 puis remonte très vite. À gauche de zéro elle a une branche entre deux entiers consécutifs, tour à tour négative et positive, et part à l'infini en 0, -1, -2, -3 et -4."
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
label middle: (1.5, -0.9) Γ(3/2) ≈ 0,886
```

### À gauche de zéro

L'intégrale diverge pour $x \leq 0$, mais la récurrence se lit dans l'autre sens : $\Gamma(x) = \frac{\Gamma(x+1)}{x}$. Le membre de droite a un sens pour $-1 < x < 0$, ce qui définit $\Gamma$ sur cet intervalle ; puis sur $-2 < x < -1$, et ainsi de suite. En 0, la division fait partir la fonction à l'infini, et le défaut se propage à tous les entiers négatifs. Ces points sont les **pôles** de $\Gamma$. La figure montre aussi ce que $\Gamma$ ne fait jamais : s'annuler.

### Dans le plan complexe

Rien n'oblige $x$ à rester réel. Pour $z \in \mathbb{C}$ et $t \in \mathbb{R}_+^*$, on pose $t^{z-1} = e^{(z-1)\ln t}$, dont le module vaut $t^{\operatorname{Re}(z)-1}$. L'intégrale converge donc dès que $\operatorname{Re}(z) > 0$, par le même argument, et la récurrence la prolonge à $\mathbb{C} \setminus \{0, -1, -2, \dots\}$, le plan privé des pôles.

Sur ce domaine, $\Gamma$ est dérivable par rapport à la variable complexe. Ces fonctions, dites **holomorphes**, sont d'une rigidité sans équivalent chez les fonctions de la variable réelle : deux fonctions holomorphes sur un même domaine d'un seul tenant, qui coïncident sur un petit disque ou même sur un segment, coïncident partout. Une fonction donnée sur un morceau du plan a donc au plus un prolongement holomorphe à un domaine donné. C'est le **prolongement analytique**, et c'est ce qui autorise à parler du prolongement de $\Gamma$, et bientôt de celui de dzêta, avec un article défini.

## La fonction dzêta

Prenons maintenant une autre somme du programme, la série de Riemann :

$$
\zeta(s) = \sum_{n=1}^{\infty} \frac{1}{n^s}
$$

Elle converge pour $s > 1$ et diverge pour $s \leq 1$ : pour $s = 1$, c'est la série harmonique. Euler calcule en 1735 la valeur $\zeta(2) = \frac{\pi^2}{6}$, encore un $\pi$ inattendu. Deux ans plus tard, il découvre ce qui fait tout l'intérêt de cette fonction : elle se factorise selon les nombres premiers.

$$
\zeta(s) = \prod_{p \text{ premier}} \frac{1}{1 - p^{-s}}
$$

L'idée de la preuve tient en deux lignes. Chaque facteur est la somme d'une série géométrique, $1 + p^{-s} + p^{-2s} + \dots$ En développant le produit, on obtient les $n^{-s}$ pour tous les entiers $n$, chacun une fois et une seule, parce que tout entier s'écrit d'une seule façon comme produit de nombres premiers. La somme porte sur tous les entiers, le produit sur les seuls nombres premiers : toute information sur $\zeta$ devient une information sur les nombres premiers. Un premier exemple : s'ils étaient en nombre fini, le produit resterait borné quand $s$ tend vers 1, alors que la somme tend vers l'infini. Il y a donc une infinité de nombres premiers.

Pour $s \in \mathbb{C}$, le module de $n^{-s}$ vaut $n^{-\operatorname{Re}(s)}$. La série converge donc absolument sur le demi-plan $\operatorname{Re}(s) > 1$, où $\zeta$ est holomorphe. C'est Riemann qui, en 1859, a l'idée de la regarder là, et de chercher à sortir de ce demi-plan.

### Où Gamma rencontre dzêta

Les deux fonctions de cet article sont liées. Dans l'intégrale qui définit $\Gamma(s)$, le changement de variable $t = nu$ fait apparaître $n^{-s}$ :

$$
\frac{\Gamma(s)}{n^s} = \int_0^{+\infty} u^{s-1} e^{-nu} \,\mathrm{d}u
$$

On somme sur $n$. À gauche apparaît $\zeta(s)$ ; à droite, une série géométrique, puisque $\sum_{n \geq 1} e^{-nu} = \frac{1}{e^u - 1}$. Pour $\operatorname{Re}(s) > 1$ :

$$
\Gamma(s)\,\zeta(s) = \int_0^{+\infty} \frac{u^{s-1}}{e^u - 1} \,\mathrm{d}u
$$

Le prolongement de la factorielle se retrouve au cœur de dzêta. C'est par des formules de cette famille que Riemann a prolongé $\zeta$.

### Sortir du demi-plan

Un premier pas ne demande que des séries alternées. On change un signe sur deux :

$$
\eta(s) = \sum_{n=1}^{\infty} \frac{(-1)^{n-1}}{n^s} = \left(1 - 2^{1-s}\right) \zeta(s)
$$

L'égalité vient de ce que $\zeta(s) - \eta(s)$ ne garde que les termes pairs, comptés deux fois : c'est $2 \times 2^{-s}\,\zeta(s)$. Or la série alternée converge sur un domaine plus grand, tout le demi-plan $\operatorname{Re}(s) > 0$. En divisant, on obtient $\zeta$ sur ce demi-plan, sauf en $s = 1$, où elle a un pôle. Aux autres points où $1 - 2^{1-s}$ s'annule, $\eta$ s'annule aussi et le quotient garde un sens.

Le reste du plan vient d'une symétrie que Riemann démontre en 1859, l'**équation fonctionnelle** :

$$
\zeta(s) = 2^s \pi^{s-1} \sin\left(\frac{\pi s}{2}\right) \Gamma(1-s)\,\zeta(1-s)
$$

Elle relie les valeurs de $\zeta$ en $s$ et en $1-s$, deux points symétriques par rapport à $\frac{1}{2}$. Si $\operatorname{Re}(s) \leq 0$, alors $\operatorname{Re}(1-s) \geq 1$ et tout le membre de droite est connu par l'étape précédente : la formule définit $\zeta(s)$. En 0, où le sinus s'annule et où $\zeta(1-s)$ a son pôle, on passe à la limite : $\zeta(0) = -\frac{1}{2}$. La fonction dzêta est maintenant définie et holomorphe sur $\mathbb{C} \setminus \{1\}$, tout le plan complexe sauf 1.

On peut alors calculer des valeurs que la série n'atteint pas. En $s = -1$, l'équation donne :

$$
\begin{aligned}
\zeta(-1) &= \frac{1}{2} \times \frac{1}{\pi^2} \times (-1) \times \Gamma(2) \times \zeta(2) \\
&= -\frac{1}{12}
\end{aligned}
$$

C'est le sens exact de la célèbre « égalité » $1 + 2 + 3 + \dots = -\frac{1}{12}$ : la série diverge bel et bien, et $-\frac{1}{12}$ est la valeur en $-1$ de la fonction qui la prolonge.

```plot title="La fonction dzêta sur l'axe réel" alt="À droite de 1, la courbe de dzêta descend depuis l'infini et se rapproche de 1 par le haut, en passant par le point (2, 1,645). En 1 elle a un pôle : juste à gauche de 1 elle plonge vers moins l'infini. Entre 0 et 1 elle est négative et passe par le point (0, -1/2). À gauche de 0 elle reste très près de l'axe, qu'elle traverse en -2, -4 et -6 : ce sont les zéros triviaux."
x: -7.5 4.5 | s
y: -3 4 | ζ(s)
xticks: -6 -4 -2 0 1 2 4
yticks: -3 -2 -1 0 1 2 3 4
vline dashed: 1
curve: zeta(x)
dots: (-6, 0) (-4, 0) (-2, 0)
dots: (0, -0.5) (2, 1.645)
label middle: (-4, 0.55) zéros triviaux
label end: (-0.25, -0.75) ζ(0) = −1/2
label: (2.2, 1.95) ζ(2) = π²/6
label: (1.15, -2.3) pôle en 1
```

## Qu'est-ce qu'une racine ?

Avant d'aller plus loin, un mot sur le mot. Une **racine** d'une fonction $f$, on dit aussi un **zéro**, est une valeur $x$ où elle s'annule : $f(x) = 0$. Sur un graphe, c'est un point où la courbe touche l'axe horizontal.

Le polynôme $x^2 - 2$ a deux racines, $\sqrt{2}$ et $-\sqrt{2}$. Le polynôme $x^2 + 1$ n'en a aucune dans $\mathbb{R}$, puisqu'un carré y est positif. Il en a deux dans $\mathbb{C}$ : $i$ et $-i$. Le théorème de d'Alembert-Gauss dit qu'il n'y a pas besoin d'aller plus loin : tout polynôme non constant à coefficients complexes a une racine complexe.

$$
\forall P \in \mathbb{C}[X] \text{ non constant}, \; \exists\, r \in \mathbb{C}, \; P(r) = 0
$$

De proche en proche, un polynôme de degré $n$ a donc $n$ racines $r_1, \dots, r_n$ dans $\mathbb{C}$, comptées avec leur multiplicité, et il se factorise :

$$
P(x) = a\,(x - r_1)(x - r_2) \cdots (x - r_n)
$$

```plot title="Deux polynômes et leurs racines réelles" alt="Deux paraboles de même forme. La première, celle de x² - 2, coupe l'axe horizontal en deux points, -1,414 et 1,414 : ce sont ses deux racines réelles, moins racine de 2 et racine de 2. La seconde, celle de x² + 1, en tirets, reste au-dessus de l'axe et ne le touche jamais : elle n'a aucune racine réelle."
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

Cette formule dit une chose remarquable : connaître les racines d'un polynôme, c'est le connaître tout entier, à une constante près. Euler a eu l'audace d'appliquer l'idée à des fonctions qui ne sont pas des polynômes. Le sinus s'annule en tous les multiples de $\pi$, et il s'écrit comme un produit infini sur ses zéros :

$$
\sin(\pi x) = \pi x \prod_{n=1}^{\infty} \left(1 - \frac{x^2}{n^2}\right)
$$

C'est le principe à retenir pour la suite : les zéros d'une fonction holomorphe qui ne croît pas trop vite la déterminent presque entièrement. Savoir où $\zeta$ s'annule, c'est connaître $\zeta$, et donc les nombres premiers qu'elle encode.

## Les zéros de dzêta

Cherchons-les, région par région.

Sur le demi-plan $\operatorname{Re}(s) > 1$, il n'y en a pas. Le produit d'Euler y converge, et aucun de ses facteurs n'est nul.

Sur le demi-plan $\operatorname{Re}(s) < 0$, l'équation fonctionnelle répond. Dans son membre de droite, $\Gamma(1-s)$ et $\zeta(1-s)$ ne s'annulent pas : le seul facteur qui le puisse est le sinus, nul quand $s$ est un entier pair. La fonction dzêta s'annule donc en $-2, -4, -6, \dots$ et nulle part ailleurs dans ce demi-plan :

$$
\forall k \in \mathbb{N}^*, \quad \zeta(-2k) = 0
$$

On appelle ces points les **zéros triviaux**, parce qu'on les trouve sans effort.

Il reste la **bande critique**, où $0 \leq \operatorname{Re}(s) \leq 1$. La fonction $\zeta$ s'y annule une infinité de fois, et là rien n'est simple. Ces zéros **non triviaux** obéissent à deux symétries. Si $\rho$ en est un, son conjugué $\overline{\rho}$ aussi, puisque $\zeta$ prend des valeurs réelles sur l'axe réel, et $1 - \rho$ aussi, par l'équation fonctionnelle. Ils vont donc par paires de part et d'autre de l'axe réel, et de part et d'autre de la droite $\operatorname{Re}(s) = \frac{1}{2}$, la **droite critique**. À moins d'être sur cette droite.

```plot title="Les zéros de dzêta dans le plan complexe" alt="Le plan complexe, avec la partie réelle de s en abscisse et sa partie imaginaire en ordonnée. Une bande verticale grisée, entre les parties réelles 0 et 1, est la bande critique ; une droite verticale en tirets la coupe en son milieu, en 1/2 : c'est la droite critique. Dix zéros non triviaux sont posés exactement sur cette droite, aux hauteurs 14,13, 21,02, 25,01, 30,42 et 32,94 et à leurs opposées. Trois zéros triviaux sont sur l'axe réel, en -2, -4 et -6, et un point creux en 1 marque le pôle."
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
label: (1.3, 14.13) 1/2 + 14,13 i
label: (1.3, 21.02) 1/2 + 21,02 i
label: (1.3, -14.13) 1/2 − 14,13 i
label middle: (-4, 5) zéros triviaux
label: (1.3, -4) pôle
label end: (-0.3, 31) droite critique
label end: (-0.3, -31) bande critique
```

### L'hypothèse

Les premiers zéros non triviaux se calculent : $\frac{1}{2} + 14{,}13\,i$, puis $\frac{1}{2} + 21{,}02\,i$, puis $\frac{1}{2} + 25{,}01\,i$. Tous ont la même partie réelle. Dans son mémoire de 1859, Riemann le conjecture prudemment. Il écrit, au sujet d'une fonction dont les racines réelles correspondent aux zéros de la droite critique (traduction de l'allemand par mes soins) :

> Il est très probable que toutes les racines sont réelles. Il serait certes souhaitable d'en avoir une démonstration rigoureuse ; j'en ai cependant laissé provisoirement la recherche de côté, après quelques brèves tentatives infructueuses, car cette démonstration ne semblait pas nécessaire au but immédiat de mon étude.

C'est l'**hypothèse de Riemann** : tout zéro de $\zeta$ situé dans la bande critique a pour partie réelle $\frac{1}{2}$.

$$
\forall \rho \in \mathbb{C}, \quad \begin{cases} \zeta(\rho) = 0 \\ 0 \leq \operatorname{Re}(\rho) \leq 1 \end{cases} \implies \operatorname{Re}(\rho) = \frac{1}{2}
$$

Sur la droite critique, on peut suivre $\zeta$ à la trace : il suffit de tracer le module de $\zeta\left(\frac{1}{2} + it\right)$ quand $t$ grandit. Chaque fois que la courbe touche l'axe, c'est un zéro.

```plot title="Le module de dzêta sur la droite critique" alt="La courbe du module de dzêta de 1/2 + it, pour t de 0 à 50. Elle part de 1,46, descend vers 0,5, remonte à 1,55, puis oscille de plus en plus vite entre zéro et des sommets de hauteur inégale, de 0,7 à 3,7. Elle touche l'axe horizontal en dix points, marqués d'un point : t = 14,13, 21,02, 25,01, 30,42, 32,94, 37,59, 40,92, 43,33, 48,01 et 49,77. Ce sont les dix premiers zéros non triviaux."
x: 0 50 | t
y: 0 4 | |ζ(1/2 + it)|
xticks: 0 10 20 30 40 50
yticks: 0 1 2 3 4
curve: zetaline(x)
dots: (14.13, 0) (21.02, 0) (25.01, 0) (30.42, 0) (32.94, 0)
dots: (37.59, 0) (40.92, 0) (43.33, 0) (48.01, 0) (49.77, 0)
```

Pendant cent soixante-sept ans, les indices se sont accumulés sans faire une preuve. En 1896, Hadamard et La Vallée Poussin montrent qu'aucun zéro n'est sur le bord de la bande. En 1914, Hardy prouve qu'une infinité de zéros sont sur la droite critique ; en 1942, Selberg, qu'ils en forment une proportion non nulle ; en 1989, Conrey, qu'ils sont plus de deux sur cinq. Les ordinateurs, eux, ont vérifié que les dix mille milliards de premiers zéros y sont tous. Mais une infinité de zéros restaient hors d'atteinte, et en mathématiques dix mille milliards d'exemples ne font pas un théorème. Hilbert avait inscrit la question dans sa liste de 1900, et l'institut Clay en a fait en 2000 l'un de ses sept problèmes du millénaire, dotés d'un million de dollars chacun.

## Pourquoi les nombres premiers ?

Parce que les zéros de $\zeta$ règlent leur répartition. Notons $\pi(x)$ le nombre de nombres premiers inférieurs ou égaux à $x$. Ils se raréfient, à un rythme que Gauss avait deviné adolescent : près d'un grand nombre $t$, environ un entier sur $\ln t$ est premier. D'où une estimation de $\pi(x)$, le logarithme intégral :

$$
\operatorname{Li}(x) = \int_2^x \frac{\mathrm{d}t}{\ln t}
$$

Le **théorème des nombres premiers**, démontré en 1896 par les mêmes Hadamard et La Vallée Poussin, dit que $\pi(x)$ est équivalent à $\operatorname{Li}(x)$ et aussi, plus simplement, à $\frac{x}{\ln x}$, quand $x$ tend vers l'infini :

$$
\pi(x) \underset{x \to +\infty}{\sim} \operatorname{Li}(x) \underset{x \to +\infty}{\sim} \frac{x}{\ln x}
$$

```plot title="Compter les nombres premiers" alt="Trois courbes pour x de 0 à 100. L'escalier de pi de x, qui compte les nombres premiers, monte d'une marche à chaque nombre premier et atteint 25 en x = 100. La courbe de Li de x, en tirets, part de 0 en x = 2, croise les premières marches, puis passe au-dessus de l'escalier à partir de x = 8, le suit de près et atteint 29,1. La courbe de x sur ln x, en pointillés, croise l'escalier jusqu'à x = 13, puis reste en dessous et atteint 21,7."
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

Le théorème donne l'allure, pas la précision. De combien $\pi(x)$ s'écarte-t-il de $\operatorname{Li}(x)$ ? Riemann a trouvé que l'écart est une somme d'ondes, une par zéro non trivial : le zéro $\rho$ y contribue par un terme en $x^\rho$, dont la taille est $x^{\operatorname{Re}(\rho)}$. Plus un zéro est à droite dans la bande, plus son onde est forte. Comme les zéros vont par paires autour de la droite critique, le mieux que l'on puisse espérer est qu'ils soient tous dessus : aucune onde ne dépasse alors $\sqrt{x}$. On sait depuis von Koch (1901) que l'hypothèse de Riemann équivaut exactement à cela :

$$
\pi(x) = \operatorname{Li}(x) + O\left(\sqrt{x}\,\ln x\right)
$$

Autrement dit : les nombres premiers sont répartis aussi régulièrement qu'il est possible de l'être. Des centaines de théorèmes commencent par « si l'hypothèse de Riemann est vraie », en arithmétique comme en cryptographie.

## Novembre 2026 : une preuve vérifiée par machine

L'année avait déjà apporté un signe. En août, Anthropic annonçait qu'une version de recherche de son modèle Claude avait fait passer de 41,6 % à 67,2 % la proportion de zéros dont on sait prouver qu'ils sont sur la droite critique, un résultat examiné par deux spécialistes extérieurs. L'entreprise précisait ne pas s'attendre à ce que ces techniques mènent à l'hypothèse elle-même.

Le 20 novembre, Levent Alpöge, mathématicien chez Anthropic, annonce pourtant une preuve, trouvée avec Claude, de l'hypothèse de Riemann et de sa généralisation aux fonctions L de Dirichlet, des cousines de $\zeta$. La note fait quatre pages. La preuve, elle, n'est pas un article : c'est un programme de 175 187 fichiers et 17,4 millions de lignes, écrit en **Lean**.

Lean est un assistant de preuve. On y écrit les énoncés et les démonstrations dans un langage formel, et un petit programme, le noyau, vérifie chaque pas de raisonnement jusqu'aux axiomes. Il ne se fatigue pas et ne se laisse pas convaincre. Pour l'hypothèse de Riemann, l'énoncé démontré est court et n'a pas été écrit pour l'occasion : c'est la définition `RiemannHypothesis` de Mathlib, la bibliothèque de mathématiques de la communauté Lean.

De nombreuses personnes ont recompilé l'ensemble, indépendamment, avec le noyau de Lean et avec d'autres vérificateurs. Leurs conclusions concordent : tout est accepté, et la preuve ne repose que sur les trois axiomes habituels de Lean. Dès le 21 novembre, le Lean FRO et la Mathlib Initiative, qui développent Lean et sa bibliothèque, certifient dans un [communiqué commun](https://leanprover-community.github.io/blog/posts/riemann-hypothesis/) que l'énoncé et la preuve de l'hypothèse de Riemann sont corrects. Le 25 novembre, Luke Sernau et des collègues d'Anthropic, toujours avec Claude, en publient une [version resserrée](https://github.com/lsernau/grh-lean), environ 113 000 lignes au lieu de 17,4 millions.

Alors, démontrée ? Il faut distinguer deux sens du mot.

- Au sens de la logique formelle, oui, sous réserve que les vérificateurs soient corrects : l'énoncé de Mathlib découle des axiomes.
- Au sens où les mathématiciens l'entendent, pas encore. À la date de cet article, le 10 décembre 2026, aucun mathématicien n'a lu cette preuve en entier. Il n'en existe pas de rédaction complète pour des humains : les guides de lecture en cours d'écriture, une esquisse d'une cinquantaine de pages et un brouillon de plus de 250 pages, rédigés en grande partie par des IA à l'initiative de Michael Rubinstein, renvoient encore à la preuve formelle pour l'essentiel. Aucune revue ne l'a expertisée.

Le 4 décembre, l'institut Clay a [salué](https://www.claymath.org/news/millennium-prize-problems-update/) un moment d'une immense portée historique et annoncé qu'il suivrait l'affaire de près, sans se prononcer sur le prix. Son [règlement](https://www.claymath.org/millennium-problems/rules/) demande une publication, puis deux ans de recul et l'adhésion de la communauté mathématique.

La nuance compte. Une preuve sert à établir qu'un énoncé est vrai, et aussi à faire comprendre pourquoi il l'est. La machine garantit le premier point avec une sûreté qu'aucun comité de lecture n'atteint. Le second reste à faire : extraire de ces lignes les idées qui manquaient depuis 1859, et que d'autres mathématiciens réutiliseront. D'après les premiers guides de lecture, l'argument passe par l'arithmétique des corps quadratiques imaginaires, loin de l'analyse complexe de cet article.

## En résumé

- La factorielle se prolonge en une fonction du plan complexe, $\Gamma$, grâce à une intégrale et à la récurrence $\Gamma(z+1) = z\,\Gamma(z)$.
- La série des $\frac{1}{n^s}$ se prolonge de même en la fonction $\zeta$, qui encode les nombres premiers par le produit d'Euler.
- Une racine, ou un zéro, est un point où une fonction s'annule ; les zéros d'une fonction holomorphe qui ne croît pas trop vite la déterminent presque entièrement.
- L'hypothèse de Riemann dit que les zéros non triviaux de $\zeta$ ont tous pour partie réelle $\frac{1}{2}$, ce qui revient à dire que les nombres premiers sont répartis aussi régulièrement que possible.
- Depuis novembre 2026, il en existe une preuve formelle, vérifiée par machine. Sa lecture par des humains commence à peine.

## Sources

- Bernhard Riemann, *Ueber die Anzahl der Primzahlen unter einer gegebenen Grösse* (1859) ; Harold M. Edwards, *Riemann's Zeta Function* (Academic Press, 1974), qui en donne une traduction anglaise commentée.
- Clay Mathematics Institute, [Riemann Hypothesis](https://www.claymath.org/millennium/riemann-hypothesis/), la présentation du problème du millénaire.
- Dave Platt et Tim Trudgian, [The Riemann hypothesis is true up to 3·10¹²](https://arxiv.org/abs/2004.09765) (2020), pour la vérification numérique.
- Anthropic, [note de recherche sur les zéros de la fonction dzêta](https://www.anthropic.com/research/riemann-zeta) (10 août 2026), sur la proportion de zéros sur la droite critique.
- Lean FRO et Mathlib Initiative, [Lean verification of the Riemann Hypothesis](https://leanprover-community.github.io/blog/posts/riemann-hypothesis/) (21 novembre 2026), le communiqué commun.
- Clay Mathematics Institute, [Millennium Prize Problems Update](https://www.claymath.org/news/millennium-prize-problems-update/) (4 décembre 2026), la réaction de l'institut.
- Michael Rubinstein, [Alpöge/Claude proof of the Generalized Riemann Hypothesis](https://www.math.uwaterloo.ca/~mrubinst/alpoge_claude_grh/), les vérifications indépendantes et un guide de lecture en cours d'écriture.
- Bartosz Naskręcki, [riemann-rev](https://github.com/nasqret/riemann-rev), un tableau de bord de qui a vérifié quoi.
- Ahmad B. Hassanat, [The Riemann Proof Atlas](https://arxiv.org/abs/2612.08225) (décembre 2026), sur l'organisation de la relecture humaine.
