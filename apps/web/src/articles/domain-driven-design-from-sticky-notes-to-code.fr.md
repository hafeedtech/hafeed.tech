Le Domain-Driven Design a plus de vingt ans, et on le réduit encore souvent à ses briques techniques : agrégats, entités, repositories. C'est le prendre à l'envers. Le DDD commence dans une salle, avec les gens qui connaissent le métier, et le code n'arrive qu'à la fin, comme la transcription de ce qui s'y est dit.

Cet article suit ce chemin : découvrir le domaine avec un Event Storming, le préciser avec l'Event Modeling, le découper avec le context mapping, puis l'écrire et le tester. Les exemples de code viennent de la documentation de [@alchemy.run/domain](https://alchemy.run/domain/), un framework DDD pour Effect, en TypeScript. Je la consulte souvent, parce qu'elle explique chaque concept avant de montrer le code. Les citations sont traduites par mes soins ; les originaux sont en lien.

## Un modèle, pas une base de données

La [page d'introduction](https://alchemy.run/domain/what-is-ddd) de cette documentation donne du DDD la définition suivante :

> Le Domain-Driven Design (DDD) est une approche de la construction logicielle dans laquelle le code est un modèle du métier qu'il sert.

Ce modèle est une simplification délibérée : il garde ce dont les règles ont besoin, et laisse le reste. Pour reprendre son exemple, le modèle d'une banque connaît le solde d'un compte, parce que les retraits en dépendent ; il ignore la couleur de la carte.

La première exigence du DDD est donc un vocabulaire, le **langage ubiquitaire** (ubiquitous language, en anglais) : le modèle et les gens du métier emploient les mêmes mots pour les mêmes choses. Si la banque dit que ses clients *déposent de l'argent* sur un *compte*, le code dit `DepositMoney` et `Account`, pas `updateBalance` et `rows`. Et quand le modèle a besoin d'un mot que le métier n'a pas, c'est le signe que quelque chose n'a pas encore été compris.

Encore faut-il trouver ces mots. C'est le rôle des ateliers.

## Event Storming : faire parler le métier

L'Event Storming est un format d'atelier qu'Alberto Brandolini a décrit dans un [article fondateur](https://ziobrando.blogspot.com/2013/11/introducing-event-storming.html) de novembre 2013. Le [site officiel](https://www.eventstorming.com/) le présente comme « un format d'atelier flexible pour l'exploration collaborative de domaines métier complexes ». L'idée de départ, dans les mots de son auteur : réunir dans la même pièce ceux qui ont les questions et ceux qui connaissent les réponses, et construire un modèle ensemble.

Le matériel est rudimentaire : un mur, un grand rouleau de papier, des post-it et des feutres. On commence par les **événements du domaine**, des faits écrits au passé sur des post-it orange : « Client inscrit », « Compte ouvert », « Argent déposé », « Compte gelé ». Chacun écrit d'abord les siens, sans se concerter : c'est l'exploration chaotique. Puis le groupe les ordonne de gauche à droite sur une ligne de temps, et retire les doublons.

```diagram title="Les événements, rangés sur la ligne de temps" alt="Cinq post-it orange reliés par des flèches, de gauche à droite, dans l'ordre où les faits se produisent : Client inscrit, Compte ouvert, Argent déposé, Argent retiré, Compte gelé."
| event: Client inscrit | → | event: Compte ouvert | → | event: Argent déposé | → | event: Argent retiré | → | event: Compte gelé
```

### Qui inviter, et la place du PO

L'atelier vaut ce que valent ses participants. Le product owner y a une place évidente : il porte les questions du produit, et c'est lui qui repartira avec les décisions à prendre. Mais il est rarement le seul à connaître le métier. Les réponses sont souvent chez ceux qui font le travail au quotidien : le support, le back-office, la comptabilité, la logistique. Les inviter, c'est éviter de modéliser l'idée que l'on se fait du métier plutôt que le métier lui-même.

Côté technique, mieux vaut venir à plusieurs développeurs que déléguer le seul tech lead : ce sont eux qui traduiront les post-it en code, autant qu'ils entendent les mots de la bouche de ceux qui les emploient.

### La grammaire des post-it

Une fois la ligne de temps posée, on l'enrichit. Les couleurs sont une convention, résumée dans le [glossaire EventStorming](https://github.com/ddd-crew/eventstorming-glossary-cheat-sheet) de la communauté DDD Crew :

- {event: orange}, l'événement : un fait qui compte pour les experts, un verbe au passé ;
- {command: bleu}, la commande (ou l'action) : une décision, une intention, déclenchée par une personne ou par un automatisme ;
- {actor: petit post-it jaune}, l'acteur : la personne, l'équipe ou le service concerné ;
- {policy: lilas}, la policy : une réaction du type « chaque fois que X se produit, on fait Y » ;
- {info: vert}, l'information dont un acteur a besoin pour décider (le modèle de lecture) ;
- {system: rose}, le système externe, d'un tableur Excel à un microservice ;
- {constraint: grand post-it jaune pâle}, la contrainte : la règle à respecter pour exécuter une commande. On l'appelait « agrégat » ; le glossaire range désormais ce mot parmi les termes hérités, pour ne pas l'imposer aux experts métier ;
- {hotspot: rose fluo}, le point chaud (hotspot) : un désaccord, une question, une incohérence de vocabulaire, que l'on note pour y revenir.

```diagram title="Trois scènes du mur, une fois les couleurs posées" alt="Trois rangées de post-it reliés par des flèches. Un retrait : l'information Solde du compte, l'acteur Client, la commande Retirer de l'argent, la contrainte Le solde couvre le retrait, l'événement Argent retiré. Une inscription : l'événement Client inscrit, la policy Chaque fois qu'un client s'inscrit, on lui ouvre un compte principal, la commande Ouvrir un compte, l'événement Compte ouvert. Un remboursement : la commande Rembourser un client, le système externe Prestataire de paiement, l'événement Remboursement effectué, et un point chaud : et si le prestataire refuse ?"
Un retrait | info: Solde du compte | → | actor: Client | → | command: Retirer de l'argent | → | constraint: Le solde couvre le retrait | → | event: Argent retiré
Une inscription | event: Client inscrit | → | policy: Chaque fois qu'un client s'inscrit, on lui ouvre un compte principal | → | command: Ouvrir un compte | → | event: Compte ouvert
Un remboursement | command: Rembourser un client | → | system: Prestataire de paiement | → | event: Remboursement effectué | → | hotspot: Et si le prestataire refuse ?
```

Les points chauds sont, à mon sens, le résultat le plus sous-estimé de l'atelier. Un mot que deux personnes emploient dans deux sens différents n'est pas un détail à trancher vite : c'est souvent la frontière entre deux contextes, on y revient plus bas.

### Trois niveaux de zoom

Le format s'est décliné en plusieurs variantes. Le même glossaire en distingue trois :

- **Big Picture** : toute une ligne d'activité, avec dix à trente personnes ou plus devant un même rouleau, pour partager une vision d'ensemble et voir émerger les contextes ;
- **Process Modelling** : un processus précis, pour en trouver les goulets d'étranglement, avec ses commandes, ses policies et ses informations ;
- **Software Design** : la conception du logiciel lui-même, où apparaissent les contraintes, donc les futurs agrégats.

La documentation d'Alchemy décrit [le même mouvement](https://alchemy.run/domain/event) sans nommer l'atelier : pour trouver les événements d'un métier, demander à ceux qui le font de raconter leur travail comme une suite de choses qui se sont produites, dans l'ordre. Les commandes viennent ensuite (pour chaque événement, qu'a-t-on demandé pour qu'il se produise ?), puis les agrégats (pour chaque commande, que faut-il vérifier avant de l'accepter, et de quel état cette vérification a-t-elle besoin ?).

## Event Modeling : du mur au plan

Un Event Storming explore. Brandolini recommande d'ailleurs de ne pas viser un modèle complet, et l'on repart avec un mur dense et des questions ouvertes, pas encore avec de quoi découper un backlog. L'Event Modeling, qu'Adam Dymitruk a décrit dans un [article de 2019](https://eventmodeling.org/posts/what-is-event-modeling/), reprend la ligne de temps et la pousse jusqu'au plan d'exécution.

Le principe : montrer par l'exemple ce que le système fait du début à la fin, sur une ligne de temps, sans embranchement. Trois briques suffisent (les événements, les commandes, les vues), accompagnées de maquettes d'écran, et quatre motifs les relient :

- **la commande** : un écran envoie une intention, qui produit des événements ;
- **la vue** : des événements alimentent ce qu'un écran affiche ;
- **la traduction** : une information venue d'un système externe est reformulée dans les termes du nôtre ;
- **l'automatisation** : un processeur parcourt une liste de tâches à faire et déclenche les commandes correspondantes, par exemple vers un prestataire de paiement.

```diagram title="Un modèle se lit de gauche à droite : écran, commande, événement, vue, écran" alt="Trois couloirs superposés : en haut les écrans, au milieu les commandes et les vues, en bas les événements. L'écran Inscription envoie la commande Inscrire le client, qui produit l'événement Client inscrit ; cet événement alimente la vue Profil du client, qu'affiche l'écran Mon profil."
Écrans | screen: Inscription | ↘ | | | | | | | screen: Mon profil
Commandes et vues | | | command: Inscrire le client | ↘ | | | view: Profil du client | ↗ |
Événements | | | | | event: Client inscrit | ↗ | | |
```

L'atelier se déroule en sept étapes :

1. **Le brainstorming** : chacun pose les événements qu'il imagine, en ne gardant que ceux qui changent l'état du système.
2. **L'intrigue** : on les range en une histoire plausible, sur une seule ligne.
3. **Le storyboard** : on place les maquettes au-dessus, avec chacun de leurs champs, pour voir d'où vient l'information et où elle va.
4. **Les entrées** : on relie les écrans aux événements par des commandes.
5. **Les sorties** : on relie les événements aux écrans par des vues.
6. **La loi de Conway** : on répartit les événements en couloirs, autant de parties autonomes que des équipes distinctes peuvent prendre en charge.
7. **Les scénarios** : on précise chaque étape en *Given-When-Then* pour une commande, en *Given-Then* pour une vue.

Deux propriétés rendent ce format précieux pour un product owner. D'abord la complétude : à la fin, chaque information affichée doit avoir une origine, et chaque information saisie une destination. Ensuite le découpage : chaque scénario est rattaché à une seule commande ou à une seule vue, si bien que le modèle se lit comme une liste de petites tranches indépendantes. Dymitruk y voit le moyen de faire à plusieurs, visuellement et en peu de temps, ce que le product owner fait traditionnellement seul en rédigeant des user stories.

Les deux ateliers ne s'opposent pas : le premier sert à comprendre, le second à spécifier.

## Bounded contexts et context mapping

Une grande entreprise n'a pas un langage, elle en a plusieurs. L'exemple d'Alchemy : pour les guichetiers d'une banque, un « compte » contient de l'argent ; pour l'équipe chargée de l'identité, un « compte » est un identifiant de connexion. Un modèle unique qui veut servir les deux sens n'en sert aucun.

Le DDD trace donc des frontières : à l'intérieur d'un **contexte borné** (bounded context), chaque mot n'a qu'un sens. La documentation propose [deux tests](https://alchemy.run/domain/model) pour juger une frontière : chaque nom n'y a qu'une signification, et les règles peuvent y être appliquées sans demander la permission à un autre contexte. Elle y ajoute un indice pratique : quand un mot commence à réclamer un qualificatif, « compte de facturation » contre « compte de connexion », on a trouvé le bord d'un contexte.

Reste à décrire comment ces contextes, et les équipes qui les portent, se parlent. C'est l'objet de la **context map**. Le [guide Context Mapping](https://github.com/ddd-crew/context-mapping) de DDD Crew, qui cite la [DDD Reference](https://www.domainlanguage.com/ddd/reference/) d'Eric Evans, recense trois relations entre équipes (mutuellement dépendantes, amont/aval, libres) et neuf patterns :

- **Partnership** : deux équipes qui réussissent ou échouent ensemble planifient et livrent de concert ;
- **Shared Kernel** : une petite partie du modèle, explicitement partagée, que l'on ne modifie pas sans consulter l'autre équipe ;
- **Customer/Supplier** : les priorités de l'aval entrent dans le planning de l'amont ;
- **Conformist** : l'aval adopte tel quel le modèle de l'amont, et s'épargne la traduction ;
- **Anticorruption Layer** : l'aval isole son modèle derrière une couche qui traduit celui de l'amont ;
- **Open-host Service** : l'amont expose un protocole ouvert à tous ceux qui s'intègrent à lui ;
- **Published Language** : les échanges passent par un langage commun et documenté, comme iCalendar ou vCard ;
- **Separate Ways** : aucune intégration, chaque contexte a sa propre solution ;
- **Big Ball of Mud** : une zone au modèle confus, que l'on délimite pour qu'elle ne se propage pas aux autres.

Une context map n'a pas à être exhaustive. Le même guide recommande de petites cartes, chacune dessinée pour répondre à une question précise.

```diagram title="Une petite carte pour la banque : qui dépend de qui, et comment" alt="Trois contextes. Identité est en amont de Comptes, qui se conforme à son modèle. Le prestataire de paiement est lui aussi en amont de Comptes : il expose un service ouvert dans un langage publié, et Comptes s'en isole par une couche anticorruption."
| box: Identité | → | box: Comptes | ← | box: Prestataire de paiement
| amont | | aval : Conformist (Identité), Anticorruption Layer (prestataire) | | amont : Open-host Service, Published Language
```

Dans le code, la règle est la même : un contexte ne va jamais chercher dans les agrégats d'un autre, il passe par une interface publiée. Avec Alchemy, un contexte borné est un `Domain.Model`, et son interface publiée une `Api`.

## Du post-it au code

À ce stade, la traduction en code est presque mécanique, parce que les briques du framework portent les noms des post-it :

- l'événement orange devient un `Domain.Event` ;
- la commande bleue, un `Domain.Command` ;
- la contrainte jaune pâle, un `Domain.Aggregate` ;
- la policy lilas, un `Domain.Policy` ;
- l'information verte, un `Domain.View` ;
- le système externe rose, un `Domain.ExternalSystem`.

Les extraits qui suivent reprennent la banque du [tutoriel d'Alchemy](https://alchemy.run/domain/tutorial/part-1), imports omis. Ils ont été compilés et exécutés avec la version 2.0.0-beta.88 de la bibliothèque, encore en bêta à la date de cet article.

### Une commande déclare toutes ses issues

Une commande est une demande, nommée à l'impératif, et elle peut être refusée. Un refus se déclare comme le reste. Celui-ci sert aux dépôts comme aux retraits, qui refusent tous deux un compte qui n'est pas ouvert ; il a donc son propre fichier :

```typescript title="src/NotOpen.rejection.ts"
export class NotOpen extends Domain.Rejection("NotOpen") {}
```

La déclaration d'une commande dit ce qu'elle transporte, les événements qu'elle peut enregistrer, les refus qu'elle peut renvoyer et ce que reçoit l'appelant :

```typescript title="src/WithdrawMoney.command.ts"
export class MoneyWithdrawn extends Domain.Event("MoneyWithdrawn", {
  amount: Schema.Int,
  balanceAfter: Schema.Int,
}) {}

export class InsufficientFunds extends Domain.Rejection("InsufficientFunds", {
  balance: Schema.Int,
  requested: Schema.Int,
}) {}

export class WithdrawMoney extends Domain.Command("WithdrawMoney", {
  input: { accountId: AccountId, amount: Amount },
  events: [MoneyWithdrawn],
  rejects: [NotOpen, InsufficientFunds],
  reply: { balance: Schema.Int },
}) {}
```

Trois choses à remarquer. L'événement est au passé, parce que c'est un fait : il ne peut être ni refusé ni annulé, et une erreur se corrige par un nouvel événement. Le refus porte la raison métier, `InsufficientFunds`, telle qu'on l'expliquerait au client. Et la commande porte l'intention, pas le résultat : elle dit combien retirer, pas quel sera le solde, parce que seul le compte connaît son solde au moment où il décide.

Pour juger le nom d'une commande, la [documentation](https://alchemy.run/domain/command) propose un test simple : le lire à voix haute à quelqu'un du métier. S'il répond « oui, les clients font ça », le nom est bon. S'il demande « le mettre à jour comment ? », il faut découper la commande. `UpdateAccount` dit ce qui change dans le stockage ; `FreezeAccount` dit pourquoi.

### L'agrégat décide

Un [agrégat](https://alchemy.run/domain/aggregate), c'est un état et les règles qui le gardent. Ces règles sont des **invariants** : des conditions vraies à chaque instant, sans exception. Toute commande qui pourrait les toucher est décidée par l'agrégat, contre son état courant :

```typescript title="src/Account.aggregate.ts"
const State = Schema.Union([
  Schema.TaggedStruct("Unopened", {}),
  Schema.TaggedStruct("Open", { owner: Schema.String, balance: Schema.Int }),
]);

export class Account extends Domain.Aggregate("Account", {
  id: AccountId,
  state: State,
  initial: { _tag: "Unopened" },
  commands: [OpenAccount, DepositMoney, WithdrawMoney],
  keyOf: (cmd) => cmd.accountId,
  decide: {
    OpenAccount: (account, cmd) =>
      account._tag !== "Unopened" ? new AlreadyOpen() : [new AccountOpened({ owner: cmd.owner })],
    DepositMoney: (account, cmd) =>
      account._tag !== "Open"
        ? new NotOpen()
        : [new MoneyDeposited({ amount: cmd.amount, balanceAfter: account.balance + cmd.amount })],
    WithdrawMoney: (account, cmd) =>
      account._tag !== "Open"
        ? new NotOpen()
        : cmd.amount > account.balance
          ? new InsufficientFunds({ balance: account.balance, requested: cmd.amount })
          : [new MoneyWithdrawn({ amount: cmd.amount, balanceAfter: account.balance - cmd.amount })],
  },
  evolve: {
    AccountOpened: (_, e) => ({ _tag: "Open" as const, owner: e.owner, balance: 0 }),
    MoneyDeposited: (s, e) => (s._tag === "Open" ? { ...s, balance: e.balanceAfter } : s),
    MoneyWithdrawn: (s, e) => (s._tag === "Open" ? { ...s, balance: e.balanceAfter } : s),
  },
  reply: {
    DepositMoney: (s) => ({ balance: s._tag === "Open" ? s.balance : 0 }),
    WithdrawMoney: (s) => ({ balance: s._tag === "Open" ? s.balance : 0 }),
  },
}) {}
```

Deux fonctions, deux rôles. `decide` reçoit l'état courant et une commande, et renvoie des événements ou un refus ; elle ne modifie pas l'état. `evolve` applique un événement à l'état pour produire l'état suivant ; elle ne refuse jamais, puisque l'événement a déjà eu lieu.

```diagram title="decide choisit les événements ou refuse, evolve en tire l'état suivant" alt="Trois lignes. decide : l'état Solde 100 et la commande Retirer 30 donnent l'événement Argent retiré, 30. decide encore : l'état Solde 100 et la commande Retirer 150 donnent le refus Fonds insuffisants. evolve : l'état Solde 100 et l'événement Argent retiré, 30 donnent l'état Solde 70."
decide | state: Solde : 100 | + | command: Retirer 30 | → | event: Argent retiré : 30
decide | state: Solde : 100 | + | command: Retirer 150 | → | rejection: Fonds insuffisants
evolve | state: Solde : 100 | + | event: Argent retiré : 30 | → | state: Solde : 70
```

Cette séparation est celle de l'**event sourcing** : on stocke les événements, et l'état courant s'en déduit. Le solde est ce que donnent les événements appliqués dans l'ordre : ouverture, dépôt de 100, retrait de 30, donc 70. Martin Fowler en donnait [dès 2005](https://martinfowler.com/eaaDev/EventSourcing.html) la définition : capturer tous les changements de l'état d'une application comme une séquence d'événements.

```diagram title="L'état se déduit des événements, appliqués dans l'ordre" alt="Trois événements dans l'ordre et, sous chacun, l'état obtenu après lui : Compte ouvert, solde 0 ; Argent déposé, 100, solde 100 ; Argent retiré, 30, solde 70."
Événements stockés | event: Compte ouvert | → | event: Argent déposé : 100 | → | event: Argent retiré : 30
État déduit | state: Solde : 0 | | state: Solde : 100 | | state: Solde : 70
```

L'agrégat est aussi une **frontière de cohérence** : il traite une commande à la fois, si bien que deux retraits arrivés ensemble sont décidés l'un après l'autre, le second voyant le solde laissé par le premier. D'où une règle de taille : un agrégat contient exactement l'état dont ses invariants ont besoin. Un client et ses comptes sont deux agrégats, parce qu'aucune règle n'exige de modifier dans le même geste le nom de l'un et le solde de l'autre.

### Une policy : « chaque fois que… »

Le post-it lilas disait : chaque fois qu'un client s'inscrit, on lui ouvre un compte principal. Une [policy](https://alchemy.run/domain/policy) se déclare avec ce qui la déclenche, puis s'implémente en envoyant une commande :

```typescript title="src/MainAccountProvisioning.policy.ts"
export class MainAccountProvisioning extends Domain.Policy("MainAccountProvisioning", {
  from: Customer,
  on: [CustomerRegistered],
}) {}

export const MainAccountProvisioningLive = MainAccountProvisioning.toLayer(
  Effect.gen(function* () {
    const accounts = yield* Account;
    return Effect.fn(function* ({ source }) {
      yield* accounts
        .send(new OpenAccount({ accountId: AccountId.make(`${source.id}-main`), owner: source.id }))
        .pipe(Effect.catchTag("AlreadyOpen", () => Effect.void));
    });
  }),
);
```

La différence avec un agrégat tient au moment. L'agrégat fait respecter des invariants : des règles qui doivent être vraies à l'instant où la commande est validée, et qui peuvent la refuser. La policy applique une procédure : elle s'exécute après l'événement et ne peut pas refuser ce qui a déjà eu lieu, seulement décider de la suite, par des commandes que les agrégats destinataires restent libres de refuser.

Une policy peut aussi recevoir deux fois le même événement, si un traitement échoue en cours de route. Ici, ses commandes portent un identifiant dérivé de l'événement, donc une seconde exécution n'ouvre rien de nouveau, et rattraper `AlreadyOpen` la laisse se terminer sans bruit.

### La couche anticorruption

Le post-it rose, lui, devient une frontière. Chaque fournisseur a son vocabulaire : un prestataire de paiement parle de payment intents, de charges et de webhooks. Si ces mots entrent dans le modèle, il se met à parler deux langues, et changer de fournisseur oblige à réécrire des règles. Le modèle déclare donc ce dont il a besoin, dans ses propres termes (extrait adapté de la page [External System](https://alchemy.run/domain/external-system)) :

```typescript title="src/Payments.external.ts"
export class Payments extends Domain.ExternalSystem("Payments", {
  refund: {
    args: { settlementId: Schema.String, amount: Amount },
    success: { refundId: Schema.String },
  },
}) {}
```

`refund` est une demande dans le langage du modèle ; `createRefundForPaymentIntent` serait celui de Stripe qui s'y infiltre. Un adaptateur, fourni à part, traduit vers l'API du fournisseur, et les tests en branchent un autre. C'est l'Anticorruption Layer de la context map, écrite noir sur blanc.

## Tester comme on parle

La dernière étape de l'Event Modeling produisait des scénarios *Given-When-Then*. Dans un modèle fondé sur les événements, ils s'exécutent tels quels : l'historique est une liste d'événements, l'action une commande, le résultat des événements ou un refus. Pas de base de données, pas de mocks. Alchemy appelle ces tests des [stories](https://alchemy.run/domain/story) :

```typescript title="test/Account.test.ts"
const story = Story.make(Bank, { layer: BankHandlers });
const account = Account.ref("a-1");

it.effect("refuses to withdraw more than the balance", () =>
  story(
    Story.given(
      account,
      new AccountOpened({ owner: "sam" }),
      new MoneyDeposited({ amount: 100, balanceAfter: 100 }),
    ),
    Story.when(new WithdrawMoney({ accountId: account.id, amount: 150 })),
    Story.rejected(new InsufficientFunds({ balance: 100, requested: 150 })),
  ),
);
```

« Un compte qui contient 100 refuse un retrait de 150 » : c'est la phrase que dirait un expert, et c'est le test. Notez que `given` pose des événements, pas des commandes : le scénario part d'un historique énoncé comme des faits, et ne casse pas le jour où les règles d'ouverture d'un compte changent.

```diagram title="Le même scénario, en post-it" alt="Given : les événements Compte ouvert et Argent déposé, 100. When : la commande Retirer 150. Then : le refus Fonds insuffisants, solde 100, demandé 150."
Given | event: Compte ouvert | → | event: Argent déposé : 100
When | command: Retirer 150 |
Then | rejection: Fonds insuffisants : solde 100, demandé 150 |
```

C'est ici que l'atelier et le code se rejoignent. Un exemple chiffré obtenu du métier (« le compte a 100, le client demande 150, que se passe-t-il ? ») est plus précis qu'une règle, et il devient un test sans réécriture. La pratique a un nom : la spécification par l'exemple.

### Prouver plutôt que tester

Un test vérifie un exemple. Une règle comme « un compte n'est jamais à découvert » dit davantage : elle porte sur tous les historiques et sur toutes les commandes. Alchemy permet de l'écrire dans l'agrégat, comme un invariant :

```typescript title="src/Account.aggregate.ts"
invariants: {
  NeverNegative: (account) => account._tag !== "Open" || account.balance >= 0,
},
```

Rien n'exécute cet invariant quand une commande arrive. Il est là pour être vérifié : un test lit `decide` et `evolve` comme de la logique, et demande à un solveur s'il existe un état et une entrée qui brisent la règle.

```typescript title="test/verify.test.ts"
it.effect("the account keeps its rules", () =>
  Verify.aggregate(Account).pipe(Effect.provide(NodeServices.layer)),
);
```

Le tutoriel en fait la démonstration, que l'on reproduit en déclarant le montant d'un dépôt comme un simple entier (`Schema.Int`). Les stories passent, et la vérification échoue : personne n'avait écrit de test qui dépose un montant négatif, le solveur l'a trouvé.

```text
✗ NeverNegative
    ✓ holds on the initial state
    ✓ proved for OpenAccount, WithdrawMoney
    ✗ DepositMoney: violated
        state    { _tag: "Open", owner: "", balance: 0 }
        command  DepositMoney { accountId: "", amount: -1 }
        now      1970-01-01T00:00:00.000Z
        events   MoneyDeposited { amount: -1, balanceAfter: -1 }
        after    { _tag: "Open", owner: "", balance: -1 }
```

La correction consiste à donner au montant un type qui exclut zéro et les négatifs, celui qu'utilisent les extraits plus haut :

```typescript title="src/Amount.ts"
export const Amount = Schema.Int.check(Schema.isGreaterThan(0));
```

La règle est alors prouvée, pour tout état et toute entrée. « Prouvé est plus fort que testé », résume le tutoriel.

## Quand s'en passer

Tout cela a un prix : des ateliers à organiser, une discipline de nommage à tenir et, si l'on va jusqu'à l'event sourcing, une façon de stocker qui bouscule les habitudes. Le sous-titre du livre d'Eric Evans annonce la cible : *Tackling Complexity in the Heart of Software*, s'attaquer à la complexité au cœur du logiciel. Un écran d'administration qui lit et écrit des lignes n'a pas de complexité métier à maîtriser, et un CRUD lui va très bien.

Martin Fowler fait la même mise en garde à propos de [CQRS](https://martinfowler.com/bliki/CQRS.html), qui consiste à utiliser un modèle pour mettre à jour l'information et un autre pour la lire : précieux dans certaines situations, mais, pour la plupart des systèmes, une complexité risquée.

La bonne nouvelle, c'est que le DDD se prend par morceaux. Le langage partagé, les ateliers et les contextes bornés profitent à n'importe quelle équipe, quelle que soit son architecture. Les agrégats, l'event sourcing et la vérification formelle se réservent aux zones où une règle fausse coûte cher.

## En résumé

Le DDD est d'abord une conversation. L'Event Storming la lance, avec le métier et le product owner devant un mur d'événements. L'Event Modeling la précise, écran par écran, jusqu'à des scénarios que l'on peut découper et tester. Le context mapping dit qui parle à qui, et dans quelle langue. Le code vient ensuite, et il se lit comme ce qui s'est dit : des commandes à l'impératif, des événements au passé, des agrégats qui gardent leurs règles et des tests qui racontent le métier.

## Sources

- Alchemy, [What is Domain-Driven Design?](https://alchemy.run/domain/what-is-ddd), puis le manuel : [Domain Model](https://alchemy.run/domain/model), [Command](https://alchemy.run/domain/command), [Event](https://alchemy.run/domain/event), [Aggregate](https://alchemy.run/domain/aggregate), [Policy](https://alchemy.run/domain/policy), [External System](https://alchemy.run/domain/external-system), [Story](https://alchemy.run/domain/story) et [Verifying a model](https://alchemy.run/domain/verifying-models).
- Alberto Brandolini, [Introducing Event Storming](https://ziobrando.blogspot.com/2013/11/introducing-event-storming.html) (2013) et [eventstorming.com](https://www.eventstorming.com/).
- DDD Crew, [EventStorming Glossary & Cheat sheet](https://github.com/ddd-crew/eventstorming-glossary-cheat-sheet) et [Context Mapping](https://github.com/ddd-crew/context-mapping).
- Adam Dymitruk, [Event Modeling: What is it?](https://eventmodeling.org/posts/what-is-event-modeling/) (2019).
- Eric Evans, *Domain-Driven Design: Tackling Complexity in the Heart of Software* (Addison-Wesley) et la [DDD Reference](https://www.domainlanguage.com/ddd/reference/).
- Martin Fowler, [Event Sourcing](https://martinfowler.com/eaaDev/EventSourcing.html) (2005), [CQRS](https://martinfowler.com/bliki/CQRS.html) (2011) et [Bounded Context](https://martinfowler.com/bliki/BoundedContext.html) (2014).
