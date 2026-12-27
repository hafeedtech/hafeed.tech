Un grand modèle de langage a des centaines de milliards de paramètres. Celui de cet article en a neuf. Il ne sait faire qu'une chose, répondre à une question de logique à quatre cas, mais il l'a apprise comme les grands : en se trompant, en mesurant son erreur, et en la réduisant un peu à chaque pas.

À cette taille, rien n'est caché. On peut écrire toutes les formules, suivre un calcul à la main et lire ce que le réseau a appris. Nous partirons du perceptron, le neurone artificiel de 1958, et de la petite fonction qui l'a mis en échec, XOR. Nous construirons ensuite le réseau qui réussit, avec sa rétropropagation, d'abord sans bibliothèque, puis avec MLX et PyTorch. Les mathématiques demandent de savoir ce qu'est une dérivée ; le reste est expliqué en route. Tout le code est [sur GitHub](https://github.com/hafeedtech/hafeed.tech/tree/main/packages/xor), et les deux modèles entraînés sont sur Hugging Face : [xor-mlx](https://huggingface.co/hafeedtech/xor-mlx) et [xor-pytorch](https://huggingface.co/hafeedtech/xor-pytorch). Une [démo interactive](https://huggingface.co/spaces/hafeedtech/xor) permet de faire tourner le réseau dans le navigateur, et de l'entraîner à nouveau.

## La fonction XOR

XOR, pour *exclusive or*, est le « ou exclusif » : l'un ou l'autre, mais pas les deux. C'est le « ou » de « fromage ou dessert ». C'est aussi le va-et-vient d'un couloir, où deux interrupteurs commandent la même lampe : changer l'un des deux, n'importe lequel, change l'état de la lampe.

La fonction prend deux bits et en rend un. Comme elle n'a que quatre entrées possibles, on peut l'écrire en entier : c'est sa **table de vérité**, ici à côté de celles de AND (« et ») et de OR (« ou »).

| $x_1$ | $x_2$ | AND | OR | XOR |
| --- | --- | --- | --- | --- |
| 0 | 0 | 0 | 0 | **0** |
| 0 | 1 | 0 | 1 | **1** |
| 1 | 0 | 0 | 1 | **1** |
| 1 | 1 | 1 | 1 | **0** |

En mathématiques, on la note avec un plus entouré, $\oplus$. En logique, elle se définit avec « et » ($\land$), « ou » ($\lor$) et « non » ($\lnot$) :

$$
x_1 \oplus x_2 = (x_1 \land \lnot x_2) \lor (\lnot x_1 \land x_2)
$$

On peut aussi la calculer avec des nombres. Pour tous $x_1$ et $x_2$ dans $\{0, 1\}$ :

$$
x_1 \oplus x_2 = x_1 + x_2 - 2\,x_1 x_2
$$

Le dernier terme est le cœur du problème. AND et OR s'obtiennent en comparant une somme à un seuil. Pour XOR, cela ne suffit pas : il faut ici un produit, qui dépend des deux entrées ensemble.

Une dernière égalité servira à la fin. XOR, c'est OR, sauf quand les deux entrées valent 1 :

$$
x_1 \oplus x_2 = (x_1 \lor x_2) \land \lnot (x_1 \land x_2)
$$

## Le perceptron, un neurone à seuil

En 1958, le psychologue Frank Rosenblatt publie un modèle inspiré du neurone biologique : le **perceptron**. Dans sa forme la plus simple, il fait une somme pondérée de ses entrées et la compare à un seuil :

$$
r = \begin{cases} 1 \quad \text{si } w_1 x_1 + w_2 x_2 + b > 0 \\ 0 \quad \text{sinon} \end{cases}
$$

Les nombres $w_1$ et $w_2$ sont les **poids** (weights) : ils disent combien compte chaque entrée, et dans quel sens. Le nombre $b$ est le **biais** (bias) : il règle la facilité avec laquelle le neurone s'active. Poids et biais sont les **paramètres** du modèle, ce que l'apprentissage va modifier.

La nouveauté de Rosenblatt est que ces nombres ne sont pas choisis par un humain. On montre au neurone un exemple dont on connaît la réponse $y$, on compare avec sa réponse $r$, et on corrige :

$$
\begin{aligned}
w_i &\leftarrow w_i + (y - r)\,x_i \\
b &\leftarrow b + (y - r)
\end{aligned}
$$

Si la réponse est juste, rien ne bouge. S'il fallait dire 1 et qu'il a dit 0, les poids des entrées actives augmentent ; dans l'autre cas, ils diminuent. En Python :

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

Un passage sur tous les exemples s'appelle une **époque** (epoch). On relance jusqu'à une époque sans faute, ou jusqu'à cent. Voici ce que cela donne sur nos trois fonctions :

```text title="uv run python -m xor.perceptron"
AND  epochs   6  answers [0, 0, 0, 1]
OR   epochs   4  answers [0, 1, 1, 1]
XOR  epochs 100  answers [1, 1, 0, 0]
```

AND est appris en six époques, OR en quatre. Pour XOR, le perceptron tourne en rond. Dès la troisième époque, il se trompe sur chacun des quatre exemples au moment où on le lui montre, et les quatre corrections s'annulent : les poids et le biais finissent l'époque avec les valeurs qu'ils avaient en la commençant. Avec mille époques, rien ne change.

### Pourquoi il n'y arrivera jamais

L'expression $w_1 x_1 + w_2 x_2 + b = 0$ est l'équation d'une droite. Un perceptron coupe donc le plan en deux : il répond 1 d'un côté, 0 de l'autre. Plaçons les quatre entrées dans le plan.

```plot title="Les quatre cas de XOR, et une droite qui échoue" alt="Un carré dont les sommets sont les quatre entrées. Les points pleins, (0, 1) et (1, 0), sont ceux où XOR vaut 1 ; les points creux, (0, 0) et (1, 1), ceux où XOR vaut 0. Les points de même valeur sont aux deux bouts d'une diagonale. Une droite en tirets, d'équation x1 + x2 = 0,5, isole bien (0, 0), mais laisse les deux points pleins du même côté que le point creux (1, 1)."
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

Aucune droite ne sépare les points pleins des points creux. On dit que XOR n'est pas **linéairement séparable**. La preuve tient en quatre lignes. S'il existait un perceptron pour XOR, ses paramètres vérifieraient :

$$
\begin{cases}
b \leq 0 \\
w_2 + b > 0 \\
w_1 + b > 0 \\
w_1 + w_2 + b \leq 0
\end{cases}
$$

Additionnons les deux lignes du milieu : $w_1 + w_2 + 2b > 0$. Additionnons la première et la dernière : $w_1 + w_2 + 2b \leq 0$. Les deux se contredisent, donc un tel perceptron n'existe pas.

En 1969, dans leur livre *Perceptrons*, Marvin Minsky et Seymour Papert étudient ce genre de limites, bien au-delà de XOR. Ils savaient que des neurones en plusieurs couches y échappent ; il manquait une façon pratique de les entraîner. L'ingrédient sera la rétropropagation. Seppo Linnainmaa en décrit le principe en 1970, sans parler de neurones, et un article de David Rumelhart, Geoffrey Hinton et Ronald Williams la popularise en 1986.

## Le vocabulaire, avant d'aller plus loin

Un **modèle** est une fonction qui a des paramètres. Elle prend une entrée $x$ et rend une prédiction, et ses paramètres décident de ce qu'elle prédit. Il vit en deux temps :

- **l'entraînement** (training) : on ajuste les paramètres à partir d'exemples. C'est la phase longue et coûteuse ;
- **l'inférence** (inference) : les paramètres sont figés, et on se sert du modèle sur une entrée. Quand un assistant répond à une question, il fait de l'inférence.

Le **dataset** est l'ensemble des exemples. Ce qu'il contient décide du type d'apprentissage :

- **supervisé** : chaque exemple est accompagné de sa bonne réponse, l'étiquette (label). Des courriels marqués « spam » ou « normal », des photos avec le nom de ce qu'elles montrent. C'est notre cas, puisque la table de vérité donne les réponses ;
- **non supervisé** : aucune réponse n'est donnée, et le modèle cherche une structure dans les données. Regrouper des clients qui se ressemblent, repérer une transaction anormale ;
- **auto-supervisé** : la réponse est cachée dans les données elles-mêmes. Un modèle de langage apprend ainsi à prédire le mot suivant d'un texte, dont la suite est connue ;
- **par renforcement** : pas d'exemples, mais des essais. Un agent agit, reçoit une récompense ou une pénalité, et apprend à obtenir plus de récompenses. C'est ainsi qu'un programme apprend à jouer aux échecs contre lui-même.

Enfin, les **hyperparamètres** sont les réglages que l'apprentissage ne modifie pas : le nombre de neurones, la durée de l'entraînement, la taille des pas. C'est nous qui les choisissons.

### Notre dataset

Il tient en quelques lignes. Il contient quatre exemples, de deux entrées et une étiquette chacun :

```python title="packages/xor/src/xor/dataset.py"
INPUTS = [(0, 0), (0, 1), (1, 0), (1, 1)]

AND = [0, 0, 0, 1]
OR = [0, 1, 1, 1]
XOR = [0, 1, 1, 0]
```

En temps normal, on met de côté une partie des exemples pour vérifier que le modèle sait répondre à des cas qu'il n'a jamais vus : c'est la **généralisation**. Un modèle qui récite ses exemples sans rien savoir des autres est en **surapprentissage** (overfitting). XOR est un cas à part : les quatre exemples sont tout ce qui existe, donc il n'y a rien à mettre de côté, et tout savoir par cœur est exactement ce qu'on demande.

## Un réseau de neuf paramètres

Puisqu'une droite ne suffit pas, prenons-en deux. On place entre les entrées et la sortie une **couche cachée** (hidden layer) de deux neurones ; un dernier neurone combine leurs réponses.

```network title="Le réseau : deux entrées, deux neurones cachés, une sortie" alt="Un graphe orienté, de gauche à droite. Les entrées x1 et x2 envoient chacune une flèche vers chacun des deux neurones cachés, h1 et h2 : quatre flèches, de poids w11, w12, w21 et w22. Les neurones cachés envoient chacun une flèche vers la sortie p, de poids v1 et v2. Sous chaque neurone est écrit son biais : b1, b2 et c."
layer: Entrées | x_1, x_2
layer: Couche cachée | h_1, h_2
layer: Sortie | p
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

Les entrées, en pointillé, ne calculent rien. Chaque flèche porte un poids, qui multiplie ce qui passe, et chaque neurone ajoute son biais, écrit sous lui. Dans $w_{12}$, le premier chiffre est celui du neurone, le second celui de l'entrée.

Chaque neurone caché fait sa somme pondérée, puis la fait passer dans une fonction, la **fonction d'activation**. Ici, c'est la tangente hyperbolique, notée $\tanh$, qui ramène n'importe quel nombre entre -1 et 1 :

$$
\begin{cases}
h_1 = \tanh(w_{11} x_1 + w_{12} x_2 + b_1) \\
h_2 = \tanh(w_{21} x_1 + w_{22} x_2 + b_2)
\end{cases}
$$

La sortie fait de même avec $h_1$ et $h_2$, et une autre activation, la sigmoïde $\sigma$ :

$$
\begin{cases}
z = v_1 h_1 + v_2 h_2 + c \\
p = \sigma(z)
\end{cases}
$$

La sigmoïde transforme n'importe quel nombre en un nombre entre 0 et 1 :

$$
\sigma(z) = \frac{1}{1 + e^{-z}}
$$

Comptons : quatre poids et deux biais dans la couche cachée, deux poids et un biais pour la sortie. Neuf paramètres. Le nombre $z$, avant la sigmoïde, s'appelle un **logit** ; $p$ se lit comme la probabilité que la réponse soit 1.

```plot title="Les deux fonctions d'activation" alt="Deux courbes en forme de S, pour z de -5 à 5. La tangente hyperbolique, en trait plein, monte de -1 à 1 et passe par 0 en z = 0. La sigmoïde, en tirets, monte plus doucement de 0 à 1 et passe par 1/2 en z = 0."
x: -5 5 | z
y: -1.25 1.25 | activation
xticks: -4 -2 0 2 4
yticks: -1 -0.5=−1/2 0 0.5=1/2 1
curve: (exp(x) - exp(-x)) / (exp(x) + exp(-x))
curve dashed: 1 / (1 + exp(-x))
label: (-1.2, -0.95) tanh(z)
label end: (-1.4, 0.42) σ(z)
```

Pourquoi ces courbes ? D'abord parce qu'il faut quelque chose de courbe. Sans activation, la sortie serait une somme pondérée de sommes pondérées, c'est-à-dire encore une seule somme pondérée, et donc une seule droite : empiler des couches ne servirait à rien. Ensuite parce qu'elles sont lisses. Le seuil du perceptron saute de 0 à 1 d'un coup, et sa dérivée est nulle partout ailleurs. Une courbe lisse dit, elle, dans quelle direction corriger et de combien.

### L'inférence à la main

Calculer $p$ à partir de $x$ s'appelle la **propagation avant** (forward pass), et c'est tout ce que fait l'inférence. En Python, sans bibliothèque :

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

Suivons un exemple avant tout entraînement. Les poids de départ sont de petits nombres tirés au hasard (valeurs arrondies à quatre décimales). Pour l'entrée $(1, 0)$, les poids de $x_2$ sont multipliés par zéro et disparaissent :

$$
\begin{aligned}
h_1 &= \tanh(0{,}4871 + 0{,}0159) \approx 0{,}4645 \\
h_2 &= \tanh(-0{,}1123 - 0{,}1344) \approx -0{,}2419 \\
z &= 0{,}4014 \, h_1 - 0{,}2782 \, h_2 - 0{,}0331 \\
&\approx 0{,}2206 \\
p &= \sigma(z) \approx 0{,}5549
\end{aligned}
$$

La bonne réponse est 1, et le réseau dit à peu près « une chance sur deux ». C'est normal : il ne sait encore rien.

## Mesurer l'erreur

Pour s'améliorer, il faut une note. La **fonction de perte** (loss) résume en un nombre à quel point le modèle se trompe : zéro s'il est parfait, plus grand s'il est mauvais. Pour une réponse par oui ou non, on prend l'**entropie croisée binaire** :

$$
\ell(p, y) = -\left( y \ln p + (1 - y) \ln(1 - p) \right)
$$

Comme $y$ vaut 0 ou 1, un seul des deux termes compte. Si la réponse est 1, la perte vaut $-\ln p$ : presque rien si $p$ est proche de 1, et de plus en plus à mesure que $p$ s'approche de 0. Se tromper avec assurance coûte cher. Dans notre exemple, $-\ln 0{,}5549 \approx 0{,}5890$.

La perte du réseau est la moyenne sur les $N = 4$ exemples. Elle dépend des neuf paramètres, que l'on range dans un vecteur $\theta$. En notant $p^{(k)}$ la prédiction pour l'exemple numéro $k$, et $y^{(k)}$ sa bonne réponse :

$$
L(\theta) = \frac{1}{N} \sum_{k=1}^{N} \ell\left(p^{(k)}, y^{(k)}\right)
$$

Un modèle qui répond $\frac{1}{2}$ à tout a une perte de $\ln 2 \approx 0{,}693$. Le nôtre part de $0{,}695$ : il ne vaut pas mieux que pile ou face. **Entraîner**, c'est chercher les paramètres qui rendent $L(\theta)$ le plus petit possible.

## Descendre la pente

Imaginons un seul paramètre $w$. La dérivée de la perte dit ce qui se passe si on l'augmente un peu : positive, la perte monte ; négative, elle descend. Il suffit donc d'aller dans le sens contraire de la dérivée, et de recommencer :

$$
w \leftarrow w - \eta\,\frac{\mathrm{d}L}{\mathrm{d}w}
$$

Le nombre $\eta$ est le **taux d'apprentissage** (learning rate), qui règle la taille des pas.

```plot title="La descente de gradient sur une fonction toute simple" alt="La parabole L(w) = w², en forme de vallée, dont le fond est en w = 0. Cinq points descendent son flanc gauche, avec un taux d'apprentissage de 0,2 : w = -2, puis -1,2, puis -0,72, puis -0,43, puis -0,26. Les pas raccourcissent à mesure que la pente s'adoucit."
x: -2.5 2.5 | w
y: -0.5 5 | L(w)
xticks: -2 -1 0 1 2
yticks: 0 1 2 3 4 5
curve: x^2
dots: (-2, 4) (-1.2, 1.44) (-0.72, 0.5184) (-0.432, 0.1866) (-0.2592, 0.0672)
label: (-1.85, 4.1) départ
label: (-1.05, 1.6) pas 1
label: (-0.6, 0.85) pas 2
```

Avec neuf paramètres, on calcule neuf dérivées, une par paramètre, en gardant les huit autres fixes : ce sont les **dérivées partielles**. Rangées ensemble, elles forment le **gradient** :

$$
\nabla L(\theta) = \left( \frac{\partial L}{\partial w_{11}}, \frac{\partial L}{\partial w_{12}}, \dots, \frac{\partial L}{\partial v_2}, \frac{\partial L}{\partial c} \right)
$$

Le gradient montre la direction dans laquelle la perte augmente le plus vite. On fait un pas à l'opposé, sur les neuf paramètres à la fois :

$$
\theta \leftarrow \theta - \eta\,\nabla L(\theta)
$$

C'est la **descente de gradient**. Reste à calculer ces neuf dérivées.

## La rétropropagation

La perte dépend de $p$, qui dépend de $z$, qui dépend de $h_1$ et $h_2$, qui dépendent des poids. Pour dériver une telle chaîne, on multiplie les dérivées de chaque maillon : c'est la règle de dérivation des fonctions composées. La **rétropropagation** (backpropagation) applique cette règle en partant de la fin, pour réutiliser à chaque étape ce qui vient d'être calculé.

Prenons un seul exemple. **Premier maillon**, de la perte au logit. On a besoin de deux dérivées :

$$
\begin{aligned}
\frac{\partial \ell}{\partial p} &= \frac{p - y}{p\,(1 - p)} \\
\frac{\partial p}{\partial z} &= p\,(1 - p)
\end{aligned}
$$

Leur produit se simplifie, et c'est la raison pour laquelle on marie la sigmoïde et l'entropie croisée :

$$
\delta = \frac{\partial \ell}{\partial z} = p - y
$$

L'erreur du réseau, tout simplement : ce qu'il a dit, moins ce qu'il fallait dire.

**Deuxième maillon**, les paramètres de la sortie. Comme $z = v_1 h_1 + v_2 h_2 + c$, on a pour $j$ égal à 1 ou 2 :

$$
\begin{aligned}
\frac{\partial \ell}{\partial v_j} &= \delta\,h_j \\
\frac{\partial \ell}{\partial c} &= \delta
\end{aligned}
$$

**Troisième maillon**, la couche cachée. L'erreur la traverse à l'envers, multipliée par le poids $v_j$ de la flèche que $h_j$ avait suivie à l'aller, puis par la dérivée de l'activation. Celle de la tangente hyperbolique est $1 - \tanh^2$, donc ici $1 - h_j^2$. Notons $\delta_j$ la dérivée de $\ell$ par rapport à la somme pondérée du neurone caché $j$, celle qui entre dans sa tangente hyperbolique :

$$
\delta_j = \delta\,v_j \left(1 - h_j^2\right)
$$

Cette somme dépend de ses poids comme $z$ dépendait des siens. En notant $w_{ji}$ le poids du neurone $j$ pour l'entrée $x_i$, on conclut comme à l'étape précédente ($\forall$ se lit « pour tous ») :

$$
\forall i, j \in \{1, 2\}, \quad
\begin{aligned}
\frac{\partial \ell}{\partial w_{ji}} &= \delta_j\,x_i \\
\frac{\partial \ell}{\partial b_j} &= \delta_j
\end{aligned}
$$

Neuf dérivées, et presque aucun calcul : tout s'obtient à partir de $\delta$, $\delta_1$ et $\delta_2$. Voilà l'intérêt de partir de la fin. Le gradient de $L$ est la moyenne de ces gradients sur les quatre exemples.

Reprenons notre exemple, où $p \approx 0{,}5549$ et $y = 1$ :

$$
\begin{aligned}
\delta &= 0{,}5549 - 1 = -0{,}4451 \\
\frac{\partial \ell}{\partial v_1} &= \delta\,h_1 \approx -0{,}2067 \\
\frac{\partial \ell}{\partial w_{11}} &= \delta\,v_1 \left(1 - h_1^2\right) x_1 \approx -0{,}1401
\end{aligned}
$$

Les deux dérivées sont négatives : augmenter $v_1$ ou $w_{11}$ réduirait l'erreur sur cet exemple. Avec $\eta = 0{,}5$, un pas sur ce seul exemple porterait $v_1$ de $0{,}4014$ à $0{,}5047$. Le calcul complet n'est que la traduction de ces formules :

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

### Vérifier un gradient

Une erreur de signe dans une dérivée ne fait rien planter : le réseau apprend mal, sans rien dire. Il existe heureusement un contrôle simple. On pousse un paramètre d'un cheveu $\varepsilon$ dans chaque sens, et on regarde de combien la perte change :

$$
\frac{\partial L}{\partial \theta_i} \approx \frac{L(\theta_i + \varepsilon) - L(\theta_i - \varepsilon)}{2\,\varepsilon}
$$

Les tests du paquet le font pour chaque paramètre, avec dix réseaux de départ différents. Les formules ci-dessus et cette mesure s'accordent à $10^{-8}$ près.

## L'entraînement

Tout est prêt. Une **époque** est un passage sur tout le dataset, et chaque époque enchaîne quatre gestes : prédire, mesurer la perte, calculer le gradient, faire un pas.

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

Nous montrons ici les quatre exemples à la fois, donc une époque fait un seul pas. Avec des millions d'exemples, un tel pas coûterait trop cher : on découpe le dataset en paquets, les **mini-lots** (mini-batches), et on fait un pas par paquet. Le gradient de chaque paquet est une estimation un peu bruitée du vrai, d'où le nom de **descente de gradient stochastique** (SGD).

Mille époques avec un taux de $0{,}5$ prennent environ un centième de seconde, et la perte passe de $0{,}695$ à $0{,}008$. Elle ne descend pas régulièrement :

```plot title="La perte au fil de l'entraînement, pour deux départs différents" alt="Deux courbes de perte sur 1000 époques. La première, en trait plein, part de 0,695 et reste au-dessus de 0,66 pendant cinquante époques, chute entre les époques 100 et 300, puis se rapproche lentement de zéro : elle finit à 0,008. La seconde, en tirets, part de 0,74, descend elle aussi, mais ne bouge presque plus après l'époque 300 et finit à 0,35."
x: 0 1000 | époque
y: 0 0.8 | perte
xticks: 0 200 400 600 800 1000
yticks: 0 0.2=0,2 0.4=0,4 0.6=0,6 0.8=0,8
line: (1, 0.695) (25, 0.683) (50, 0.661) (75, 0.616) (100, 0.561) (125, 0.511) (150, 0.449) (175, 0.337) (200, 0.215) (225, 0.140) (250, 0.099) (275, 0.075) (300, 0.059) (350, 0.042) (400, 0.032) (500, 0.022) (600, 0.016) (700, 0.013) (800, 0.011) (900, 0.009) (1000, 0.008)
line dashed: (1, 0.740) (25, 0.688) (50, 0.668) (75, 0.616) (100, 0.527) (125, 0.456) (150, 0.417) (175, 0.396) (200, 0.384) (225, 0.376) (250, 0.371) (275, 0.367) (300, 0.365) (350, 0.361) (400, 0.358) (500, 0.355) (600, 0.353) (700, 0.352) (800, 0.351) (900, 0.350) (1000, 0.350)
label middle: (650, 0.41) graine 3 : bloqué
label middle: (650, 0.075) graine 0 : appris
```

### Quand l'apprentissage se bloque

La seconde courbe raconte un échec. Même réseau, même code, mêmes réglages : seuls changent les poids de départ, tirés avec une autre **graine** (seed). Ce réseau-là répond juste à $(0, 0)$ et à $(0, 1)$, et dit « une chance sur deux » aux deux autres. Il est coincé : soixante fois plus d'époques n'y changent rien, la perte s'approche de $\frac{\ln 2}{2} \approx 0{,}347$ sans jamais descendre plus bas. Pour le voir se bloquer, choisissez la graine 3 dans la [démo](https://huggingface.co/spaces/hafeedtech/xor).

Est-ce rare ? Non. Sur mille départs différents, à réglages égaux :

```text title="uv run python -m xor.seeds"
2 hidden neurons: 680 / 1000
3 hidden neurons: 959 / 1000
4 hidden neurons: 999 / 1000
```

Avec deux neurones cachés, le strict nécessaire, près d'un départ sur trois échoue. Avec quatre, un sur mille. Un réseau plus large que nécessaire a plus de chemins pour sortir d'une impasse, et c'est une des raisons pour lesquelles les réseaux que l'on entraîne en pratique sont si généreux en paramètres. Nous gardons deux neurones, pour pouvoir lire le résultat, et une graine qui réussit.

Le départ doit d'ailleurs être aléatoire. Si les deux neurones cachés commençaient avec les mêmes poids et le même biais, et comptaient autant l'un que l'autre dans la sortie ($v_1 = v_2$), ils recevraient toujours le même gradient, et resteraient identiques à jamais : un seul neurone pour le prix de deux.

## Ce que le réseau a appris

Un réseau de neuf paramètres peut se lire. Voici ce que calculent les deux neurones cachés à la fin :

$$
\begin{cases}
h_1 = \tanh(3{,}67\,x_1 + 3{,}68\,x_2 - 1{,}74) \\
h_2 = \tanh(-2{,}74\,x_1 - 2{,}74\,x_2 + 4{,}01)
\end{cases}
$$

Le premier est positif dès qu'une des deux entrées vaut 1 : c'est OR. Le second est positif sauf quand les deux valent 1 : c'est « non AND », que les électroniciens appellent NAND. Et sur nos quatre entrées, la sortie, $p = \sigma(5{,}58\,h_1 + 5{,}67\,h_2 - 5{,}02)$, ne dépasse $\frac{1}{2}$ que lorsque les deux sont positifs : c'est AND. Autrement dit, le réseau a retrouvé la formule du début :

$$
x_1 \oplus x_2 = (x_1 \lor x_2) \land \lnot (x_1 \land x_2)
$$

Personne ne la lui a donnée. Chaque neurone caché a tracé sa droite, et la sortie garde la bande entre les deux.

```plot title="Les deux droites trouvées par le réseau" alt="Les quatre entrées de XOR dans le plan, avec deux droites parallèles descendantes. La première, en trait plein, celle du neurone h1, passe entre (0, 0) et les deux points pleins. La seconde, en tirets, celle du neurone h2, passe entre les points pleins et (1, 1). Les deux points où XOR vaut 1, (0, 1) et (1, 0), sont seuls dans la bande entre les deux droites."
size: 480 400
x: -0.5 1.7 | x₁
y: -0.5 1.5 | x₂
xticks: 0 1
yticks: 0 1
curve: (1.7423 - 3.6696 * x) / 3.6753
curve dashed: (4.0129 - 2.7361 * x) / 2.7371
dots: (0, 1) (1, 0)
dots open: (0, 0) (1, 1)
label end: (-0.12, 0.42) h₁ : OR
label: (0.42, 1.25) h₂ : NAND
```

Ce n'est pas la seule solution, mais l'entraînement n'en trouve que deux. Parmi les 680 départs qui réussissent, 281 trouvent celle-ci : un neurone met à part $(0, 0)$, l'autre $(1, 1)$. Les 399 autres retrouvent la toute première formule de cet article : un neurone met à part $(1, 0)$, l'autre $(0, 1)$, et la sortie réunit les deux.

## Le même modèle en MLX et en PyTorch

Écrire les dérivées à la main est instructif avec neuf paramètres, et impensable avec un milliard. Les bibliothèques s'en chargent : on écrit la propagation avant, et elles en déduisent le gradient. C'est la **différentiation automatique**. [PyTorch](https://pytorch.org/) est la plus répandue, en recherche comme en production. [MLX](https://github.com/ml-explore/mlx) est celle d'Apple, conçue pour les puces de ses Mac.

### Le modèle

`nn.Linear(2, 2)` est une couche de deux neurones à deux entrées : ses poids et ses biais, sans l'activation. En MLX :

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

Et en PyTorch :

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

Il faut chercher les différences : `__call__` d'un côté, `forward` de l'autre, et le préfixe de `tanh`. Les deux modèles rendent le logit $z$, sans la sigmoïde, parce que la fonction de perte l'applique elle-même, sous une forme plus précise.

### La boucle d'entraînement

C'est là que les deux philosophies se séparent. En MLX :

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

Et en PyTorch :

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

On retrouve les quatre gestes, avec deux différences de fond.

- **Où va le gradient.** MLX transforme une fonction : `nn.value_and_grad` fabrique, à partir de `loss_fn`, une nouvelle fonction qui rend la perte et le gradient. PyTorch enregistre les calculs au passage, et `loss.backward()` les remonte pour ranger chaque dérivée dans l'attribut `.grad` de son paramètre. Comme elles s'y additionnent, il faut remettre à zéro à chaque tour, avec `zero_grad()`. L'oublier est une erreur classique.
- **Quand le calcul a lieu.** PyTorch calcule chaque ligne quand il la lit. MLX est paresseux : il note ce qu'il y a à faire et ne calcule que lorsqu'on lui demande un résultat. C'est le rôle de `mx.eval`, en fin de boucle.

L'**optimiseur** (optimizer) est l'objet qui fait le pas. SGD applique la formule de cet article ; Adam, plus courant pour les grands réseaux, adapte la taille du pas à chaque paramètre.

### Et l'inférence

Une fois le modèle entraîné, il n'y a plus ni perte ni gradient. On applique la sigmoïde au logit, et c'est tout. En PyTorch, `torch.no_grad()` dit de ne rien enregistrer, puisqu'on ne remontera pas le calcul :

```python title="packages/xor/src/xor/model_torch.py"
def predict(model, inputs):
    with torch.no_grad():
        logits = model(torch.tensor(inputs, dtype=torch.float32))
    return torch.sigmoid(logits).squeeze(-1).tolist()
```

Les deux modèles donnent les mêmes réponses, à trois décimales : $0{,}010$ pour $(0, 0)$, $0{,}994$ pour $(0, 1)$ et $(1, 0)$, et $0{,}011$ pour $(1, 1)$. En arrondissant, c'est XOR.

## La comparaison

Pour comparer, il faut partir du même point. Les trois versions, celle écrite à la main, MLX et PyTorch, reçoivent ici les mêmes poids de départ. Si les formules de cet article sont justes, elles doivent suivre le même chemin :

```text title="uv run python -m xor.compare"
epoch      by hand          MLX      PyTorch
    1   0.69486005   0.69486004   0.69486004
  100   0.56091493   0.56091493   0.56091499
  200   0.21542543   0.21542540   0.21542546
  300   0.05945930   0.05945929   0.05945934
  500   0.02153410   0.02153404   0.02153408
 1000   0.00800462   0.00800459   0.00800471
```

Après mille époques, les pertes coïncident à $10^{-7}$ près. C'est l'écart que l'on attend : Python calcule avec des nombres de 64 bits, les deux bibliothèques avec des nombres de 32 bits, qui ont environ sept chiffres significatifs.

Côté vitesse, le classement surprend. Sur un Mac à puce M5, pour mille époques :

| Version | Durée (ms) |
| --- | --- |
| Python, sans bibliothèque | environ 10 |
| PyTorch, processeur | environ 60 |
| MLX, processeur | environ 100 |
| MLX, processeur graphique | environ 230 |

Il ne faut pas en conclure que Python est rapide. À cette échelle, on ne mesure pas le calcul, on mesure ce qui l'entoure : préparer les tableaux, noter les opérations, envoyer le travail à la puce. Ces frais sont presque les mêmes pour neuf paramètres que pour des millions, et c'est sur les grands réseaux que les bibliothèques, et les processeurs graphiques, les remboursent au centuple.

### Une surprise de précision

La première version de cette comparaison ne tombait pas juste. MLX s'écartait des deux autres de $7 \times 10^{-4}$, des milliers de fois plus que prévu. La cause : par défaut, MLX calcule sur le processeur graphique, et sur la puce M5 ses produits de matrices passent par les accélérateurs neuronaux, qui [échangent de la précision contre de la vitesse](https://github.com/ml-explore/mlx/issues/3534). Avec la variable d'environnement `MLX_ENABLE_TF32=0`, ou sur le processeur, l'écart retombe à $10^{-7}$.

Pour un grand réseau, cet écart se noie dans le bruit de l'entraînement, et la vitesse vaut bien ce prix. Pour comparer deux implémentations, il fallait le savoir. Le paquet fait donc calculer MLX sur le processeur.

### Deux modèles, un seul format

Les poids sont enregistrés au format safetensors, un simple catalogue de tableaux nommés. Comme les deux bibliothèques donnent aux couches linéaires les mêmes noms et les mêmes dimensions, le modèle entraîné par MLX se charge dans PyTorch, et l'inverse aussi. Les deux sont publiés, avec le code pour s'en servir :

- [hafeedtech/xor-mlx](https://huggingface.co/hafeedtech/xor-mlx), entraîné avec MLX ;
- [hafeedtech/xor-pytorch](https://huggingface.co/hafeedtech/xor-pytorch), entraîné avec PyTorch.

Chaque fichier pèse moins de 400 octets, dont 36 pour les neuf nombres. Le reste décrit les tableaux : leurs noms, leurs dimensions.

## Et les grands modèles ?

Remplaçons neuf par des centaines de milliards, et les quatre lignes du dataset par une grande partie des textes du web. L'architecture change, avec des couches d'un autre genre. Mais on y retrouve tout ce que nous avons vu : des sommes pondérées, des activations, une perte (une entropie croisée, là aussi), un gradient calculé par rétropropagation, et un pas vers le bas de la pente, recommencé un très grand nombre de fois.

Ce qui se perd, c'est la lecture. Nous avons pu dire « ce neurone fait OR ». À grande échelle, comprendre ce que fait chaque neurone est un domaine de recherche à part entière.

## En résumé

- XOR vaut 1 quand ses deux entrées diffèrent. Aucune droite ne sépare ses cas, donc un perceptron seul ne peut pas l'apprendre.
- Deux neurones cachés et une activation non linéaire suffisent : neuf paramètres.
- La perte mesure l'erreur, le gradient dit comment chaque paramètre l'influence, et la descente de gradient fait un petit pas à l'opposé, époque après époque.
- La rétropropagation calcule toutes les dérivées en partant de la fin. Elle commence par $p - y$, l'erreur du réseau.
- L'entraînement dépend du point de départ : avec deux neurones cachés, près d'un essai sur trois échoue.
- MLX et PyTorch calculent le gradient à notre place, et trouvent la même chose que nos formules.

## Sources

- Frank Rosenblatt, [The Perceptron: A Probabilistic Model for Information Storage and Organization in the Brain](https://doi.org/10.1037/h0042519) (Psychological Review, 1958).
- Marvin Minsky et Seymour Papert, *Perceptrons: An Introduction to Computational Geometry* (MIT Press, 1969).
- David Rumelhart, Geoffrey Hinton et Ronald Williams, [Learning representations by back-propagating errors](https://doi.org/10.1038/323533a0) (Nature, 1986).
- Jürgen Schmidhuber, [Deep Learning in Neural Networks: An Overview](https://arxiv.org/abs/1404.7828) (2014), pour l'histoire de la rétropropagation et les travaux de Seppo Linnainmaa.
- La documentation de [MLX](https://ml-explore.github.io/mlx/) et celle de [PyTorch](https://docs.pytorch.org/docs/stable/). Le code de l'article a été exécuté avec MLX 0.33.0, PyTorch 2.16.0 et Python 3.13.
