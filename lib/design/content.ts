/** The words and the numbers of the system design playground. */

export type KindId = "ai" | "pay" | "ride" | "video";
export type PartId = "users" | "cdn" | "lb" | "server" | "cache" | "db" | "queue" | "worker" | "search" | "live" | "files";
/** What a visitor can have more or fewer of. */
export type Unit = "server" | "copies" | "shards" | "worker" | "search" | "live" | "cdn" | "cache" | "files";

type PartText = {
  name: string;
  /** The small line on the card, where it isn't the number of machines. */
  line?: string;
  about: string;
  tradeoff: string;
  /** What users notice when all of it is down. */
  without?: string;
  /** How the list offers this part, if this product has its own words for it. */
  offer?: { name: string; line: string; words: string };
};

export type Kind = {
  name: string;
  /** Requests per user a day. */
  requests: number;
  /** Share of the requests for files, which a content network can answer. */
  files: number;
  /** Share of the other requests that only reads. */
  reads: number;
  /** How often the cache already has the answer. */
  hit: number;
  /** Share of the requests that starts slow work, and the share that uploads add. */
  jobs: number;
  uploadJobs: number;
  /** What a job costs a server when there are no workers, in requests. */
  jobCost: number;
  /** Share of the requests that searches. */
  finds: number;
  /** Share of the users connected at once. */
  open: number;
  /** Share of the requests that only reports a position. */
  positions?: number;
  /** Database work for each write. */
  writeCost: number;
  /** Time in ms a request waits for a worker, if people wait for the work itself. */
  wait?: number;
  /** A response slower than this, in ms, counts as slow. */
  slow: number;
  /** Money: the data must never live in one place. */
  safe?: true;
  /** Requests a second for each machine, where it differs from CAPACITY. */
  capacity: Partial<Record<Unit, number>>;
  /** Units that this product can't be without. */
  core: Partial<Record<Unit, number>>;
  /** What the first design has. */
  start: Partial<Record<Unit, number>>;
  hint: string;
  parts: Partial<Record<PartId, PartText>>;
};

export const CAPACITY: Partial<Record<Unit | "db", number>> = { server: 2000, db: 2500, live: 100_000 };
export const MAX: Record<Unit, number> = { server: 16, copies: 3, shards: 6, worker: 64, search: 12, live: 16, cdn: 1, cache: 1, files: 1 };

