import { exhaustiveGuard } from "../../../result";

/**
 * The order of books on a shelf.
 * - `title`: A to Z, ignoring a leading "The", "A" or "An", as on a real shelf.
 * - `recent`: the latest read first, then books never opened.
 * - `color`: dark covers by hue, then light covers by hue.
 * - `size`: the thickest book first.
 */
export const BookOrders = {
  Title: "title",
  Recent: "recent",
  Color: "color",
  Size: "size",
} as const;

export type BookOrder = (typeof BookOrders)[keyof typeof BookOrders];

export function getBookOrders(): readonly [BookOrder] {
  return Object.values(BookOrders) as [BookOrder];
}

export function isBookOrder(value: string): value is BookOrder {
  return getBookOrders().includes(value as BookOrder);
}

export function bookOrder_label(order: BookOrder): string {
  switch (order) {
    case BookOrders.Title:
      return "Title A–Z";
    case BookOrders.Recent:
      return "Recently read";
    case BookOrders.Color:
      return "Color";
    case BookOrders.Size:
      return "Thickness";
    default:
      return exhaustiveGuard(order);
  }
}
