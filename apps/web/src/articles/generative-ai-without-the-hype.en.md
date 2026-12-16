Generative AI is everywhere: in vendor announcements, in board meetings, in everyday tools. Between enthusiasm and scepticism, it is hard to know what it can really bring to a business. Here is a pragmatic take: what these models do well, what they do badly, what they cost, and an approach to move forward without betting blindly.

## What the models do well

Large language models excel at tasks that involve **understanding and producing text**:

- summarising, rephrasing, translating;
- extracting structured information from a document (an amount, a date, a clause);
- classifying requests, emails or tickets;
- answering questions from a given set of documents;
- drafting a first version for a human to review.

Their strength: they handle varied, poorly structured content, where traditional software needs precise rules.

## What they do badly

You need to know their weaknesses to use them in the right place:

- **They can be confidently wrong.** A model produces a plausible answer, not a verified one. This is what is called a hallucination.
- **They don't know your company.** Without access to your documents, they answer from general, sometimes outdated, knowledge.
- **They are unreliable at exact calculation** and long chains of reasoning without checks.
- **Their answers vary.** The same question can produce two different wordings, which complicates some processes.

None of these limits is a deal-breaker. They simply require **designing the system around the model**, not just querying it.

## Use cases that work

Successful projects share a clear scope and a human in the loop when the stakes are high.

### An assistant on your own documents

Internal procedures, product documentation, standard contracts: the assistant finds the relevant passages and answers while citing its sources. Citations let anyone check the answer in one click, which greatly reduces the risk of undetected errors.

### Information extraction

Invoices, purchase orders, forms, meeting notes: the model extracts the useful fields, an automatic check verifies consistency, and doubtful cases go to human review.

### Assisted writing

Customer replies, product descriptions, meeting summaries: the model suggests, a colleague approves. The time saved is real, and responsibility stays human.

### Triage and routing

Classifying incoming requests and sending them to the right team, with a priority indication.

## What it really costs

The cost of a generative AI project is not just the model subscription or usage. The main items are:

- **model usage**, billed by the volume of text processed, which can vary widely depending on the model chosen;
- **data preparation**: gathering, cleaning and keeping up to date the documents the assistant relies on;
- **integration** into your existing tools, often the largest part of the work;
- **evaluation and monitoring**: measuring answer quality over time, and reacting when it degrades.

Good scoping estimates these items before development starts.

## The risks to manage

- **Confidentiality**: knowing where the data sent to the model goes, whether it is retained, and choosing the offer or hosting accordingly.
- **Compliance**: GDPR applies to the personal data processed, and the EU AI Act regulates certain uses.
- **Vendor lock-in**: designing the system so you can switch models without rebuilding everything.
- **Quality over time**: a provider can change its model; without regular tests, a drop in quality goes unnoticed.

## A four-step approach

1. **Pick a use case** that is specific, frequent and measurable, where an error is detectable and cheap.
2. **Build a measured prototype** on real data, with a set of questions and expected answers.
3. **Evaluate honestly**: share of correct answers, time saved, user feedback. Then decide to go further, adjust or stop.
4. **Industrialise** what works: security, quality monitoring, integration with your tools, team training.

This approach turns a vague question ("what can AI do for us?") into a series of concrete decisions, each based on observed results.

## In short

Generative AI is useful for understanding and producing text: assistants on internal documents, information extraction, assisted writing, request triage. It is sometimes confidently wrong, doesn't know your company and needs to be integrated, evaluated and monitored. Starting from a specific use case, measuring, then industrialising what works remains the safest way to get value from it.
