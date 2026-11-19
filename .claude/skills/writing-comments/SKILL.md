---
name: writing-comments
description: >-
  How to write, keep or delete a code comment or doc comment in jlmr. Use
  before adding or editing any comment, `/** */` doc comment, `@example` or SQL
  `--` comment, and when reviewing a diff that adds one.
---

# Writing comments

**The default is delete.** Write the code, then delete the comment you wrote alongside it, and keep the comment only if it is obviously necessary once it is gone. Most are not. The reader parses prose before reaching the code, so a comment that is not pulling weight makes the file harder to scan.

Before keeping a comment, ask three questions. Any "no" and the comment goes:

1. Is what the comment describes in this file? A comment about another module, handler, or query gets deleted, because that code moves and the comment does not follow it.
2. Does the comment say something the code cannot? Something the code says too quietly does not count. How long the fact took you to work out is no evidence that it needs a comment.
3. Is the comment explaining why something awkward has to stay awkward? Then fix the awkward thing. The comment is a symptom.

A surviving comment is casual, the way you would say it at someone's desk, and it may be approximate. The comment sits on the line it is about, inside the construct. Never hoist it into a `/** */` block above the whole thing, which leaves the reader mapping paragraph four back onto branch four.

Comments are written in sentence case.

## Brevity pressure stops at the comment

A rule pushing for the shortest possible output governs chat prose and never reaches a comment. "If the explanation is longer than the code, delete the explanation" is ruled out here. A comment that survives the three questions is written in full, with the connecting words that ease a reader in.

## Write plainly and give a long comment shape

Comment prose follows plain language (ISO 24495-1). Lead with the fact the reader needs most, use everyday words before notation, and say anything the reader must do as an instruction ("Only compare locations from the same book").

Four sentence rules apply on top:

1. The first sentence says what the code in front of the reader is for. Background comes after.
2. Every sentence stands on its own. No pronoun, and no "that value" or "the above", may refer to a noun from an earlier sentence. Repeat the noun. A reader enters a comment from whichever line they landed on.
3. One fact per sentence. A sentence reaching for a semicolon or a trailing participial clause is two sentences.
4. Mechanism first, consequence second. State the rule before what the rule forbids.

```typescript
// Bad: opens on Reanimated, and compresses every clause into shorthand.
// withTiming reads the clock at .set(); separate timings drift, so one driver.

// Good: opens on the job, then explains why the job takes code.
// One 0 to 1 value drives zoom and both offsets during the glide. Each withTiming reads the
// clock when it is set, so three separate timings would start a frame apart and the page
// would bob while it settles.
```

The register stays casual. The four rules govern sentence construction, not tone.

Most comments are one or two sentences. A comment of about four lines or more gets shape: one fact per sentence, sentences grouped by topic with a blank comment line between the groups, and an enumerable scale collapsed into one scannable line.

```typescript
// Where the screen top sits on the page, from 0 to 1.
// 0 = page top. 0.5 = halfway down. 1 = bottom of the row, gap included.
//
// The value is relative to the page, so a location saved on the tablet restores to the
// same spot on a phone.
pageY: number;
```

This shape is for comments that survive the questions. The shape is no licence to write long ones.

## Comment values, not declarations

A function, a component, or a type has a name and a body, so it already describes itself. If it looks like it needs explaining, the name is wrong or it does two things. Fix that instead of annotating it.

A bare value has nothing but the value. A column, a magic number, a regex, or a lone boolean has nowhere else for a fact to live, so a comment belongs there:

```typescript
// 48 dp is Android's minimum touch target.
MIN_TOUCH_DP: 48,
```

## Cut on sight

1. Callers and consumers: "used by the library screen". The comment names code that will move.
2. Contrast with code the reader cannot see: "rather than", "unlike", "deliberately not", "the same X as above". Say what the code does.
3. History: "used to", "no longer", "now", "changed to". The reader cannot see what was there.
4. Restating a name, type, or signature in prose.
5. A concern the code does not handle.
6. What would go wrong without the code. One clause of effect is fine. A threat model is not.
7. A block that introduces several things below it. Put the words on the one thing they are about, or drop them.

A short `@example` showing a non-trivial call and its result earns its keep. A usage example says more than prose describing the usage.

## The doc comment, when it earns one

A function whose contract is not obvious from its signature earns a fuller doc comment. Examples are a hook that wires two things together, or a parameter whose purpose the type does not convey. Write the comment the way you would explain it to a teammate:

1. **Plain words.** Say what the function does and why. Avoid "reconcile", "bridge", "glue", "orchestrate", "normalize". Say the concrete thing.
2. **Explain the non-obvious parameter and whose job the leftover is.** Where a parameter exists because the function cannot know something, say what the caller must do.
3. **Lead with the one-liner**, then the why, then an `@example` of the real call.

## Workflow description

A long function, such as a handler or a service, can carry very short comments that name each block. The comments help the eye skip to the block it wants. Use them sparingly.

```typescript
// Load the book's saved location
const location = await loadLocation(bookId);

// Clamp to the pages this copy of the book has
const page = Math.min(location.page, pageCount - 1);
```
