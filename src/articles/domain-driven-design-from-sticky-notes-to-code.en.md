Domain-Driven Design is more than twenty years old, and it is still often reduced to its technical building blocks: aggregates, entities, repositories. That is taking it backwards. DDD starts in a room, with the people who know the business, and the code only comes at the end, as a transcript of what was said there.

This article follows that path: discover the domain with an Event Storming, sharpen it with Event Modeling, split it with context mapping, then write it and test it. The code examples come from the documentation of [@alchemy.run/domain](https://alchemy.run/domain/), a DDD framework for Effect, in TypeScript. I go back to it often, because it explains each concept before showing any code.

## A model, not a database

The [introduction page](https://alchemy.run/domain/what-is-ddd) of that documentation defines DDD as follows:

> Domain-Driven Design (DDD) is an approach to building software in which the code is a model of the business it serves.

That model is a deliberate simplification: it keeps what the rules need, and leaves the rest out. To take its example, a bank's model knows an account's balance, because withdrawals depend on it; it does not know the colour of the card.

So the first thing DDD asks for is a vocabulary, the **ubiquitous language**: the model and the people who run the business use the same words for the same things. If the bank says customers *deposit money* into an *account*, the code says `DepositMoney` and `Account`, not `updateBalance` and `rows`. And when the model needs a word the business lacks, that is a sign something has not been understood yet.

Those words still have to be found. That is what the workshops are for.

## Event Storming: getting the business to talk

Event Storming is a workshop format that Alberto Brandolini described in a [seminal article](https://ziobrando.blogspot.com/2013/11/introducing-event-storming.html) in November 2013. The [official website](https://www.eventstorming.com/) presents it as "a flexible workshop format for collaborative exploration of complex business domains". The starting idea, in its author's words: "to bring people with the questions and people who know the answer in the same room and to build a model together".

The equipment is basic: a wall, a long paper roll, sticky notes and markers. You start with **domain events**, facts written in the past tense on orange sticky notes: "Customer registered", "Account opened", "Money deposited", "Account frozen". Everyone first writes their own, without conferring: that is the chaotic exploration. Then the group orders them from left to right along a timeline, and removes the duplicates.

```diagram title="The events, ordered along the timeline" alt="Five orange sticky notes linked by arrows, from left to right, in the order the facts happen: Customer registered, Account opened, Money deposited, Money withdrawn, Account frozen."
| event: Customer registered | → | event: Account opened | → | event: Money deposited | → | event: Money withdrawn | → | event: Account frozen
```

### Who to invite, and where the PO fits

The workshop is worth what its participants are worth. The product owner has an obvious place in it: they carry the product's questions, and they are the one who will leave with decisions to make. But they are rarely the only one who knows the business. The answers are often with the people who do the work every day: support, back office, accounting, logistics. Inviting them avoids modelling the idea you have of the business instead of the business itself.

On the technical side, it is better to bring several developers than to send the tech lead alone: they are the ones who will turn the sticky notes into code, so they may as well hear the words from the people who use them.

### The grammar of sticky notes

Once the timeline is in place, you enrich it. The colours are a convention, summed up in the [EventStorming glossary](https://github.com/ddd-crew/eventstorming-glossary-cheat-sheet) of the DDD Crew community:

- {event: orange}, the event: a fact that matters to the experts, a verb in the past tense;
- {command: blue}, the command (or action): a decision, an intent, triggered by a person or by an automated process;
- {actor: small yellow note}, the actor: the person, team or department involved;
- {policy: lilac}, the policy: a reaction of the form "whenever X happens, we do Y";
- {info: green}, the information an actor needs to decide (the query model);
- {system: pink}, the external system, from an Excel sheet to a microservice;
- {constraint: large pale yellow note}, the constraint: the rule to satisfy in order to perform a command. It used to be called an "aggregate"; the glossary now lists that word as a legacy term, so as not to impose it on business stakeholders;
- {hotspot: neon pink}, the hotspot: a disagreement, a question, an inconsistency in the language, noted to come back to later.

```diagram title="Three scenes from the wall, once the colours are in place" alt="Three rows of sticky notes linked by arrows. A withdrawal: the information Account balance, the actor Customer, the command Withdraw money, the constraint The balance covers the withdrawal, the event Money withdrawn. A registration: the event Customer registered, the policy Whenever a customer registers, open their main account, the command Open an account, the event Account opened. A refund: the command Refund a customer, the external system Payment processor, the event Refund issued, and a hotspot: what if the processor declines?"
A withdrawal | info: Account balance | → | actor: Customer | → | command: Withdraw money | → | constraint: The balance covers the withdrawal | → | event: Money withdrawn
A registration | event: Customer registered | → | policy: Whenever a customer registers, open their main account | → | command: Open an account | → | event: Account opened
A refund | command: Refund a customer | → | system: Payment processor | → | event: Refund issued | → | hotspot: What if the processor declines?
```

Hotspots are, in my view, the most underrated outcome of the workshop. A word that two people use with two different meanings is not a detail to settle quickly: it is often the border between two contexts, more on that below.

### Three zoom levels

The format has grown into several flavours. The same glossary tells three apart:

- **Big Picture**: a whole line of business, with ten to thirty people or more in front of one paper roll, to share an overall view and see the contexts emerge;
- **Process Modelling**: one specific process, to find its bottlenecks, with its commands, policies and information;
- **Software Design**: the design of the software itself, where the constraints appear, hence the future aggregates.

The Alchemy documentation describes [the same movement](https://alchemy.run/domain/event) without naming the workshop: to find a business's events, ask its people to tell the story of their work as a series of things that happened, in order. The commands come next (for each event, what did someone ask for to make it happen?), then the aggregates (for each command, what has to be checked before it is allowed, and what state does that check need?).

## Event Modeling: from the wall to the blueprint

An Event Storming explores. Brandolini himself advises against aiming for a complete model, and you leave with a dense wall and open questions, not yet with something you can slice into a backlog. Event Modeling, which Adam Dymitruk described in a [2019 article](https://eventmodeling.org/posts/what-is-event-modeling/), takes the timeline and pushes it all the way to a blueprint.

The principle: show by example what the system does from start to finish, on a timeline, with no branching. Three building blocks are enough (events, commands, views), along with screen wireframes, and four patterns connect them:

- **the command**: a screen sends an intent, which produces events;
- **the view**: events feed what a screen displays;
- **the translation**: information coming from an external system is restated in the terms of ours;
- **the automation**: a processor goes through a to-do list and triggers the matching commands, towards a payment processor for example.

```diagram title="A model reads from left to right: screen, command, event, view, screen" alt="Three stacked swimlanes: screens at the top, commands and views in the middle, events at the bottom. The Sign-up screen sends the command Register customer, which produces the event Customer registered; that event feeds the view Customer profile, which the My profile screen displays."
Screens | screen: Sign-up | ↘ | | | | | | | screen: My profile
Commands and views | | | command: Register customer | ↘ | | | view: Customer profile | ↗ |
Events | | | | | event: Customer registered | ↗ | | |
```

The workshop runs in seven steps:

1. **Brainstorming**: everyone puts down the events they can think of, keeping only those that change the state of the system.
2. **The plot**: they are arranged into a plausible story, on a single line.
3. **The storyboard**: the wireframes go on top, with each of their fields, to see where information comes from and where it goes.
4. **The inputs**: screens are linked to events by commands.
5. **The outputs**: events are linked back to screens by views.
6. **Conway's law**: events are organised into swimlanes, autonomous parts that separate teams can own.
7. **The scenarios**: each step is specified as *Given-When-Then* for a command, as *Given-Then* for a view.

Two properties make this format valuable for a product owner. First, completeness: at the end, every piece of information displayed must have an origin, and every piece of information entered a destination. Second, slicing: each scenario is tied to exactly one command or one view, so the model reads as a list of small independent slices. Dymitruk sees it as a way to do together, visually and in little time, what the product owner traditionally does alone by writing user stories.

The two workshops do not compete: the first is for understanding, the second for specifying.

## Bounded contexts and context mapping

A large company does not have one language, it has several. Alchemy's example: to a bank's tellers, an "account" holds money; to its identity team, an "account" is a login. A single model that tries to serve both meanings serves neither.

So DDD draws boundaries: inside a **bounded context**, every word means exactly one thing. The documentation offers [two tests](https://alchemy.run/domain/model) for a boundary: every name inside it has one meaning, and the rules inside it can be enforced without asking another context's permission. It adds a practical hint: when a word starts needing a qualifier, "billing account" versus "login account", you have found the edge of a context.

What remains is to describe how these contexts, and the teams behind them, talk to each other. That is the job of the **context map**. The [Context Mapping guide](https://github.com/ddd-crew/context-mapping) by DDD Crew, which quotes Eric Evans's [DDD Reference](https://www.domainlanguage.com/ddd/reference/), lists three team relationships (mutually dependent, upstream/downstream, free) and nine patterns:

- **Partnership**: two teams that succeed or fail together plan and deliver in a coordinated way;
- **Shared Kernel**: a small part of the model, explicitly shared, that is not changed without consulting the other team;
- **Customer/Supplier**: the downstream team's priorities factor into the upstream team's planning;
- **Conformist**: the downstream team adopts the upstream model as it is, and saves itself the translation;
- **Anticorruption Layer**: the downstream team isolates its model behind a layer that translates the upstream one;
- **Open-host Service**: the upstream team exposes a protocol open to all who integrate with it;
- **Published Language**: exchanges go through a common, documented language, such as iCalendar or vCard;
- **Separate Ways**: no integration at all, each context has its own solution;
- **Big Ball of Mud**: an area with a muddled model, marked off so that it does not spread to the others.

A context map does not have to be exhaustive. The same guide recommends small maps, each drawn to answer one specific question.

```diagram title="A small map for the bank: who depends on whom, and how" alt="Three contexts. Identity is upstream of Accounts, which conforms to its model. The payment processor is upstream of Accounts too: it exposes an open-host service in a published language, and Accounts isolates itself from it behind an anticorruption layer."
| box: Identity | → | box: Accounts | ← | box: Payment processor
| upstream | | downstream: Conformist (Identity), Anticorruption Layer (processor) | | upstream: Open-host Service, Published Language
```

In the code, the rule is the same: a context never reaches into another's aggregates, it goes through a published interface. With Alchemy, a bounded context is a `Domain.Model`, and its published interface an `Api`.

## From sticky notes to code

At this point, translating to code is almost mechanical, because the framework's building blocks carry the names of the sticky notes:

- the orange event becomes a `Domain.Event`;
- the blue command, a `Domain.Command`;
- the pale yellow constraint, a `Domain.Aggregate`;
- the lilac policy, a `Domain.Policy`;
- the green information, a `Domain.View`;
- the pink external system, a `Domain.ExternalSystem`.

The excerpts below use the bank from the [Alchemy tutorial](https://alchemy.run/domain/tutorial/part-1), imports omitted. They were compiled and run with version 2.0.0-beta.88 of the library, still in beta at the date of this article.

### A command declares every outcome

A command is a request, named in the imperative, and it can be refused. A refusal is declared like everything else. This one is used by deposits and withdrawals alike, since both refuse an account that is not open, so it has its own file:

```typescript title="src/NotOpen.rejection.ts"
export class NotOpen extends Domain.Rejection("NotOpen") {}
```

A command's declaration says what it carries, which events it may record, which refusals it may return and what the caller gets back:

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

Three things to notice. The event is in the past tense, because it is a fact: it can be neither refused nor undone, and a mistake is corrected by a new event. The refusal carries the business reason, `InsufficientFunds`, the way you would explain it to the customer. And the command carries the intent, not the outcome: it says how much to withdraw, not what the balance will be, because only the account knows its balance at the moment it decides.

To judge a command's name, the [documentation](https://alchemy.run/domain/command) offers a simple test: read it aloud to someone who works in the business. If they say "yes, customers do that", the name is good. If they ask "update it how?", the command needs splitting. `UpdateAccount` says what changes in storage; `FreezeAccount` says why.

### The aggregate decides

An [aggregate](https://alchemy.run/domain/aggregate) is state and the rules that guard it. Those rules are **invariants**: conditions that are true at every moment, with no exceptions. Every command that could affect them is decided by the aggregate, against its current state:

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

Two functions, two roles. `decide` takes the current state and a command, and returns events or a refusal; it does not change the state. `evolve` applies one event to the state to produce the next state; it never refuses, since the event has already happened.

```diagram title="decide picks the events or refuses, evolve derives the next state" alt="Three lines. decide: the state Balance 100 and the command Withdraw 30 give the event Money withdrawn, 30. decide again: the state Balance 100 and the command Withdraw 150 give the rejection Insufficient funds. evolve: the state Balance 100 and the event Money withdrawn, 30 give the state Balance 70."
decide | state: Balance: 100 | + | command: Withdraw 30 | → | event: Money withdrawn: 30
decide | state: Balance: 100 | + | command: Withdraw 150 | → | rejection: Insufficient funds
evolve | state: Balance: 100 | + | event: Money withdrawn: 30 | → | state: Balance: 70
```

That separation is the one **event sourcing** makes: you store the events, and the current state is derived from them. The balance is what the events give when applied in order: opened, deposited 100, withdrew 30, so 70. Martin Fowler gave the definition [back in 2005](https://martinfowler.com/eaaDev/EventSourcing.html): capture all changes to an application state as a sequence of events.

```diagram title="The state is derived from the events, applied in order" alt="Three events in order and, under each, the state reached after it: Account opened, balance 0; Money deposited, 100, balance 100; Money withdrawn, 30, balance 70."
Stored events | event: Account opened | → | event: Money deposited: 100 | → | event: Money withdrawn: 30
Derived state | state: Balance: 0 | | state: Balance: 100 | | state: Balance: 70
```

The aggregate is also a **consistency boundary**: it handles one command at a time, so two withdrawals arriving together are decided one after the other, and the second sees the balance the first left behind. Hence a rule about size: an aggregate contains exactly the state its invariants need. A customer and their accounts are two aggregates, because no rule requires changing the name of the one and the balance of the other in the same step.

### A policy: "whenever…"

The lilac sticky note said: whenever a customer registers, open their main account. A [policy](https://alchemy.run/domain/policy) is declared with what triggers it, then implemented by sending a command:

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

The difference with an aggregate is a matter of timing. The aggregate enforces invariants: rules that must hold the instant the command commits, and that can refuse it. The policy applies a procedure: it runs after the event and cannot refuse what has already happened, only decide what happens next, through commands that the receiving aggregates are still free to refuse.

A policy can also receive the same event twice, if a handler fails midway. Here, its commands carry an id derived from the event, so a second run opens nothing new, and catching `AlreadyOpen` lets it finish quietly.

### The anticorruption layer

The pink sticky note, for its part, becomes a boundary. Every vendor has its own vocabulary: a payment processor talks about payment intents, charges and webhooks. If those words leak into the model, it starts speaking two languages, and changing vendor means rewriting rules. So the model declares what it needs, in its own terms (excerpt adapted from the [External System](https://alchemy.run/domain/external-system) page):

```typescript title="src/Payments.external.ts"
export class Payments extends Domain.ExternalSystem("Payments", {
  refund: {
    args: { settlementId: Schema.String, amount: Amount },
    success: { refundId: Schema.String },
  },
}) {}
```

`refund` is a request in the model's own language; `createRefundForPaymentIntent` would be Stripe's language leaking in. An adapter, supplied separately, translates to the vendor's API, and tests plug in a different one. This is the context map's Anticorruption Layer, written down.

## Testing the way you talk

The last step of Event Modeling produced *Given-When-Then* scenarios. In a model built on events, they run as they are: the history is a list of events, the action a command, the outcome events or a refusal. No database, no mocks. Alchemy calls these tests [stories](https://alchemy.run/domain/story):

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

"An account holding 100 refuses a withdrawal of 150": that is the sentence an expert would say, and it is the test. Note that `given` states events, not commands: the scenario starts from a history stated as facts, and does not break the day the rules for opening an account change.

```diagram title="The same scenario, as sticky notes" alt="Given: the events Account opened and Money deposited, 100. When: the command Withdraw 150. Then: the rejection Insufficient funds, balance 100, requested 150."
Given | event: Account opened | → | event: Money deposited: 100
When | command: Withdraw 150 |
Then | rejection: Insufficient funds: balance 100, requested 150 |
```

This is where the workshop and the code meet. An example with numbers, obtained from the business ("the account holds 100, the customer asks for 150, what happens?"), is sharper than a rule, and it becomes a test without rewriting. The practice has a name: specification by example.

### Proving rather than testing

A test checks one example. A rule like "an account is never overdrawn" claims more: it is about every history and every command. Alchemy lets you write it in the aggregate, as an invariant:

```typescript title="src/Account.aggregate.ts"
invariants: {
  NeverNegative: (account) => account._tag !== "Open" || account.balance >= 0,
},
```

Nothing runs this invariant when a command arrives. It is there to be verified: a test reads `decide` and `evolve` as logic, and asks a solver whether any state and any input break the rule.

```typescript title="test/verify.test.ts"
it.effect("the account keeps its rules", () =>
  Verify.aggregate(Account).pipe(Effect.provide(NodeServices.layer)),
);
```

The tutorial demonstrates it, and you can reproduce it by declaring the amount of a deposit as a plain integer (`Schema.Int`). The stories pass, and the verification fails: nobody had written a test that deposits a negative amount, the solver found it.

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

The fix is to give the amount a type that rules out zero and negative numbers, the one the excerpts above use:

```typescript title="src/Amount.ts"
export const Amount = Schema.Int.check(Schema.isGreaterThan(0));
```

The rule is then proved, for every state and every input. "Proved is stronger than tested", as the tutorial puts it.

## When to do without it

All of this has a price: workshops to organise, a naming discipline to keep and, if you go as far as event sourcing, a way of storing data that upsets habits. The subtitle of Eric Evans's book names the target: *Tackling Complexity in the Heart of Software*. An admin screen that reads and writes rows has no business complexity to tame, and CRUD suits it very well.

Martin Fowler gives the same warning about [CQRS](https://martinfowler.com/bliki/CQRS.html), which means using one model to update information and another to read it: valuable in some situations, but "for most systems CQRS adds risky complexity".

The good news is that DDD can be taken piece by piece. The shared language, the workshops and the bounded contexts benefit any team, whatever its architecture. Aggregates, event sourcing and formal verification are best kept for the areas where a wrong rule is expensive.

## In short

DDD is first of all a conversation. Event Storming starts it, with the business and the product owner in front of a wall of events. Event Modeling sharpens it, screen by screen, down to scenarios you can slice and test. Context mapping says who talks to whom, and in which language. The code comes after, and it reads like what was said: commands in the imperative, events in the past tense, aggregates that guard their rules and tests that tell the business's story.

## Sources

- Alchemy, [What is Domain-Driven Design?](https://alchemy.run/domain/what-is-ddd), then the manual: [Domain Model](https://alchemy.run/domain/model), [Command](https://alchemy.run/domain/command), [Event](https://alchemy.run/domain/event), [Aggregate](https://alchemy.run/domain/aggregate), [Policy](https://alchemy.run/domain/policy), [External System](https://alchemy.run/domain/external-system), [Story](https://alchemy.run/domain/story) and [Verifying a model](https://alchemy.run/domain/verifying-models).
- Alberto Brandolini, [Introducing Event Storming](https://ziobrando.blogspot.com/2013/11/introducing-event-storming.html) (2013) and [eventstorming.com](https://www.eventstorming.com/).
- DDD Crew, [EventStorming Glossary & Cheat sheet](https://github.com/ddd-crew/eventstorming-glossary-cheat-sheet) and [Context Mapping](https://github.com/ddd-crew/context-mapping).
- Adam Dymitruk, [Event Modeling: What is it?](https://eventmodeling.org/posts/what-is-event-modeling/) (2019).
- Eric Evans, *Domain-Driven Design: Tackling Complexity in the Heart of Software* (Addison-Wesley) and the [DDD Reference](https://www.domainlanguage.com/ddd/reference/).
- Martin Fowler, [Event Sourcing](https://martinfowler.com/eaaDev/EventSourcing.html) (2005), [CQRS](https://martinfowler.com/bliki/CQRS.html) (2011) and [Bounded Context](https://martinfowler.com/bliki/BoundedContext.html) (2014).
