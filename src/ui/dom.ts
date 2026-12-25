// One typed lookup for the page's scripts: an element the markup promises,
// or a clear error naming the id that went missing.

export function byId<T extends HTMLElement>(
  id: string,
  type: abstract new () => T,
): T {
  const el = document.getElementById(id);
  if (!(el instanceof type)) throw new Error(`#${id} is missing from the page`);
  return el;
}
