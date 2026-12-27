import { randomUUID } from "node:crypto";
import { createServer } from "node:http";

/**
 * A stand-in for Vercel Queues on this computer. It speaks the part of its HTTP API that @vercel/queue uses, with the same
 * promises: a message stays until it is acknowledged, may arrive more than once, and in no fixed order.
 */
type Message = { id: string; body: Buffer; type: string; visibleAt: number; deliveries: number; receipt?: string; createdAt: Date };

/** Every request that @vercel/queue makes counts as an operation, which is what Vercel's free plan limits. */
export type QueueState = { left: number; operations: number; deliveries: number };

export function startQueue(port: number, target: () => string | undefined, leaseMs = 15_000) {
  const messages = new Map<string, Message>();
  let operations = 0;
  let deliveries = 0;

  function deliver(m: Message, url: string) {
    const receipt = (m.receipt = randomUUID());
    m.deliveries++;
    deliveries++;
    operations++;
    m.visibleAt = Date.now() + leaseMs;
    fetch(`${url}/api/worker`, {
      method: "POST",
      body: new Uint8Array(m.body),
      headers: {
        "content-type": m.type,
        "ce-type": "com.vercel.queue.v2beta",
        "ce-vqsqueuename": "orders",
        "ce-vqsconsumergroup": "worker",
        "ce-vqsmessageid": m.id,
        "ce-vqsreceipthandle": receipt,
        "ce-vqsdeliverycount": String(m.deliveries),
        "ce-vqscreatedat": m.createdAt.toISOString(),
        "ce-vqsexpiresat": new Date(m.createdAt.getTime() + 3_600_000).toISOString(),
        "ce-vqsvisibilitydeadline": new Date(m.visibleAt).toISOString(),
      },
    }).catch(() => {
      // The function could not be reached, or died: try again soon.
      if (m.receipt === receipt) {
        m.receipt = undefined;
        m.visibleAt = Date.now() + 1000;
      }
    });
  }

  const pump = setInterval(() => {
    const now = Date.now();
    const url = target();
    if (!url) return;
    for (const m of messages.values()) if (m.visibleAt <= now) deliver(m, url);
  }, 10);

  const server = createServer(async (req, res) => {
    const chunks: Buffer[] = [];
    for await (const c of req) chunks.push(c as Buffer);
    const body = Buffer.concat(chunks);
    const reply = (code: number, data: object) => res.writeHead(code, { "content-type": "application/json" }).end(JSON.stringify(data));
    const path = req.url!.split("/").slice(1).map(decodeURIComponent);

    if (req.method === "GET") return void reply(200, { left: messages.size, operations, deliveries } satisfies QueueState);
    operations++;
    if (req.method === "POST") {
      const id = randomUUID();
      const type = req.headers["content-type"] ?? "application/json";
      messages.set(id, { id, body, type, visibleAt: Date.now(), deliveries: 0, createdAt: new Date() });
      return void reply(201, { messageId: id });
    }
    const m = [...messages.values()].find((o) => o.receipt === path.at(-1));
    if (!m) return void reply(409, { error: "Invalid receipt handle" });
    if (req.method === "DELETE") messages.delete(m.id);
    if (req.method === "PATCH") {
      const { visibilityTimeoutSeconds: s } = JSON.parse(body.toString()) as { visibilityTimeoutSeconds: number };
      m.visibleAt = Date.now() + s * 1000;
    }
    reply(200, {});
  });
  server.listen(port, "127.0.0.1");
  return () => {
    clearInterval(pump);
    server.closeAllConnections();
    server.close();
  };
}
