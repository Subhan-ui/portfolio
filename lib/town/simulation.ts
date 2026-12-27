import {
  DOORS,
  HOMES_X,
  HOMES_Z,
  isService,
  PLACE_IDS,
  roadBetween,
  SERVICE_IDS,
  SERVICES,
  SOURCE_IDS,
  SOURCES,
  SPOTS,
  STEPS,
  STREET_X,
  type Experiment,
  type PlaceId,
  type ServiceId,
  type SourceId,
  type StepId,
} from "./content.ts";

/**
 * The town without its picture: an order reaches Intake, then Orders, which tells Stock, Payments and Messages at the same
 * time. Stock passes it to Delivery, and Delivery tells Reports. Each service has its own queue.
 */
export type Vec = { x: number; y: number; z: number };
type Walk = { path: Vec[]; length: number; done: number; speed: number; then: () => void };

export type Order = {
  id: number;
  mine: boolean;
  from: SourceId;
  /** Which home it goes to. */
  home: number;
  at: number;
  /** How long after `at` each step was done, in seconds. */
  done: Partial<Record<StepId, number>>;
  /** How long it waited in line for a step, in seconds. */
  waited: Partial<Record<ServiceId, number>>;
};
export type Parcel = {
  order: Order;
  to: ServiceId;
  /** Straight from its source, not checked yet. */
  raw: boolean;
  pos: Vec;
  walk?: Walk;
  /** Being worked on, out of sight. */
  inside: boolean;
  /** When it joined the line. */
  since: number;
  until: number;
};
export type Place = {
  on: boolean;
  workers: number;
  queue: Parcel[];
  busy: Parcel[];
  /** How bright the windows are, and how far the walls have gone dark. */
  lit: number;
  dim: number;
  done: number;
};
export type Van = { pos: Vec; load: Order[]; running: boolean; trip: number; walk?: Walk; leavesAt: number };
/** A parcel on its way from a van to a door. The visitor's own stays there until they order again. */
export type Drop = { order: Order; t: number; place: number; from: Vec };

/** What a service gets: the item itself on its way to a van, or only a note about the order. */
export const carriesItem = (to: ServiceId) => to === "intake" || to === "orders" || to === "stock" || to === "ship";

export const MAX_WORKERS = 4;
/** With this many orders on the way the sources wait. */
const FULL = 130;
const JOB_SECONDS = 0.62;
/** The town is this many times slower than the computers it shows. */
const SLOWER = 100;
/** Seconds in the town, as the milliseconds that they stand for. */
export const realMs = (seconds: number) => Math.max(1, Math.round((seconds * 1000) / SLOWER));
/** Orders a second, for each kind of day. */
const RATES = [0.17, 0.55, 0.85];
const PARCEL_SPEED = 6;
/** How far from the middle of a building parcels go round it. */
const EDGE = 2.85;
/** How long a parcel flies from the van to the door. */
export const DROP_SECONDS = 0.5;
const DEPOT: Vec = { x: 9.3, y: 0.05, z: -8.2 };

const vec = (x: number, y: number, z: number): Vec => ({ x, y, z });
const distance = (a: Vec, b: Vec) => Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);
const remove = <T>(list: T[], item: T) => void list.splice(list.indexOf(item), 1);

function walk(on: { pos: Vec; walk?: Walk }, path: Vec[], speed: number, then: () => void) {
  let length = 0;
  for (let i = 1; i < path.length; i++) length += distance(path[i], path[i - 1]);
  on.walk = { path, length, done: 0, speed, then };
}

/** Where the nth parcel in a queue lies, on the tray in front of its building. The first is the closest to the door. */
function slot(id: ServiceId, n: number): Vec {
  const [x, z] = SPOTS[id];
  const i = Math.min(n, 31);
  return vec(x + 0.95 + (i % 4) * 0.47, 0.25 + Math.floor(i / 8) * 0.4, z + 2.1 + (Math.floor(i / 4) % 2) * 0.45);
}

/** Where a parcel lies at its door. The visitor's own lies beside them, in sight from every side. */
export const doorSpot = ({ order, place }: Drop): Vec =>
  vec(HOMES_X - 1.35, 0.32 + (place % 3) * 0.4, HOMES_Z[order.home] + 1.15 + (order.mine ? 0.5 : place > 2 ? 0.45 : 0));

