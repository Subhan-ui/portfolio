"use client";

import { useEffect, useRef, useState } from "react";
import { SERVICE_IDS, SERVICES, type ServiceId, type SourceId } from "@/lib/town/content";
import type { NewOrder, RealStatus, Switches } from "@/lib/town/real";
import styles from "./RealOrder.module.css";

type State = { is: "idle" | "sending" | "refused" | "unsure" | "slow" } | { is: "running" | "done"; status: RealStatus; off: ServiceId[] };

const GIVE_UP_MS = 75_000;
/** A connection that hangs counts as dropped. */
const TIMEOUT_MS = 8000;
const pause = (ms: number) => new Promise((done) => setTimeout(done, ms));
const send = (method: "POST" | "PUT", path: string, body: NewOrder | Switches) =>
  fetch(path, {
    method,
    signal: AbortSignal.timeout(TIMEOUT_MS),
    headers: { "content-type": "application/json" },
    body: JSON.stringify(body),
  });

/** Sends the visitor's own orders through the real back end, and follows the last one. */
export function useRealOrder(enabled: boolean) {
  const [state, setState] = useState<State>({ is: "idle" });
  const visitor = useRef("");
  const off = useRef<ServiceId[]>([]);
  const following = useRef<AbortController>(undefined);

  useEffect(() => () => following.current?.abort(), []);

  async function follow(id: string, twice: boolean, signal: AbortSignal) {
    const end = Date.now() + GIVE_UP_MS;
    for (let wait = 350; Date.now() < end; wait = Math.min(2000, wait * 1.35)) {
      await pause(wait);
      if (signal.aborted) return;
      let status: RealStatus;
      try {
        const answer = await fetch(`/api/orders/${id}`, {
          signal: AbortSignal.any([signal, AbortSignal.timeout(TIMEOUT_MS)]),
          cache: "no-store",
        });
        // Not found means that the first job hasn't run yet. After any other failure the queue still has the order, so ask again.
        if (!answer.ok) continue;
        status = await answer.json();
      } catch {
        continue;
      }
      const done = SERVICE_IDS.every((s) => status.steps[s]) && (!twice || status.repeats > 0);
      if (signal.aborted) return;
      setState({ is: done ? "done" : "running", status, off: off.current });
      if (done) return;
    }
    if (!signal.aborted) setState({ is: "slow" });
  }

  return {
    state,
    async place(source: SourceId, switchedOff: ServiceId[], twice = false) {
      if (!enabled) return;
      off.current = switchedOff;
      visitor.current ||= crypto.randomUUID();
      following.current?.abort();
      const { signal } = (following.current = new AbortController());
      setState({ is: "sending" });
      const id = crypto.randomUUID();
      const order: NewOrder = { id, visitor: visitor.current, source, off: switchedOff, ...(twice && { twice }) };
      // If the connection drops, the order may have arrived or not. It keeps its number, so sending it again is safe.
      for (const wait of [0, 1000, 3000, 6000]) {
        await pause(wait);
        if (signal.aborted) return;
        const answer = await send("POST", "/api/orders", order).catch(() => undefined);
        if (signal.aborted) return;
        if (!answer) continue;
        if (!answer.ok) return setState({ is: "refused" });
        return follow(id, twice, signal);
      }
      setState({ is: "unsure" });
    },
    /** Tells the back end which services the visitor has switched off. Only matters while an order is on its way. */
    setOff(switchedOff: ServiceId[]) {
      off.current = switchedOff;
      if (enabled && (state.is === "running" || state.is === "sending"))
        send("PUT", "/api/switches", { visitor: visitor.current, off: switchedOff }).catch(() => {});
    },
  };
}

function text(o: State): string {
  switch (o.is) {
    case "idle":
      return "Place an order, and this site’s real back end handles it too.";
    case "sending":
      return "Sent to the queue.";
    case "refused":
      return "The real back end can’t take this order right now, so it runs in your browser only.";
    case "slow":
      return "This is taking longer than usual. The queue has the order and keeps trying for an hour.";
    case "unsure":
      return "Your connection dropped, so the real back end may not have this order. It still runs in your browser.";
  }
  const { steps, repeats } = o.status;
  const done = SERVICE_IDS.filter((s) => steps[s]);
  const twice = repeats ? " It arrived twice and was saved once." : "";
  if (o.is === "running") {
    const waiting = o.off.find((s) => !steps[s]);
    return `${done.length} of ${SERVICE_IDS.length} services done.${
      waiting ? ` ${SERVICES[waiting].name} is off, so its job waits in the queue.` : ""
    }`;
  }
  const ms = Math.max(...done.map((s) => steps[s]!.ms));
  const again = done.filter((s) => steps[s]!.tries > 1);
  const retried = again.length ? ` ${SERVICES[again[0]].name} needed ${steps[again[0]]!.tries} tries.` : "";
  return `All ${done.length} services done in ${ms < 1000 ? `${ms} ms` : `${(ms / 1000).toFixed(1)} s`}, and saved in MongoDB.${twice || retried}`;
}

export default function RealOrder({ order }: { order: State }) {
  return (
    <p className={styles.real} aria-live="polite">
      <b>Real back end</b> {text(order)}
    </p>
  );
}
