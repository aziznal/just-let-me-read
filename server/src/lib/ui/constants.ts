/** Classes for every Base UI dialog and alert dialog. */
export const constants_dialog = {
  // The scrim dims the page and blurs it a little, so the dialog stands out in both themes.
  BACKDROP:
    "fixed inset-0 z-note bg-scrim/45 backdrop-blur-[2px] transition-opacity duration-normal data-ending-style:opacity-0 data-starting-style:opacity-0 dark:bg-scrim/65",
  POPUP:
    "fixed top-1/2 left-1/2 z-note flex max-h-[calc(100dvh-2rem)] w-[min(28rem,calc(100vw-2rem))] -translate-1/2 flex-col gap-4 overflow-y-auto rounded-md border border-border bg-raised p-6 text-foreground shadow-2xl transition-[opacity,scale] duration-normal data-ending-style:scale-95 data-ending-style:opacity-0 data-starting-style:scale-95 data-starting-style:opacity-0",
};

/** Classes for every Base UI menu, context menu and select popup. */
export const constants_popup = {
  POPUP:
    "min-w-44 origin-(--transform-origin) rounded-md border border-border bg-raised p-1 text-foreground shadow-lg outline-none transition-[opacity,scale] duration-fast data-ending-style:scale-95 data-ending-style:opacity-0 data-starting-style:scale-95 data-starting-style:opacity-0",
  ITEM: "flex cursor-default items-center gap-2 rounded-sm px-3 py-2 text-small outline-none select-none data-disabled:opacity-50 data-highlighted:bg-foreground/8",
  LABEL: "px-3 pt-2 pb-1 text-small text-muted",
  SEPARATOR: "my-1 h-px bg-border",
};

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
  // A 40 px button with 8 px inner corners. The row's ends are 20 px, half the height: a `full`
  // radius is infinite, and CSS then shrinks every corner of the button to near 0. A round end leaves
  // more space on the outer side, so the first and last button move their content 3 px inward. A
  // button alone in its group has two round ends and stays centered.
  BUTTON:
    "flex h-10 shrink-0 cursor-pointer items-center justify-center gap-2 rounded-md bg-background/14 px-4 text-small font-medium whitespace-nowrap select-none transition-[border-radius,background-color] duration-200 first:rounded-l-[20px] last:rounded-r-[20px] first:not-last:pl-[19px] first:not-last:pr-[13px] last:not-first:pl-[13px] last:not-first:pr-[19px] hover:bg-background/22 active:rounded-sm",
  // A button whose tool is on turns into a full pill in the accent color.
  PRESSED: "rounded-full bg-accent text-accent-fg hover:bg-accent",
  FIELD: "rounded-full bg-background/14",
};
