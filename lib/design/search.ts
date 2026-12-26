import { KINDS, MAX, OFFERS, PART_IDS, PARTS, PLANS, type Icon, type KindId, type Offer, type PartId } from "./content.ts";
import { count, failures, loadOf, longNumber, time } from "./format.ts";
import { apply, evaluate, has, LOAD, partText, people, type Action, type Advice, type Design } from "./model.ts";

/** One line in the list beside the board. */
export type Entry = { id: Action | `kind:${KindId}`; icon: Icon; name: string; line: string; effect: string };

/** What an action would change, worked out by trying it. */
export function effect(d: Design, action: Action): string {
  const before = evaluate(d);
  const after = apply(d, action);
  const m = evaluate(after);
  const machines = m.machines - before.machines;
  if (action in PLANS)
    return m.failed >= 0.0005 ? `${failures(m.failed)} of requests would fail` : `${time(m.ms)} with ${m.machines} machines`;
  if (action.startsWith("users:"))
    return m.failed >= 0.0005 ? `${failures(m.failed)} of requests would fail` : `${time(m.ms)}, nothing fails`;
  const unit = action as Exclude<Offer["id"], keyof typeof PLANS>;
  if ((unit === "search" || unit === "live" || unit === "files") && !d[unit])
    return machines ? `+${count(machines, "machine")}` : "Runs on the workers";
  if (d[unit] >= MAX[unit]) return MAX[unit] === 1 ? "Already added" : "At its limit here";
  if (Math.abs(before.failed - m.failed) >= 0.0005) return `Failed requests ${failures(before.failed)} → ${failures(m.failed)}`;
  if (Math.abs(before.ms - m.ms) > Math.max(2, before.ms * 0.04)) return `Response ${time(before.ms)} → ${time(m.ms)}`;
  const load = LOAD[unit];
  // A shard comes with its own copies, so it can cost several machines.
  const cost = machines > 1 ? `${count(machines, "machine")} more, load` : "Load";
  if (unit === "server" && d.server === 1) return "Covers for a broken one";
  if (unit === "copies" && !d.copies) return "Keeps the data safe";
  if (load && before.load[load] < 0.5) return "Not needed yet";
  if (load && before.load[load] - m.load[load] > 0.03 && before.load[load] < Infinity)
    return `${cost} ${loadOf(before.load[load])} → ${loadOf(m.load[load])}`;
  if (unit === "cache" && before.load.db - m.load.db > 0.03) return `Database load ${loadOf(before.load.db)} → ${loadOf(m.load.db)}`;
  if (unit === "cdn" && before.load.server - m.load.server > 0.03)
    return `Server load ${loadOf(before.load.server)} → ${loadOf(m.load.server)}`;
  return "Not needed yet";
}

/** An offer in this product's own words. */
function inWordsOf(kind: KindId, offer: Offer): Offer {
  const own = offer.group < 2 ? KINDS[kind].parts[offer.id as PartId]?.offer : undefined;
  return own ? { ...offer, name: own.name, line: own.line, words: `${own.words} ${offer.words}` } : offer;
}
const entry = (d: Design, { id, icon, name, line }: Offer): Entry => ({ id, icon, name, line, effect: effect(d, id) });

/** Everything that can be added, with the best next step first. */
export function browse(d: Design, advice?: Advice) {
  const best = advice && OFFERS.find((o) => o.id === advice.action);
  return {
    best: best && entry(d, inWordsOf(d.kind, best)),
    groups: [0, 1, 2].map((g) => OFFERS.filter((o) => o.group === g && o !== best).map((o) => entry(d, inWordsOf(d.kind, o)))),
  };
}

const NUMBER = /([\d.,]+)\s*(k|thousand|m\b|million|mil)?/;
const NOISE = /^(add|the|is|it|my|to|for|and|of|an|too|users?|million|thousand|break|kill|need|want|make|with|more)$/;
const BREAK = /break|kill|crash|fail|down|broken/;
const BREAKABLE: PartId[] = ["server", "db", "cache", "cdn", "worker", "search", "live", "files"];

