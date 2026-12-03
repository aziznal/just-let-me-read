/** Classes for every Base UI dialog and alert dialog. */
export const constants_dialog = {
  // The scrim dims the page and blurs it a little, so the dialog stands out in both themes.
  BACKDROP:
    "fixed inset-0 z-note bg-scrim/45 backdrop-blur-[2px] transition-opacity duration-normal data-ending-style:opacity-0 data-starting-style:opacity-0 dark:bg-scrim/65",
  POPUP:
    "fixed top-1/2 left-1/2 z-note flex max-h-[calc(100dvh-2rem)] w-[min(28rem,calc(100vw-2rem))] -translate-1/2 flex-col gap-4 overflow-y-auto rounded-lg border border-border bg-raised p-6 text-foreground shadow-2xl transition-[opacity,scale] duration-normal data-ending-style:scale-95 data-ending-style:opacity-0 data-starting-style:scale-95 data-starting-style:opacity-0",
};

/** Classes for every Base UI menu, context menu and select popup. */
export const constants_popup = {
  POPUP:
    "min-w-44 origin-(--transform-origin) rounded-md border border-border bg-raised p-1 text-foreground shadow-lg outline-none transition-[opacity,scale] duration-fast data-ending-style:scale-95 data-ending-style:opacity-0 data-starting-style:scale-95 data-starting-style:opacity-0",
  ITEM: "flex cursor-default items-center gap-2 rounded-sm px-3 py-2 text-small outline-none select-none data-disabled:opacity-50 data-highlighted:bg-foreground/8",
  LABEL: "px-3 pt-2 pb-1 text-small text-muted",
  SEPARATOR: "my-1 h-px bg-border",
};
