/**
 * Leave article images in markdown order.
 * The standalone Guides "after lead image" ad is inserted later into built
 * HTML under dist/guides/, so reading mode, Settings, and the tool page stay clean.
 */
export function rehypeAdSlots() {
  return () => {};
}
