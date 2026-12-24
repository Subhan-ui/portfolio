"use client";

import { useDeferredValue, useMemo, type PointerEvent, type RefObject } from "react";
import { GROUPS, KINDS, MAX, type PartId, type Unit } from "@/lib/design/content";
import { dbMachines, partText, type Action, type Advice, type Design } from "@/lib/design/model";
import { browse, search, type Entry } from "@/lib/design/search";
import styles from "./Design.module.css";
import Icon from "./icons";

function Item({ entry, best, onChoose }: { entry: Entry; best?: boolean; onChoose: (id: Entry["id"]) => void }) {
  return (
    <button className={`${styles.item} ${best ? styles.best : ""}`} data-id={entry.id} onClick={() => onChoose(entry.id)}>
      <Icon name={entry.icon} />
      <b>{entry.name}</b>
      <small>{entry.line}</small>
      <em>{entry.effect}</em>
    </button>
  );
}

type ListProps = {
  design: Design;
  advice?: Advice;
  query: string;
  box: RefObject<HTMLDivElement | null>;
  onChoose: (id: Entry["id"]) => void;
  /** Shows on the board what an entry would add. */
  onPeek: (action?: Action) => void;
};

/** Everything that can be added, or what fits the words in the search box. */
export function List({ design, advice, query, box, onChoose, onPeek }: ListProps) {
  // Each entry is worked out by trying it, so typing and "Grow to 10M" don't wait for the list.
  const shown = useDeferredValue(design);
  const suggested = useDeferredValue(advice);
  const typed = query.trim();
  const all = useMemo(() => (typed ? undefined : browse(shown, suggested)), [shown, suggested, typed]);
  const found = useMemo(() => (typed ? search(shown, typed, suggested) : []), [shown, suggested, typed]);

  const peek = (e: PointerEvent) => {
    if (e.pointerType === "touch") return;
    const id = (e.target as Element).closest<HTMLElement>("[data-id]")?.dataset.id;
    onPeek(id && !id.includes(":") ? (id as Action) : undefined);
  };

  return (
    <div className={styles.list} ref={box} onPointerOver={peek} onPointerLeave={() => onPeek()}>
      {all?.best && (
        <>
          <h3>Best next step</h3>
          <Item entry={all.best} best onChoose={onChoose} />
        </>
      )}
      {all?.groups.map((entries, g) => (
        <div key={GROUPS[g]}>
          <h3>{GROUPS[g]}</h3>
          {entries.map((e) => (
            <Item key={e.id} entry={e} onChoose={onChoose} />
          ))}
        </div>
      ))}
      {typed && found.length > 0 && (
        <>
          <h3>{found.length === 1 ? "1 match" : `${found.length} matches`}</h3>
          {found.map((e, i) => (
            <Item key={e.id} entry={e} best={!i} onChoose={onChoose} />
          ))}
        </>
      )}
      {typed && !found.length && (
        <p className={styles.none}>Nothing matches that. Try “slow”, “uploads”, “safe”, “break the cache” or a number of users.</p>
      )}
    </div>
  );
}

const STEPPERS: Partial<Record<PartId, [unit: Unit, label: string][]>> = {
  db: [
    ["shards", "Shards"],
    ["copies", "Copies of each"],
  ],
  server: [["server", "Machines"]],
  worker: [["worker", "Machines"]],
  search: [["search", "Machines"]],
  live: [["live", "Machines"]],
  lb: [["server", "Servers"]],
  queue: [["worker", "Workers"]],
};

type InfoProps = {
  design: Design;
  part: PartId;
  /** The panel lies over the board and closes, instead of going back to the list. */
  sheet: boolean;
  onBack: () => void;
  onStep: (unit: Unit, by: 1 | -1) => void;
  onBreak: () => void;
  onRemove: () => void;
};

/** What the chosen part does, and the buttons to grow, break or remove it. */
export function Info({ design, part, sheet, onBack, onStep, onBreak, onRemove }: InfoProps) {
  const text = partText(design.kind, part);
  const { core } = KINDS[design.kind];
  const least = (unit: Unit) => (unit === "server" || unit === "shards" || core[unit] ? 1 : 0);
  const breakable = part !== "users" && part !== "lb" && part !== "queue";
  const machines = part === "db" ? dbMachines(design) : breakable ? design[part] : 1;
  const removable = breakable ? part !== "server" && part !== "db" && !core[part] : part === "queue" && !core.worker;

  let breakLabel = machines > 1 ? "Break one" : "Break it";
  if (part === "db" && machines > 1) breakLabel = "Break the main one";
  if (design.broken[part]) breakLabel = "Repair it";

  return (
    <div className={styles.info}>
      <header>
        <Icon name={part} />
        <h3>{text.name}</h3>
        <button className={`${styles.button} ${styles.back}`} onClick={onBack}>
          {sheet ? "Close" : "Back"}
        </button>
      </header>
      <p>{text.about}</p>
      <p className={styles.tradeoff}>{text.tradeoff}</p>
      {STEPPERS[part]?.map(([unit, label]) => (
        <div className={styles.stepper} key={unit}>
          <span>{label}</span>
          <button
            className={styles.button}
            aria-label={`Remove one: ${label}`}
            disabled={design[unit] <= least(unit)}
            onClick={() => onStep(unit, -1)}
          >
            −
          </button>
          <b>{design[unit]}</b>
          <button
            className={styles.button}
            aria-label={`Add one: ${label}`}
            disabled={design[unit] >= MAX[unit]}
            onClick={() => onStep(unit, 1)}
          >
            +
          </button>
        </div>
      ))}
      <footer>
        {breakable && (
          <button className={styles.button} onClick={onBreak}>
            {breakLabel}
          </button>
        )}
        {removable && (
          <button className={styles.button} onClick={onRemove}>
            Remove
          </button>
        )}
      </footer>
    </div>
  );
}
