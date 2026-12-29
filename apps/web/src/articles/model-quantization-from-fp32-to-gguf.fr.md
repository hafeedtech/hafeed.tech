Sur Hugging Face, un même modèle existe souvent en plusieurs versions. Prenons Llama 3.1 8B : Meta publie l'original, puis d'autres publient la leur, un peu comme des forks sur GitHub. On les reconnaît à leur nom, qui se termine souvent par GGUF, AWQ ou GPTQ.

Ces versions sont surtout plus légères. L'original pèse 16 Go ; la version `Q4_K_M`, 5 Go. C'est toujours le même modèle, mais ses nombres sont écrits avec moins de précision, pour prendre moins de place. C'est ce qu'on appelle la **quantization** (en français, quantification).

L'idée est simple, mais elle vient avec beaucoup de sigles. Cet article les explique un par un, avec un exemple calculé à la main et un lexique à la fin. Pour s'y retrouver, il suffit de savoir à quelle question chacun répond :

| Question | Réponses possibles |
| --- | --- |
| Comment chaque nombre est-il écrit ? | FP32, FP16, BF16, INT8, INT4, NF4 |
| Comment a-t-on choisi les nouveaux nombres ? | GPTQ, AWQ, k-quants |
| Dans quel fichier sont-ils rangés ? | GGUF, safetensors |

## Un modèle, c'est une liste de nombres

Un modèle de langage est fait de **poids** (weights), des nombres réglés pendant l'entraînement. Llama 3.1 8B en a huit milliards : c'est le sens de « 8B », *B* pour *billion*, milliard en anglais. Ces poids sont presque tout ce que contient le fichier.

Un nombre est écrit avec des **bits**, des 0 et des 1. Huit bits font un **octet** (byte). La taille d'un modèle, en octets, est donc une simple multiplication :

$$
\text{taille} = \text{nombre de poids} \times \frac{\text{bits par poids}}{8}
$$

Pour Llama 3.1 8B, cela donne :

| Écriture | Bits par poids | Taille |
| --- | --- | --- |
| FP32 | 32 | 32,1 Go |
| FP16 ou BF16 | 16 | 16,1 Go |
| INT8 | 8 | 8,0 Go |
| INT4 | 4 | 4,0 Go |

Diviser les bits par quatre divise la taille par quatre. Le modèle tient alors dans une mémoire plus petite, et il répond souvent plus vite : pour écrire chaque mot, la machine doit relire presque tous les poids, et c'est en général cette lecture qui la freine.

## FP32, FP16, BF16 : les nombres à virgule

**FP** veut dire *floating point*, virgule flottante. C'est la notation scientifique, en binaire. En décimal, on écrit $-1500 = -1{,}5 \times 10^{3}$ : un signe, des chiffres, et une puissance de 10. Un nombre flottant fait pareil, avec une puissance de 2 :

$$
\text{nombre} = (-1)^{\text{signe}} \times \text{mantisse} \times 2^{\text{exposant}}
$$

Il range les trois côte à côte :

- le **signe** : un bit. S'il vaut 0, $(-1)^0 = 1$ et le nombre est positif ; s'il vaut 1, $(-1)^1 = -1$ et il est négatif ;
- l'**exposant** : la puissance à laquelle on élève 2, donc l'ordre de grandeur. Il devient négatif pour les petits nombres, comme 0,01. Plus il a de bits, plus on peut écrire de très grands et de très petits nombres ;
- la **mantisse** : les chiffres du nombre. Plus elle a de bits, plus le nombre est précis.

### La mantisse, et la place de la virgule

La mantisse contient tous les chiffres, ceux d'avant la virgule comme ceux d'après. Mais la virgule y est toujours à la même place : juste après le premier 1. C'est l'exposant qui dit de combien de rangs la décaler pour retrouver le nombre. D'où le nom de virgule *flottante*.

Prenons 6,5. En binaire, il s'écrit 110,1 : un 4, un 2, pas de 1, puis un demi. On ramène la virgule après le premier 1, deux rangs plus à gauche : la mantisse est 1,101 et l'exposant est 2. Après la virgule, les chiffres valent un demi, un quart, un huitième, et ainsi de suite :

