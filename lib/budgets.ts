/** Budget ranges in rupees, "min-max" (max empty = no upper limit). */
export const BUDGETS = [
  ["", "Any budget"],
  ["0-10000000", "Under ₹1 Cr"],
  ["10000000-20000000", "₹1 – 2 Cr"],
  ["20000000-50000000", "₹2 – 5 Cr"],
  ["50000000-100000000", "₹5 – 10 Cr"],
  ["100000000-", "₹10 Cr +"],
] as const;

/** Listing types the property search filters by (the hero search and /properties/) */
export const PROPERTY_TYPES = ["Apartment", "Independent House", "Villa", "Row House", "Villament", "Duplex", "Penthouse", "Studio Apartment", "Plot", "Farmland", "Office", "Shop", "Commercial Space"];

/** A type as the list spells it, so listings saved with an older spelling ("Independent house") still match the filters */
export const canonicalType = (t: string) => PROPERTY_TYPES.find((p) => p.toLowerCase() === t.trim().toLowerCase()) ?? t;

/** Badges a listing can carry (several at once); stored comma-separated in `badge` */
/** The colours a badge can have: "accent" is orange, "plain" a neutral glass tag */
export const BADGE_TONES = ["blue", "green", "accent", "purple", "red", "gold", "teal", "plain"] as const;
export type BadgeTone = (typeof BADGE_TONES)[number];
export const BADGE_TONE_CLASS: Record<BadgeTone, string> = {
  blue: "tag--blue", green: "tag--green", accent: "tag--accent", purple: "tag--purple", red: "tag--red", gold: "tag--gold", teal: "tag--teal", plain: "tag--glass",
};
/** A badge the admin can put on a listing, with its icon and colour. Editable in Site settings. */
export type BadgeDef = { name: string; icon?: string; tone: BadgeTone };
export const DEFAULT_BADGES: BadgeDef[] = [
  { name: "Verified", icon: "verified", tone: "blue" },
  { name: "Exclusive", icon: "trophy", tone: "purple" },
  { name: "New", icon: "sparkles", tone: "green" },
  { name: "Launching soon", icon: "clock", tone: "accent" },
  { name: "Price reduced", icon: "percent", tone: "red" },
  { name: "Under Construction", icon: "building", tone: "gold" },
  { name: "Coming Soon", icon: "calendar", tone: "teal" },
  { name: "Early Access", icon: "key", tone: "blue" },
  { name: "Pre-launch", icon: "bell", tone: "gold" },
];
/** A listing's badge names -> how each is drawn, using the saved badge list (a name not in it shows as plain text) */
export const resolveBadges = (badge: string | null | undefined, defs: BadgeDef[] = DEFAULT_BADGES): BadgeDef[] =>
  badgeList(badge).map((name) => defs.find((d) => d.name.toLowerCase() === name.toLowerCase()) ?? { name, tone: "plain" as const });
/** Badges saved under an earlier name keep working */
const BADGE_RENAMED: Record<string, string> = { "Upcoming launch": "Launching soon" };
export const badgeList = (b?: string | null) => (b ? b.split(",").map((s) => BADGE_RENAMED[s.trim()] ?? s.trim()).filter(Boolean) : []);

/** The Resale page's groups: a plot, a commercial unit, or (everything else) a residential home */
export type ResaleCategory = "residential" | "commercial" | "plots";
export const resaleCategory = (type: string): ResaleCategory => {
  const t = type.trim().toLowerCase();
  if (t === "plot" || t === "farmland") return "plots";
  if (["office", "shop", "commercial space", "warehouse", "showroom"].includes(t)) return "commercial";
  return "residential";
};
