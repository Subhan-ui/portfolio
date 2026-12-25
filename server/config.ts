const number = (name: string, fallback: number) => Number(process.env[name] ?? fallback);

/** Without a database the town runs in the browser only, and the page doesn't mention a back end. */
export const configured = () => !!process.env.MONGODB_URI;

/**
 * Going over a free allowance can pause the whole site for a month, so the back end stops well before that. An order takes
 * about 30 of the million queue operations that Vercel's free plan includes each month, and about 90 if the visitor keeps
 * services off for as long as possible.
 */
export const limits = {
  ordersPerMonth: number("MAX_ORDERS_PER_MONTH", 10_000),
  /** The rest is for one address, so that no script can use up the month for everyone. */
  ordersPerDay: number("MAX_ORDERS_PER_DAY", 100),
  requestsPerMinute: number("MAX_REQUESTS_PER_MINUTE", 30),
  /** The page asks at most about 40 times a minute how its order is doing. */
  checksPerMinute: number("MAX_CHECKS_PER_MINUTE", 120),
};

/** Orders are deleted after a day. */
export const ORDER_LIFE_MS = 86_400_000;