export class Simulation {
  clock = 0;
  traffic = 0;
  placed = 0;
  finished = 0;
  /** Copies that Intake stopped. */
  repeats = 0;
  /** The orders on the way. */
  orders = new Set<Order>();
  /** The visitor's own last order. */
  mine?: Order;
  selected: PlaceId = "intake";
  message = "Every parcel is an order. Press a building to control it.";

  readonly sources = SOURCES;
  readonly places: Record<PlaceId, Place>;
  readonly parcels: Parcel[] = [];
  readonly vans: Van[] = Array.from({ length: 8 }, () => ({ pos: { ...DEPOT }, load: [], running: false, trip: 0, leavesAt: 0 }));
  readonly drops: Drop[] = [];
  /** How long the person at each door keeps cheering. */
  readonly joy = HOMES_Z.map(() => 0);
  /** Called when a customer gets a message. */
  onMessage?: (mine: boolean) => void;

  private readonly random: () => number;
  private nextOrder = 0;
  private nextVan = 0;
  private saidAt = 0;
  private turn = 0;
  private outbox: Order[] = [];
  private later: { at: number; run: () => void }[] = [];

  constructor(random = Math.random) {
    this.random = random;
    this.places = Object.fromEntries(
      PLACE_IDS.map((id) => [id, { on: true, workers: 1, queue: [], busy: [], lit: 0, dim: 0, done: 0 }]),
    ) as unknown as Record<PlaceId, Place>;
  }

  name(id: PlaceId) {
    return isService(id) ? SERVICES[id].name : this.sources[id].name;
  }
  about(id: PlaceId) {
    return isService(id) ? SERVICES[id].about : this.sources[id].about;
  }
  open() {
    return SOURCE_IDS.filter((id) => this.places[id].on);
  }
  /** Services that are off. */
  off() {
    return SERVICE_IDS.filter((id) => !this.places[id].on);
  }

  /** Orders that wait for a step while nothing carries them there. The town never loses one, and this would show it. */
  lost() {
    const key = (order: Order, step: StepId) => `${order.id} ${step}`;
    const coming = new Set(this.parcels.map((p) => key(p.order, p.to)));
    for (const order of [...this.outbox, ...this.vans.flatMap((v) => v.load), ...this.drops.map((d) => d.order)])
      coming.add(key(order, "home"));
    const isLost = (o: Order) =>
      STEPS.some(({ id, after }) => o.done[id] === undefined && (!after || o.done[after] !== undefined) && !coming.has(key(o, id)));
    return [...this.orders].filter(isLost).length;
  }

  /**
   * Where the visitor's own item is: on the road, in line, in a building, in a van or at their door. The notes that go to
   * Payments, Messages and Reports are never it. Nothing once it has been at the door for a while.
   */
  whereIsMine(): { at: "road" | "van" | "door"; pos: Vec } | undefined {
    const { mine } = this;
    if (!mine) return;
    const drop = this.drops.find((d) => d.order === mine);
    if (drop) return drop.t < 4 ? { at: "door", pos: doorSpot(drop) } : undefined;
    const van = this.vans.find((v) => v.load.includes(mine));
    if (van) return { at: "van", pos: van.pos };
    // Delivery has it, and no van is free yet.
    if (mine.done.ship !== undefined) return { at: "van", pos: DEPOT };
    const step = SERVICE_IDS.find((id) => carriesItem(id) && mine.done[id] === undefined);
    const parcel = this.parcels.find((p) => p.order === mine && p.to === step);
    return parcel && { at: "road", pos: parcel.pos };
  }

  /** Runs the town for a while before anyone sees it. */
  warmUp(seconds = 14) {
    for (let i = 0; i < 30 * seconds; i++) this.tick(1 / 30);
    this.saidAt = this.clock;
  }

  /* ---------- what a visitor can do ---------- */

  /** Places the visitor's own order. It comes from the chosen source, or from each open one in turn. */
  placeOrder(): SourceId {
    if (!this.open().length) this.setPower("web", true);
    const open = this.open();
    const { selected } = this;
    const from = !isService(selected) && this.places[selected].on ? selected : open[this.turn++ % open.length];
    this.addOrder(from, true);
    this.say(
      `Yours is the big orange parcel, from: ${this.name(from)}. ${
        this.places.intake.on ? "Follow it through the town." : "It will wait safely until Intake is back."
      }`,
    );
    return from;
  }

  toggle(id: PlaceId) {
    this.setPower(id, !this.places[id].on);
  }

