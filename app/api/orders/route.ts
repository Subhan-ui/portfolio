import { parseOrder } from "@/lib/town/real";
import { receive } from "@/server/http";
import { accept } from "@/server/orders";

/** Places a visitor's order. */
export const POST = (request: Request) =>
  receive(request, parseOrder, async (order) =>
    (await accept(order)) ? new Response(null, { status: 202 }) : new Response("Closed until next month", { status: 503 }),
  );
