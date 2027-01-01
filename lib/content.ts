// The words on the site. Edit this file to update the portfolio.
// The text inside the two playgrounds is in lib/design/content.ts and lib/town/content.ts.

export const profile = {
  name: "Subhan Shoukat",
  role: "Full Stack Developer",
  email: "subhanshoukat1908@gmail.com",
  phone: "+92 316 8641908",
  phoneHref: "tel:+923168641908",
  /** The number has its country code and digits only. */
  whatsapp: "923168641908",
  /** Already typed when a visitor writes, so that Subhan sees that it comes from here. The visitor finishes the WhatsApp line. */
  firstWords: {
    emailSubject: "Portfolio inquiry",
    whatsapp: "Hi Subhan, I saw your portfolio and I'd like to talk to you about ",
  },
  linkedin: "https://www.linkedin.com/in/subhan-shoukat-725aa0218",
  github: "https://github.com/Subhan-ui",
  /** Only for search engines, which mix Subhan up with others of the same name. The page doesn't show it. */
  facebook: "https://www.facebook.com/subhan.shoukat.7/",
  cv: "/Subhan-Shoukat-CV.pdf",
  /** The address on Vercel, which sets this name while it builds the site. */
  site: `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL ?? "subhan-portfolio-1908.web.app"}`,
  /** What Google may show under the title. It cuts off at about 155 characters. */
  description:
    "Subhan Shoukat is a full stack developer in Pakistan who builds systems businesses depend on. 3 years with Next.js, Node.js and AWS. Open to remote work.",
};

export const hero = {
  /** One line each. */
  title: ["I design and build systems,", "from screen to server."],
  lead: "I’m Subhan Shoukat, a full stack developer working with Next.js, Node.js and AWS. In 3 years, I’ve worked on order management, live streaming, facial analysis, emissions tracking and AI tools.",
  open: "Based in Pakistan. Open to remote work and to relocating.",
};

/** Read one after another while an order goes through the town. `picture` says what the town shows at that moment. */
export const results = [
  {
    result: "Half a million+ orders a month run through architecture I designed.",
    picture: "The town is a model with invented orders. Six places sell, and one gate checks every order.",
  },
  {
    result: "30–40% faster API responses, from new MongoDB indexes and rewritten queries.",
    picture: "Stock, payments and messages each work through their own queue, so none waits for another.",
  },
  {
    result: "700+ users across 40+ brands rely on services I architect and build.",
    picture: "Seven services handled this order on its way to the door.",
  },
];

export type Project = {
  name: string;
  about: string;
  part: string;
  tech: string;
  link?: { href: string; label: string };
};

export const projects = {
  inmind: {
    name: "InMind",
    about: "One dashboard for orders, stock, courier bookings and returns.",
    part: "I designed the whole order and inventory architecture. I built inventory, Shopify sync, courier connections, the dashboard, and automatic order confirmation and courier booking.",
    tech: "Next.js, Node.js, Express, MongoDB, Redis, AWS SQS, Shopify APIs",
    link: { href: "https://inmind.work", label: "Visit InMind" },
  },
  streamverse: {
    name: "StreamVerse",
    about: "A mobile app for streamers who broadcast to several platforms at once.",
    part: "I built the entire back end, which sends one live video to several platforms at once.",
    tech: "React Native, Node.js, Express",
  },
  skinsync: {
    name: "SkinSync",
    about: "A mobile app that analyzes a photo of the user’s face and presents the results.",
    part: "I built the entire back end: logins, photo uploads, facial analysis and in-app purchases (IAP) through Apple and Google.",
    tech: "React Native, Node.js, Express",
  },
  khazra: {
    name: "Khazra.ai",
    about: "An emissions platform used by a government organization to track its emissions.",
    part: "I worked mainly on the front end.",
    tech: "Next.js, Node.js, Express",
  },
  loza: {
    name: "Loza",
    about: "An AI web application where users create and run their own custom tools.",
    part: "I worked mainly on the front end.",
    tech: "Next.js, NestJS",
  },
} satisfies Record<string, Project>;

