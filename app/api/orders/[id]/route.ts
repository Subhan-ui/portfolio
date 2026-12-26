import { isId } from "@/lib/town/real";
import { configured } from "@/server/config";
import { guard } from "@/server/http";
import { status } from "@/server/orders";

/** How far an order has come. */
export async function GET(_: Request, { params }: RouteContext<"/api/orders/[id]">) {
  const { id } = await params;
  if (!configured()) return new Response("Not available", { status: 503 });
  if (!isId(id)) return new Response("Not found", { status: 404 });
  return guard(async () => {
    const found = await status(id);
    return found ? Response.json(found, { headers: { "cache-control": "no-store" } }) : new Response("Not found", { status: 404 });
  });
}
