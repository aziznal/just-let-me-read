---
name: commit
description: >-
  Write a commit message in the jlmr format for the current changes. Use
  whenever the owner asks for a commit message. The owner runs the commit;
  this skill never runs `git commit` unless the owner asks for that too.
---

# Commit message

The owner writes the commits. Being asked for a commit message authorizes reading the tree and writing a message. A message request is no permission to stage, commit, push, rebase, or stash.

## 1. Read the tree

```bash
git status --short
git diff --cached --stat
```

If anything is staged, the staged set is the owner's choice of what goes in the commit. Write the message for exactly that set. When nothing is staged, write the message for the whole working tree. Where the changes fall into clearly separate commits, propose the split as a numbered list of file groups, each with its own message.

## 2. Message format

The format is `<scope>: <message>`. The scope is one of:

1. `feat`
2. `refactor`
3. `fix`
4. `test`
5. `docs`
6. `chore`
7. `perf`

The message reads as a command completing "this commit will …". Use the present tense, no capital letter, and no trailing period.

Add a body only when the why is not obvious from the diff. Write the body as prose, wrapped, with no bullet list of files.

```text
feat: save the reading location per book
```

## 3. Migrations are their own commit

A migration folder never rides along with code. A migration goes into its own `chore: add migrations` commit, after the code commits. Propose that split whenever the tree holds a migration.

## 4. When the owner also asks you to commit

Only then run `git commit`. Commit exactly the staged set, or the groups the owner approved. End the message with the attribution trailer from the session instructions. Report one line per commit, plus anything deliberately left uncommitted.
