import { configured, limits } from "./config.ts";
import { allowAddress, type Limited } from "./db.ts";

const MAX_BODY = 1000;

/** Reads a small JSON message from this site's own page. Anything else gets the right refusal. */
export async function receive<T>(request: Request, parse: (body: unknown) => T | undefined, run: (message: T) => Promise<Response>) {
  if (!configured()) return new Response("Not available", { status: 503 });
  const origin = request.headers.get("origin");
  if (!origin || !URL.canParse(origin) || new URL(origin).host !== request.headers.get("host"))
    return new Response("Forbidden", { status: 403 });
  const body = await request.text();
  if (body.length > MAX_BODY) return new Response("Too large", { status: 413 });
  let message: T | undefined;
  try {
    message = parse(JSON.parse(body));
  } catch {}
  if (!message) return new Response("Not a valid message", { status: 400 });
  return limited(request, "requests", limits.requestsPerMinute, () => run(message));
}

/** Runs only while the visitor's address is within its limit. */
export const limited = (request: Request, what: Limited, limit: number, run: () => Promise<Response>) =>
  guard(async () => ((await allowAddress(request, what, limit)) ? run() : new Response("Too many requests", { status: 429 })));

/** A database or queue that can't be reached is a clear "not now", not a crash. */
async function guard(run: () => Promise<Response>) {
  try {
    return await run();
  } catch (e) {
    console.error("orders:", e instanceof Error ? e.message : e);
    return new Response("Not available", { status: 503 });
  }
}
