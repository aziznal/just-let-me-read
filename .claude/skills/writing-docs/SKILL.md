---
name: writing-docs
description: >-
  Write and maintain jlmr's project documents: PROJECT.md, CONVENTIONS.md,
  the board cards in plans/, and the READMEs. Use when creating, updating, or
  restructuring any of those files, or when a code change alters behaviour a
  document describes.
---

# Writing docs

jlmr keeps its knowledge in a few files, each with one job:

| Id | File | Job |
|----|------|-----|
| D1 | `PROJECT.md` | Why the app exists, scope, repository layout, key decisions, open questions. |
| D2 | `CONVENTIONS.md` | Architecture, naming, and code rules. |
| D3 | `plans/` cards | The work: checklist, notes log, decisions table. Rules in `plans/README.md`. |
| D4 | Package READMEs | How to set up and run the package. Every command in a README runs. |

jlmr has no `docs/` folder. When a domain grows behaviour that needs a story, such as how sync settles a conflict, ask the owner whether the story goes in `PROJECT.md` or in a new `docs/` file.

The reader is the owner, or an agent, coming back after hours or weeks. The reader can read code, so a document says what the code cannot: the intent, the decisions, and the reasons.

## Voice

Write prose in plain words (ISO 24495-1). The register is a reference document: neutral, direct and unhurried. No colloquialisms, no contractions, no asides addressed to the reader.

1. Open with one or two sentences that say what the thing is.
2. Follow the flow of use, not the layout of the data.
3. Use a bullet list only when the fact is a list. A bullet that grows past one sentence wanted to be a paragraph.
4. Use a table only when both the rows and the columns mean something.
5. Explain the why only where the behaviour would surprise someone.
6. Short is good when it comes from leaving noise out. Fragments and jargon make a doc shorter and worse.

## Sentences

1. Every sentence stands on its own. No pronoun, and no "that value" or "this mismatch", may refer to a noun from an earlier sentence. Repeat the noun.
2. One fact per sentence. A sentence reaching for a semicolon or a trailing participial clause is two sentences.
3. Mechanism first, consequence second.
4. One name per thing for the whole document. Use the term from the UI, define the term where it first appears, then use the term bare.
5. Name both sides of a comparison.
6. Plain verbs: counts, merges, keeps, discards, rejects. Avoid orchestrates, reconciles, surfaces, leverages.
7. A list ends its sentence. Nothing trails after the last bullet.

## Referenceable ids

Every list, table, decision, and open question gets a short id at the left edge, such as `D9`, `Q4` or `L3`. A later edit that keeps the meaning keeps the id. A changed meaning gets a new id, and the old id is marked as retired.

## Banned constructions

1. The contrast punchline used for drama: "It's X, not Y." Plainly stating a real decision is fine.
2. Importance narration: "That matters.", "Note that", "Importantly", "Crucially".
3. Inflation: "X is more than just a Y", "X is where it gets interesting".
4. Empty affirmations: "And it shows.", "It's that simple."
5. Dramatic fragments.
6. Rhetorical questions as transitions.
7. Bold mid-sentence emphasis and one-line em-dash aphorisms.
8. Marketing adjectives: robust, seamless, powerful, comprehensive, streamlined, effortless.

## Code references

The prefixes let anyone list a module's tables, handlers or services from the editor. A document that lists them duplicates autocomplete and goes stale.

1. Name the owning module once: "The code lives in `modules/locations`."
2. No table or column inventories, no handler lists, no component rosters.
3. A file path is fine where a decision points at the one file that holds it, as PROJECT.md D9 does.

## Mechanics

1. Update the document in the same change that alters the behaviour it describes.
2. A decision goes into the active card's decisions table with its reason. A decision that outlives the card also goes into `PROJECT.md`.
3. Links between documents are relative: `[Board](./plans/README.md)`.
