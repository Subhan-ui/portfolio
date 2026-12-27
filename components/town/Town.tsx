"use client";

import { useEffect, useRef, useState, type CSSProperties } from "react";
import { EXPERIMENTS, isService, PLACE_IDS, SOURCE_IDS, STEPS, TRAFFIC, type Experiment, type PlaceId } from "@/lib/town/content";
import { MAX_WORKERS, realMs, Simulation } from "@/lib/town/simulation";
import RealOrder, { useRealOrder } from "./RealOrder";
import type { Scene } from "./scene";
import styles from "./Town.module.css";

/** What the controls show. It changes far less often than the picture. */
function read(sim: Simulation) {
  const { selected, mine, places } = sim;
  const place = places[selected];
  const service = isService(selected);
  const lost = sim.lost();
  return {
    message: sim.message,
    traffic: sim.traffic,
    selected,
    name: sim.name(selected),
    about: sim.about(selected),
    service,
    on: place.on,
    waiting: service ? `${place.queue.length} waiting` : place.on ? "Sending orders" : "Closed",
    workers: service ? `${place.workers} worker${place.workers > 1 ? "s" : ""}, ${place.workers} at once` : "",
    canGrow: service && place.workers < MAX_WORKERS,
    places: PLACE_IDS.map((id) => ({ id, name: sim.name(id), on: places[id].on, waiting: places[id].queue.length })),
    running: EXPERIMENTS.map(([id]) => sim.isRunning(id)),
    steps: STEPS.map(({ id, after }) => {
      const done = mine?.done[id];
      if (mine && done !== undefined) {
        if (id === "home") return { state: "done", note: "at your door" };
        const took = done - (after ? mine.done[after]! : 0);
        const waited = mine.waited[id] ?? 0;
        return { state: "done", note: waited > took / 2 ? `${realMs(waited)} ms in line` : `${realMs(took)} ms` };
      }
      if (!mine || (after && mine.done[after] === undefined)) return { state: "", note: "" };
      if (id === "home") return { state: "next", note: "on the road" };
      const ahead = places[id].queue.findIndex((p) => p.order === mine);
      return { state: "next", note: ahead > 0 ? `${ahead} ahead` : places[id].on ? "in line" : "waiting" };
    }),
    placed: sim.placed,
    finished: sim.finished,
    onTheWay: sim.orders.size - lost,
    repeats: sim.repeats,
    lost,
  };
}

/** Orders wait this long for the picture, so that nobody misses the start of their own. */
const WAIT_MS = 10_000;

