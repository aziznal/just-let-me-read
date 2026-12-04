import { ContextMenu } from "@base-ui/react/context-menu";
import { Menu } from "@base-ui/react/menu";
import type { ReactElement } from "react";

import { JlmrIconCheck } from "#/lib/design-tokens/icons/JlmrIconCheck.tsx";
import { JlmrIconChevronRight } from "#/lib/design-tokens/icons/JlmrIconChevronRight.tsx";
import { JlmrIconMore } from "#/lib/design-tokens/icons/JlmrIconMore.tsx";
import { JlmrIconPencil } from "#/lib/design-tokens/icons/JlmrIconPencil.tsx";
import { JlmrIconPlus } from "#/lib/design-tokens/icons/JlmrIconPlus.tsx";
import { JlmrIconShelf } from "#/lib/design-tokens/icons/JlmrIconShelf.tsx";
import { JlmrIconTrash } from "#/lib/design-tokens/icons/JlmrIconTrash.tsx";
import { constants_popup } from "#/lib/ui/constants.ts";

import type { LibraryActions } from "../library-actions.ts";
import type { LibraryBook } from "@jlmr/shared/modules/library/library-book";

// A radio group holds strings, so "No shelf" is its own value next to the shelf ids.
const NO_SHELF = "none";

// The menu and the context menu share their inner parts, so one list of items serves both.
function BookMenuItems({ book, actions }: { book: LibraryBook; actions: LibraryActions }) {
  return (
    <>
      <div className={`truncate ${constants_popup.LABEL}`}>{book.title}</div>
      <Menu.Item className={constants_popup.ITEM} onClick={() => actions.onEdit(book)}>
        <JlmrIconPencil size="small" />
        Edit title and color
      </Menu.Item>
      <Menu.SubmenuRoot>
        <Menu.SubmenuTrigger className={`${constants_popup.ITEM} data-popup-open:bg-foreground/8`}>
          <JlmrIconShelf size="small" />
          <span className="flex-1">Move to shelf</span>
          <JlmrIconChevronRight size="small" />
        </Menu.SubmenuTrigger>
        <Menu.Portal>
          <Menu.Positioner className="z-note" alignOffset={-4} collisionPadding={8}>
            <Menu.Popup className={`${constants_popup.POPUP} max-h-[60dvh] max-w-72 overflow-y-auto`}>
              <Menu.RadioGroup
                value={book.shelfId ?? NO_SHELF}
                onValueChange={(value: string) => {
                  const shelf = actions.shelves.find((each) => each.id === value);
                  actions.onMove(book.contentHash, shelf?.id ?? null);
                }}
              >
                {[{ id: NO_SHELF, name: "No shelf" }, ...actions.shelves].map((shelf) => (
                  <Menu.RadioItem key={shelf.id} value={shelf.id} className={constants_popup.ITEM}>
                    <span className="w-4 shrink-0">
                      <Menu.RadioItemIndicator>
                        <JlmrIconCheck size="small" />
                      </Menu.RadioItemIndicator>
                    </span>
                    <span className="truncate">{shelf.name}</span>
                  </Menu.RadioItem>
                ))}
              </Menu.RadioGroup>
              <Menu.Separator className={constants_popup.SEPARATOR} />
              <Menu.Item className={constants_popup.ITEM} onClick={() => actions.onNewShelfFor(book)}>
                <JlmrIconPlus size="small" />
                New shelf…
              </Menu.Item>
            </Menu.Popup>
          </Menu.Positioner>
        </Menu.Portal>
      </Menu.SubmenuRoot>
      <Menu.Separator className={constants_popup.SEPARATOR} />
      <Menu.Item className={`${constants_popup.ITEM} text-danger`} onClick={() => actions.onDelete(book)}>
        <JlmrIconTrash size="small" />
        Delete from all devices
      </Menu.Item>
    </>
  );
}

/** The "⋯" button and its menu. Base UI flips and shifts the popup to keep it on screen. */
export function BookMenu({ book, actions, className = "" }: { book: LibraryBook; actions: LibraryActions; className?: string }) {
  return (
    <Menu.Root>
      <Menu.Trigger
        aria-label={`More actions for ${book.title}`}
        className={`flex size-control-sm shrink-0 cursor-pointer items-center justify-center rounded-full text-muted hover:bg-foreground/8 hover:text-foreground data-popup-open:bg-foreground/8 ${className}`}
      >
        <JlmrIconMore />
      </Menu.Trigger>
      <Menu.Portal>
        <Menu.Positioner className="z-note" sideOffset={4} align="end" collisionPadding={8}>
          <Menu.Popup className={`${constants_popup.POPUP} min-w-56`}>
            <BookMenuItems book={book} actions={actions} />
          </Menu.Popup>
        </Menu.Positioner>
      </Menu.Portal>
    </Menu.Root>
  );
}

/** A right click, or a long press on touch, opens the same actions as the "⋯" menu. */
export function BookContextMenu({ book, actions, children }: { book: LibraryBook; actions: LibraryActions; children: ReactElement }) {
  return (
    <ContextMenu.Root>
      <ContextMenu.Trigger render={children} />
      <ContextMenu.Portal>
        <ContextMenu.Positioner className="z-note" collisionPadding={8}>
          <ContextMenu.Popup className={`${constants_popup.POPUP} min-w-56`}>
            <BookMenuItems book={book} actions={actions} />
          </ContextMenu.Popup>
        </ContextMenu.Positioner>
      </ContextMenu.Portal>
    </ContextMenu.Root>
  );
}