$$
\begin{aligned}
\text{mantisse} &= 1 + \frac{1}{2} + \frac{0}{4} + \frac{1}{8} = 1{,}625 \\
6{,}5 &= (-1)^0 \times 1{,}625 \times 2^2
\end{aligned}
$$

Avant la virgule, il y a donc toujours un 1. Inutile de le stocker : le fichier ne garde que les chiffres d'après, et ce sont eux que l'on compte dans les bits de mantisse. Une petite partie des combinaisons de bits échappe à cette règle : elle sert à écrire zéro, les nombres les plus proches de zéro, l'infini et le résultat d'un calcul impossible (NaN).

### Pourquoi 2, et pas 10 ?

Parce que les chiffres sont des bits. En décimal, décaler la virgule d'un rang multiplie ou divise par 10 ; en binaire, par 2. Pour additionner deux nombres, il faut d'abord les ramener au même exposant. Avec des puissances de 2, il suffit de décaler des bits, ce qu'une puce fait très vite. Avec des puissances de 10, il faudrait une vraie multiplication. Le 1 gratuit devant la virgule vient aussi de là : en binaire, un premier chiffre qui n'est pas 0 est forcément 1.

Cela a un prix : 0,1 ne tombe pas juste. En binaire il s'écrit 0,000110011…, sans fin, comme un tiers s'écrit 0,333… en décimal. Il faut donc l'arrondir, même en FP32.

### Ce qui change d'un format à l'autre

Les formats ne diffèrent que par le partage de leurs bits :

| Format | Signe + exposant + mantisse | Plus grand nombre |
| --- | --- | --- |
| FP32 | 1 + 8 + 23 | environ $3{,}4 \times 10^{38}$ |
| FP16 | 1 + 5 + 10 | 65 504 |
| BF16 | 1 + 8 + 7 | environ $3{,}4 \times 10^{38}$ |

**FP32** est la *simple précision* (single precision), longtemps le format habituel des réseaux de neurones. On l'appelle aussi *pleine précision* (full precision). Il garde environ sept chiffres significatifs.

**FP16** est la *demi-précision* (half precision). Il garde environ trois chiffres, mais ne dépasse pas 65 504. Au-delà, le nombre devient « infini », et le calcul est perdu.

**BF16**, pour *brain floating point*, vient de l'équipe Google Brain. Il a fait le choix inverse : l'exposant de FP32, donc les mêmes ordres de grandeur, et une mantisse plus courte. On obtient un BF16 en ne gardant que la première moitié d'un FP32, à l'arrondi près.

Voici ce que deviennent deux nombres dans chaque format :

| Format | 0,1 devient | 100 000 devient |
| --- | --- | --- |
| FP32 | 0,100000001 | 100 000 |
| FP16 | 0,09998 | infini |
| BF16 | 0,1001 | 99 840 |

FP16 est plus précis, BF16 va plus loin. Pour entraîner un modèle, mieux vaut un petit arrondi qu'un infini : c'est pourquoi beaucoup de modèles récents, dont Llama 3.1, sont publiés en BF16. C'est donc souvent BF16, et non FP32, le modèle « d'origine » que l'on va compresser.

