import { QueueClient } from "@vercel/queue";
import type { ServiceId, SourceId } from "../lib/town/content.ts";

/** One service's work on one order. */
export type Job = {
  service: ServiceId;
  order: string;
  visitor: string;
  source: SourceId;
  placedAt: number;
  /** 0, or 1 for the second copy of an order that was sent twice. */
  copy: number;
};

export const TOPIC = "orders";
/** On Vercel the client finds its queue by itself. QUEUE_URL is the stand-in from dev/queue.ts. */
const local = process.env.QUEUE_URL;
const client = new QueueClient(local ? { resolveBaseUrl: () => new URL(local), token: "local", deploymentId: null } : {});

export const { handleCallback } = client;

/** Once this returns, the job is stored and will be delivered until it is acknowledged. */
export const enqueue = (job: Job) => client.send(TOPIC, job, { retentionSeconds: 3600 });
