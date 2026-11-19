---
name: enum-creation
description: >-
  Create enums the jlmr way: a const object with a derived union type, a
  getter and a type guard, extending into zod validation and Postgres enums
  when needed. Use whenever adding a fixed set of string values: a status,
  type, category, role, kind, mode, or any closed option list.
---

# Enum creation

jlmr does not use TypeScript `enum`. An enum is a `const` object of string values plus a union type derived from it. Depending on how the value is used, the enum extends into two more layers: zod validation and a Postgres enum.

Build only the layers you need, always in this order. Each layer builds on the one before it.

## Layer 1: the base enum (always)

The base enum lives in `modules/<feature>/types/<name>.ts`. This layer is the whole pattern for a value that is never validated at a boundary or stored as a database enum.

```typescript
export const AxisModes = {
  Free: 'free',
  Auto: 'auto',
  Horizontal: 'horizontal',
  Vertical: 'vertical',
} as const;

export type AxisMode = (typeof AxisModes)[keyof typeof AxisModes];

export function getAxisModes(): readonly [AxisMode] {
  return Object.values(AxisModes) as [AxisMode];
}

export function isAxisMode(value: string): value is AxisMode {
  return getAxisModes().includes(value as AxisMode);
}
```

Naming, given a concept `Foo`:

1. `Foos` is the `const` object, plural, `as const`.
2. `Foo` is the union type, singular, derived by indexed access. Never write the union by hand.
3. `getFoos()` returns `Object.values(Foos)` typed as a readonly tuple. The zod and Postgres layers read this getter.
4. `isFoo(value: string): value is Foo` is the type guard.

A label for the UI, when one is needed, is a `switch` over the value that ends in `default: return exhaustiveGuard(value)`. The exhaustive default turns a new member into a compile error until every `switch` handles the new member.

The object keys are PascalCase. The values are the wire and database strings, in lowercase kebab-case. Keys and values are independent: `FitWidth: 'fit-width'`.

## Layer 2: zod validation (when the value crosses a boundary)

Add this layer when the enum appears in an oRPC input, a form schema, or any parsed payload. The factory goes in the same file, below the base enum:

```typescript
import { z } from 'zod';

export const zodAxisMode = (error?: z.core.$ZodErrorMap) => z.enum(getAxisModes(), { error });
```

`zodFoo` is a factory, so a caller can pass a validation message. A factory is a function rather than a schema variable, so the `schema_` prefix rule does not apply. Do not rename the factory.

## Layer 3: Postgres enum (when stored as an enum column)

Add this layer only when the column is a real Postgres enum. Define the enum in the same `db/` file as the column, built from the getter, so the database and TypeScript cannot drift:

```typescript
import { pgEnum, pgTable } from 'drizzle-orm/pg-core';
import { getAxisModes } from '@/modules/reader/types/axis-mode';

const pgEnum_axisMode = pgEnum('axis_mode', getAxisModes());

export const table_readerSettings = pgTable('reader_settings', {
  axisMode: pgEnum_axisMode('axis_mode').notNull(),
});
```

The binding uses the `pgEnum_` prefix. The SQL enum name is `snake_case`.

Changing enum members is a schema change, so it needs a migration. Load the `migrations` skill.

## Checklist

- [ ] `const Foos = { … } as const` and `type Foo = (typeof Foos)[keyof typeof Foos]`
- [ ] `getFoos()` and `isFoo()`
- [ ] A label `switch` with an `exhaustiveGuard` default, only if a screen shows a label
- [ ] A zod factory `zodFoo(error?)`, only if the value is validated at a boundary
- [ ] `pgEnum_foo` in the module's `db/` file, only if the value is stored as a Postgres enum column
