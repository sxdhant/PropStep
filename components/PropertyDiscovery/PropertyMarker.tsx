/**
 * Builds the DOM node for a property marker. maplibre-gl's `Marker` takes a real DOM element, not a mounted React
 * tree, so this is a small node-builder rather than a component that renders JSX — the same convention
 * UserLocationMarker.tsx follows. A teardrop pin (not a plain dot), so it reads as "a place on this map" at a
 * glance; it's anchored at its bottom tip (see the `anchor: "bottom"` on the Marker itself) to the exact spot.
 */
const PIN_SVG = `<svg viewBox="0 0 24 32" width="28" height="36" fill="none" xmlns="http://www.w3.org/2000/svg">
  <path class="pd-marker__body" d="M12 0C5.4 0 0 5.4 0 12c0 9 12 20 12 20s12-11 12-20c0-6.6-5.4-12-12-12Z"/>
  <circle class="pd-marker__hole" cx="12" cy="12" r="4.5"/>
</svg>`;

export function createPropertyMarkerElement(opts: { selected: boolean }): HTMLDivElement {
  const el = document.createElement("div");
  el.className = `pd-marker${opts.selected ? " pd-marker--selected" : ""}`;
  el.setAttribute("role", "button");
  el.setAttribute("tabindex", "0");
  el.innerHTML = PIN_SVG;
  return el;
}

/** Updates an existing marker element's selected state in place (cheaper than rebuilding it). */
export function setPropertyMarkerSelected(el: HTMLDivElement, selected: boolean) {
  el.classList.toggle("pd-marker--selected", selected);
}
