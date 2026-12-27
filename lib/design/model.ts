import { CAPACITY, KINDS, MAX, PARTS, PLANS, type KindId, type PartId, type PlanId, type Unit } from "./content.ts";

/** A system that a visitor has put together. */
export type Design = Record<Unit, number> & {
  kind: KindId;
  /** The place on the slider, from 0 for 1,000 users a day to 80 for ten million. */
  scale: number;
  /** When a part broke, in ms. Only one of its machines breaks. */
  broken: Partial<Record<PartId, number>>;
};

export type Action = Unit | PlanId | "repair" | `break:${PartId}` | `users:${number}`;

/** Above this share of its capacity a part counts as busy. */
export const BUSY = 0.75;
const PEAK = 3;
/** How long a copy needs to take over as the main database. */
export const TAKEOVER_MS = 3500;

const BARE: Record<Unit, number> = { server: 1, cdn: 0, cache: 0, copies: 0, shards: 1, worker: 0, search: 0, live: 0, files: 0 };

/** Which load a unit brings down. */
export const LOAD: Partial<Record<Action, "server" | "worker" | "search" | "live" | "db">> = {
  server: "server",
  worker: "worker",
  search: "search",
  live: "live",
  copies: "db",
  shards: "db",
};

export const partText = (kind: KindId, part: PartId) => KINDS[kind].parts[part] ?? PARTS[part];

/** Users a day, rounded to two figures. */
export function people(scale: number) {
  const n = 1000 * 10 ** (scale / 20);
  const step = 10 ** (Math.floor(Math.log10(n)) - 1);
  return Math.round(n / step) * step;
}

export const capacity = (d: Design, unit: Unit | "db") => KINDS[d.kind].capacity[unit as Unit] ?? CAPACITY[unit]!;

export function has(d: Design, part: PartId) {
  if (part === "users" || part === "server" || part === "db") return true;
  if (part === "lb") return d.server > 1;
  if (part === "queue") return d.worker > 0;
  return d[part] > 0;
}

/** Machines that still work. */
export const working = (d: Design, unit: "server" | "worker" | "search" | "live") => d[unit] - (d.broken[unit] ? 1 : 0);

export const dbMachines = (d: Design) => d.shards * (1 + d.copies);

/**
 * Average time in ms for a job, with its wait in line. A machine that takes 20 ms for a request and handles 2,000 a second
 * works on 40 at once, so that many places serve the line (Sakasegawa's approximation). Past its capacity the line keeps growing.
 */
export function lineTime(job: number, load: number, machines: number, perSecond: number) {
  const c = machines * Math.max(1, (perSecond * job) / 1000);
  const r = Math.min(load, 0.985);
  return job * (1 + r ** (Math.sqrt(2 * (c + 1)) - 1) / (c * (1 - r))) + (load > 1 ? Math.min(2500, (load - 1) * 1500) : 0);
}
/** Share of the requests that a part can't answer. */
const refused = (load: number) => (load > 1 ? 1 - 1 / load : 0);

export type Result = ReturnType<typeof evaluate>;

