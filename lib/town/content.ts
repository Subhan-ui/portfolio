/** The words and the plan of the 3D town. The back end behind it (server/) uses the same services and routes. */

import type { Look } from "../look.ts";

export type ServiceId = "intake" | "orders" | "stock" | "pay" | "ship" | "msg" | "stats";
export type SourceId = "web" | "app" | "market" | "social" | "till" | "phone";
export type PlaceId = ServiceId | SourceId;

export const SERVICES: Record<ServiceId, { name: string; about: string; next: ServiceId[]; off: string }> = {
  intake: {
    name: "Intake",
    about: "Turns every order into one format, and stops repeats.",
    next: ["orders"],
    off: "Intake is off. Every source keeps selling, and the orders wait at the door.",
  },
  orders: {
    name: "Orders",
    about: "Takes each order, then tells stock, payments and messages at once.",
    next: ["stock", "pay", "msg"],
    off: "Orders is off. Checked orders wait outside until it is back.",
  },
  stock: {
    name: "Stock",
    about: "Holds the item so it can't be sold twice, then sends it to delivery.",
    next: ["ship"],
    off: "Stock is off. Orders still come in, payments and messages still work.",
  },
  pay: {
    name: "Payments",
    about: "Records what was paid. If it stops, parcels still go out and the records catch up.",
    next: [],
    off: "Payments is off. Parcels still go out, and the records wait.",
  },
  ship: {
    name: "Delivery",
    about: "Sends a van to the person who ordered. It can only ship what stock has held.",
    next: ["stats"],
    off: "Delivery is off. Parcels wait outside, already held and paid for.",
  },
  msg: {
    name: "Messages",
    about: "Tells the customer their order is confirmed. Nobody else has to wait for it.",
    next: [],
    off: "Messages is off. Everything still ships, and the messages wait.",
  },
  stats: {
    name: "Reports",
    about: "Counts finished orders. It listens at the end, so it never slows a sale.",
    next: [],
    off: "Reports is off. No customer will notice.",
  },
};
export const SERVICE_IDS = Object.keys(SERVICES) as ServiceId[];

type Source = { name: string; about: string; /** Its part of the traffic. */ share: number; /** Of its parcels. */ color: string };
/** Where orders come from. Two colours differ by look, so that none is close to the visitor's own parcel. */
export const sources = (look: Look): Record<SourceId, Source> => ({
  web: {
    name: "Website",
    share: 1,
    color: look === "teal" ? "#ff8a70" : "#ffd23f",
    about: "Sends an order the moment a customer pays.",
  },
  app: { name: "Mobile app", share: 0.8, color: "#b98aff", about: "May send an order again when a phone loses its signal." },
  market: {
    name: "Marketplace",
    share: 0.7,
    color: "#2fc4b2",
    about: "Uses its own order format, and sometimes sends the same order twice.",
  },
  social: { name: "Social shop", share: 0.6, color: "#ff86c4", about: "Quiet for hours, then very busy after one popular post." },
  till: {
    name: "Store till",
    share: 0.5,
    color: look === "dark" ? "#ff9f5a" : "#93d64f",
    about: "Sells the same stock over the counter, at the same time.",
  },
  phone: { name: "Call center", share: 0.35, color: "#4fb4ff", about: "Staff type these orders by hand, so they need the most checks." },
});
export const SOURCE_IDS: SourceId[] = ["web", "app", "market", "social", "till", "phone"];
export const PLACE_IDS: PlaceId[] = [...SERVICE_IDS, ...SOURCE_IDS];
export const isService = (id: string): id is ServiceId => id in SERVICES;

/** The colour of the visitor's own parcel. */
export const ownColor: Record<Look, string> = { teal: "amber", blue: "coral", dark: "green" };

export type StepId = ServiceId | "home";
/** What happens to an order, in the order in which it is shown. */
export const STEPS: { id: StepId; label: string; after?: StepId }[] = [
  { id: "intake", label: "Checked at intake" },
  { id: "orders", label: "Order received", after: "intake" },
  { id: "stock", label: "Item held", after: "orders" },
  { id: "pay", label: "Payment recorded", after: "orders" },
  { id: "msg", label: "Customer told", after: "orders" },
  { id: "ship", label: "Van sent", after: "stock" },
  { id: "stats", label: "Report updated", after: "ship" },
  { id: "home", label: "Delivered to you", after: "ship" },
];

export type Experiment = "msg" | "stock" | "twice" | "one" | "reset";
export const EXPERIMENTS: [id: Experiment, label: string][] = [
  ["msg", "Messaging fails"],
  ["stock", "Stock fails"],
  ["twice", "Order sent twice"],
  ["one", "Website only"],
  ["reset", "Reset"],
];
export const TRAFFIC = ["Quiet", "Busy", "Sale day"];

/* ---------- the plan of the town, seen from above ---------- */

type Spot = [x: number, z: number];
const SOURCE_X = -18.4;
/** The road that collects the orders from all sources. */
export const COLLECTOR_X = -15.1;
export const SPOTS: Record<PlaceId, Spot> = {
  web: [SOURCE_X, -10],
  app: [SOURCE_X, -6],
  market: [SOURCE_X, -2],
  social: [SOURCE_X, 2],
  till: [SOURCE_X, 6],
  phone: [SOURCE_X, 10],
  intake: [-11, 0],
  orders: [-2, 0],
  stock: [-2, -8.5],
  pay: [-2, 8.5],
  ship: [7, -8.5],
  stats: [7, 0],
  msg: [7, 8.5],
};
/** The door where a service takes its parcels in, seen from the middle of its building. It is always on the front. */
export const DOORS: Record<ServiceId, Spot> = {
  intake: [0.85, 1.5],
  orders: [0.9, 1.85],
  stock: [0.9, 1.02],
  pay: [0.95, 0.52],
  ship: [1.4, 0.26],
  stats: [0.9, 1.25],
  msg: [0.65, 0.8],
};
/** The homes stand in a row. */
export const HOMES_X = 16.2;
export const HOMES_Z = [-9, -4.5, 0, 4.5, 9];
export const STREET_X = 12.6;

/** Every road, with the corners on the way. */
export const ROADS: { from: PlaceId; to: ServiceId; via: Spot[] }[] = [
  { from: "intake", to: "orders", via: [] },
  { from: "orders", to: "stock", via: [] },
  { from: "orders", to: "pay", via: [] },
  {
    from: "orders",
    to: "msg",
    via: [
      [2.5, 0],
      [2.5, 8.5],
    ],
  },
  { from: "stock", to: "ship", via: [] },
  { from: "ship", to: "stats", via: [] },
  ...SOURCE_IDS.map((from) => ({
    from,
    to: "intake" as const,
    via: [
      [COLLECTOR_X, SPOTS[from][1]],
      [COLLECTOR_X, 0],
    ] as Spot[],
  })),
];
export function roadBetween(from: PlaceId, to: ServiceId): Spot[] {
  const road = ROADS.find((r) => r.from === from && r.to === to)!;
  return [SPOTS[from], ...road.via, SPOTS[to]];
}
