# Board

The board tracks the work on jlmr. Each card is one Markdown file. A card moves between three columns, and each column is a folder:

| Id | Column | Meaning |
|----|--------|---------|
| C1 | `todo/` | Planned work, roughly in priority order by the number prefix. |
| C2 | `doing/` | Work in progress. Keep this column to one or two cards. |
| C3 | `done/` | Finished work. Cards keep their notes as a record. |

Ideas that are not planned yet live in [ideas.md](./ideas.md), the idea bin.

## Card rules

1. Name card files `NN-short-name.md`. The number sets the priority order within a column.
2. Move a card with `git mv` or `mv` between folders. Do not copy.
3. Every card in `doing/` keeps a **Checklist**, a **Notes** log, and a **Decisions** table. The agent updates all three as work happens.
