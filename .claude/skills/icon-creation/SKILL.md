---
name: icon-creation
description: >-
  Add an icon to the jlmr icon set: one file per icon in
  lib/design-tokens/icons/, named by shape or by meaning, wrapping one glyph
  from the icon library. Use whenever a component needs an icon the set does
  not have yet, and before reaching for a raw icon library import.
---

# Icon creation

Every icon the app draws is a `JlmrIcon*` component in `lib/design-tokens/icons/`, one file per icon (CONVENTIONS.md T3). A raw import from the icon library outside that folder is an error.

The set exists for two reasons:

1. A glyph choice is made once and reused.
2. No call site can pass a free pixel size. Icon sizes come from the named icon size scale, which follows the text scale (T2), so an icon matches the text beside it.

The icon library is not chosen yet. The choice is a dependency decision for the toolbar card (`plans/todo/07-reader-toolbar.md`). Fill in the glyph import below once the library is picked.

## Before adding one: look

A name you would not have guessed is the usual reason someone reaches for the raw library. Search the set first:

```bash
ls src/lib/design-tokens/icons/JlmrIcon*.tsx
grep -rn "<GlyphName>" src/lib/design-tokens/icons/
```

An icon that already wraps the glyph you want is the icon you want, even when its name says a different domain.

## Naming

Two kinds of name. The icon decides which kind, not the caller.

1. **Shape names** for UI primitives, whose job is the shape itself: `JlmrIconChevronDown`, `JlmrIconPlus`, `JlmrIconClose`.
2. **Meaning names** for domain things, the icon that stands for a concept the app has: `JlmrIconFitMargins`, `JlmrIconDarkMode`, `JlmrIconLibrary`. The glyph behind a meaning name can change without touching any call site.

Three rules on top:

1. **A shape name describes the shape actually drawn.** `JlmrIconArrowDown` wrapping a chevron sends the next person to the library for the arrow they wanted.
2. **The filename equals the export.** `JlmrIconLibrary.tsx` exports `JlmrIconLibrary` and nothing else.
3. **The same glyph twice is fine when the meanings differ.** Collapsing two meanings onto one icon freezes both glyphs together.

When the choice between a shape name and a meaning name is unclear, ask the owner with both candidates.

## The file

The file wraps one glyph and maps the size step to a pixel size from the icon size tokens. The shape below is the target. Adjust the import once the library is chosen.

```tsx
// src/lib/design-tokens/icons/JlmrIconLibrary.tsx
import { GlyphBooks } from '<icon library>';
import { type JlmrIcon, iconSizePx } from './type';

export const JlmrIconLibrary: JlmrIcon = ({ size = 'text', color }) => {
  return <GlyphBooks size={iconSizePx[size]} color={color} />;
};
```

The `JlmrIcon` type allows a size step and a color token, and nothing else. No free pixel size and no style prop.

## Using it

Import the icon directly. There is no barrel export.

```tsx
import { JlmrIconLibrary } from '@/lib/design-tokens/icons/JlmrIconLibrary';
```

An icon that handles a press sits inside the `Pressable` or button that owns the action. That control carries an `accessibilityLabel`, because a screen reader cannot name a bare glyph. A control smaller than 48 dp reaches 48 dp with `hitSlop` from `constants_hitArea` (T5).

## Checklist

- [ ] Searched the set first, and no existing icon wraps this glyph
- [ ] Shape name for a UI primitive, meaning name for a domain concept
- [ ] A shape name describes the glyph actually drawn
- [ ] Filename equals the export, `JlmrIcon<Name>.tsx`
- [ ] The file follows the pattern above: `JlmrIcon` type, a size step, no free pixel size
- [ ] A pressable icon sits inside a control with an `accessibilityLabel`
- [ ] `pnpm typecheck` and `pnpm lint` pass
