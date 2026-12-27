"use client";

import { useEffect, useMemo, useRef, useState, type CSSProperties, type PointerEvent } from "react";
import { KINDS, MAX, PART_IDS, PLANS, type KindId, type PartId, type Unit } from "@/lib/design/content";
import { failures, longNumber, time } from "@/lib/design/format";
import {
  advise,
  apply,
  dbMachines,
  evaluate,
  firstDesign,
  has,
  moreWorkers,
  partText,
  people,
  seedling,
  TAKEOVER_MS,
  type Action,
  type Advice,
  type Design as System,
} from "@/lib/design/model";
import type { Entry } from "@/lib/design/search";
import Card from "./Card";
import styles from "./Design.module.css";
import { inside, measure, place, type Board, type Point } from "./layout";
import { Info, List } from "./Panel";
import { paint, type Colors } from "./traffic";

const STARTING_MS = 950;
/** A finger that rests this long on a card picks it up. A quicker one scrolls the page or presses the card. */
const HOLD_MS = 260;

const FIX: Partial<Record<Advice["action"], string>> = {
  cdn: "Add a CDN",
  server: "Add a server",
  cache: "Add a cache",
  copies: "Add a copy",
  shards: "Add a shard",
  worker: "Add a worker",
  repair: "Repair it",
};
function fixLabel(d: System, advice?: Advice) {
  if (!advice) return Object.keys(d.broken).length ? "Repair it" : "Nothing to fix";
  const { action } = advice;
  if (action === "worker" && d.worker) {
    const n = moreWorkers(d);
    return `Add ${n} machine${n > 1 ? "s" : ""}`;
  }
  if (action === "live" || action === "search" || action === "worker")
    return d[action] ? "Add a machine" : `Add ${partText(d.kind, action).name.toLowerCase()}`;
  return FIX[action];
}

function breakNote(d: System, part: PartId): string {
  const { name, without } = partText(d.kind, part);
  const lower = name.toLowerCase();
  const only = (part === "db" ? dbMachines(d) : d[part as Unit]) < 2;
  switch (part) {
    case "db":
      if (d.copies) return "The main database is down. A copy takes over in a few seconds.";
      return only ? "The only copy of the data is gone." : "One shard is down, and nothing can replace it.";
    case "server":
      return only
        ? "The only server is down. Nobody can use the product."
        : "One server is down. The load balancer sends its work to the others.";
    case "worker":
      return only
        ? `The only machine for ${lower} is down. ${without ?? "Work waits in line."}`
        : `One machine for ${lower} is down. Its work goes back in line.`;
    case "cache":
      return "The cache is gone, so every read now hits the database.";
    case "cdn":
      return "The CDN is down, so the servers send every file.";
    case "search":
      return only ? `${name} is down. ${without}` : `${name} lost a machine. The others answer.`;
    case "live":
      return only ? `${name} is down. ${without}` : `${name} lost a machine. Its users reconnect to the others.`;
    default:
      return `${name}: storage is down. Uploads fail, the rest works.`;
  }
}

const sameDesign = (a: System, b: System) =>
  (Object.keys(a) as (keyof System)[]).every((key) => key === "broken" || a[key] === b[key]) &&
  Object.keys(a.broken).join() === Object.keys(b.broken).join();
function unchangedNote(action: Action) {
  if (action.startsWith("users:")) return "It already has that many users.";
  if (action in PLANS) return "The design is already like that.";
  return MAX[action as Unit] === 1 ? "That is already in the design." : "That is as many as fit here.";
}

