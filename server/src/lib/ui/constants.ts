// The app's style is Material 3 Expressive (card 07, T1): pill buttons, connected button groups, and
// large round corners on dialogs and menus.

/** Classes for every Base UI dialog and alert dialog. A dialog has 28 px corners, as in Material 3. */
export const constants_dialog = {
  // The scrim dims the page and blurs it a little, so the dialog stands out in both themes.
  BACKDROP:
    "fixed inset-0 z-note bg-scrim/45 backdrop-blur-[2px] transition-opacity duration-normal data-ending-style:opacity-0 data-starting-style:opacity-0 dark:bg-scrim/65",
  POPUP:
    "fixed top-1/2 left-1/2 z-note flex max-h-[calc(100dvh-2rem)] w-[min(28rem,calc(100vw-2rem))] -translate-1/2 flex-col gap-4 overflow-y-auto rounded-[28px] bg-raised p-6 text-foreground shadow-2xl transition-[opacity,scale] duration-normal data-ending-style:scale-95 data-ending-style:opacity-0 data-starting-style:scale-95 data-starting-style:opacity-0",
};

/**
 * Classes for every button outside the toolbar: a Material 3 pill whose corners square a little on a
 * press. Join `SHAPE`, one size and one variant. `JlmrButton` does the joining for a plain button. A
 * Base UI close button takes the classes directly.
 */
export const constants_button = {
  SHAPE:
    "inline-flex shrink-0 cursor-pointer items-center justify-center gap-2 rounded-full font-medium whitespace-nowrap transition-[border-radius,background-color,opacity] duration-200 active:rounded-[12px] disabled:cursor-default disabled:opacity-50",
  SM: "h-control-sm px-4 text-small",
  MD: "h-control-md px-5 text-body",
  LG: "h-control-lg px-6 text-body",
  /** The main action of a screen, in the ink color. */
  PRIMARY: "bg-primary text-primary-fg hover:opacity-90",
  /** The main action of a dialog or bar, in the accent color. */
  ACCENT: "bg-accent font-semibold text-accent-fg hover:opacity-90",
  /** An action that deletes something. */
  DANGER: "bg-danger text-danger-fg hover:opacity-90",
  /** A secondary action, drawn as a tonal pill. */
  TONAL: "bg-foreground/7 text-foreground hover:bg-foreground/12",
  /** A quiet action with no fill. */
  TEXT: "text-foreground hover:bg-foreground/8",
};

/** Classes for a plain text input outside `JlmrTextField`, such as a name field in a dialog. */
export const constants_field = {
  INPUT:
    "rounded-[12px] border border-border-strong bg-transparent px-3 text-foreground outline-none focus:border-accent focus:ring-1 focus:ring-accent",
};

/** Classes for every Base UI menu, context menu and select popup. A menu has 16 px corners and 12 px items. */
export const constants_popup = {
  POPUP:
    "min-w-44 origin-(--transform-origin) rounded-[16px] border border-border bg-raised p-1.5 text-foreground shadow-lg outline-none transition-[opacity,scale] duration-fast data-ending-style:scale-95 data-ending-style:opacity-0 data-starting-style:scale-95 data-starting-style:opacity-0",
  ITEM: "flex min-h-10 cursor-default items-center gap-2 rounded-[12px] px-3 py-2 text-small outline-none select-none data-disabled:opacity-50 data-highlighted:bg-foreground/8",
  LABEL: "px-3 pt-2 pb-1 text-small text-muted",
  SEPARATOR: "my-1 h-px bg-border",
};

// A 40 px button in a connected group, with 8 px inner corners. The row's ends are 20 px, half the
// height: a `full` radius is infinite, and CSS then shrinks every corner of the button to near 0. A
// round end leaves more space on the outer side, so the first and last button move their content 3 px
// inward. A button alone in its group has two round ends and stays centered. A press squares the
// corners a little.
const GROUP_BUTTON_SHAPE =
  "flex h-10 shrink-0 cursor-pointer items-center justify-center gap-2 rounded-md px-4 text-small font-medium whitespace-nowrap select-none outline-none transition-[border-radius,background-color] duration-200 first:rounded-l-[20px] last:rounded-r-[20px] first:not-last:pl-[19px] first:not-last:pr-[13px] last:not-first:pl-[13px] last:not-first:pr-[19px] active:rounded-sm focus-visible:ring-2 focus-visible:ring-accent disabled:cursor-default disabled:opacity-50";

/**
 * Classes for the toolbar style, V45 from the toolbar lab (card 07): Material 3 Expressive connected
 * button groups on an ink bar. A group is a row of buttons 2 px apart, with round ends.
 */
export const constants_toolbar = {
  // The ink bar inverts the app's colors, so the bar stands apart from the pages in light and in dark.
  BAR: "bg-foreground text-background",
  // The hover tint for plain controls on the bar, such as a back link.
  HOVER: "hover:bg-background/12",
  GROUP: "flex shrink-0 items-center gap-0.5",
  BUTTON: `${GROUP_BUTTON_SHAPE} bg-background/14 hover:bg-background/22`,
  // A chosen option, such as the library view, turns into a full pill in the accent color. Base UI
  // marks a pressed toggle with `data-pressed`.
  PRESSED: "data-pressed:rounded-full data-pressed:bg-accent data-pressed:text-accent-fg data-pressed:hover:bg-accent",
  FIELD: "rounded-full bg-background/14",
  // The main action on the bar, such as "Add books": a pill in the accent color.
  ACCENT: "flex h-10 shrink-0 cursor-pointer items-center gap-2 rounded-full bg-accent px-4 text-small font-semibold text-accent-fg hover:opacity-90 active:rounded-[12px] transition-[border-radius] duration-200",
};

/** The same connected button groups on the app's own background, such as in a dialog. */
export const constants_buttonGroup = {
  GROUP: "flex shrink-0 flex-wrap items-center gap-0.5",
  BUTTON: `${GROUP_BUTTON_SHAPE} bg-foreground/7 text-foreground hover:bg-foreground/12`,
  PRESSED: "data-pressed:rounded-full data-pressed:bg-accent data-pressed:text-accent-fg data-pressed:hover:bg-accent",
};
