/** Page size in PDF points (1/72 inch). */
export type PageSize = {
  width: number;
  height: number;
};

/**
 * The box around everything printed on a page, as fractions of the page's width and
 * height (0 to 1). Measured from the page's top left corner.
 */
export type ContentBounds = {
  left: number;
  top: number;
  right: number;
  bottom: number;
};