export const KINDS: Record<KindId, Kind> = {
  ai: {
    name: "AI assistant",
    requests: 20,
    files: 0.3,
    reads: 0.7,
    hit: 0.3,
    jobs: 0.15,
    uploadJobs: 0.01,
    jobCost: 40,
    finds: 0.15,
    open: 0.03,
    writeCost: 1,
    wait: 350,
    slow: 900,
    capacity: { worker: 20, search: 200 },
    core: { worker: 1 },
    start: { search: 1 },
    hint: "In an AI assistant almost all the work, and the wait, is the model writing answers.",
    parts: {
      worker: {
        name: "Model servers",
        about: "Run the AI model. Each one here has several GPUs and handles about 20 answers a second.",
        tradeoff: "Trade-off: GPUs are expensive, so you want them busy, but a full one makes people wait.",
        without: "Nobody gets an answer.",
        offer: {
          name: "More model servers",
          line: "Shorter waits for each answer.",
          words: "gpu gpus model llm inference ai slow wait answer answers",
        },
      },
      queue: {
        name: "Request queue",
        about: "Groups questions, so each GPU works on many at once.",
        tradeoff: "Trade-off: bigger groups use GPUs better, but each person waits a little longer.",
      },
      search: {
        name: "Vector search",
        about: "Finds the passages that match the meaning of a question, so the model can answer from real documents.",
        tradeoff: "Trade-off: a wrong passage leads to a confident wrong answer.",
        without: "Questions about documents fail. The rest still works.",
        offer: {
          name: "Answers from documents",
          line: "Vector search finds the right passages.",
          words: "rag vector search embeddings documents knowledge retrieval semantic find",
        },
      },
      live: {
        name: "Live answers",
        about: "Sends each word to the user as the model writes it.",
        tradeoff: "Trade-off: every answer keeps a connection open until it ends.",
        without: "Answers that are being written stop halfway.",
        offer: {
          name: "Word by word answers",
          line: "People read while the model writes.",
          words: "stream streaming live realtime tokens websocket sse",
        },
      },
      files: {
        name: "Documents",
        about: "Keeps the files people upload, for the assistant to read.",
        tradeoff: "Trade-off: private files need strict access rules at every step.",
        offer: {
          name: "Upload documents",
          line: "File storage, read by the model.",
          words: "upload uploads files documents pdf storage photos images",
        },
      },
      cache: {
        name: "Answer cache",
        line: "Saved answers",
        about: "Keeps answers to common questions, so the model doesn't write them again.",
        tradeoff: "Trade-off: a saved answer may be out of date or miss the context.",
        offer: {
          name: "Answer cache",
          line: "Reuses answers to common questions.",
          words: "cache repeat reuse cost cheap fast slow gpu",
        },
      },
    },
  },
  pay: {
    name: "Payments",
    requests: 6,
    files: 0.1,
    reads: 0.4,
    hit: 0.2,
    jobs: 0.5,
    uploadJobs: 0.02,
    jobCost: 4,
    finds: 0.5,
    open: 0.02,
    writeCost: 4,
    slow: 300,
    safe: true,
    capacity: { worker: 100, search: 500 },
    core: {},
    start: { search: 1 },
    hint: "In a payments system every write must be exact and safe, so the ledger does the hard work and a cache hardly helps.",
    parts: {
      db: {
        name: "Ledger",
        about: "Records every movement of money twice, as a debit and a credit, in one step. Copies take over, shards split the accounts.",
        tradeoff: "Trade-off: moving money between two shards needs extra care, so it is slower.",
      },
      worker: {
        name: "Bank transfers",
        about: "Sends each payment on to the banks and tries again when one doesn't answer.",
        tradeoff: "Trade-off: a retry must never pay twice, so every payment carries its own key.",
        offer: {
          name: "Event log and transfers",
          line: "Talks to banks in the background.",
          words: "queue worker bank banks settlement transfer retry async kafka events background slow idempotent",
        },
      },
      queue: {
        name: "Event log",
        about: "Keeps every payment event in order, so nothing is lost if a later step fails.",
        tradeoff: "Trade-off: other parts of the system hear about a payment slightly later.",
      },
      search: {
        name: "Fraud check",
        about: "Scores every payment before the money moves.",
        tradeoff: "Trade-off: too strict blocks real customers, too loose lets fraud through.",
        without: "Payments can’t be checked, so they fail.",
        offer: {
          name: "Fraud check",
          line: "Scores each payment before it moves.",
          words: "fraud risk security score machine learning ai rules safe",
        },
      },
      live: {
        name: "Instant alerts",
        about: "Tells people the moment money arrives or leaves.",
        tradeoff: "Trade-off: alerts can arrive twice, so each one needs an id.",
        without: "People get no alerts. Payments still go through.",
        offer: {
          name: "Instant alerts",
          line: "Tells people when money moves.",
          words: "live alerts notifications push realtime websocket webhook",
        },
      },
      files: {
        name: "Statements",
        about: "Keeps statements and receipts for years.",
        tradeoff: "Trade-off: records must stay unchanged, so fixes are added, never edited in.",
        offer: {
          name: "Statements",
          line: "Creates and keeps monthly records.",
          words: "files statement statements receipts pdf storage documents upload",
        },
      },
    },
  },
  ride: {
    name: "Ride sharing",
    requests: 120,
    files: 0.05,
    reads: 0.6,
    hit: 0.5,
    jobs: 0.05,
    uploadJobs: 0.004,
    jobCost: 40,
    finds: 0.2,
    open: 0,
    positions: 0.85,
    writeCost: 1,
    slow: 200,
    capacity: { worker: 50, search: 600, live: 4000 },
    core: {},
    start: {},
    hint: "In ride sharing most traffic is phones saying where they are. Only the latest position matters.",
    parts: {
      live: {
        name: "Live locations",
        about: "Keeps the latest position of every car and rider in memory, so the database never sees them.",
        tradeoff: "Trade-off: positions are lost in a crash, but new ones arrive within seconds.",
        without: "The app no longer knows where anyone is.",
        offer: {
          name: "Live locations",
          line: "Keeps moving positions in memory.",
          words: "location locations live gps map tracking realtime position database slow writes websocket",
        },
      },
      search: {
        name: "Driver finder",
        about: "Splits the map into small cells to find the nearest free drivers quickly.",
        tradeoff: "Trade-off: busy city cells need splitting further than empty ones.",
        without: "Riders can’t find a driver.",
        offer: {
          name: "Find nearby drivers",
          line: "Searches the map in small cells.",
          words: "search map geo nearby nearest driver geospatial index find",
        },
      },
      worker: {
        name: "Trip matching",
        about: "Pairs riders with drivers and sets each fare.",
        tradeoff: "Trade-off: waiting a moment longer can find a better match.",
        offer: {
          name: "Queue and trip matching",
          line: "Pairs riders and drivers.",
          words: "queue worker match matching dispatch pricing fare background async slow",
        },
      },
      queue: {
        name: "Ride requests",
        about: "Holds each request until it is matched, so none is lost at busy hours.",
        tradeoff: "Trade-off: a long line means riders give up.",
      },
      files: {
        name: "Driver files",
        about: "Keeps licences and car photos.",
        tradeoff: "Trade-off: personal documents need strict access rules.",
        offer: {
          name: "Driver sign-up",
          line: "Stores and checks licences and photos.",
          words: "files upload photo photos licence documents storage images",
        },
      },
      db: {
        name: "Trips",
        about: "Keeps accounts, trips and fares. Copies answer reads and can take over. Shards split the data, often by city.",
        tradeoff: "Trade-off: a trip between two cities can touch two shards.",
      },
    },
  },
  video: {
    name: "Video streaming",
    requests: 60,
    files: 0.8,
    reads: 0.9,
    hit: 0.85,
    jobs: 0.005,
    uploadJobs: 0.025,
    jobCost: 40,
    finds: 0.08,
    open: 0.1,
    writeCost: 1,
    slow: 200,
    capacity: { worker: 25, search: 600 },
    core: {},
    start: { files: 1, live: 1 },
    hint: "Video streaming sends huge files and has to convert every upload, which is slow work.",
    parts: {
      worker: {
        name: "Encoders",
        about: "Convert each upload into several sizes, so it plays well on any connection.",
        tradeoff: "Trade-off: more sizes play better but cost more time and storage.",
        offer: {
          name: "Queue and encoders",
          line: "Converts uploads in the background.",
          words: "queue worker encode encoder transcode convert background async jobs slow",
        },
      },
      search: {
        name: "Suggestions",
        about: "Picks what each person is likely to watch next.",
        tradeoff: "Trade-off: showing only safe picks makes everything look the same.",
        without: "Pages lose their suggestions. Videos still play.",
        offer: {
          name: "Suggestions",
          line: "Picks what to watch next.",
          words: "suggest suggestions recommend recommendations search ai machine learning find",
        },
      },
      live: {
        name: "Live chat",
        about: "Holds an open connection to each viewer and passes messages on at once.",
        tradeoff: "Trade-off: open connections use memory even when nobody is typing.",
        without: "Chat messages fail. Videos still play.",
        offer: {
          name: "Live chat",
          line: "Viewers talk while they watch.",
          words: "live chat realtime websocket messages comments notifications",
        },
      },
      files: {
        name: "Video storage",
        about: "Keeps every uploaded video in all its sizes.",
        tradeoff: "Trade-off: most videos are rarely watched, so old ones move to slower, cheaper storage.",
        offer: {
          name: "Video uploads",
          line: "Brings storage, a queue and encoders.",
          words: "upload uploads video videos storage files photos media",
        },
      },
    },
  },
};