Il existe aussi un **FP8**, sur huit bits, en deux variantes dont le nom donne le partage : E4M3 (quatre bits d'exposant, trois de mantisse) et E5M2.

### Entre deux valeurs, un trou

Les nombres réels sont continus : entre deux d'entre eux, il y en a toujours d'autres. Les flottants, non. Seize bits ne donnent que 65 536 combinaisons, donc au plus 65 536 valeurs. Entre deux voisines, il n'y a rien.

Et ces trous n'ont pas tous la même largeur. Imaginons un format minuscule, avec deux bits de mantisse. Elle ne peut valoir que 1 ; 1,25 ; 1,5 ou 1,75. Multiplions ces quatre valeurs par 1, puis par 2, puis par 4 : à chaque fois, elles s'écartent du double.

```plot title="Avec deux bits de mantisse, l'écart double à chaque puissance de 2" alt="Une droite graduée de 1 à 8, avec un point par valeur possible. De 1 à 2, les points sont séparés de 0,25 : 1 ; 1,25 ; 1,5 ; 1,75. De 2 à 4, de 0,5 : 2 ; 2,5 ; 3 ; 3,5. De 4 à 8, de 1 : 4, 5, 6, 7, puis 8. Des traits verticaux en pointillé marquent les puissances de 2. Entre les points, il n'y a aucune valeur."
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
label middle: (1.5, 0.55) 0,25
label middle: (3, 0.55) écart 0,5
label middle: (6, 0.55) écart 1
```

Les vrais formats font de même, avec plus de valeurs. FP16 a dix bits de mantisse : il compte 1 024 valeurs entre 1 et 2, 1 024 aussi entre 2 et 4, et encore 1 024 entre 4 et 8. L'écart double à chaque puissance de 2 :

| De | À | Écart en FP16 | Écart en BF16 |
| --- | --- | --- | --- |
| 1 | 2 | 0,001 | 0,008 |
| 1 024 | 2 048 | 1 | 8 |
| 32 768 | 65 536 | 32 | 256 |

Un nombre qui tombe dans un trou est arrondi à la valeur la plus proche. C'est ce qui est arrivé à 100 000 en BF16 : à cette hauteur, l'écart est de 512. Ses deux voisins sont 99 840 et 100 352, et le premier est le plus près.

Pour un modèle, cela tombe bien : la plupart des poids sont proches de zéro, là où les valeurs sont les plus serrées. Écrire un poids en flottant, c'est donc déjà l'arrondir sur une grille, mais une grille irrégulière. La suite reprend l'idée avec une grille régulière, et beaucoup moins de valeurs.

## INT8 et INT4 : arrondir sur une grille

**INT** veut dire *integer*, entier. Avec 8 bits, on compte de −128 à 127, soit 256 valeurs. Avec 4 bits, de −8 à 7 : seize valeurs, pas une de plus.

Or les poids d'un modèle sont de petits nombres à virgule, comme 0,42 ou −0,17. Pour les écrire avec des entiers, on pose une grille de valeurs régulièrement espacées, et on remplace chaque poids par le numéro de la graduation la plus proche. L'écart entre deux graduations s'appelle l'**échelle** (scale), notée $s$.

### Un exemple à la main

Prenons huit poids, et quatre bits. Le plus grand, sans son signe, est 0,70. On veut qu'il tombe sur 7, le plus grand entier disponible :

$$
s = \frac{0{,}70}{7} = 0{,}10
$$

Il reste à diviser chaque poids $w$ par l'échelle et à arrondir. Pour relire le poids, on fait l'inverse, on multiplie l'entier $q$ par l'échelle :

$$
q = \text{arrondi}\left(\frac{w}{s}\right) \qquad \text{puis} \qquad w \approx s \times q
$$

| Poids | ÷ 0,10 | Entier | Relu | Erreur |
| --- | --- | --- | --- | --- |
| 0,42 | 4,2 | **4** | 0,40 | 0,02 |
| −0,17 | −1,7 | **−2** | −0,20 | 0,03 |
| 0,03 | 0,3 | **0** | 0,00 | 0,03 |
| −0,70 | −7,0 | **−7** | −0,70 | 0,00 |
| 0,24 | 2,4 | **2** | 0,20 | 0,04 |
| 0,11 | 1,1 | **1** | 0,10 | 0,01 |
| −0,36 | −3,6 | **−4** | −0,40 | 0,04 |
| 0,58 | 5,8 | **6** | 0,60 | 0,02 |

C'est toute la quantization. On ne stocke que les entiers et l'échelle. Relire les poids s'appelle **déquantifier** (dequantize), et ce qui s'est perdu en route est l'**erreur de quantization**. Elle ne dépasse jamais une demi-graduation, ici 0,05.

```plot title="Chaque poids rejoint la marche la plus proche" alt="Un escalier qui monte de gauche à droite, avec le poids d'origine en abscisse et le poids relu en ordonnée, de −0,8 à 0,8. Chaque marche est large de 0,1 et haute de 0,1. Une droite en tirets, où le poids relu serait égal au poids d'origine, traverse l'escalier. Les huit poids de l'exemple sont des points posés sur les marches, tout près de la droite."
size: 560 440
x: -0.8 0.8 | poids d'origine
y: -0.8 0.8 | poids relu
xticks: -0.7=−0,7 -0.35=−0,35 0 0.35=0,35 0.7=0,7
yticks: -0.7=−0,7 -0.4=−0,4 0 0.4=0,4 0.7=0,7
curve dashed: x
steps: floor(10 * x + 0.5) / 10 | -0.749 0.749
dots: (0.42, 0.4) (-0.17, -0.2) (0.03, 0) (-0.7, -0.7) (0.24, 0.2) (0.11, 0.1) (-0.36, -0.4) (0.58, 0.6)
```

### Pourquoi on découpe en blocs

Changeons un seul poids : 7,0 au lieu de 0,58. L'échelle devient $\frac{7{,}0}{7} = 1$, et presque tous les autres poids s'arrondissent à 0. Une seule **valeur extrême** (outlier) a effacé ses voisins.

La parade est de ne pas partager la même échelle entre trop de poids. On découpe le modèle en petits **blocs** (blocks ou groups), souvent de 32 poids, et chacun reçoit la sienne. Une valeur extrême n'abîme plus que son bloc. Ce choix s'appelle la **granularité** : une échelle par tableau entier (*per-tensor*), par ligne ou colonne (*per-channel*), ou par bloc (*per-group*).

Les échelles prennent un peu de place. Un bloc de 32 poids sur 4 bits, avec une échelle sur 16 bits, coûte en réalité :

$$
\frac{32 \times 4 + 16}{32} = 4{,}5 \text{ bits par poids}
$$

C'est pourquoi on parle de **bits par poids** (bits per weight, ou bpw), et pourquoi ce nombre est rarement rond.

### Symétrique ou asymétrique

Notre grille est centrée sur zéro : elle est **symétrique**. Si toutes les valeurs sont entre 0 et 1, la moitié des entiers ne sert à rien. Une grille **asymétrique** se décale pour couvrir juste ce qu'il faut. On stocke alors un second nombre, le **point zéro** (zero-point) : l'entier qui représente la valeur 0. Certains formats stockent plutôt la plus petite valeur du bloc, ce qui revient au même.

## Les méthodes : mieux qu'un simple arrondi

Pour les poids, arrondir au plus proche suffit en général à 8 bits. À 4 bits, on fait mieux en corrigeant les erreurs, ou en protégeant les poids qui comptent. Deux familles d'abord :

- **PTQ** (post-training quantization) : on quantifie un modèle déjà entraîné. C'est rapide, et c'est le cas de presque tous les fichiers que l'on télécharge ;
- **QAT** (quantization-aware training) : on simule les arrondis pendant l'entraînement, et le modèle apprend à vivre avec. C'est plus coûteux, et en général plus fidèle à très peu de bits.

On peut aussi quantifier les **activations**, les nombres qui circulent dans le modèle pendant qu'il répond. Elles sont plus difficiles à arrondir que les poids, car elles contiennent des valeurs extrêmes, et elles dépendent du texte reçu. Pour connaître leurs valeurs habituelles, on fait lire au modèle quelques textes d'exemple : c'est la **calibration**. « W8A8 » signifie ainsi poids (weights) et activations sur 8 bits, « W4A16 » poids sur 4 bits et activations sur 16.

Voici les noms que l'on croise le plus. Les quatre premiers sont des méthodes, les trois derniers des façons d'écrire les nombres :

| Nom | L'idée |
| --- | --- |
| **LLM.int8()** | Tout en 8 bits, sauf les rares valeurs extrêmes, laissées en 16 bits |
| **SmoothQuant** | Reporter la difficulté des activations sur les poids, plus faciles à arrondir |
| **GPTQ** | Après chaque arrondi, corriger les poids restants pour compenser l'erreur |
| **AWQ** | Repérer, grâce aux activations, environ 1 % de poids qui comptent le plus, et les protéger |
| **NF4** | Seize valeurs serrées près de zéro, là où sont la plupart des poids, plutôt qu'une grille régulière |
| **MXFP4** | De tout petits flottants de 4 bits, par blocs de 32 qui partagent une échelle |
| **BitNet b1.58** | Un modèle entraîné avec trois valeurs seulement : −1, 0 et 1 |

Le « 1.58 » de BitNet n'est pas une version : choisir entre trois valeurs demande $\log_2 3 \approx 1{,}58$ bit.

Quant à **QLoRA**, ce n'est pas une façon de distribuer un modèle mais de l'adapter à ses données (fine-tuning). Le modèle est gelé en NF4, et on n'entraîne que de petites matrices ajoutées à côté, en 16 bits. Ses auteurs ont ainsi adapté un modèle de 65 milliards de paramètres sur une seule carte de 48 Go.

## GGUF : le fichier

**GGUF** n'est pas une méthode de quantization. C'est un format de fichier, celui de [llama.cpp](https://github.com/ggml-org/llama.cpp), le moteur qui fait tourner des modèles sur un ordinateur ordinaire. D'autres outils le lisent aussi, comme Ollama et LM Studio. Il tire son nom de **GGML**, la bibliothèque de calcul de llama.cpp, et remplace les anciens formats GGML, GGMF et GGJT.

Son principe : tout est dans un seul fichier. Deux exceptions : un très gros modèle peut être coupé en morceaux, et la partie qui lit les images est à part (`mmproj`). Du début à la fin, un fichier GGUF contient :

| Partie | Ce qu'elle contient |
| --- | --- |
| En-tête | La signature « GGUF », la version, le nombre de tableaux |
| Métadonnées | L'architecture, le vocabulaire, le gabarit de conversation |
| Index | Pour chaque tableau : nom, forme, type, position |
| Poids | Les nombres, soit presque tout le fichier |

Deux conséquences utiles. Le type est noté tableau par tableau (un tableau de poids s'appelle un **tenseur**), donc un même fichier peut mélanger plusieurs précisions. Et un GGUF n'est pas forcément quantifié : il peut contenir du FP16 ou du BF16.

L'autre format courant est **safetensors**, de Hugging Face. Il ne contient que les tenseurs, et laisse le reste à des fichiers voisins (`config.json`, `tokenizer.json`). C'est le format habituel des modèles d'origine et des versions GPTQ ou AWQ. Son nom vient de ce qu'il corrige : les anciens fichiers *pickle* de Python pouvaient exécuter du code à l'ouverture.

### Lire un nom comme Q4_K_M

Le nom se lit de gauche à droite.

- **Q4** : quantifié, avec des entiers de 4 bits pour l'essentiel. On trouve de Q2 à Q8.
- **_0** ou **_1** : la première génération. Des blocs de 32 poids, avec une échelle (`_0`), ou une échelle et un minimum (`_1`). `Q4_0` en vient, comme `Q8_0`, toujours très utilisé.
- **_K** : les **k-quants**, la génération suivante. Les blocs sont réunis en super-blocs de 256 poids, et les échelles sont elles-mêmes quantifiées, pour prendre moins de place.
- **_S**, **_M**, **_L** : small, medium, large. C'est le dosage du mélange. `Q4_K_S` met du 4 bits presque partout ; `Q4_K_M` donne 6 bits à une partie des tenseurs les plus sensibles.
- **IQ** : les **i-quants**, une famille pensée pour descendre très bas, à 4 bits et moins. Elle choisit ses valeurs dans des tables préparées d'avance. Elle est en général plus fine à taille égale, mais parfois plus lente. On y croise aussi XS et XXS, plus petits encore.

Vous verrez aussi **imatrix**, pour *importance matrix*. C'est la calibration de llama.cpp : on fait lire des textes au modèle, on note quels poids comptent le plus, et on les arrondit avec plus de soin. Elle change la qualité, pas la taille.

Voici les principaux types pour Llama 3.1 8B, d'après la documentation de llama.cpp, où FP16 s'appelle F16 :

| Type | Bits par poids | Taille |
| --- | --- | --- |
| F16 | 16,00 | 16,1 Go |
| Q8_0 | 8,50 | 8,5 Go |
| Q6_K | 6,56 | 6,6 Go |
| Q5_K_M | 5,70 | 5,7 Go |
| Q4_K_M | 4,89 | 4,9 Go |
| Q3_K_M | 4,00 | 4,0 Go |
| Q2_K | 3,16 | 3,2 Go |

Le chiffre du nom est donc un minimum : avec les échelles et le mélange, `Q4_K_M` coûte presque 5 bits par poids, et `Q2_K` plus de 3.

## Que perd-on vraiment ?

On mesure souvent la perte avec la **perplexité** : à quel point le modèle est surpris par un vrai texte. Plus elle est basse, mieux c'est. Voici de combien elle monte par rapport au FP16, sur le premier modèle LLaMA 7B. Plus un point est bas, plus le modèle est resté proche de l'original :

```plot title="La perte est minime jusqu'à Q4, puis s'envole à Q3 et Q2" alt="Une courbe qui descend vite puis s'aplatit. En abscisse, la taille du fichier en pourcentage du fichier FP16 ; en ordonnée, la hausse de la perplexité en pourcentage. Plus un point est bas, meilleur est le modèle. Q2_K, à 21 % de la taille : +14,7 %. Q3_K_M, à 24 % : +4,1 %. Q4_K_M, à 29 % : +0,9 %. Q5_K_M, à 34 % : +0,2 %. Q6_K, à 40 %, et Q8_0, à 52 % : moins de 0,1 %."
size: 640 400
x: 16 58 | taille, en % du fichier FP16
y: -3 17 | hausse de la perplexité (%)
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

Lisez cette courbe de droite à gauche, du plus gros fichier au plus petit. Jusqu'à `Q5_K_M`, trois fois plus petit que le FP16, on ne perd presque rien : la perplexité monte de moins de 0,3 %. À `Q4_K_M`, la hausse reste sous 1 %. C'est ensuite qu'elle s'envole : 4 % à `Q3_K_M`, près de 15 % à `Q2_K`.

Ces chiffres datent de 2023 et d'un seul modèle : l'allure est générale, les valeurs non. La perplexité est aussi une moyenne, qui peut cacher une baisse sur une tâche précise, comme le code, le calcul ou une langue moins courante. Le seul test qui compte est le vôtre.

## Lequel choisir ?

1. **Regardez votre mémoire.** Prenez un fichier plus petit d'un ou deux Go que la mémoire de votre carte graphique, ou, sur un Mac, que les deux tiers de sa mémoire.
2. **Commencez par Q4_K_M.** C'est le compromis habituel entre taille et qualité.
3. **S'il reste de la place, montez** à `Q5_K_M` ou `Q6_K`. `Q8_0` est presque impossible à distinguer de l'original.
4. **Évitez de descendre sous Q4.** À taille de fichier égale, un modèle plus petit en 4 bits est en général le meilleur choix.
5. **Partez toujours de l'original.** Quantifier un fichier déjà quantifié ajoute les erreurs.

La marge du premier point sert surtout au **cache KV** (KV cache), où le modèle garde ce qu'il a déjà lu de la conversation. Pour Llama 3.1 8B, en 16 bits, il prend environ 131 ko par *token* (un mot ou un morceau de mot) : 1,1 Go pour 8 192 tokens, et 17 Go pour les 131 072 qu'il accepte au plus, soit davantage que le modèle lui-même. Bonne nouvelle, il se quantifie aussi.

Quant à la vitesse, la documentation de llama.cpp mesure sur une même machine 29 tokens par seconde en F16, 51 en `Q8_0` et 72 en `Q4_K_M`.

## Le lexique

**Les nombres**

- **FP32, FP16** : nombres à virgule flottante sur 32 et 16 bits. Simple et demi-précision.
- **BF16** : 16 bits, avec les ordres de grandeur de FP32 et moins de chiffres.
- **FP8, MXFP4** : flottants sur 8 et 4 bits. MX, pour *microscaling*, veut dire que chaque bloc a son échelle.
- **INT8, INT4** : entiers sur 8 et 4 bits, soit 256 et 16 valeurs.
- **NF4** : 4 bits, avec des valeurs plus serrées près de zéro.
- **Précision mixte** (mixed precision) : plusieurs formats dans un même modèle ou un même calcul.

**Le procédé**

- **Échelle** (scale) : l'écart entre deux valeurs de la grille.
- **Point zéro** (zero-point) : l'entier qui représente 0 dans une grille asymétrique.
- **Bloc** ou **groupe** : les poids qui partagent une échelle.
- **Bits par poids** (bpw) : le coût réel d'un poids, échelles comprises.
- **PTQ, QAT** : quantifier après l'entraînement, ou en tenir compte pendant.
- **Calibration** : lire quelques textes pour savoir quelles valeurs comptent.
- **Statique, dynamique** : les échelles des activations sont fixées d'avance, ou calculées à chaque requête.
- **Déquantifier** (dequantize) : revenir à un nombre à virgule, de façon approchée.

**Les fichiers et les outils**

- **GGUF** : le format de llama.cpp, avec tout dans un fichier.
- **GGML** : la bibliothèque de calcul de llama.cpp, et un ancien format.
- **safetensors** : le format de Hugging Face, avec les tenseurs seuls.
- **k-quants, i-quants, imatrix** : les types `_K`, les types `IQ`, et la calibration de llama.cpp.
- **MLX** : la bibliothèque de calcul d'Apple pour ses puces, qui a ses propres modèles quantifiés.
- **bitsandbytes** : la bibliothèque qui apporte LLM.int8() et NF4 à PyTorch.

## En résumé

- Quantifier, c'est arrondir les poids sur une grille : un entier par poids, une échelle par bloc.
- FP16, BF16 et INT4 disent comment un nombre est écrit. GPTQ et AWQ disent comment on l'a choisi. GGUF et safetensors disent où il est rangé.
- Dans `Q4_K_M`, 4 est le nombre de bits, K la génération, M le dosage.
- Jusqu'à Q5, on ne perd presque rien. Q4 est le bon compromis. En dessous, on paie cher.

## Sources

- La documentation de llama.cpp sur [la quantization](https://github.com/ggml-org/llama.cpp/blob/master/tools/quantize/README.md), d'où viennent les bits par poids et les vitesses, et [la proposition des k-quants](https://github.com/ggml-org/llama.cpp/pull/1684) (2023), d'où viennent les perplexités, sauf celle de `Q8_0`, prise dans [cette discussion](https://github.com/ggml-org/llama.cpp/discussions/2094).
- [La spécification de GGUF](https://github.com/ggml-org/ggml/blob/master/docs/gguf.md), et les pages de Hugging Face sur [GGUF](https://huggingface.co/docs/hub/gguf) et [safetensors](https://huggingface.co/docs/safetensors/index).
- Benoit Jacob et al., [Quantization and Training of Neural Networks for Efficient Integer-Arithmetic-Only Inference](https://arxiv.org/abs/1712.05877) (2017), pour l'échelle et le point zéro.
- Tim Dettmers et al., [LLM.int8()](https://arxiv.org/abs/2208.07339) (2022) et [QLoRA](https://arxiv.org/abs/2305.14314) (2023).
- Tim Dettmers et Luke Zettlemoyer, [The case for 4-bit precision](https://arxiv.org/abs/2212.09720) (2022), qui compare des modèles de même taille en bits.
- Guangxuan Xiao et al., [SmoothQuant](https://arxiv.org/abs/2211.10438) (2022).
- Elias Frantar et al., [GPTQ](https://arxiv.org/abs/2210.17323) (2022).
- Ji Lin et al., [AWQ](https://arxiv.org/abs/2306.00978) (2023).
- Shuming Ma et al., [The Era of 1-bit LLMs](https://arxiv.org/abs/2402.17764) (2024), pour BitNet b1.58.
- Paulius Micikevicius et al., [FP8 Formats for Deep Learning](https://arxiv.org/abs/2209.05433) (2022), et Bita Darvish Rouhani et al., [Microscaling Data Formats for Deep Learning](https://arxiv.org/abs/2310.10537) (2023).