  addWorker(id: PlaceId) {
    const place = this.places[id];
    if (!isService(id) || place.workers >= MAX_WORKERS) return;
    place.workers++;
    this.say(`${this.name(id)} now has ${place.workers} workers, so it handles ${place.workers} orders at once and its line gets shorter.`);
  }

  setTraffic(traffic: number) {
    this.traffic = traffic;
    this.nextOrder = 0;
    if (traffic === 2) this.say("A sale starts. Watch the queues, and add workers where they grow.");
  }

  experiment(id: Experiment) {
    const { places } = this;
    switch (id) {
      case "msg":
      case "stock":
        this.selected = id;
        if (!places[id].on) return this.setPower(id, true);
        this.repair();
        if (!this.traffic) this.setTraffic(1);
        return this.setPower(id, false);
      case "twice": {
        this.repair();
        places.market.on = true;
        places.intake.workers = Math.max(3, places.intake.workers);
        this.selected = "intake";
        this.sendAgain(this.addOrder("market", true));
        return this.say("The marketplace is sending the same order twice. Watch Intake.");
      }
      case "one": {
        const many = this.open().length > 1;
        for (const s of SOURCE_IDS) places[s].on = s === "web" || !many;
        this.selected = "intake";
        this.setTraffic(many ? 0 : 1);
        return this.say(
          many
            ? "Only the website sends orders now. Press again to open all six."
            : "Six sources feed one intake again. Watch its queue grow, then add workers, one service at a time.",
        );
      }
      case "reset":
        this.repair();
        for (const p of Object.values(places)) p.workers = Math.max(p.workers, p.queue.length > 4 ? 3 : 1);
        for (const s of SOURCE_IDS) places[s].on = true;
        this.setTraffic(0);
        return this.say("Everything is back on. The queues are emptying.");
    }
  }
  /** Whether an experiment is running, for its button. */
  isRunning(id: Experiment) {
    if (id === "msg" || id === "stock") return !this.places[id].on;
    return id === "one" && this.open().join() === "web";
  }

  private repair() {
    for (const id of SERVICE_IDS) this.places[id].on = true;
  }

  private setPower(id: PlaceId, on: boolean) {
    const place = this.places[id];
    if (place.on === on) return;
    place.on = on;
    if (!on) {
      // Work that was started goes back in line.
      for (let p = place.busy.pop(); p; p = place.busy.pop()) {
        p.inside = false;
        p.walk = undefined;
        place.queue.unshift(p);
      }
      return this.say(isService(id) ? SERVICES[id].off : `${this.name(id)} is closed. Orders already sent carry on.`);
    }
    if (isService(id)) {
      const n = place.queue.length;
      return this.say(n > 1 ? `${this.name(id)} is back, and working through ${n} waiting jobs.` : `${this.name(id)} is back.`);
    }
    const n = this.open().length;
    this.say(
      n === 1
        ? `${this.name(id)} is open.`
        : `${this.name(id)} is open. ${n} sources now feed one intake, and nothing behind it had to change.`,
    );
  }

  /* ---------- orders ---------- */

  private say(message: string) {
    this.message = message;
    this.saidAt = this.clock;
  }

  private addOrder(from: SourceId, mine: boolean): Order {
    const order: Order = {
      id: ++this.placed,
      mine,
      from,
      home: Math.floor(this.random() * HOMES_Z.length),
      at: this.clock,
      done: {},
      waited: {},
    };
    this.orders.add(order);
    if (mine) this.mine = order;
    this.places[from].lit = 1;
    this.send(from, "intake", order, true);
    return order;
  }

  /** Someone else's order, from a source chosen by its share of the traffic. */
  private addStrangersOrder() {
    if (this.orders.size >= FULL) return;
    const open = this.open();
    let n = this.random() * this.share(open);
    const from = open.find((id) => (n -= this.sources[id].share) <= 0);
    if (!from) return;
    const order = this.addOrder(from, false);
    if ((from === "market" || from === "app") && this.random() < 0.14) this.sendAgain(order);
  }
  private share(ids: SourceId[]) {
    return ids.reduce((sum, id) => sum + this.sources[id].share, 0);
  }
  private sendAgain(order: Order) {
    this.later.push({
      at: this.clock + 1.1,
      run: () => {
        this.places[order.from].lit = 1;
        this.send(order.from, "intake", order, true);
      },
    });
  }