/** What a part is where the product has no words of its own for it. */
export const PARTS: Record<PartId, PartText> = {
  users: {
    name: "Users",
    about: "Everyone using the product. Move the slider above to add more.",
    tradeoff: "Requests bunch together at busy hours, so a system is sized for its peak, not its average.",
  },
  cdn: {
    name: "CDN",
    about: "A content delivery network keeps images and files on machines close to each user, so your servers don't send them.",
    tradeoff: "Trade-off: a changed file can take time to update everywhere.",
  },
  lb: {
    name: "Load balancer",
    about: "Shares requests between the servers and skips any that stop answering.",
    tradeoff: "Trade-off: servers can't keep a user's session to themselves any more.",
  },
  server: {
    name: "Servers",
    about: "Run your code. Each one here handles about 2,000 requests a second.",
    tradeoff: "Trade-off: more servers hide slow code, and every one of them leans on the database.",
  },
  cache: {
    name: "Cache",
    about: "Keeps common answers in memory, which is far quicker than asking the database.",
    tradeoff: "Trade-off: users may see an answer that is a few seconds old.",
  },
  db: {
    name: "Database",
    about: "Keeps the data. Copies answer reads and can take over. Shards split the writes.",
    tradeoff: "Trade-off: copies lag slightly behind, and shards make some queries much harder.",
  },
  queue: {
    name: "Queue",
    about: "Holds slow jobs until a worker is free, so users don't have to wait for them.",
    tradeoff: "Trade-off: the result comes later, so the app must show progress.",
  },
  worker: {
    name: "Workers",
    about: "Take jobs from the queue and finish them in the background.",
    tradeoff: "Trade-off: a job can run twice after a crash, so doing it twice must be harmless.",
  },
  search: {
    name: "Search",
    about: "Keeps its own index of the content, built for finding words quickly.",
    tradeoff: "Trade-off: new content takes a moment to show up in results.",
  },
  live: {
    name: "Live updates",
    about: "Holds an open connection to each active user and pushes news to them.",
    tradeoff: "Trade-off: open connections use memory even when nothing is happening.",
  },
  files: {
    name: "File storage",
    about: "Keeps uploaded photos and videos, outside the database.",
    tradeoff: "Trade-off: files and data live apart, so deleting one must delete the other.",
  },
};
export const PART_IDS = Object.keys(PARTS) as PartId[];