export default function Design() {
  const [design, setDesign] = useState(() => firstDesign("ai"));
  const [past, setPast] = useState<System[]>([]);
  const [selected, setSelected] = useState<PartId>();
  const [peek, setPeek] = useState<Action>();
  const [note, setNote] = useState("");
  const [query, setQuery] = useState("");
  const [growing, setGrowing] = useState(false);
  const [starting, setStarting] = useState<Partial<Record<PartId, number>>>({});
  const [moved, setMoved] = useState<Partial<Record<PartId, Point>>>({});
  const [drag, setDrag] = useState<PartId>();
  /** On narrow screens the panel is a sheet over the top or the bottom of the board. */
  const [sheet, setSheet] = useState<"high" | "low">();
  const [size, setSize] = useState<{ board: Board; narrow: boolean; bar: number; tell: number }>();

  const app = useRef<HTMLDivElement>(null);
  const boardBox = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const list = useRef<HTMLDivElement>(null);
  const grabbed = useRef<{ part: PartId; from: Point; offset: Point; held: boolean; moving: boolean }>(undefined);
  const hold = useRef<ReturnType<typeof setTimeout>>(undefined);
  const suppressClick = useRef(false);
  /** One move of the slider is one step back, however many values it passes. */
  const sliding = useRef(false);
  const helped = useRef(new Set<string>());

  const result = evaluate(design);
  const advice = advise(design, result);
  const step = peek ?? (advice && advice.action !== "repair" ? advice.action : undefined);
  const next = useMemo(() => (step && !growing ? apply(design, step) : design), [design, step, growing]);
  const kind = KINDS[design.kind];
  const isBroken = Object.keys(design.broken).length > 0;

  /* ---------- changes ---------- */

  const remember = () => {
    sliding.current = false;
    setPast((p) => [...p.slice(-59), design]);
  };
  /** Shows a new design. Parts that weren't there start up first. */
  const change = (to: System) => {
    const now = Date.now();
    const added = PART_IDS.filter((p) => has(to, p) && !has(design, p));
    if (added.length) setStarting((s) => ({ ...s, ...Object.fromEntries(added.map((p) => [p, now])) }));
    setDesign(to);
    setPeek(undefined);
    if (selected && !has(to, selected)) setSelected(undefined);
  };
  const breakPart = (part: PartId) => {
    remember();
    setNote(breakNote(design, part));
    change(apply(design, `break:${part}`));
  };
  const act = (action: Action) => {
    if (action.startsWith("break:")) return breakPart(action.slice(6) as PartId);
    const to = apply(design, action);
    // Nothing to undo then, so it only says why nothing happens.
    if (sameDesign(to, design)) return setNote(unchangedNote(action));
    remember();
    if (action === "ideal") setNote(`Worked out for ${longNumber(people(design.scale))} users.`);
    else if (action in PLANS) setNote(`${PLANS[action as keyof typeof PLANS].name}, with ${longNumber(people(design.scale))} users.`);
    else setNote(action === "files" && !design.files ? "Files get their own storage and a queue." : "");
    change(to);
  };
  const switchTo = (to: KindId) => {
    setGrowing(false);
    remember();
    setSelected(undefined);
    setPeek(undefined);
    setNote(KINDS[to].hint);
    change(firstDesign(to));
  };
  const choose = (id: Entry["id"]) => {
    setGrowing(false);
    setSheet(undefined);
    if (query) list.current?.scrollTo(0, 0);
    setQuery("");
    if (id.startsWith("kind:")) switchTo(id.slice(5) as KindId);
    else act(id as Action);
  };
  const openPart = (part: PartId) => {
    if (suppressClick.current) {
      suppressClick.current = false;
      return;
    }
    setGrowing(false);
    setNote("");
    if (!has(design, part)) {
      if (step) act(step);
      return;
    }
    setSelected(part);
    setPeek(undefined);
    if (size?.narrow) setSheet(place(size.board, part, moved)[1] > size.board.height / 2 ? "high" : "low");
  };
  const closePart = () => {
    boardBox.current?.querySelector<HTMLElement>(`[data-part=${selected}]`)?.focus({ preventScroll: true });
    setSelected(undefined);
    setSheet(undefined);
  };
  const removePart = () => {
    const unit = (selected === "queue" ? "worker" : selected) as Unit & PartId;
    const { [unit]: _, ...broken } = design.broken;
    remember();
    setNote("");
    setSheet(undefined);
    change({ ...design, [unit]: 0, broken });
  };
  const stepUnit = (unit: Unit, by: 1 | -1) => {
    const to = { ...design, [unit]: design[unit] + by, broken: { ...design.broken } };
    if (!to[unit]) delete to.broken[unit as PartId];
    remember();
    setNote("");
    change(to);
  };
  const toggleBroken = () => {
    if (!selected) return;
    if (!design.broken[selected]) return breakPart(selected);
    const { [selected]: _, ...broken } = design.broken;
    remember();
    setNote("Repaired.");
    change({ ...design, broken });
  };
  const undo = () => {
    const to = past.at(-1);
    if (!to) return;
    sliding.current = false;
    setPast(past.slice(0, -1));
    setNote("");
    change(to);
  };
  const grow = () => {
    if (growing) return setGrowing(false);
    helped.current.clear();
    remember();
    setSheet(undefined);
    setSelected(undefined);
    setNote("");
    change(seedling(design));
    setGrowing(true);
  };

  /* ---------- time ---------- */

  // "Grow to 10M": fixes what needs fixing, then lets more people in. The first time a part is added there is time to read why.
  useEffect(() => {
    if (!growing) return;
    if (!advice && design.scale >= 80) {
      const done = setTimeout(() => setGrowing(false), 0);
      return () => clearTimeout(done);
    }
    const known = !!advice && helped.current.has(advice.action);
    const timer = setTimeout(
      () => {
        if (advice) helped.current.add(advice.action);
        const to = advice ? apply(design, advice.action) : { ...design, scale: Math.min(80, design.scale + 2) };
        const added = PART_IDS.filter((p) => has(to, p) && !has(design, p));
        const now = Date.now();
        if (added.length) setStarting((s) => ({ ...s, ...Object.fromEntries(added.map((p) => [p, now])) }));
        setDesign(to);
      },
      advice ? (known ? 380 : 1500) : 150,
    );
    return () => clearTimeout(timer);
    // advice follows from design.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [growing, design]);

  useEffect(() => {
    const first = Math.min(...Object.values(starting));
    if (first === Infinity) return;
    const timer = setTimeout(
      () => setStarting((s) => Object.fromEntries(Object.entries(s).filter(([, at]) => Date.now() - at < STARTING_MS))),
      Math.max(0, first + STARTING_MS - Date.now()),
    );
    return () => clearTimeout(timer);
  }, [starting]);

  const brokenDb = design.copies ? design.broken.db : undefined;
  useEffect(() => {
    if (!brokenDb) return;
    const timer = setTimeout(
      () => setNote("A copy took over as the main database."),
      Math.max(0, brokenDb + TAKEOVER_MS + 100 - Date.now()),
    );
    return () => clearTimeout(timer);
  }, [brokenDb]);

  /* ---------- the board ---------- */

  useEffect(() => {
    const [a, b] = [app.current!, boardBox.current!];
    const read = () => {
      setMoved({});
      setSize({
        board: measure(b.clientWidth, b.clientHeight, a.offsetWidth),
        narrow: a.offsetWidth <= 1010,
        bar: (a.firstElementChild as HTMLElement).offsetHeight,
        tell: (a.lastElementChild as HTMLElement).offsetHeight,
      });
    };
    const watch = new ResizeObserver(read);
    watch.observe(b);
    return () => watch.disconnect();
  }, []);

  const picture = size && { design, board: size.board, moved };
  const latest = useRef(picture);
  useEffect(() => {
    latest.current = picture;
  });

  const board = size?.board;
  useEffect(() => {
    const c = canvas.current!;
    if (!board) return;
    const ratio = Math.min(devicePixelRatio, 2);
    c.width = board.width * ratio;
    c.height = board.height * ratio;
    const ctx = c.getContext("2d")!;
    const css = getComputedStyle(c);
    const color = (name: string) => css.getPropertyValue(name).trim();
    const colors: Colors = {
      read: color("--read"),
      write: color("--write"),
      line: color("--wire"),
      hot: color("--hot"),
      board: color("--board"),
    };
    const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
    let seen = true;
    let last = -Infinity;
    let frame = 0;
    const loop = (t: number) => {
      frame = requestAnimationFrame(loop);
      if (!seen || document.hidden || !latest.current || (still && t - last < 300)) return;
      last = t;
      paint(ctx, latest.current, colors, css.fontFamily, still ? 0 : t / 1000);
    };
    frame = requestAnimationFrame(loop);
    const watch = new IntersectionObserver((all) => (seen = all.at(-1)!.isIntersecting));
    watch.observe(c);
    return () => {
      cancelAnimationFrame(frame);
      watch.disconnect();
    };
  }, [board]);

  /* ---------- dragging a card ---------- */

  const onPointerDown = (part: PartId) => (e: PointerEvent<HTMLButtonElement>) => {
    suppressClick.current = false;
    // A second finger is for the page.
    if (!board || e.button || !e.isPrimary) return;
    const [x, y] = place(board, part, moved);
    grabbed.current = {
      part,
      from: [e.clientX, e.clientY],
      offset: [x - e.clientX, y - e.clientY],
      held: e.pointerType !== "touch",
      moving: false,
    };
    clearTimeout(hold.current);
    if (e.pointerType === "touch")
      hold.current = setTimeout(() => {
        if (!grabbed.current) return;
        grabbed.current.held = true;
        setDrag(part);
      }, HOLD_MS);
    e.currentTarget.setPointerCapture(e.pointerId);
  };
  const onPointerMove = (e: PointerEvent) => {
    const g = grabbed.current;
    if (!g || !board || !e.isPrimary) return;
    const far = Math.hypot(e.clientX - g.from[0], e.clientY - g.from[1]);
    if (!g.held && far > 8) onPointerUp();
    if (!g.held || (!g.moving && far < 5)) return;
    g.moving = true;
    setDrag(g.part);
    // The last one moved is the last in the list, and lies on top.
    setMoved(({ [g.part]: _, ...others }) => ({ ...others, [g.part]: inside(board, [e.clientX + g.offset[0], e.clientY + g.offset[1]]) }));
  };
  const onPointerUp = () => {
    clearTimeout(hold.current);
    suppressClick.current = !!grabbed.current?.moving;
    grabbed.current = undefined;
    setDrag(undefined);
  };

  // While a finger holds a card, the page must not scroll. React can't say no to that, so this listens by itself.
  useEffect(() => {
    const b = boardBox.current!;
    const stay = (e: TouchEvent) => {
      if (grabbed.current?.held && e.cancelable) e.preventDefault();
    };
    // A long press would open the browser's own menu.
    const menu = (e: MouseEvent) => {
      if (grabbed.current?.held && drag) e.preventDefault();
    };
    b.addEventListener("touchmove", stay, { passive: false });
    b.addEventListener("contextmenu", menu);
    return () => {
      b.removeEventListener("touchmove", stay);
      b.removeEventListener("contextmenu", menu);
    };
  }, [drag]);

  /* ---------- the page ---------- */

  const users = longNumber(people(design.scale));
  let strong = "";
  let rest = "";
  if (note) {
    strong = note;
    if (advice && !result.takingOver && note !== kind.hint) rest = `${advice.why} ${advice.todo}`;
  } else if (advice) [strong, rest] = [advice.why, advice.todo];
  else if (isBroken) [strong, rest] = ["One part is broken, and users don't notice.", "That is what the spare capacity is for."];
  else
    [strong, rest] = [
      "This design holds.",
      people(design.scale) < 1e7
        ? "Add more users or a new feature, or press a part and break it."
        : "Ten million users, no failed requests. Now press a part and break it.",
    ];
  const vars = size && {
    "--cw": `${size.board.cardWidth}px`,
    "--ch": `${size.board.cardHeight}px`,
    "--bar": `${size.bar}px`,
    "--tell": `${size.tell}px`,
  };

  return (
    <div className={styles.playground}>
      <div className={styles.ask}>
        <div>
          <span className={`${styles.label} ${styles.question}`} id="design-kind">
            What are you building?
          </span>
          <div className={styles.kinds} role="group" aria-labelledby="design-kind">
            {(Object.keys(KINDS) as KindId[]).map((id) => (
              <button key={id} aria-pressed={id === design.kind} onClick={() => switchTo(id)}>
                {KINDS[id].name}
              </button>
            ))}
          </div>
        </div>
        <div>
          <div className={styles.users}>
            <label className={styles.label} htmlFor="design-users">
              Daily users
            </label>
            <output htmlFor="design-users">{users}</output>
          </div>
          <input
            id="design-users"
            type="range"
            min={0}
            max={80}
            value={design.scale}
            aria-valuetext={`${users} daily users`}
            onPointerDown={() => (sliding.current = false)}
            onChange={(e) => {
              setGrowing(false);
              setNote("");
              if (!sliding.current) remember();
              sliding.current = true;
              setDesign({ ...design, scale: +e.target.value });
            }}
          />
        </div>
      </div>

      <div className={styles.app} ref={app} style={vars as CSSProperties}>
        <div className={styles.bar}>
          <dl className={styles.numbers}>
            <div>
              <dt>Response</dt>
              <dd className={result.ms > kind.slow ? styles.bad : ""}>{time(result.ms)}</dd>
            </div>
            <div>
              <dt>Failed</dt>
              <dd className={result.failed >= 0.0005 ? styles.bad : ""}>{failures(result.failed)}</dd>
            </div>
            <div>
              <dt>Per second</dt>
              <dd>{Math.round(result.total).toLocaleString("en")}</dd>
            </div>
            <div>
              <dt>Machines</dt>
              <dd>{result.machines}</dd>
            </div>
          </dl>
          <div className={styles.tools}>
            <button className={styles.button} disabled={!Object.keys(moved).length} onClick={() => setMoved({})}>
              Tidy up
            </button>
            <button className={styles.button} disabled={!past.length || growing} onClick={undo}>
              Undo
            </button>
          </div>
        </div>

        <div className={styles.board} ref={boardBox}>
          <canvas ref={canvas} aria-hidden="true" />
          {board &&
            PART_IDS.map((part) => {
              const [x, y] = place(board, part, moved);
              return (
                <Card
                  key={part}
                  part={part}
                  design={design}
                  result={result}
                  next={next}
                  starting={!!starting[part]}
                  selected={selected === part}
                  dragged={drag === part}
                  raised={Object.keys(moved).at(-1) === part}
                  transform={`translate(${Math.round(x - board.cardWidth / 2)}px, ${Math.round(y - board.cardHeight / 2)}px)`}
                  onPress={() => openPart(part)}
                  onPointerDown={onPointerDown(part)}
                  onPointerMove={onPointerMove}
                  onPointerUp={onPointerUp}
                  onPointerCancel={onPointerUp}
                />
              );
            })}
          <button className={`${styles.button} ${styles.corner} ${styles.undo}`} disabled={!past.length || growing} onClick={undo}>
            Undo
          </button>
          <button
            className={`${styles.button} ${styles.corner} ${styles.open}`}
            onClick={() => {
              setSelected(undefined);
              setSheet("high");
            }}
          >
            + Add
          </button>
        </div>

        <div className={`${styles.panel} ${sheet ? styles.shown : ""} ${sheet === "high" ? styles.high : styles.low}`}>
          {selected ? (
            <Info
              key={selected}
              design={design}
              part={selected}
              sheet={!!size?.narrow}
              onBack={closePart}
              onStep={stepUnit}
              onBreak={toggleBroken}
              onRemove={removePart}
            />
          ) : (
            <>
              <div className={styles.find}>
                <input
                  type="text"
                  autoComplete="off"
                  spellCheck={false}
                  placeholder="What do you need?"
                  aria-label="What do you need? Search parts, features and designs"
                  value={query}
                  onChange={(e) => {
                    setQuery(e.target.value);
                    setPeek(undefined);
                    list.current?.scrollTo(0, 0);
                  }}
                  onKeyDown={(e) => {
                    if (e.key === "Escape") setQuery("");
                    if (e.key === "Enter" && query.trim()) list.current?.querySelector<HTMLElement>("[data-id]")?.click();
                  }}
                />
                <button className={styles.button} onClick={() => setSheet(undefined)}>
                  Close
                </button>
              </div>
              <List design={design} advice={advice} query={query} box={list} onChoose={choose} onPeek={(a) => !growing && setPeek(a)} />
            </>
          )}
        </div>

        <div className={styles.tell}>
          <p aria-live={growing ? "off" : "polite"}>
            <b>{strong}</b> {rest}
          </p>
          <div>
            <button
              className={`${styles.button} ${styles.go}`}
              disabled={(!advice && !isBroken) || growing}
              onClick={() => act(advice?.action ?? "repair")}
            >
              {fixLabel(design, advice)}
            </button>
            <button className={`${styles.button} ${styles.grow}`} onClick={grow}>
              {growing ? "Stop" : "Grow to 10M"}
            </button>
          </div>
        </div>
      </div>

      <div className={styles.hint}>
        <p>To move a part, hold it for a moment and then drag it.</p>
        <button disabled={!Object.keys(moved).length} onClick={() => setMoved({})}>
          Tidy up
        </button>
      </div>
      <p className={styles.fine}>
        <i className={styles.key} /> reads and files <i className={`${styles.key} ${styles.write}`} /> writes and jobs. Try typing “slow”,
        “fraud” or “5 million users” in the search box. This is a simple model: it assumes 6 to 120 requests per user a day, depending on
        the product, a peak of three times the average, 2,000 requests a second per server and 2,500 per database. Real systems need their
        own measurements. Waiting times come from queueing theory.
      </p>
    </div>
  );
}
