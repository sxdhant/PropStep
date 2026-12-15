import type { Listing } from "./types";

/** Keyword search over a listing's name, developer, locality and type: every typed word must appear somewhere */
export function matchesKeywords(l: Listing, text: string): boolean {
  const words = text.toLowerCase().split(/\s+/).filter(Boolean);
  if (!words.length) return true;
  const hay = [l.title, l.project, l.developer, l.locality, l.city, l.type].filter(Boolean).join(" ").toLowerCase();
  return words.every((w) => hay.includes(w));
}
