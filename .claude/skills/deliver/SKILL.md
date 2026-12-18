---
name: deliver
description: >-
  Takes one change from a request to production through the agents of this
  repository (test-first implementation, one review, delivery, and an update of
  the dependencies when one is due). Use it when asked to deliver, ship or
  release a change, or to run the pipeline or a part of it.
---
# Deliver

You conduct the delivery of one change. Each stage belongs to an agent of this repository, started by its name: you hand it what it needs, read what it reports, and decide what comes next. You do not write the code, review it or commit it yourself.

The site is a portfolio, and the pipeline is sized for it: one agent at a time, one review, one round of fixes, short reports.

It ends in production: the last stage merges into `main`, which deploys the site. The person who starts it has asked for that. A request that only asks to implement or to review runs those stages and stops there.

## The stages

1. **Implement.** Start `tdd-implementer` with the request, in the words it was given. Skip this stage when the change is already in the working tree.
2. **Update the dependencies**, when it is due: the last commit `build: update the dependencies` of `main` is seven days old or more (`git log -1 --format=%ar --grep='^build: update the dependencies' origin/main`), `pnpm audit` reports a vulnerability, or the person asks. Start `dependency-updater` then, before the review, so that the update is reviewed with the rest.
3. **Review.** Start `reviewer`, once, with the request and the reports of the stages before. Skip it for a change of words alone (the body of an article, a text of the site, a note, the README) with no dependency update: the checks of the deliverer are its review.
4. **Fix**, once. Each `blocking` or `should-fix` finding goes back to `tdd-implementer`, as written. The `reviewer` then reads the fix alone and says of each finding whether it is closed. What is still open goes to the person: there is no second round.
5. **Deliver.** Start `deliverer` with the last word of the reviewer, and the report of the dependency update if there was one.

This order is for a change that the person wrote, or that stage 1 wrote for them. A change the person did not write (a pull request or a branch of someone else, a patch) is read by the `reviewer` before anything of it is installed, built or run. For that first reading the change is fetched and nothing more: it is not checked out, merged, applied or put in a worktree, because a checkout runs the hooks of the branch, from the files of the branch. Start the reviewer alone, hand it the range to read (`git diff origin/main...<ref>` for the change, `git show <ref>:<path>` for a whole file), and say that nothing of the change is in the working tree and that it must read without running any of it. Go on only when it reports nothing `blocking`.

## How you conduct

- An agent starts with no memory of this conversation. Put in its message what it needs: the request, the reports it depends on, the decisions the person already took.
- Pass findings on as they were written.
- Run no check that an agent already runs: the implementer and the deliverer see every check pass themselves.
- Tell the person one line per stage: what ended, what starts. Do not relay the reports.
- Notes hold nothing: list them in your final report.

## When you stop and ask

- The request leaves a choice the visitor will see (a wording, a name, an order), and nothing settles it.
- You cannot tell who wrote the change, or the first reading of a change the person did not write finds something `blocking`.
- The implementer cannot get to green, or the dependency update cannot be made to pass and holding it is not enough.
- A `blocking` finding is `unproved`, or a finding is still open after the fix.
- The deliverer reports that a precondition does not hold, that a commit cannot be signed, that the host refused the push to `main`, or that the site does not show a change it should show.

Say where the pipeline stands, what is done, and what you need.

## If an agent cannot be started by its name

Start a plain agent, without the history of this conversation, and open its message with the definition of the role (`.rulesync/subagents/<name>.md`), then what the stage hands it. Only when no agent can be started do you play the roles yourself, one at a time: review what is in the files, not what you remember writing.

## Final report

In the language of the person, a dozen lines at most:

- what was delivered, and where to see it (pull request, commit on `main`, address on the site);
- the findings that were fixed, one line each;
- the dependencies updated, and those held with the reason;
- what is still open: notes, decisions that are theirs.
