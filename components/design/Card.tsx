import type { PointerEventHandler } from "react";
import { KINDS, type PartId } from "@/lib/design/content";
import { count, loadOf, longNumber, shortNumber } from "@/lib/design/format";
import { BUSY, dbMachines, has, partText, people, type Design, type Result } from "@/lib/design/model";
import styles from "./Design.module.css";
import Icon from "./icons";

/** What a card says about its part: a line, how busy it is, and a number. */
function facts(d: Design, m: Result, part: PartId): [line: string, load: number, figure: string] {
  const rate = (n: number) => `${shortNumber(n)}/s`;
  const { load } = m;
  switch (part) {
    case "users":
      return [`${longNumber(people(d.scale))} a day`, 0, rate(m.total)];
    case "cdn":
      return ["Near each user", 0, rate(m.files)];
    case "lb":
      return ["Shares the work", 0, rate(m.dynamic + (d.cdn && !d.broken.cdn ? 0 : m.origin))];
    case "server":
      return [count(d.server, "machine"), load.server, loadOf(load.server)];
    case "cache":
      return ["In memory", 0, loadOf(KINDS[d.kind].hit)];
    case "db": {
      const l = m.dbGone && d.shards === 1 ? Infinity : load.db;
      const line =
        d.copies || d.shards > 1 ? `${count(d.shards, "shard")}, ${d.copies === 1 ? "1 copy" : `${d.copies} copies`}` : "1 machine";
      return [line, l, loadOf(l)];
    }
    case "queue":
      return [load.worker > 1 ? "Line is growing" : "Jobs wait here", load.worker > 1 ? 1 : 0, rate(m.jobs)];
    case "worker":
      return [count(d.worker, "machine"), load.worker, loadOf(load.worker)];
    case "search":
      return [count(d.search, "machine"), load.search, loadOf(load.search)];
    case "live":
      return [count(d.live, "machine"), load.live, loadOf(load.live)];
    case "files":
      return ["Grows by itself", 0, rate(m.jobs)];
  }
}

const GHOST_LINES: Partial<Record<PartId, string>> = {
  lb: "Second server",
  queue: "For slow work",
  worker: "For slow work",
  cache: "Common answers",
  cdn: "Sends the files",
};

type Props = {
  part: PartId;
  design: Design;
  result: Result;
  /** The design as it would be after the suggested step. */
  next: Design;
  starting: boolean;
  selected: boolean;
  dragged: boolean;
  /** Lies over the cards that it overlaps. */
  raised: boolean;
  onPress: () => void;
  onPointerDown: PointerEventHandler<HTMLButtonElement>;
  onPointerMove: PointerEventHandler<HTMLButtonElement>;
  onPointerUp: PointerEventHandler<HTMLButtonElement>;
  onPointerCancel: PointerEventHandler<HTMLButtonElement>;
  transform: string;
};

/** One part on the board. A part that isn't there yet, but would help, shows as an outline. */
export default function Card({ part, design, result, next, starting, selected, dragged, raised, onPress, transform, ...pointer }: Props) {
  const there = has(design, part);
  if (!there && !has(next, part)) return null;
  const ghost = !there;
  const text = partText(design.kind, part);
  const [line, load, figure] = facts(design, result, part);
  const broken = there && !!design.broken[part];
  const machines = part === "db" ? dbMachines(design) : part === "users" || part === "lb" || part === "queue" ? 1 : design[part] || 1;

  let status = part === "users" ? "Peak" : "Running";
  if (load > BUSY) status = "Busy";
  if (load > 1) status = "Too busy";
  if (broken) status = machines > 1 ? "1 down" : "Down";
  if (starting) status = "Starting";
  if (ghost) status = "Add it";

  const classes = [
    styles.card,
    ghost ? styles.ghost : machines > 2 ? styles.three : machines > 1 ? styles.two : "",
    there && (broken || load > BUSY) ? styles.hot : "",
    starting ? styles.new : "",
    there && !has(next, part) ? styles.leaving : "",
    raised ? styles.raised : "",
    dragged ? styles.dragged : "",
  ];
  return (
    <button className={classes.join(" ")} data-part={part} aria-pressed={selected} style={{ transform }} onClick={onPress} {...pointer}>
      <Icon name={part} />
      <b>{text.name}</b>
      <small>{ghost ? (GHOST_LINES[part] ?? "New service") : (text.line ?? line)}</small>
      <span className={styles.status}>
        {status}
        {!ghost && !starting && status !== "Down" && <em>{figure}</em>}
      </span>
    </button>
  );
}
