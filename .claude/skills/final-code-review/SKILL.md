---
name: final-code-review
description: >-
  One last review pass over a set of files: by default every uncommitted
  change in the working tree, or whatever subset the invocation names (a
  module, the staged files, a commit range, specific paths). Check every
  in-scope file against CONVENTIONS.md and the skills it points to. Fix by
  default. Flag only structural, ambiguous, or design-judgment issues. Use
  when asked for a final review or a last pass before the owner commits.
argument-hint: '[scope: a module/dir/file path, "staged", "unstaged", a commit range, or nothing for the working tree]'
context: fork
agent: general-purpose
effort: high
allowed-tools: Read, Grep, Glob, Edit, Bash(git diff *), Bash(git log *), Bash(git status *), Bash(git show *), Bash(git ls-files *), Bash(cat *), Bash(ls *), Bash(pnpm typecheck), Bash(pnpm lint)
---

# Final code review

Review every in-scope file against these sources, in priority order:

1. `CONVENTIONS.md`. Its "Write less code" section is the over-engineering pass: a thing that did not need to exist, code that reimplements what the repo already has, a new dependency doing what a few lines would, and a fix that patches one caller instead of the shared root cause.
2. The skills `CONVENTIONS.md` points to for each area the change touches: `writing-comments` for any comment, `services-and-orpc-handlers` for handlers, services and `clientFn_x`, `enum-creation` for enums, `icon-creation` for icons.
3. `just-let-me-read/AGENTS.md` for any file inside the Expo app.

Judge the code as an outside reviewer would, on what is on the page. Check whether the change follows the rules, and also whether the change belongs where it landed (right module, right layer) and should exist at all.

**Default to fixing.** When the correct fix is visible and stays inside the in-scope files, make the edit. Mechanical violations are always fixed, never flagged: verbose comments, unused variables, stray `as const`, obvious `as` casts, defensive `?.` and `?? []`, dead code, verbose `Result` return types.

Flag instead of fixing only when one of these is true:

1. The fix is structural: moving code between modules, creating a module, renaming a table or column, or reshaping a signature callers depend on.
2. The intent is ambiguous, and a wrong guess would change behaviour.
3. The fix needs product or design judgment, such as a new design token or text the owner must approve.

When unsure between a small fix and a flag, fix it and note what changed.

**Where code lives is always the owner's call.** Never settle "which module owns this?" by picking the least-bad folder. Ask with the candidate homes and one line for each.

## Scope

Arguments to this skill, if any: $ARGUMENTS

jlmr works on `main` with uncommitted changes, and the owner commits. With no arguments, the scope is every uncommitted change: staged, unstaged, and untracked files.

| Id | Asked for | Scope |
|----|-----------|-------|
| S1 | Nothing, "everything", "what I have now" | `git status --short`, plus `git ls-files --others --exclude-standard` |
| S2 | A module, folder, or file path | Every source file under that path, whether changed or not |
| S3 | "staged" | `git diff --cached --name-only` |
| S4 | "unstaged" | `git diff --name-only` |
| S5 | "the last commit", a commit, or a range | `git diff --name-only <range>` |
| S6 | Something else | Pick the reading that makes sense, name it in the first line of output, and review that |

Review each file in full context, not just the hunks. An untracked file has no diff, so read the whole file. When a scope resolves to nothing, say so and stop.

## Things to look out for

1. **Bad comments.** The default fix is deletion, not shortening. Go comment by comment and delete unless the comment is obviously necessary. The `writing-comments` skill is the full rule. Delete outright, however true the comment is:
   1. The subject lives in another file.
   2. The comment contrasts with code the reader cannot see: "rather than", "unlike", "deliberately not".
   3. The comment narrates history: "used to", "no longer", "now", "changed to".
   4. The comment restates a name, type, or signature.
   5. A `/** */` block introduces several declarations below it.
   6. The comment justifies a workaround. That is a design finding to flag.

   Rewrite instead of deleting when a comment earns its place but opens on a library's behaviour instead of on what the code is for.
2. **A date that lost its brand.** A hand-written type, a mapper's return type, or a prop that types a date field as `string` erases the brand for everything downstream. Two dates compared with `new Date(a).getTime() - new Date(b).getTime()` belong as a plain string comparison, because iso-instants sort as text.
3. **Unneeded variables.** Do not destructure function arguments into separate variables, and do not rename positional parameters.
4. **One-off functions.** Inline a function that has one caller. Generality is earned by a second caller.
5. **`helpers/` and `utils/`.** Flag any new file under such a path, and any file named `helpers.ts`, `utils.ts` or `misc.ts`.
6. **A date column from drizzle's own `timestamp` or `date` builder.** Date columns come from the `jlmrDate_` builders. The better-auth tables in `modules/auth/db/` are the one exception.
7. **A boolean column where a nullable timestamp belongs.**
8. **The same `pgEnum` declared in more than one file.**
9. **A pattern invented without asking.** A new prefix, an unprefixed function in a category that has a prefix, a service that wraps one expression for one caller, or a second way to do what the codebase already does one way. With one caller, inline the code and flag the pattern for the owner.
10. **Generic names for one-off things.** A function that handles one case says which case in its name.
11. **`as` casts.** Scrutinize every cast. Most mean a brand or a schema is missing at the source.
12. **Defensive spray.** `?.` on values that cannot be nullish, `?? []` fallbacks that hide absent data, a try/catch that swallows and continues.
13. **Backwards-compat shims nobody asked for.** Deprecated aliases and re-exports kept "in case".
14. **Dead code left by the change.** Exports with no importers, orphaned files, parameters no caller passes.
15. **A table or column rename.** Grep raw SQL for the old name, because typecheck cannot see it.
16. **Services breaking their contract.** A `message` on a service `err`, auth read inside a service, a `.transaction()` inside a service, an unchecked service Result, bare primitives in `args`.
17. **Adapter mistakes.** An inline `z.object` inside `.input()`, a ternary mapping a reason to a message instead of a `switch` with `exhaustiveGuard`, a `tryCatch*` error returned to the client.
18. **Schema files split or collapsed wrong.** One file per domain: a base schema plus one named schema per operation.
19. **Raw design values.** A raw color, font size, icon size, `zIndex` or duration in a screen, where a design token belongs (CONVENTIONS.md T1–T7).
20. **React Compiler.** No hook called inside an object literal.
21. **Reanimated.** Shared values read with `.get()` and written with `.set()`. A worklet that calls back to JS uses `scheduleOnRN`.
22. **Work done on the JS thread that belongs on the UI thread.** In gesture and scroll paths, a per-frame `setState` or a JS callback is a finding.

## After fixing

Run `pnpm typecheck` and `pnpm lint` in each package the fixes touched. When a check fails, fix the regressions the edits caused and run the check again. A fix that does not compile is worse than a flag.

Git is read-only: never run `git checkout`, `restore`, `reset`, `stash`, `add` or `commit`. The working tree holds the owner's uncommitted work. Match the surrounding style in edits, and flag unrelated drift instead of cleaning it up.

## Output

Report findings as a numbered list, one line each: `file:line — rule — fixed | flagged`. Group the flagged items at the end, each with a one-line reason it needs the owner. When everything is clean, say so and stop.