export type Job = {
  /** The name on the step. */
  short: string;
  /** A third line on the step. */
  note?: string;
  company: string;
  role: string;
  when: string;
  summary: string;
  figures?: [figure: string, meaning: string][];
  points: string[];
};

/** Newest first. The page draws them as steps that climb to the first one here. */
export const jobs: Job[] = [
  {
    short: "MilestoneZero",
    company: "MilestoneZero Technologies",
    role: "Software Engineer (MERN / Next.js)",
    when: "Jan 2025 – Present",
    summary: "I designed and built the order and inventory system behind 56+ stores.",
    figures: [
      ["56+", "Shopify stores"],
      ["16", "courier platforms"],
      ["30–40%", "faster API responses"],
    ],
    points: [
      "Automatic order confirmation and courier booking",
      "Shopify sync, courier connections and the dashboard",
      "Accurate stock with MongoDB change streams",
      "Role-based access, JWT logins and encrypted keys",
      "Unit tests, Docker and AWS",
    ],
  },
  {
    short: "Saynt",
    note: "Part-time",
    company: "Saynt Technologies",
    role: "MERN / Next.js Developer, part-time and remote",
    when: "Dec 2024 – Jul 2026",
    summary: "I led Next.js development and set the patterns the team adopted.",
    points: [
      "AI features built on third-party APIs and models",
      "CI/CD to Vercel that catches regressions",
      "Mentored 3–4 interns through code review",
    ],
  },
  {
    short: "TechloSet",
    company: "TechloSet Solutions",
    role: "MERN / Next.js Developer",
    when: "Jun 2024 – Nov 2024",
    summary: "I built a GraphQL back end, along with web and mobile apps.",
    points: ["PostgreSQL with Prisma", "Next.js and React Native apps", "Shorter page load times", "Unit tests in Jest"],
  },
  {
    short: "Birdview Logic",
    company: "Birdview Logic",
    role: "MERN Stack Instructor",
    when: "Feb 2024 – May 2024",
    summary: "I taught MERN development to vocational students.",
    points: ["One-to-one mentoring for developer jobs"],
  },
  {
    short: "Internships",
    company: "Decabyte and others",
    role: "Web development internships, some remote",
    when: "Before Feb 2024",
    summary: "I started with web development internships.",
    points: ["Decabyte and others", "Some remote"],
  },
];

export const education = {
  degree: "BS Software Engineering",
  school: "University of Agriculture, Faisalabad",
  when: "2020 – 2024",
};

/** One row for each layer of a product. Every tool needs a drawing in public/skills.svg. */
export const skills = [
  {
    layer: "Frontend",
    about: "What people use",
    tools: ["Next.js", "React", "React Native", "TypeScript", "JavaScript", "Redux Toolkit", "Tailwind CSS", "HTML5", "CSS3"],
  },
  {
    layer: "Backend",
    about: "Where the rules run",
    tools: ["Node.js", "Express", "NestJS", "GraphQL", "Prisma", "REST API design", "JWT authentication", "Webhooks", "Jest"],
  },
  { layer: "Databases", about: "Where data is kept", tools: ["MongoDB", "Redis", "PostgreSQL", "Firebase"] },
  {
    layer: "Cloud",
    about: "How it ships and runs",
    tools: ["AWS", "AWS SQS", "Docker", "Vercel", "CI/CD", "Git", "GitHub", "Grafana Loki"],
  },
  { layer: "AI", about: "What makes it smarter", tools: ["Claude API", "OpenAI API", "Claude Code", "Cursor"] },
] as const;

export const contact = {
  title: "Let’s build the system your business will depend on.",
  text: "Half a million+ orders a month already run on architecture I designed. I’m based in Pakistan and open to full stack and back-end roles, remote or with relocation. Email is the best way to reach me.",
};
