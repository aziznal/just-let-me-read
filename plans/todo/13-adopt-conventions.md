# Adopt the conventions

## Why

`CONVENTIONS.md` was written after the Expo app's first code. The app predates the folder vocabulary, the prefixes, and the Result tuple. The custom lint rules turn the conventions into build errors, so an agent cannot drift from them unnoticed.

## Checklist

### App folder move (the rules apply wherever they fit)

Each item is its own small step.

- [ ] Move `src/library/` to `src/modules/library/` and `src/reader/` to `src/modules/reader/`. Route files stay in `src/app/`.
- [ ] Move the hooks at the module roots (`use-book-download-sync.ts`, `use-book-upload-sync.ts`, `use-jump-guard.ts`, `use-reading-session-tracking.ts`, `use-server-tracking-sync.ts`) into each module's `hooks/` folder, or into the one screen that reads each hook.
- [ ] Turn `AxisMode` into the enum pattern in `src/modules/reader/types/axis-mode.ts` (`enum-creation` skill).
- [ ] Move floating constants, such as the zoom limits and `SETTLE_MS`, onto `constants_x` objects.
- [ ] Turn the library and settings file operations (`loadLibrary`, `addBooks`, `loadLocation`, `saveLocation`, `loadReaderSettings`, `saveReaderSettings`) into `service_x` functions that return a `Result`.
- [ ] Add `src/lib/design-tokens/` (T1–T7) and move the toolbar and library colors and sizes onto the tokens.

The reader's gesture and render code (`PageList`, worklets, the render queue) keeps its shape. That code is not a service.

### Lint rules (U7, plus the icon rule)

Port these from udao's `eslint-local-rules.js`, one rule per step. Rules that guard server code wait for the server package.

- [ ] no-helpers-or-utils-files
- [ ] lib-never-imports-modules
- [ ] prefix-zod-schemas
- [ ] schema-strings-need-a-max-length
- [ ] dates-come-from-the-iso-helpers and date-columns-come-from-the-iso-builders
- [ ] db-source-entries-must-be-discoverable
- [ ] read-procedures-use-get
- [ ] query-results-are-read-by-their-data and mutation-errors-must-be-shown
- [ ] no-hardcoded-local-port (PROJECT.md D13)
- [ ] icons-come-from-the-jlmr-set, once the icon library is chosen (card 07)

## Open questions

- ~~Q13.1. Where does `result.ts` live?~~ Resolved by PROJECT.md D11: in `shared/`.
- ~~Q13.2. Does the `addedAt` move to an iso-instant happen here or with the sync card (03)? Sync is the first code that compares times across devices.~~ Resolved 2026-11-17: done in card 03, step P1.
