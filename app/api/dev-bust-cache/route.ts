import { bust } from "@/lib/admin/ops";

export async function GET() {
  bust("site");
  return Response.json({ ok: true });
}
