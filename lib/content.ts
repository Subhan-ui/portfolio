// Everything the site says lives here. Edit this file to update the portfolio.

export const profile = {
  name: "Subhan Shoukat",
  role: "Full Stack Developer",
  location: "Faisalabad, Pakistan",
  email: "subhanshoukat1908@gmail.com",
  phone: "+92 316 8641908",
  phoneHref: "tel:+923168641908",
  linkedin: "https://www.linkedin.com/in/subhan-shoukat-725aa0218/",
  github: "https://github.com/Subhan-ui",
  cv: "/Subhan-Shoukat-CV.pdf",
  site: "https://subhan-portfolio-1908.web.app",
  photo: "/subhan.jpg",
};

/** The four layers of the 3D stack. Each one is a group of skills. Order: top of the stack first. */
export type Layer = {
  id: string;
  name: string;
  line: string;
  skills: string[];
  /** Short labels printed on the 3D tiles (max 8). */
  tiles: string[];
};

export const layers: Layer[] = [
  {
    id: "interface",
    name: "Interface",
    line: "Web and mobile front ends that are quick, accessible and easy to use.",
    skills: ["React", "Next.js", "TypeScript", "JavaScript (ES6+)", "Redux Toolkit", "Context API", "Tailwind CSS", "HTML5 & CSS3", "React Native"],
    tiles: ["React", "Next.js", "TypeScript", "JavaScript", "Redux", "Tailwind", "React Native", "HTML & CSS"],
  },
  {
    id: "services",
    name: "Services",
    line: "Secure APIs and back-end logic that are simple to extend and integrate.",
    skills: ["Node.js", "Express", "GraphQL", "REST API design", "JWT authentication", "Prisma", "Webhooks"],
    tiles: ["Node.js", "Express", "GraphQL", "REST", "JWT Auth", "Prisma", "Webhooks"],
  },
  {
    id: "data",
    name: "Data",
    line: "Data models and queries designed to grow with the product.",
    skills: ["MongoDB", "Mongoose", "PostgreSQL", "Firebase", "Schema design", "Query optimisation"],
    tiles: ["MongoDB", "Mongoose", "PostgreSQL", "Firebase", "Schemas", "Queries"],
  },
  {
    id: "delivery",
    name: "Delivery",
    line: "Shipping safely and keeping it running: cloud, pipelines, tests and teamwork.",
    skills: ["AWS", "Vercel", "Docker", "CI/CD pipelines", "Git & GitHub", "Jest & unit testing", "Code review", "Agile / Scrum", "Mentoring"],
    tiles: ["AWS", "Vercel", "Docker", "CI/CD", "GitHub", "Jest", "Agile", "Mentoring"],
  },
];

export type Role = {
  title: string;
  company: string;
  where: string;
  start: string;
  end: string;
  points: string[];
};

/** Oldest first: the 3D timeline climbs as you scroll. */
export const experience: Role[] = [
  {
    title: "MERN Stack Instructor",
    company: "Birdview Logic",
    where: "Faisalabad",
    start: "Feb 2024",
    end: "May 2024",
    points: ["Taught MERN stack development to vocational students and mentored them one-to-one to prepare them for professional roles."],
  },
  {
    title: "MERN / Next.js Developer",
    company: "TechloSet Solutions",
    where: "Faisalabad",
    start: "Jun 2024",
    end: "Nov 2024",
    points: [
      "Built and shipped full-stack web apps with Next.js, Node.js, GraphQL, Prisma, MongoDB and PostgreSQL.",
      "Refactored the application architecture to cut page load times and improve the user experience.",
      "Wrote unit tests with Jest to catch regressions early.",
    ],
  },
  {
    title: "MERN / Next.js Developer",
    company: "Saynt Technologies",
    where: "Remote, part-time",
    start: "Dec 2024",
    end: "Jul 2026",
    points: [
      "Led development of 5 Next.js applications in TypeScript and defined architecture patterns the team adopted.",
      "Designed and shipped AI-powered features by integrating third-party APIs and model outputs into interactive interfaces.",
      "Deployed and maintained apps on Vercel with CI/CD pipelines that catch regressions before production.",
      "Mentored 3–4 interns through code reviews and pairing sessions.",
    ],
  },
  {
    title: "Software Engineer (MERN / Next.js)",
    company: "MilestoneZero Technologies",
    where: "Faisalabad",
    start: "Jan 2025",
    end: "Present",
    points: [
      "Architect and build back-end services in Node.js, Express and MongoDB for client apps and 2 flagship products, serving 700+ users across 20+ brands.",
      "Profile and optimise MongoDB queries and API endpoints across client apps and products.",
      "Implement secure authentication and authorisation with JWT and custom middleware.",
      "Containerise services with Docker and deploy to AWS, so releases are repeatable.",
      "Deliver production-ready features every sprint, working with design and product from requirements to release.",
    ],
  },
];

export const education = {
  degree: "BS Software Engineering",
  school: "University of Agriculture, Faisalabad",
  years: "2020 – 2024",
};

export type Project = {
  slug: "inmind" | "khazra" | "loza" | "skinsync" | "streamverse";
  name: string;
  kind: string;
  summary: string;
  stack: string[];
  facts?: { value: string; label: string }[];
};

export const projects: Project[] = [
  {
    slug: "inmind",
    name: "InMind",
    kind: "Order management system",
    summary:
      "One dashboard that connects 30+ Shopify stores with 14 courier platforms through APIs and webhooks, processing millions of orders every month.",
    stack: ["MongoDB", "Express", "React", "Node.js", "Shopify APIs", "Webhooks", "AWS"],
    facts: [
      { value: "30+", label: "Shopify stores" },
      { value: "14", label: "courier platforms" },
      { value: "Millions", label: "of orders a month" },
    ],
  },
  {
    slug: "khazra",
    name: "Khazra.ai",
    kind: "Emissions platform",
    summary:
      "Emissions management and monitoring platform used by a government organisation to track and report emissions across its departments.",
    stack: [],
  },
  {
    slug: "loza",
    name: "Loza",
    kind: "AI web application",
    summary: "An AI-driven web app where users create their own custom tools and run them, all within a single platform.",
    stack: [],
  },
  {
    slug: "skinsync",
    name: "SkinSync",
    kind: "Mobile app",
    summary: "A mobile app that performs facial analysis and presents the results through a clear, intuitive interface.",
    stack: ["React Native"],
  },
  {
    slug: "streamverse",
    name: "StreamVerse",
    kind: "Mobile app",
    summary: "A mobile app for streaming content to several platforms at the same time from a single interface.",
    stack: [],
  },
];

export const earlier = [
  { name: "Promptopia", note: "Next.js, Google sign-in", href: "https://promptopia-seven-ecru.vercel.app/" },
  { name: "Movies", note: "React, Redux", href: "https://movies-1908.web.app/" },
  { name: "POS", note: "Food ordering", href: "https://pos-web-1908.web.app/" },
  { name: "Burger Builder", note: "React", href: "https://burger-1908.web.app/" },
];
