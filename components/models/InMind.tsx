"use client";

import { useState } from "react";
import shared from "./shared.module.css";
import styles from "./InMind.module.css";

type Status = "New" | "Booked" | "Delivered";
type Order = { id: string; store: string; status: Status; selected?: boolean };

const ORDERS: Order[] = [
  { id: "10486", store: "Store 07", status: "New", selected: true },
  { id: "10485", store: "Store 21", status: "New", selected: true },
  { id: "10484", store: "Store 03", status: "New" },
  { id: "10483", store: "Store 14", status: "New" },
  { id: "10482", store: "Store 07", status: "Booked" },
  { id: "10481", store: "Store 21", status: "Delivered" },
];
const count = (n: number) => `${n} order${n === 1 ? "" : "s"}`;

/** Select orders, then book them. */
export default function InMind() {
  const [orders, setOrders] = useState(ORDERS);
  const [note, setNote] = useState("Select orders, then book them.");
  const selected = orders.filter((o) => o.selected).length;

  const toggle = (id: string) => setOrders(orders.map((o) => (o.id === id ? { ...o, selected: !o.selected } : o)));
  const book = () => {
    setOrders(orders.map((o) => (o.selected ? { ...o, status: "Booked", selected: false } : o)));
    setNote(`${count(selected)} booked. Each courier was selected by city.`);
  };

  return (
    <div className={`${shared.shot} ${styles.orders}`}>
      <div className={shared.window} role="group" aria-label="Working model of an order screen, with invented data">
        <header className={styles.head}>
          <b>Orders</b>
          <button disabled={!selected} onClick={book}>
            {selected ? `Book ${count(selected)}` : "Book orders"}
          </button>
        </header>
        {orders.map((o) => {
          const fixed = o.status !== "New";
          return (
            <button
              key={o.id}
              className={styles.row}
              disabled={fixed}
              aria-pressed={fixed ? undefined : !!o.selected}
              onClick={() => toggle(o.id)}
            >
              <i />
              <b>{o.id}</b>
              <span>{o.store}</span>
              <span className={`${styles.status} ${styles[o.status]}`}>{o.status}</span>
            </button>
          );
        })}
        <p className={styles.note} aria-live="polite">
          {note}
        </p>
      </div>
    </div>
  );
}