export type PlanId = "ideal" | "one" | "web" | "read" | "write" | "event";
type Plan = {
  name: string;
  line: string;
  words: string;
  has: Partial<Record<Unit, number>>;
  /** What the plan may enlarge to fit the traffic. */
  grows: Unit[];
};
export const PLANS: Record<PlanId, Plan> = {
  ideal: {
    name: "Recommended design",
    line: "Worked out for this product and its users.",
    words: "best recommended ideal optimal smart auto right",
    has: {},
    grows: [],
  },
  one: {
    name: "Single server",
    line: "Simple and cheap. One of everything.",
    words: "monolith simple start small cheap mvp",
    has: {},
    grows: [],
  },
  web: {
    name: "Load-balanced web app",
    line: "Several servers and a database copy.",
    words: "classic web three tier balanced redundant standard",
    has: { server: 2, copies: 1 },
    grows: ["server", "copies"],
  },
  read: {
    name: "Built for reading",
    line: "CDN and cache in front, copies behind.",
    words: "read heavy cache first blog news shop fast",
    has: { server: 2, copies: 1, cdn: 1, cache: 1 },
    grows: ["server", "copies"],
  },
  write: {
    name: "Built for writing",
    line: "The data is split across shards.",
    words: "write heavy sharded partition scale messages",
    has: { server: 2, copies: 1, shards: 2, cache: 1, cdn: 1 },
    grows: ["server", "shards"],
  },
  event: {
    name: "Event-driven",
    line: "Slow work leaves through a queue.",
    words: "async events queue background message jobs microservices",
    has: { server: 2, copies: 1, cdn: 1, cache: 1, worker: 2 },
    grows: ["server", "worker", "copies"],
  },
};

export type Icon = PartId | "plan" | "growth" | "break";
export const GROUPS = ["Features", "Parts", "Ready-made designs"];
export type Offer = { id: Unit | PlanId; group: number; icon: Icon; name: string; line: string; words: string };
export const OFFERS: Offer[] = [
  {
    id: "search",
    group: 0,
    icon: "search",
    name: "Search",
    line: "Find anything by typing a few words.",
    words: "search find text index elasticsearch filter lookup",
  },
  {
    id: "live",
    group: 0,
    icon: "live",
    name: "Live updates",
    line: "New content appears without a refresh.",
    words: "live realtime real time websocket push notifications instant messages chat typing",
  },
  {
    id: "files",
    group: 0,
    icon: "files",
    name: "Uploads",
    line: "Brings file storage, a queue and workers.",
    words: "photo photos video upload uploads image images file files storage s3 bucket media pictures",
  },
  {
    id: "cdn",
    group: 1,
    icon: "cdn",
    name: "CDN",
    line: "Sends files from close to each user.",
    words: "cdn content delivery network edge images files static slow far global fast speed photos",
  },
  {
    id: "server",
    group: 1,
    icon: "server",
    name: "Another server",
    line: "More room to run your code.",
    words: "server servers instance replica load balancer scale horizontal compute busy crash slow down more",
  },
  {
    id: "cache",
    group: 1,
    icon: "cache",
    name: "Cache",
    line: "Keeps common answers in memory.",
    words: "cache redis memory slow fast speed reads database busy quick",
  },
  {
    id: "copies",
    group: 1,
    icon: "db",
    name: "Database copy",
    line: "Answers reads and can take over.",
    words: "database copy replica read reads backup failover safe lose data slow down busy",
  },
  {
    id: "shards",
    group: 1,
    icon: "db",
    name: "Database shard",
    line: "Splits the data to share the writes.",
    words: "database shard shards partition split write writes big data slow busy",
  },
  {
    id: "worker",
    group: 1,
    icon: "worker",
    name: "Queue and worker",
    line: "Does slow work in the background.",
    words: "queue worker workers background job jobs async kafka rabbitmq email emails slow processing",
  },
  ...(Object.keys(PLANS) as PlanId[]).map((id) => ({
    id,
    group: 2,
    icon: "plan" as const,
    name: PLANS[id].name,
    line: PLANS[id].line,
    words: `${PLANS[id].words} design architecture template`,
  })),
];