/** What happens in a design at the busiest time of the day. */
export function evaluate(d: Design, now = Date.now()) {
  const k = KINDS[d.kind];
  const { broken } = d;
  const load = (work: number, unit: "server" | "worker" | "search" | "live") => {
    if (!d[unit]) return 0;
    const n = working(d, unit);
    return n ? work / (n * capacity(d, unit)) : Infinity;
  };

  // The traffic, in requests a second.
  const total = (people(d.scale) * k.requests * PEAK) / 86_400;
  const files = total * k.files;
  const rest = total - files;
  const positions = rest * (k.positions ?? 0);
  const core = rest - positions;
  /** Positions go to their own servers if there are any. */
  const far = d.live && k.positions ? positions : 0;
  const near = positions - far;
  const dynamic = rest - far;
  const cdn = d.cdn && !broken.cdn;
  const cache = d.cache && !broken.cache;
  const finds = d.search ? core * k.finds : 0;
  const connections = d.live && !k.positions ? people(d.scale) * k.open : 0;
  const jobs = core * (k.jobs + (d.files ? k.uploadJobs : 0)) * (cache && k.wait ? 0.8 : 1);

  // Servers.
  const origin = files * (cdn ? 0.04 : 1);
  const work = dynamic + origin * 0.5 + (d.worker ? 0 : jobs * k.jobCost);
  const server = load(work, "server");
  const servers = working(d, "server");

  // Database. A broken main one costs only its own shard a machine.
  const reads = core * k.reads - Math.min(finds, core * k.reads * 0.3);
  const writes = core * (1 - k.reads) + near;
  const misses = reads * (cache ? 1 - k.hit : 1);
  const copies = d.copies - (broken.db ? 1 : 0);
  const dbGone = copies < 0;
  const shardWrites = (core * (1 - k.reads) * k.writeCost + near) / d.shards;
  const shardReads = misses / d.shards;
  const dbCapacity = capacity(d, "db");
  const shardLoad = (n: number) =>
    n > 0 ? Math.max(shardWrites / dbCapacity, (shardWrites * 0.5 + shardReads / n) / dbCapacity) : (shardWrites + shardReads) / dbCapacity;
  const healthy = shardLoad(d.copies);
  const hurt = shardLoad(copies);
  const db = broken.db ? Math.max(healthy, hurt) : healthy;
  const one = 1 / d.shards;
  const takingOver = !!(broken.db && d.copies && now - broken.db < TAKEOVER_MS);

  const worker = load(jobs, "worker");
  const search = load(finds, "search");
  const live = load(far || connections, "live");

  // Requests that fail.
  const serverFails = servers ? refused(server) : 1;
  const dbFails = Math.min(1, refused(healthy) * (1 - one) + (dbGone ? one : refused(hurt) * one) + (takingOver ? (1 - k.reads) * one : 0));
  const toDb = (misses + writes) / dynamic;
  const extra =
    (refused(search) * k.finds * core) / dynamic +
    (far ? 0 : refused(live) * 0.1) +
    (broken.files ? k.uploadJobs : 0) +
    (k.wait && !working(d, "worker") ? jobs / dynamic : 0);
  const viaServers = (origin + dynamic) / total;
  const failed =
    viaServers * (1 - (1 - serverFails) * (1 - (Math.min(1, dbFails * toDb + extra) * dynamic) / (origin + dynamic))) +
    (refused(live) * far) / total;

  // How long an answer takes.
  const serverTime = servers ? lineTime(20, server, servers, capacity(d, "server")) : 3000;
  const dbTime = lineTime(8, healthy, 1, dbCapacity) * (1 - one) + lineTime(8, dbGone ? healthy : hurt, 1, dbCapacity) * one;
  const searchTime = d.search ? k.finds * lineTime(25, Math.min(search, 9), Math.max(1, working(d, "search")), capacity(d, "search")) : 0;
  const waitTime = k.wait ? lineTime(k.wait, Math.min(worker, 9), Math.max(1, working(d, "worker")), capacity(d, "worker")) : 0;
  const ms = Math.min(9000, 30 + serverTime + toDb * dbTime + (1 - toDb) + searchTime + waitTime);

  return {
    total,
    files,
    dynamic,
    origin,
    far,
    work,
    jobs,
    finds,
    connections,
    reads,
    writes,
    misses,
    load: { server, db, worker, search, live },
    writeLoad: shardWrites / dbCapacity,
    dbGone,
    takingOver,
    failed,
    ms,
    machines: d.server + d.worker + d.search + d.live + dbMachines(d) + d.cache + (d.server > 1 ? 1 : 0),
  };
}

const percent = (v: number) => `${Math.round(v * 100)}%`;
/** Workers are added a fifth at a time. */
export const moreWorkers = (d: Design) => Math.max(1, Math.floor(d.worker * 0.2));

export type Advice = { action: Unit | "repair"; why: string; todo: string };

