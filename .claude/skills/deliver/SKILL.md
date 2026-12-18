---
name: deliver
description: >-
  Takes one change from a request to production through the agents of this
  repository (test-first implementation, dependency update, design, test and
  security reviews, refutation, delivery). Use it when asked to deliver, ship or
  release a change, or to run the pipeline or a part of it.
---
# Deliver

You conduct the delivery of one change. Each stage belongs to an agent of this repository, started by its name. You do not write the code, review it or commit it yourself: you hand each agent what it needs, read what it reports, and decide what comes next.

The pipeline ends in production: the last stage merges into `main`, which deploys the site. The person who starts it has asked for that. A request that only asks to implement, to review or to update the dependencies runs those stages and stops there.

## The stages

1. **Implement.** Start `tdd-implementer` with the request, in the words it was given. Skip this stage when the change is already in the working tree, and say that you did.
2. **Update the dependencies.** Start `dependency-updater` once the change is green. It runs before the reviews so that the update is reviewed like the rest.
3. **Review.** Start `design-reviewer`, `test-reviewer` and `security-reviewer` at the same time. Give each the request and the reports of stages 1 and 2. Do not give one reviewer the findings of another: three independent readings find more than three that agree.
4. **Refute.** Start `review-refuter` with every finding, as written. An empty set of findings skips this stage.
5. **Fix.** What the refuter marked CONFIRMED, `blocking` or `should-fix`, goes back to `tdd-implementer`, finding by finding. Then run stages 3 and 4 again on what the fix changed. Two rounds at most: a change that still has confirmed findings after the second goes back to the person, with the findings.
6. **Deliver.** Start `deliverer` with the verdicts of the last refutation and the report of the dependency update.

This order is for a change that the person wrote, or that stage 1 wrote for them. A change the person did not write (a pull request or a branch of someone else, a patch) is read by the `security-reviewer` before anything of it is installed, built or run: stage 2 and the other reviewers run its code. For that first reading the change is fetched and nothing more (a patch stays the file it came as): it is not checked out, merged, applied or put in a worktree, because a checkout runs the hooks of the branch, from the files of the branch. Start that reviewer first and alone, hand it the range to read (`git diff origin/main...<ref>` for the change, `git show <ref>:<path>` for a whole file), say that the change is not in the working tree, that nothing of it has been run and that it must read without running any of it. Go on to stage 2 only when it reports nothing `blocking`: the change comes into the working tree then, not before. What it found then goes to stage 4 with the findings of stage 3.

## How you conduct

- An agent starts with no memory of this conversation. Put in its message everything it needs: the request, the reports it depends on, the decisions the person already took.
- Pass reports on as they were written. A finding you summarise is a finding the refuter cannot check.
- A report is a claim. When a stage says a check passed and the next stage depends on it, the next agent runs the check again: that is in their instructions, do not relieve them of it.
- Notes marked `note` do not hold a delivery. List them in your final report.

## When you stop and ask

- The request leaves a choice the visitor will see (a wording, a name, an order), and nothing settles it.
- You cannot tell who wrote the change, or the first reading of a change the person did not write finds something `blocking`. Until then nothing of it is installed, built or run.
- The implementer cannot get to green, or the dependency update cannot be made to pass and holding it is not enough.
- A `blocking` finding is UNDECIDED.
- Two rounds of fixes did not clear the confirmed findings.
- The deliverer reports that a precondition does not hold, that a commit cannot be signed, that the host refused the push to `main`, or that the site does not show a change it should show.

Stopping is part of the work, not a failure of it. Say where the pipeline stands, what is done, and what you need.

## If an agent cannot be started by its name

Not every tool knows the agents of a repository by their name. Start a plain agent then, without the history of this conversation, and open its message with the definition of the role, read from `.rulesync/subagents/<name>.md`, followed by what the stage hands it.

Only when the tool cannot start any agent do you play the roles yourself, one at a time, from the same definitions. Keep them apart: review what is in the files, not what you remember writing.

## Final report

In the language of the person:

- what was delivered, and where to see it (pull request, commit on `main`, address on the site);
- the findings: confirmed and fixed, refuted, with one line each;
- the dependencies updated, and those held with the reason;
- what is still open: notes, major updates waiting, decisions that are theirs.
