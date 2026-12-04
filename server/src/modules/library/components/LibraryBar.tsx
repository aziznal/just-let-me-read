import { Menu } from "@base-ui/react/menu";
import { Select } from "@base-ui/react/select";
import { Link } from "@tanstack/react-router";
import type { ReactNode } from "react";

import { JlmrIconCheck } from "#/lib/design-tokens/icons/JlmrIconCheck.tsx";
import { JlmrIconChevronDown } from "#/lib/design-tokens/icons/JlmrIconChevronDown.tsx";
import { JlmrIconGrid } from "#/lib/design-tokens/icons/JlmrIconGrid.tsx";
import { JlmrIconLayers } from "#/lib/design-tokens/icons/JlmrIconLayers.tsx";
import { JlmrIconList } from "#/lib/design-tokens/icons/JlmrIconList.tsx";
import { JlmrIconPalette } from "#/lib/design-tokens/icons/JlmrIconPalette.tsx";
import { JlmrIconMore } from "#/lib/design-tokens/icons/JlmrIconMore.tsx";
import { JlmrIconPlus } from "#/lib/design-tokens/icons/JlmrIconPlus.tsx";
import { JlmrIconSearch } from "#/lib/design-tokens/icons/JlmrIconSearch.tsx";
import { JlmrIconShelf } from "#/lib/design-tokens/icons/JlmrIconShelf.tsx";
import { JlmrIconSignOut } from "#/lib/design-tokens/icons/JlmrIconSignOut.tsx";
import { JlmrIconSync } from "#/lib/design-tokens/icons/JlmrIconSync.tsx";
import { constants_popup, constants_toolbar } from "#/lib/ui/constants.ts";
import { JlmrSegments } from "#/lib/ui/JlmrSegments.tsx";

import { type BookOrder, bookOrder_label, getBookOrders } from "@jlmr/shared/modules/library/types/book-order";
import { getLibraryViews, type LibraryView, LibraryViews, libraryView_label } from "@jlmr/shared/modules/library/types/library-view";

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

/**
 * The library's app bar, an ink bar in the toolbar style (card 07), with its content at a readable
 * width, so the header anchors the page on a wide screen.
 */
export function LibraryBar(props: LibraryBarProps) {
  return (
    <header className={`sticky top-0 z-toolbar shadow-lg ${constants_toolbar.BAR}`}>
      <div className="mx-auto flex h-16 max-w-6xl items-center gap-2 px-4 sm:gap-3 sm:px-6">
        {/* Below `sm` the bar gives the title's room to search (CONVENTIONS.md S7). */}
        <h1 className="hidden font-serif text-heading3 sm:block">Library</h1>
        <label
          className={`flex h-10 max-w-72 min-w-0 flex-1 items-center gap-2 px-4 opacity-90 focus-within:opacity-100 focus-within:ring-2 focus-within:ring-accent ${constants_toolbar.FIELD}`}
        >
          <JlmrIconSearch size="small" />
          <input
            value={props.query}
            onChange={(event) => props.onQuery(event.target.value)}
            placeholder="Find a book"
            className="w-full min-w-0 bg-transparent text-small outline-none placeholder:text-background/60"
          />
        </label>
        <div className="ml-auto flex items-center gap-2">
          <JlmrSegments
            tone="ink"
            label="Library view"
            options={getLibraryViews().map((view) => ({
              value: view,
              ariaLabel: libraryView_label(view),
              label: (
                <>
                  {VIEW_ICONS[view]}
                  <span className="hidden lg:inline">{libraryView_label(view)}</span>
                </>
              ),
            }))}
            value={props.view}
            onChange={props.onView}
          />
          <div className={`hidden sm:flex ${constants_toolbar.GROUP}`}>
            <Select.Root value={props.order} onValueChange={(value) => value !== null && props.onOrder(value)}>
              <Select.Trigger className={constants_toolbar.BUTTON} aria-label="Order of books">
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
            <button type="button" disabled={props.syncing} onClick={props.onSync} className={constants_toolbar.BUTTON} title="Sync">
              <span className={props.syncing ? "animate-spin" : ""}>
                <JlmrIconSync size="small" />
              </span>
              <span className="hidden xl:inline">{props.syncing ? "Syncing…" : "Sync"}</span>
            </button>
          </div>
          <button
            type="button"
            onClick={props.onAddBooks}
            className={constants_toolbar.ACCENT}
          >
            <JlmrIconPlus size="small" />
            <span className="hidden sm:inline">Add books</span>
          </button>
          {/* Alone in its group, so the button has two round ends. */}
          <div className={constants_toolbar.GROUP}>
            <Menu.Root>
              <Menu.Trigger aria-label="More" className={`${constants_toolbar.BUTTON} px-2.5 data-popup-open:bg-background/22`}>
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
                    <Menu.LinkItem className={constants_popup.ITEM} render={<Link to="/lab" />}>
                      <JlmrIconLayers size="small" />
                      Lab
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
      </div>
    </header>
  );
}
