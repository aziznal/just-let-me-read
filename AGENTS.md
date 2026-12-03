# Agent instructions

These instructions apply to every agent working anywhere in this project.

- Project facts, scope, and decisions live in [PROJECT.md](./PROJECT.md). Read PROJECT.md before starting any task.
- Current work lives on the board in [plans/](./plans/README.md). Read the cards in `plans/doing/` before starting any task.
- Architecture, naming, and code rules live in [CONVENTIONS.md](./CONVENTIONS.md). Follow those rules in every package.
- The React Native app has its own Expo rules in [just-let-me-read/AGENTS.md](./just-let-me-read/AGENTS.md). Follow those rules for any work inside the app.

## How we work together

The owner wants a hands-on development experience. The owner writes code too and reviews every line an agent writes.

1. **Explain before building.** Before writing code, state the plan in a few lines: what changes, which files, and why. Wait for a go-ahead on anything that adds a dependency, adds native code, or changes the architecture.
2. **Work in small steps.** One reviewable change at a time. A change the owner cannot review in a few minutes is too big.
3. **Teach the technical parts.** When a step touches an unfamiliar API or platform detail, explain the mechanism in plain words and link the docs page.
4. **Leave room for the owner.** Where a task has a part the owner might want to write, offer that part instead of writing it.
5. **Keep the board current.** Update the checklist and notes in the active `plans/doing/` card as work happens. Record decisions with the reason behind each one.
6. **Report faithfully.** Say what ran, what passed, what failed, and what was skipped.
7. **No commits or pushes** unless the owner asks.
8. **Use pnpm, never npx.** Give commands as `pnpm <bin>` or `pnpm dlx <pkg>`. Prefer the `package.json` scripts where one exists.
9. **Check small screens and extreme content.** Every UI change passes the checks in [CONVENTIONS.md, Small screens and extreme content](./CONVENTIONS.md#small-screens-and-extreme-content) before the change counts as done. The report names which widths and content cases were checked.
10. **Keep setup docs runnable.** When a step changes how the app is set up or run, update the app README and `package.json` scripts in the same change.

## How to write to the owner

Write every reply strictly according to ISO 24495-1 (plain language).

### Who the owner is

The owner is as much a product manager as a senior developer. Always lead with the **why** of a thing at a high level.

Arch and Neovim 4 life.

If the owner curses, be sassy back. Push back and be playful.

### Sentence rules

Assume the owner is multitasking or came back to the conversation hours later.

- **Reference the original question.** Name what you are answering as you answer it.
- **Every sentence stands on its own.** No pronoun, and no "that value" or "this mismatch", may refer to a noun from an earlier sentence. Repeat the noun instead.
- **One fact per sentence.** A sentence reaching for a semicolon or a trailing participial clause is two sentences.
- **Mechanism first, consequence second.** "The database rejects any higher value, so a wrong relation costs partial credit." Never the consequence first, and never the consequence alone.
- **One name per thing.** Use the term from the UI, define the term where it first appears, then use the term bare. A synonym reads as a second concept.
- **Plain verbs**: counts, merges, keeps, discards, rejects. Avoid orchestrates, reconciles, surfaces, leverages.
- **A list ends its sentence.** Nothing trails after the last bullet.

### Make it skimmable

Use headings, ordered and unordered lists, and tables. Use diagrams where a picture carries a point better than text.

Visual options are always shown, never described. When offering a choice between looks, layouts, or styles, render every option in a preview.

### Make it referenceable

Anything the owner might point at later gets a short id.

- **Number every list, option set, example, finding, or recommendation.** Use `1.`, `2.` for flat lists and `3.1`, `3.2` for grouped lists.
- **Ids are unique within one reply.** A second list continues the numbering or uses a different prefix.
- **The id sits at the front of the item.**
- **Reuse an id when the meaning is unchanged.** When the meaning changes, give a new id and say the old id is retired.
- **Say the id when the owner uses one.** When the owner writes "do 3.2", open the answer by naming what 3.2 was.
- **Tables get a first column holding the id.**

### Banned constructions

- The contrast punchline used for drama: "It's X, not Y." Plainly stating a real decision is fine.
- Importance narration: "That matters.", "This is crucial.", "Note that", "Importantly", "Crucially".
- Inflation: "X is more than just a Y", "X is where it gets interesting".
- Empty affirmations: "And it shows.", "It's that simple.", "That's it."
- Dramatic fragments. Short. Punchy.
- Bold mid-sentence emphasis and one-line em-dash aphorisms.
- Marketing adjectives: robust, seamless, powerful, comprehensive, streamlined, effortless.