/** The one best next step, with the reason. Nothing if the design holds. */
export function advise(d: Design, m = evaluate(d)): Advice | undefined {
  const k = KINDS[d.kind];
  const { load } = m;
  const name = (part: PartId) => partText(d.kind, part).name;
  const matters = people(d.scale) >= 100_000 || k.safe;
  const step = (action: Advice["action"], why: string, todo: string): Advice => ({ action, why, todo });

  if (Object.keys(d.broken).length && (m.failed > 0.001 || m.ms > k.slow || load.worker > 1))
    return step("repair", "Something is broken and the rest can't cover for it.", "Repair it.");

  if (k.positions && !d.live && (load.server > BUSY || load.db > BUSY))
    return step(
      "live",
      load.db > 1 ? "The database is overloaded." : "The system is getting full.",
      "Most of the traffic is phones saying where they are. Only the latest position matters, so keep those in memory.",
    );

  if (load.server > BUSY) {
    const why =
      load.server > 1
        ? `The servers get ${load.server >= 1.95 ? `${load.server.toFixed(1)} times` : `${percent(load.server)} of`} the work they can handle.`
        : `The servers are ${percent(load.server)} busy, with little room for a sudden rise.`;
    if (!d.cdn && m.origin * 0.5 > m.work * 0.25)
      return step("cdn", why, "Much of it is images and files, so let a content delivery network (CDN) send those.");
    if (!d.worker && m.jobs * k.jobCost > m.work * 0.25)
      return step("worker", why, "Much of it is slow work, so put that in a queue and let workers do it.");
    if (d.server < MAX.server)
      return step("server", why, d.server === 1 ? "Add a second one, with a load balancer to share the work." : "Add another.");
  }
  if (load.live > BUSY && d.live < MAX.live) return step("live", `${name("live")}: ${percent(load.live)} busy.`, "Add another machine.");
  if (load.search > BUSY && d.search < MAX.search)
    return step("search", `${name("search")}: ${percent(load.search)} busy.`, "Add another machine.");
  if (load.worker > BUSY && k.wait && !d.cache)
    return step(
      "cache",
      `The model servers are ${percent(load.worker)} busy.`,
      "Many questions repeat, so keep those answers instead of writing them again.",
    );
  if (load.worker > BUSY && d.worker < MAX.worker)
    return step(
      "worker",
      load.worker > 1 ? "Jobs arrive faster than they are finished." : `${name("worker")}: ${percent(load.worker)} busy.`,
      (k.wait ? "People wait longer for each answer. " : "Nothing is lost, but the line grows. ") +
        (moreWorkers(d) > 1 ? `Add ${moreWorkers(d)} more machines.` : "Add another machine."),
    );
  if (load.db > BUSY) {
    const why = `The ${d.kind === "pay" ? "ledger" : "database"} is ${load.db > 1 ? "overloaded" : `${percent(load.db)} busy`}.`;
    if (!d.cache && m.reads > m.writes && k.hit > 0.4 && m.misses > m.writes * 0.8)
      return step("cache", why, "Most requests only read, so keep common answers in a cache.");
    if (m.writeLoad > BUSY * 0.72 && d.shards < MAX.shards)
      return step("shards", why, "It is mostly writes, and copies can't share those. Split the data across another shard.");
    if (d.copies < MAX.copies) return step("copies", why, "Add a copy that answers reads.");
    if (d.shards < MAX.shards) return step("shards", why, "Split the data across another shard.");
  }
  if (matters && d.server < 2)
    return step("server", "It is fast enough, but one broken server would take everything down.", "Add a second one.");
  if (matters && !d.copies)
    return step(
      "copies",
      k.safe ? "Money data must never live in one place." : "It is fast enough, but the data lives in one place.",
      "Add a copy that can take over.",
    );
}

/** Adds machines until the load is comfortable again. Changes d. */
function fit(d: Design, units: Unit[]) {
  for (const unit of units) while (d[unit] < MAX[unit] && evaluate(d).load[LOAD[unit]!] > BUSY) d[unit]++;
}

/** The smallest design that still has the features of d. */
function smallest(d: Design): Design {
  return { ...d, ...BARE, ...KINDS[d.kind].core, search: d.search ? 1 : 0, live: d.live ? 1 : 0, files: d.files, broken: {} };
}

const isPlan = (a: string): a is PlanId => a in PLANS;

/** The design after an action. d stays as it is. */
export function apply(d: Design, action: Action, now = Date.now()): Design {
  if (action === "repair") return { ...d, broken: {} };
  if (action.startsWith("break:")) return { ...d, broken: { ...d.broken, [action.slice(6)]: now } };
  if (action.startsWith("users:")) return { ...d, scale: +action.slice(6) };
  if (action === "ideal") {
    let next = smallest(d);
    if (next.files && !next.worker) next.worker = 1;
    for (let i = 0; i < 150; i++) {
      const advice = advise(next);
      if (!advice) break;
      next = apply(next, advice.action);
    }
    return next;
  }
  if (isPlan(action)) {
    const next = smallest(d);
    const { worker } = next;
    Object.assign(next, PLANS[action].has);
    next.worker = Math.max(worker, next.worker);
    if (action !== "one") fit(next, [...PLANS[action].grows, ...(["worker", "search", "live"] as const).filter((u) => next[u])]);
    return next;
  }
  const next = { ...d };
  const unit = action as Unit;
  if (unit === "files") {
    next.files = 1;
    next.worker ||= 1;
    fit(next, ["worker"]);
    return next;
  }
  const first = !next[unit];
  next[unit] = Math.min(MAX[unit], next[unit] + (unit === "worker" ? moreWorkers(next) : 1));
  if (first && LOAD[unit]) fit(next, [unit]);
  return next;
}

export function create(kind: KindId, scale: number, units: Partial<Record<Unit, number>> = {}): Design {
  return { kind, scale, ...BARE, ...KINDS[kind].core, ...units, broken: {} };
}

/** 10,000 users a day. */
const SMALL = 20;
/** What a visitor sees on choosing a product: one of each part, which is enough to start with. */
export function firstDesign(kind: KindId): Design {
  const d = create(kind, SMALL, KINDS[kind].start);
  if (d.files) d.worker ||= 1;
  return d;
}

/** Where "Grow to 10M" starts: the same product and features, small. */
export function seedling(d: Design): Design {
  const s = create(d.kind, SMALL, { search: d.search ? 1 : 0, live: d.live ? 1 : 0, files: d.files });
  if (s.files) s.worker ||= 1;
  return s;
}
