import { parseSwitches } from "@/lib/town/real";
import { receive } from "@/server/http";
import { setSwitches } from "@/server/orders";

/** Switches services off and on, for this visitor's orders only. */
export const PUT = (request: Request) =>
  receive(request, parseSwitches, async (switches) => {
    await setSwitches(switches);
    return new Response(null, { status: 204 });
  });
