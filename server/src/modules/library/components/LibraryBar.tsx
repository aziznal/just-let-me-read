import { Menu } from "@base-ui/react/menu";
import { Select } from "@base-ui/react/select";
import { Toggle } from "@base-ui/react/toggle";
import { ToggleGroup } from "@base-ui/react/toggle-group";
import { Link } from "@tanstack/react-router";
import type { ReactNode } from "react";

import { JlmrIconCheck } from "#/lib/design-tokens/icons/JlmrIconCheck.tsx";
import { JlmrIconChevronDown } from "#/lib/design-tokens/icons/JlmrIconChevronDown.tsx";
import { JlmrIconGrid } from "#/lib/design-tokens/icons/JlmrIconGrid.tsx";
import { JlmrIconList } from "#/lib/design-tokens/icons/JlmrIconList.tsx";
import { JlmrIconPalette } from "#/lib/design-tokens/icons/JlmrIconPalette.tsx";
import { JlmrIconMore } from "#/lib/design-tokens/icons/JlmrIconMore.tsx";
import { JlmrIconPlus } from "#/lib/design-tokens/icons/JlmrIconPlus.tsx";
import { JlmrIconSearch } from "#/lib/design-tokens/icons/JlmrIconSearch.tsx";
import { JlmrIconShelf } from "#/lib/design-tokens/icons/JlmrIconShelf.tsx";
import { JlmrIconSignOut } from "#/lib/design-tokens/icons/JlmrIconSignOut.tsx";
import { JlmrIconSync } from "#/lib/design-tokens/icons/JlmrIconSync.tsx";
import { constants_popup } from "#/lib/ui/constants.ts";

import { type BookOrder, bookOrder_label, getBookOrders } from "@jlmr/shared/modules/library/types/book-order";
import { getLibraryViews, type LibraryView, LibraryViews, libraryView_label } from "@jlmr/shared/modules/library/types/library-view";

const BAR_BUTTON = "flex h-control-sm cursor-pointer items-center gap-1.5 rounded-sm px-2.5 text-small hover:bg-foreground/8 disabled:opacity-50";

const VIEW_ICONS: Record<LibraryView, ReactNode> = {
  [LibraryViews.Shelf]: <JlmrIconShelf size="small" />,
  [LibraryViews.Covers]: <JlmrIconGrid size="small" />,
  [LibraryViews.Panes]: <JlmrIconList size="small" />,
};

type LibraryBarProps = {
  query: string;
  onQuery: (query: string) => void;
  view: LibraryView;
  onView: (view: LibraryView) => void;
  order: BookOrder;
  onOrder: (order: BookOrder) => void;
  syncing: boolean;
  onSync: () => void;
  onAddBooks: () => void;
  onEditShelves: () => void;
  onSignOut: () => void;
};

