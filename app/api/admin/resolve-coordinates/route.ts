import { z } from "zod";
import { db } from "@/lib/db";
import { fail, ok, parseBody, requireAdmin } from "@/lib/http";
import { resolveCoordinates } from "@/lib/maps/coordinates";

/**
 * Resolves a Google Maps link to coordinates for the admin's "Resolve coordinates" button. Reads a listing's
 * saved map link, or a map link typed into the form, and returns what the link points to — it never writes to
 * the database; the admin reviews the result and saves the listing form themselves.
 */
const body = z
  .object({
    url: z.string().trim().min(1).max(2000).optional(),
    listingId: z.string().min(1).max(60).optional(),
  })
  .refine((v) => v.url || v.listingId, "Provide a map link or a listing id");

export async function POST(req: Request) {
  const g = await requireAdmin(req);
  if ("res" in g) return g.res;
  const parsed = await parseBody(req, body);
  if ("res" in parsed) return parsed.res;

  let mapUrl = parsed.data.url?.trim();
  if (!mapUrl && parsed.data.listingId) {
    const row = await db.listing.findUnique({ where: { id: parsed.data.listingId }, select: { mapUrl: true } });
    mapUrl = row?.mapUrl ?? undefined;
  }
  if (!mapUrl) return fail(422, "No map link to resolve. Paste a Google Maps link in “Project location” first.");

  const result = await resolveCoordinates(mapUrl);
  if (!result.ok) return fail(422, result.message);
  return ok({ latitude: result.lat, longitude: result.lng });
}