  /** A parcel leaves one place and joins the queue of the next. */
  private send(from: PlaceId, to: ServiceId, order: Order, raw = false) {
    const path = roadBetween(from, to).map(([x, z]) => vec(x, 0.16, z));
    // A source hands its parcel over at its front.
    if (raw) path[0].x += 1.25;
    // It goes round the building to the tray in front, never through a wall.
    const [before, { x, z }] = path.slice(-2);
    path.pop();
    if (before.x < x - EDGE) path.push(vec(x - EDGE, 0.16, z), vec(x - EDGE, 0.16, z + EDGE));
    else if (before.z < z) path.push(vec(x, 0.16, z - EDGE), vec(x + EDGE, 0.16, z - EDGE), vec(x + EDGE, 0.25, z + 2.1));
    if (before.z >= z) path.push(vec(x + 0.4, 0.25, z + EDGE));
    const parcel: Parcel = { order, to, raw, pos: { ...path[0] }, inside: false, since: 0, until: 0 };
    this.parcels.push(parcel);
    walk(parcel, path, PARCEL_SPEED, () => {
      parcel.walk = undefined;
      parcel.since = this.clock;
      this.places[to].queue.push(parcel);
    });
  }

  private start(id: ServiceId) {
    const place = this.places[id];
    const parcel = place.queue.shift()!;
    place.busy.push(parcel);
    parcel.order.waited[id] ??= this.clock - parcel.since;
    const [x, z] = SPOTS[id];
    const [dx, dz] = DOORS[id];
    // Payments has steps in front of its door.
    const y = id === "pay" ? 0.55 : 0.25;
    walk(parcel, [{ ...parcel.pos }, vec(x + dx, y, z + dz + 0.35), vec(x + dx, y, z + dz - 0.4)], 6, () => {
      parcel.walk = undefined;
      parcel.inside = true;
      parcel.until = this.clock + JOB_SECONDS;
    });
  }

  private finish(id: ServiceId, { order }: Parcel) {
    if (order.done[id] !== undefined) {
      this.repeats++;
      if (order.mine) this.say("Intake has seen this order number before, so the second copy stops here. One order, one parcel.");
      return;
    }
    this.places[id].done++;
    for (const next of SERVICES[id].next) this.send(id, next, order);
    if (id === "ship") {
      this.outbox.push(order);
      if (order === this.mine) this.say("Your parcel leaves in a van. Reports only gets a note that it was sent.");
    }
    if (id === "msg") this.onMessage?.(order.mine);
    this.stepDone(order, id);
  }

  private stepDone(order: Order, step: StepId) {
    order.done[step] = this.clock - order.at;
    const all = Object.keys(order.done).length === STEPS.length;
    if (all) {
      this.finished++;
      this.orders.delete(order);
    }
    if (order !== this.mine || order.done.home === undefined) return;
    if (!all) {
      const late = SERVICE_IDS.filter((id) => order.done[id] === undefined).map((id) => this.name(id));
      if (step === "home") this.say(`Your parcel is at your door. Still to finish: ${late.join(", ")}.`);
    } else {
      const inLine = realMs(Object.values(order.waited).reduce((a, b) => a + b, 0));
      this.say(
        `Your parcel is at your door. In real time, seven services needed ${realMs(Math.max(...SERVICE_IDS.map((id) => order.done[id]!)))} ms, with ${inLine} ms in line.`,
      );
    }
  }

  /* ---------- vans ---------- */

  /** To the next home on the street, or back to Delivery when the van is empty. */
  private drive(van: Van) {
    const here = { ...van.pos };
    if (!van.load.length) {
      const back = STREET_X + 0.3;
      const y = 0.05;
      return walk(van, [here, vec(back, y, here.z), vec(back, y, -8.8), vec(DEPOT.x, y, -8.8)], 9, () => {
        van.walk = undefined;
        van.running = false;
      });
    }
    const { home } = van.load[0];
    const x = STREET_X - 0.3;
    const path = [here];
    if (Math.abs(here.x - x) > 0.1) path.push(vec(x, 0.05, DEPOT.z));
    path.push(vec(x, 0.05, HOMES_Z[home] + 1.2));
    walk(van, path, 8, () => {
      van.walk = undefined;
      van.leavesAt = this.clock + 0.6;
      van.load
        .filter((o) => o.home === home)
        .forEach((order, i) => this.drops.push({ order, t: -i * 0.08, place: i, from: { ...van.pos } }));
      van.load = van.load.filter((o) => o.home !== home);
    });
  }