export default function Town({ real }: { real: boolean }) {
  const [sim] = useState(() => new Simulation());
  const [view, setView] = useState(() => read(sim));
  /** The picture: not there yet, drawn, or not possible in this browser. */
  const [picture, setPicture] = useState<"waiting" | "ready" | "none">("waiting");
  const [paused, setPaused] = useState(false);
  const stopped = useRef(false);
  const play = useRef<HTMLDivElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const buttons = useRef<HTMLDivElement>(null);
  const info = useRef<HTMLDivElement>(null);
  const customers = useRef<HTMLSpanElement>(null);
  const you = useRef<HTMLSpanElement>(null);
  const labels = useRef<Partial<Record<PlaceId, HTMLButtonElement>>>({});
  const scene = useRef<Scene>(undefined);
  const order = useRealOrder(real);

  const refresh = () => setView(read(sim));
  const pause = (on: boolean) => {
    stopped.current = on;
    setPaused(on);
  };
  const choose = (id: PlaceId) => {
    sim.selected = id;
    scene.current?.lookAt(id);
    refresh();
  };

  useEffect(() => {
    const box = stage.current!;
    let frame = 0;
    let last = 0;
    let shown = 0;
    let visible = false;
    let onScreen = false;
    let closed = false;
    /** The picture can't be drawn here, so nothing waits for it. */
    let without = false;
    let waited = 0;
    sim.warmUp();
    // Whoever asked for less motion starts it themselves.
    pause(matchMedia("(prefers-reduced-motion: reduce)").matches);

    const loop = (now: number) => {
      frame = requestAnimationFrame(loop);
      const dt = Math.max(0, Math.min((now - last) / 1000, 0.05));
      last = now;
      if (!visible || document.hidden) return;
      waited += dt * 1000;
      if (!stopped.current && (scene.current || without || waited > WAIT_MS)) sim.tick(dt);
      if (onScreen) scene.current?.frame(dt);
      if (now - shown < 100) return;
      shown = now;
      setView((before) => {
        const after = read(sim);
        return JSON.stringify(before) === JSON.stringify(after) ? before : after;
      });
    };
    frame = requestAnimationFrame(loop);

    // The town goes on while any part of the playground is in view, such as the steps of the order. After a jump down the page
    // one call can bring several entries, and only the last one is true now.
    const seen = new IntersectionObserver((all) => (visible = all.at(-1)!.isIntersecting));
    seen.observe(play.current!);
    const drawn = new IntersectionObserver((all) => (onScreen = all.at(-1)!.isIntersecting));
    drawn.observe(box);

    // Three.js is large, so it loads only when someone comes near.
    const near = new IntersectionObserver(
      async (all) => {
        if (!all.at(-1)!.isIntersecting) return;
        near.disconnect();
        try {
          const { createScene } = await import("./scene");
          if (closed) return;
          const all = { places: labels.current as Record<PlaceId, HTMLElement>, customers: customers.current!, you: you.current! };
          const made = await createScene(box, canvas.current!, sim, "night", {
            labels: all,
            over: [buttons.current!, info.current!],
            onPick(id) {
              sim.selected = id;
              scene.current?.lookAt(id);
              setView(read(sim));
            },
          });
          if (closed) return made.dispose();
          scene.current = made;
          made.frame(0);
          setPicture("ready");
        } catch {
          without = true;
          if (!closed) setPicture("none");
        }
      },
      { rootMargin: "900px" },
    );
    near.observe(box);

    return () => {
      closed = true;
      cancelAnimationFrame(frame);
      seen.disconnect();
      drawn.disconnect();
      near.disconnect();
      scene.current?.dispose();
      scene.current = undefined;
    };
  }, [sim]);

  /** On a small screen the buttons can be far from the town. Brings it back into view. */
  const showTown = () => {
    const { top, bottom, height } = stage.current!.getBoundingClientRect();
    if (Math.min(bottom, innerHeight) - Math.max(top, 0) > height / 2) return;
    const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
    stage.current!.scrollIntoView({ block: "center", behavior: still ? "auto" : "smooth" });
  };
  const place = () => {
    pause(false);
    showTown();
    const from = sim.placeOrder();
    order.place(from, sim.off());
    refresh();
  };
  const toggle = () => {
    sim.toggle(sim.selected);
    order.setOff(sim.off());
    refresh();
  };
  const experiment = (id: Experiment) => {
    pause(false);
    showTown();
    scene.current?.home();
    sim.experiment(id);
    if (id === "twice") order.place("market", [], true);
    else order.setOff(sim.off());
    refresh();
  };

  let message = view.message;
  if (paused) message = "The town is paused. Press Play to let the parcels move.";
  else if (picture === "waiting" && view.steps[0].state === "next")
    message = "The town is on its way. Your order starts as soon as it is here.";

  return (
    <div className={styles.town}>
      <div className={styles.play} ref={play}>
        <p className={styles.now} aria-live="polite">
          {message}
        </p>
        <div className={`${styles.stage} ${styles[picture]}`} ref={stage}>
          <canvas
            ref={canvas}
            role="img"
            aria-label="A 3D miniature town where each building is a service. Parcels carry orders between them."
          />
          <div className={styles.zoom} ref={buttons}>
            <button className={styles.pause} onClick={() => pause(!paused)}>
              {paused ? "Play" : "Pause"}
            </button>
            <button className={styles.whole} onClick={() => scene.current?.home()}>
              Whole view
            </button>
            <button aria-label="Zoom in" onClick={() => scene.current?.zoomIn()}>
              +
            </button>
            <button aria-label="Zoom out" onClick={() => scene.current?.zoomOut()}>
              −
            </button>
          </div>
          <div className={styles.labels}>
            {view.places.map(({ id, name, on, waiting }) => (
              <button
                key={id}
                ref={(e) => {
                  if (e) labels.current[id] = e;
                }}
                className={[
                  styles.label,
                  isService(id) ? "" : styles.source,
                  on ? "" : isService(id) ? styles.off : styles.closed,
                  id === view.selected ? styles.selected : "",
                ].join(" ")}
                aria-pressed={id === view.selected}
                style={isService(id) ? undefined : ({ "--parcel": sim.sources[id].color } as CSSProperties)}
                onClick={() => choose(id)}
              >
                {name}
                {waiting > 0 && <b>{waiting}</b>}
              </button>
            ))}
            <span ref={customers} className={`${styles.label} ${styles.sign}`}>
              Customers
            </span>
            <span ref={you} className={`${styles.label} ${styles.sign} ${styles.you}`}>
              You
            </span>
          </div>
        </div>

        <div className={styles.info} ref={info}>
          <h3>{view.name}</h3>
          <p>{view.about}</p>
          <div className={styles.facts}>
            <span>{view.waiting}</span>
            <span>{view.workers}</span>
          </div>
          <div className={styles.two}>
            <button className={view.on ? undefined : styles.hot} onClick={toggle}>
              {view.service ? (view.on ? "Switch off" : "Switch back on") : view.on ? "Close" : "Open"}
            </button>
            <button
              disabled={!view.canGrow}
              onClick={() => {
                sim.addWorker(sim.selected);
                refresh();
              }}
            >
              {view.service && !view.canGrow ? "4 is the most" : "Add a worker"}
            </button>
          </div>
        </div>

        <div className={styles.run}>
          <button className={styles.go} onClick={place}>
            Place an order
          </button>
          <div className={styles.traffic} role="group" aria-label="How busy the day is">
            {TRAFFIC.map((label, i) => (
              <button
                key={label}
                aria-pressed={view.traffic === i}
                onClick={() => {
                  sim.setTraffic(i);
                  refresh();
                }}
              >
                {label}
              </button>
            ))}
          </div>
        </div>
        <div className={styles.try} role="group" aria-labelledby="town-try">
          <b id="town-try">What if</b>
          {EXPERIMENTS.map(([id, label], i) => (
            <button
              key={id}
              className={id === "reset" ? styles.reset : undefined}
              aria-pressed={id === "reset" || id === "twice" ? undefined : view.running[i]}
              onClick={() => experiment(id)}
            >
              {label}
            </button>
          ))}
        </div>

        <div className={styles.sources}>
          <h3 id="town-sources">Where orders come from</h3>
          <div role="group" aria-labelledby="town-sources">
            {SOURCE_IDS.map((id) => (
              <button
                key={id}
                aria-pressed={view.places.find((p) => p.id === id)!.on}
                style={{ "--parcel": sim.sources[id].color } as CSSProperties}
                onClick={() => {
                  sim.toggle(id);
                  choose(id);
                }}
              >
                <i />
                {sim.sources[id].name}
              </button>
            ))}
          </div>
        </div>

        <div className={styles.steps}>
          <h3>Your order</h3>
          <ol>
            {STEPS.map(({ id, label }, i) => (
              <li key={id} className={styles[view.steps[i].state]}>
                <i />
                {label}
                <span>{view.steps[i].note}</span>
              </li>
            ))}
          </ol>
          {real && <RealOrder order={order.state} />}
        </div>

        <dl className={styles.totals}>
          {(
            [
              ["Orders placed", view.placed],
              ["Finished", view.finished],
              ["On the way", view.onTheWay],
              ["Repeats stopped", view.repeats],
              ["Lost", view.lost],
            ] as const
          ).map(([label, n]) => (
            <div key={label}>
              <dt>{label}</dt>
              <dd>{n}</dd>
            </div>
          ))}
        </dl>
      </div>
      <p className={styles.fine}>
        This store, its services and its numbers are invented, and the town runs in your browser, 100 times slower than real computers so
        you can follow it.
        {real && " Your own orders also go through this site’s real back end: Next.js, a queue and MongoDB."}
      </p>
    </div>
  );
}