function users(d: Design, query: string): Entry[] {
  const m = query.match(NUMBER);
  const typed = m ? +m[1].replace(/,/g, "") : 0;
  if (!m || !(typed > 0)) return [];
  const n = typed * (/^m/.test(m[2] ?? "") ? 1e6 : m[2] ? 1e3 : 1);
  const scale = Math.round(Math.max(0, Math.min(80, 20 * Math.log10(n / 1000))));
  const id = `users:${scale}` as const;
  return [
    { id, icon: "growth", name: `${longNumber(people(scale))} users`, line: "Set how many people use it a day.", effect: effect(d, id) },
  ];
}

function breaks(d: Design, query: string, words: string[]): Entry[] {
  if (!BREAK.test(query)) return [];
  const name = (p: PartId) => partText(d.kind, p).name.toLowerCase();
  const targets = words.filter((w) => !/crash|fail|down|broken/.test(w));
  // "break the live chat" names a part in full. "Live chat" must not also match a part called "Chat".
  const named = PART_IDS.filter((p) => query.includes(name(p))).filter(
    (p, _, all) => !all.some((other) => other !== p && name(other).includes(name(p))),
  );
  const candidates = named.length ? named.filter((p) => BREAKABLE.includes(p)) : BREAKABLE;
  return candidates
    .filter((p) => {
      if (!has(d, p) || d.broken[p]) return false;
      if (named.length || !targets.length) return true;
      const general = PARTS[p].name.toLowerCase();
      return targets.some((w) => `${name(p)} ${general}`.includes(w) || w.includes(general.replace(/s$/, "")));
    })
    .map((p) => ({
      id: `break:${p}`,
      icon: "break",
      name: `Break: ${name(p)}`,
      line: "See what happens to the traffic.",
      effect: "You can repair it",
    }));
}

function offers(d: Design, words: string[], advice?: Advice): Entry[] {
  const before = evaluate(d);
  const score = (o: Offer) => {
    const list = o.words.split(" ");
    return words.reduce((total, w) => {
      const near = list.some((x) => x.startsWith(w) || (w.length > 4 && x.length > 3 && w.startsWith(x)));
      return total + (o.name.toLowerCase().includes(w) ? 4 : 0) + (list.includes(w) ? 2 : near ? 1 : 0);
    }, 0);
  };
  // Of the parts that match, the one that helps most right now comes first.
  const gain = (o: Offer) => {
    if (o.group !== 1) return 0;
    const m = evaluate(apply(d, o.id));
    return Math.min(1.5, (before.failed - m.failed) * 5 + Math.max(0, before.ms - m.ms) / 200);
  };
  return OFFERS.map((o) => inWordsOf(d.kind, o))
    .map((o) => ({ o, s: score(o) }))
    .filter(({ s }) => s)
    .map(({ o, s }) => ({ o, s: s + gain(o) + (advice?.action === o.id ? 1.5 : 0) }))
    .sort((a, b) => b.s - a.s)
    .map(({ o }) => entry(d, o));
}

/** Other products that have what was typed. */
function products(d: Design, words: string[]): Entry[] {
  const long = words.filter((w) => w.length > 3);
  return (Object.keys(KINDS) as KindId[]).flatMap((id) => {
    const k = KINDS[id];
    if (id === d.kind) return [];
    const part = Object.values(k.parts).find((p) => {
      const names = p.name.toLowerCase().split(" ");
      return p.offer && long.some((w) => names.some((n) => n.startsWith(w)));
    });
    if (!part && !long.some((w) => k.name.toLowerCase().includes(w))) return [];
    return [
      {
        id: `kind:${id}` as const,
        icon: "plan" as const,
        name: part ? `${part.name}, in ${k.name}` : k.name,
        line: part ? part.about : "Switch to this system.",
        effect: "Switch to it",
      },
    ];
  });
}

/** What fits a few typed words, such as "slow", "5 million users" or "break the cache". */
export function search(d: Design, typed: string, advice?: Advice): Entry[] {
  const query = typed.toLowerCase().trim();
  const words = query.split(/[^a-z]+/).filter((w) => w.length > 1 && !NOISE.test(w));
  return [...users(d, query), ...breaks(d, query, words), ...offers(d, words, advice), ...products(d, words)];
}
