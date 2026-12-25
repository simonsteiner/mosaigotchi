// What the page's scripts share: one typed lookup of an element the markup
// promises, or a clear error naming the id that went missing, and the one
// way a control rests.

export function byId<T extends HTMLElement>(
  id: string,
  type: abstract new () => T,
): T {
  const el = document.getElementById(id);
  if (!(el instanceof type)) throw new Error(`#${id} is missing from the page`);
  return el;
}

/**
 * A control that would do nothing right now rests: aria-disabled, never
 * disabled, so it stays in the tab order and keeps the focus.
 */
export function rest(el: Element, on: boolean): void {
  el.setAttribute("aria-disabled", String(on));
}

/** True while a control rests; a handler that acts on its own asks. */
export function resting(el: Element): boolean {
  return el.getAttribute("aria-disabled") === "true";
}
