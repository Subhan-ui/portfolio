import { parseOrder } from "@/lib/town/real";
import { limits } from "@/server/config";
import { limited, receive } from "@/server/http";
import { accept } from "@/server/orders";

/** Places a visitor's order. */
export const POST = (request: Request) =>
  receive(request, parseOrder, (order) =>
    limited(request, "orders", limits.ordersPerDay, async () =>
      (await accept(order)) ? new Response(null, { status: 202 }) : new Response("Closed until next month", { status: 503 }),
    ),
  );
