import { retryAfter, work } from "@/server/orders";
import { handleCallback, type Job } from "@/server/queue";

const handler = handleCallback((job: unknown, { deliveryCount }) => work(job as Job, deliveryCount), {
  // A job whose function died is delivered again after this time. It is extended while the function runs.
  visibilityTimeoutSeconds: 15,
  retry: (error, { deliveryCount }) => ({ afterSeconds: retryAfter(error, deliveryCount) }),
});

/** Called by the queue only, as set in vercel.json: it has no public address on Vercel. */
export const POST = (request: Request) => handler(request);