  private deliver(dt: number) {
    for (const van of this.vans) {
      if (van.leavesAt && this.clock >= van.leavesAt) {
        van.leavesAt = 0;
        this.drive(van);
      }
      if (!van.running && this.outbox.length && this.clock > this.nextVan) {
        this.nextVan = this.clock + 0.45;
        van.running = true;
        van.trip++;
        van.pos = { ...DEPOT };
        van.load = this.outbox.splice(0, 6).sort((a, b) => a.home - b.home);
        this.drive(van);
      }
    }
    for (const drop of [...this.drops]) {
      const { order } = drop;
      drop.t += dt;
      if (drop.t >= DROP_SECONDS && order.done.home === undefined) {
        this.joy[order.home] = order.mine ? 3 : 1.3;
        this.stepDone(order, "home");
      }
      if (drop.t > (order.mine ? 4 : 2.4) && order !== this.mine) remove(this.drops, drop);
    }
    this.joy.forEach((j, i) => (this.joy[i] = Math.max(0, j - dt)));
  }

  /* ---------- time ---------- */

  tick(dt: number) {
    this.clock += dt;
    const now = this.clock;
    const share = this.share(this.open());
    if (now > this.nextOrder && share) {
      this.nextOrder = now + (0.6 + this.random() * 0.8) / RATES[this.traffic] / share;
      this.addStrangersOrder();
    }
    for (const l of this.later.filter((l) => now >= l.at)) {
      remove(this.later, l);
      l.run();
    }

    for (const id of SERVICE_IDS) {
      const place = this.places[id];
      while (place.on && place.busy.length < place.workers && place.queue.length && distance(place.queue[0].pos, slot(id, 0)) < 0.6)
        this.start(id);
      for (const parcel of [...place.busy]) {
        if (!parcel.inside || now < parcel.until) continue;
        remove(place.busy, parcel);
        remove(this.parcels, parcel);
        this.finish(id, parcel);
      }
      if (place.busy.length) place.lit = 1;
    }
    this.deliver(dt);

    for (const o of [...this.parcels, ...this.vans]) if (o.walk) this.move(o, o.walk, dt);
    const ease = 1 - Math.exp(-dt * 10);
    for (const id of SERVICE_IDS)
      this.places[id].queue.forEach(({ pos }, i) => {
        const to = slot(id, i);
        pos.x += (to.x - pos.x) * ease;
        pos.y += (to.y - pos.y) * ease;
        pos.z += (to.z - pos.z) * ease;
      });
    for (const place of Object.values(this.places)) {
      place.lit *= Math.exp(-dt * 1.6);
      place.dim += ((place.on ? 0 : 1) - place.dim) * (1 - Math.exp(-dt * 7));
    }
    if (now - this.saidAt > 9) this.sayWhatGoesOn();
  }

  private move(o: { pos: Vec }, w: Walk, dt: number) {
    w.done += dt * w.speed;
    let left = Math.min(w.done, w.length);
    let i = 1;
    for (; i < w.path.length - 1; i++) {
      const l = distance(w.path[i], w.path[i - 1]);
      if (left <= l) break;
      left -= l;
    }
    const [a, b] = [w.path[i - 1], w.path[i]];
    const t = Math.min(1, left / (distance(a, b) || 1));
    o.pos.x = a.x + (b.x - a.x) * t;
    o.pos.y = a.y + (b.y - a.y) * t;
    o.pos.z = a.z + (b.z - a.z) * t;
    if (w.done >= w.length) w.then();
  }

  private sayWhatGoesOn() {
    const [off] = this.off();
    const waiting = (id: ServiceId) => this.places[id].queue.length;
    const worst = SERVICE_IDS.filter((id) => this.places[id].on).sort((a, b) => waiting(b) - waiting(a))[0];
    let text = "Every service is running. Press a building to switch it off or add a worker.";
    if (off) text = `${this.name(off)} is off. ${waiting(off)} waiting, none lost.`;
    else if (this.orders.size >= FULL) text = "The town is full, so the sources slow down until the queues shrink. Add workers.";
    else if (waiting(worst) > 5) text = `${this.name(worst)} can't keep up: ${waiting(worst)} waiting. Give it another worker.`;
    else if (this.mine && this.mine.done.home === undefined)
      text =
        this.mine.done.ship === undefined ? "Yours is the big orange parcel." : "Your parcel is in the van with the orange parcel on top.";
    this.say(text);
  }
}