/** The library's app bar: a solid band at a readable width, so the header anchors the page on a wide screen. */
export function LibraryBar(props: LibraryBarProps) {
  return (
    <header className="sticky top-0 z-toolbar border-b border-border bg-background/90 backdrop-blur">
      <div className="mx-auto flex h-14 max-w-6xl items-center gap-2 px-4 sm:gap-4 sm:px-6">
        {/* Below `sm` the bar gives the title's room to search (CONVENTIONS.md S7). */}
        <h1 className="hidden font-serif text-heading3 sm:block">Library</h1>
        <label className="flex h-control-sm max-w-72 min-w-0 flex-1 items-center gap-2 rounded-full bg-foreground/6 px-3 text-muted focus-within:ring-2 focus-within:ring-accent">
          <JlmrIconSearch size="small" />
          <input
            value={props.query}
            onChange={(event) => props.onQuery(event.target.value)}
            placeholder="Find a book"
            className="w-full min-w-0 bg-transparent text-small text-foreground outline-none placeholder:text-muted"
          />
        </label>
        <div className="ml-auto flex items-center gap-1">
          <ToggleGroup
            value={[props.view]}
            onValueChange={(value: LibraryView[]) => value[0] !== undefined && props.onView(value[0])}
            className="flex rounded-md bg-foreground/6 p-0.5"
          >
            {getLibraryViews().map((view) => (
              <Toggle
                key={view}
                value={view}
                aria-label={libraryView_label(view)}
                className="flex h-7 cursor-pointer items-center gap-1.5 rounded-sm px-2 text-small text-muted hover:text-foreground data-pressed:bg-background data-pressed:text-foreground data-pressed:shadow-sm"
              >
                {VIEW_ICONS[view]}
                <span className="hidden lg:inline">{libraryView_label(view)}</span>
              </Toggle>
            ))}
          </ToggleGroup>
          <div className="hidden sm:contents">
            <Select.Root value={props.order} onValueChange={(value) => value !== null && props.onOrder(value)}>
              <Select.Trigger className={BAR_BUTTON} aria-label="Order of books">
                <span className="hidden md:inline">{bookOrder_label(props.order)}</span>
                <JlmrIconChevronDown size="small" />
              </Select.Trigger>
              <Select.Portal>
                <Select.Positioner className="z-note" sideOffset={4} alignItemWithTrigger={false} align="end">
                  <Select.Popup className={constants_popup.POPUP}>
                    {getBookOrders().map((order) => (
                      <Select.Item key={order} value={order} className={constants_popup.ITEM}>
                        <span className="w-4">
                          <Select.ItemIndicator>
                            <JlmrIconCheck size="small" />
                          </Select.ItemIndicator>
                        </span>
                        <Select.ItemText>{bookOrder_label(order)}</Select.ItemText>
                      </Select.Item>
                    ))}
                  </Select.Popup>
                </Select.Positioner>
              </Select.Portal>
            </Select.Root>
            <button type="button" disabled={props.syncing} onClick={props.onSync} className={BAR_BUTTON} title="Sync">
              <span className={props.syncing ? "animate-spin" : ""}>
                <JlmrIconSync size="small" />
              </span>
              <span className="hidden xl:inline">{props.syncing ? "Syncing…" : "Sync"}</span>
            </button>
          </div>
          <button
            type="button"
            onClick={props.onAddBooks}
            className="flex h-control-sm cursor-pointer items-center gap-1.5 rounded-sm bg-accent px-3 text-small font-semibold text-accent-fg hover:opacity-90"
          >
            <JlmrIconPlus size="small" />
            <span className="hidden sm:inline">Add books</span>
          </button>
          <Menu.Root>
            <Menu.Trigger aria-label="More" className={BAR_BUTTON}>
              <JlmrIconMore size="small" />
            </Menu.Trigger>
            <Menu.Portal>
              <Menu.Positioner className="z-note" sideOffset={4} align="end" collisionPadding={8}>
                <Menu.Popup className={constants_popup.POPUP}>
                  {/* Below `sm` the order and Sync live here, because the bar has no room for them. */}
                  <div className="sm:hidden">
                    <Menu.Group>
                      <Menu.GroupLabel className={constants_popup.LABEL}>Order</Menu.GroupLabel>
                      <Menu.RadioGroup value={props.order} onValueChange={(value: BookOrder) => props.onOrder(value)}>
                        {getBookOrders().map((order) => (
                          <Menu.RadioItem key={order} value={order} className={constants_popup.ITEM}>
                            <span className="w-4">
                              <Menu.RadioItemIndicator>
                                <JlmrIconCheck size="small" />
                              </Menu.RadioItemIndicator>
                            </span>
                            {bookOrder_label(order)}
                          </Menu.RadioItem>
                        ))}
                      </Menu.RadioGroup>
                    </Menu.Group>
                    <Menu.Separator className={constants_popup.SEPARATOR} />
                    <Menu.Item className={constants_popup.ITEM} disabled={props.syncing} onClick={props.onSync}>
                      <JlmrIconSync size="small" />
                      {props.syncing ? "Syncing…" : "Sync"}
                    </Menu.Item>
                    <Menu.Separator className={constants_popup.SEPARATOR} />
                  </div>
                  <Menu.Item className={constants_popup.ITEM} onClick={props.onEditShelves}>
                    <JlmrIconShelf size="small" />
                    Edit shelves
                  </Menu.Item>
                  <Menu.LinkItem className={constants_popup.ITEM} render={<Link to="/look" />}>
                    <JlmrIconPalette size="small" />
                    Library look
                  </Menu.LinkItem>
                  <Menu.Separator className={constants_popup.SEPARATOR} />
                  <Menu.Item className={constants_popup.ITEM} onClick={props.onSignOut}>
                    <JlmrIconSignOut size="small" />
                    Sign out
                  </Menu.Item>
                </Menu.Popup>
              </Menu.Positioner>
            </Menu.Portal>
          </Menu.Root>
        </div>
      </div>
    </header>
  );
}
