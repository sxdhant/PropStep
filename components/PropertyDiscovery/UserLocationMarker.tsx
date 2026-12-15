/** Builds the DOM node for the "you are here" marker — see the note in PropertyMarker.tsx on why this isn't JSX. */
export function createUserLocationMarkerElement(): HTMLDivElement {
  const el = document.createElement("div");
  el.className = "pd-user-marker";
  el.setAttribute("aria-label", "Your location");
  const pulse = document.createElement("span");
  pulse.className = "pd-user-marker__pulse";
  const dot = document.createElement("span");
  dot.className = "pd-user-marker__dot";
  el.append(pulse, dot);
  return el;
}
