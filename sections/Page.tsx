"use client";

import dynamic from "next/dynamic";
import { useState } from "react";
import { education, experience, layers, profile, projects } from "@/lib/content";
import { chapter, useStore, type Chapter } from "@/lib/store";
import { T } from "@/lib/story";
import Driver from "./Driver";

const World = dynamic(() => import("@/scene/World"), { ssr: false });

/** Swatch colours match the four 3D slabs. */
const SWATCH = ["#f7f7f3", "#0e6b57", "#23272f", "#c4a062"];

const wrap = "mx-auto w-full max-w-7xl px-5 sm:px-8 lg:px-12";

/* One scroll step: a full-height block whose card sits left on desktop and at the bottom on phones. */
function Step({
  t,
  id,
  children,
  tall = false,
  labelledBy,
}: {
  t: number;
  id?: string;
  children: React.ReactNode;
  tall?: boolean;
  labelledBy?: string;
}) {
  return (
    <section
      id={id}
      data-t={t}
      aria-labelledby={labelledBy}
      className={`relative flex ${tall ? "min-h-[130svh]" : "min-h-[100svh]"} items-end pb-6 sm:pb-10 lg:items-center lg:pb-0`}
    >
      <div className={`${wrap} w-full`}>
        <div className="w-full max-w-[540px]">{children}</div>
      </div>
    </section>
  );
}

function Card({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  return <div className={`panel rounded-[28px] p-6 sm:p-9 ${className}`}>{children}</div>;
}

/** Mini index shown on every step card: where you are in this chapter, and a shortcut to the other steps. */
function StepIndex({ label, items, active }: { label: string; items: { id: string; name: string }[]; active: number }) {
  return (
    <nav aria-label={`${label} steps`} className="mb-5 border-b border-ink/10 pb-4">
      <div className="flex items-center justify-between text-[13px] font-semibold text-ink/55">
        <span>{label}</span>
        <span className="tnum">
          {active + 1} / {items.length}
        </span>
      </div>
      <ol className="mt-2.5 flex flex-wrap gap-1.5">
        {items.map((it, k) => (
          <li key={it.id}>
            <a
              href={`#${it.id}`}
              aria-current={k === active ? "step" : undefined}
              className={`block rounded-full px-2.5 py-1 text-[13px] font-semibold transition-colors ${
                k === active ? "bg-ink text-white" : k < active ? "bg-accent/10 text-accent hover:bg-accent/20" : "bg-ink/[0.05] text-ink/55 hover:text-ink"
              }`}
            >
              {it.name}
            </a>
          </li>
        ))}
      </ol>
    </nav>
  );
}

const layerSteps = layers.map((l) => ({ id: `layer-step-${l.id}`, name: l.name }));
const roleSteps = experience.map((r, i) => ({ id: `role-step-${i}`, name: r.company.split(" ")[0] }));
const projectSteps = projects.map((p) => ({ id: `project-step-${p.slug}`, name: p.name }));

function Pills({ items, dark = false }: { items: string[]; dark?: boolean }) {
  return (
    <ul className="flex flex-wrap gap-2">
      {items.map((s) => (
        <li
          key={s}
          className={`rounded-full px-3.5 py-1.5 text-[15px] font-medium ${dark ? "bg-ink text-white" : "bg-ink/[0.06] text-ink"}`}
        >
          {s}
        </li>
      ))}
    </ul>
  );
}

/* ───────── Nav ───────── */

const NAV: { id: Chapter; href: string; label: string }[] = [
  { id: "skills", href: "#skills", label: "Skills" },
  { id: "experience", href: "#experience", label: "Experience" },
  { id: "work", href: "#work", label: "Work" },
  { id: "about", href: "#about", label: "About" },
  { id: "contact", href: "#contact", label: "Contact" },
];

function Nav() {
  const current = useStore(chapter);
  const [open, setOpen] = useState(false);
  return (
    <header className="fixed inset-x-0 top-0 z-50">
      <div id="progress" className="absolute inset-x-0 top-0 h-[3px] origin-left bg-accent" style={{ transform: "scaleX(0)" }} aria-hidden="true" />
      <nav aria-label="Main" className={`${wrap} flex items-center justify-between gap-4 py-4`}>
        <a href="#top" className="panel flex items-center gap-2.5 rounded-full py-1.5 pl-1.5 pr-4 text-[15px] font-semibold">
          <span className="grid h-8 w-8 place-items-center rounded-full bg-ink text-xs font-bold tracking-wide text-white">SS</span>
          <span className="hidden sm:inline">Subhan Shoukat</span>
        </a>
        <ul className="panel hidden items-center gap-1 rounded-full p-1.5 md:flex">
          {NAV.map((n) => (
            <li key={n.id}>
              <a
                href={n.href}
                aria-current={current === n.id ? "true" : undefined}
                className={`block rounded-full px-4 py-1.5 text-[15px] font-medium transition-colors ${
                  current === n.id ? "bg-ink text-white" : "text-ink/70 hover:text-ink"
                }`}
              >
                {n.label}
              </a>
            </li>
          ))}
        </ul>
        <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={() => setOpen((o) => !o)}
          aria-expanded={open}
          aria-controls="mobile-menu"
          className="panel rounded-full px-4 py-2.5 text-[15px] font-semibold md:hidden"
        >
          {open ? "Close" : "Menu"}
        </button>
        <a href={profile.cv} download className="rounded-full bg-accent px-5 py-2.5 text-[15px] font-semibold text-white shadow-[0_10px_24px_-10px_rgba(14,107,87,.7)] transition-colors hover:bg-accent-deep">
          Download CV
        </a>
        </div>
      </nav>
      {open && (
        <div id="mobile-menu" className={`${wrap} md:hidden`}>
          <ul className="panel grid gap-1 rounded-3xl p-2">
            {NAV.map((n) => (
              <li key={n.id}>
                <a
                  href={n.href}
                  onClick={() => setOpen(false)}
                  className={`block rounded-2xl px-4 py-3 text-lg font-semibold ${current === n.id ? "bg-ink text-white" : ""}`}
                >
                  {n.label}
                </a>
              </li>
            ))}
          </ul>
        </div>
      )}
    </header>
  );
}

/* ───────── Sections ───────── */

function Hero() {
  return (
    <section id="top" data-t={T.hero} aria-labelledby="hero-title" className="relative flex min-h-[100svh] items-end pb-10 lg:items-center lg:pb-0">
      <div className={`${wrap} w-full`}>
        <div className="max-w-[620px]">
          <p className="rise text-lg font-medium text-ink/70" style={{ animationDelay: "0.15s" }}>
            {profile.role}, {profile.location}
          </p>
          <h1 id="hero-title" className="rise display mt-3 text-[3.3rem] sm:text-7xl lg:text-[5.4rem]" style={{ animationDelay: "0.3s" }}>
            Subhan Shoukat
          </h1>
          <p className="rise mt-6 max-w-[34rem] text-xl leading-relaxed text-ink/80 sm:text-2xl sm:leading-relaxed" style={{ animationDelay: "0.5s" }}>
            I build every layer of a product, from the interface people touch to the APIs, data and cloud behind it.
          </p>
          <p className="rise mt-4 max-w-[34rem] text-base leading-relaxed text-ink/65 sm:text-lg" style={{ animationDelay: "0.62s" }}>
            2+ years shipping production apps with MERN, Next.js and TypeScript, including services used by 700+ people
            across 20+ brands and an order platform that handles millions of orders a month.
          </p>
          <div className="rise mt-8 flex flex-wrap gap-3" style={{ animationDelay: "0.75s" }}>
            <a href={`mailto:${profile.email}`} className="btn-primary">
              Email me
            </a>
            <a href="#skills" className="btn-ghost">
              Explore my stack
            </a>
          </div>
        </div>
      </div>
      <p className="scroll-cue pointer-events-none absolute bottom-6 right-6 hidden text-sm font-medium text-ink/55 lg:block">
        Scroll to take the stack apart
      </p>
    </section>
  );
}

function Skills() {
  return (
    <div id="skills">
      <Step t={T.skillsIntro} labelledBy="skills-title">
        <Card>
          <h2 id="skills-title" className="display-sm text-4xl sm:text-5xl">
            Full stack, layer by layer
          </h2>
          <p className="mt-4 text-lg leading-relaxed text-ink/70">
            Most products are four layers deep. I work in all of them. Keep scrolling and the stack opens up, one
            layer at a time.
          </p>
          <ul className="mt-6 grid grid-cols-2 gap-3">
            {layers.map((l, i) => (
              <li key={l.id} className="flex items-center gap-2.5 font-semibold">
                <span className="h-4 w-4 rounded-[5px] ring-1 ring-ink/15" style={{ background: SWATCH[i] }} aria-hidden="true" />
                {l.name}
              </li>
            ))}
          </ul>
        </Card>
      </Step>
      {layers.map((l, i) => (
        <Step key={l.id} id={layerSteps[i].id} t={T.layer(i)} labelledBy={`layer-${l.id}`}>
          <Card>
            <StepIndex label="Skills, layer by layer" items={layerSteps} active={i} />
            <h3 id={`layer-${l.id}`} className="display-sm flex items-center gap-3 text-4xl sm:text-5xl">
              <span className="h-5 w-5 shrink-0 rounded-md ring-1 ring-ink/15" style={{ background: SWATCH[i] }} aria-hidden="true" />
              {l.name}
            </h3>
            <p className="mt-3 text-lg leading-relaxed text-ink/70">{l.line}</p>
            <div className="mt-6">
              <Pills items={l.skills} />
            </div>
          </Card>
        </Step>
      ))}
    </div>
  );
}

function Experience() {
  return (
    <div id="experience">
      <Step t={T.experienceIntro} labelledBy="experience-title">
        <Card>
          <h2 id="experience-title" className="display-sm text-4xl sm:text-5xl">
            Where I&apos;ve built it
          </h2>
          <p className="mt-4 text-lg leading-relaxed text-ink/70">
            Four teams since early 2024, from teaching MERN to engineering production platforms. Each platform is a
            role, and the path climbs to today.
          </p>
        </Card>
      </Step>
      {experience.map((r, i) => (
        <Step key={r.company} id={roleSteps[i].id} t={T.role(i)} labelledBy={`role-${i}`}>
          <Card>
            <StepIndex label="Experience, oldest to newest" items={roleSteps} active={i} />
            <p className="text-[15px] font-semibold text-accent">
              {r.start} – {r.end}
            </p>
            <h3 id={`role-${i}`} className="display-sm mt-2 text-3xl sm:text-4xl">
              {r.company}
            </h3>
            <p className="mt-1.5 font-medium text-ink/65">
              {r.title}, {r.where}
            </p>
            <ul className="mt-5 space-y-2.5">
              {r.points.map((pt) => (
                <li key={pt} className="relative pl-5 leading-relaxed text-ink/85">
                  <span className="absolute left-0 top-[0.62em] h-1.5 w-1.5 rounded-full bg-accent" aria-hidden="true" />
                  {pt}
                </li>
              ))}
            </ul>
          </Card>
        </Step>
      ))}
    </div>
  );
}

function Work() {
  return (
    <div id="work">
      <Step t={T.workIntro} labelledBy="work-title">
        <Card>
          <h2 id="work-title" className="display-sm text-4xl sm:text-5xl">
            Selected work
          </h2>
          <p className="mt-4 text-lg leading-relaxed text-ink/70">
            Platforms I&apos;ve built for clients and products over the last two years, from logistics to climate
            reporting to AI. The screens are illustrations of what each one does.
          </p>
        </Card>
      </Step>
      {projects.map((p, i) => (
        <Step key={p.slug} id={projectSteps[i].id} t={T.project(i)} labelledBy={`project-${p.slug}`}>
          <Card>
            <StepIndex label="Selected work" items={projectSteps} active={i} />
            <p className="text-[15px] font-semibold text-accent">{p.kind}</p>
            <h3 id={`project-${p.slug}`} className="display-sm mt-2 text-4xl sm:text-5xl">
              {p.name}
            </h3>
            <p className="mt-4 text-lg leading-relaxed text-ink/75">{p.summary}</p>
            {p.facts && (
              <dl className="mt-6 grid grid-cols-3 gap-3 border-t border-ink/10 pt-5">
                {p.facts.map((f) => (
                  <div key={f.label}>
                    <dt className="sr-only">{f.label}</dt>
                    <dd>
                      <span className="display-sm block text-2xl sm:text-3xl">{f.value}</span>
                      <span className="mt-1 block text-sm text-ink/60">{f.label}</span>
                    </dd>
                  </div>
                ))}
              </dl>
            )}
            {p.stack.length > 0 && (
              <div className="mt-6">
                <Pills items={p.stack} />
              </div>
            )}
          </Card>
        </Step>
      ))}
    </div>
  );
}

function About() {
  return (
    <div id="about">
      <Step t={T.about} labelledBy="about-title">
        <Card>
          <div className="flex items-center gap-5">
            <img src={profile.photo} alt="Subhan Shoukat" width={640} height={800} className="h-24 w-20 shrink-0 rounded-2xl object-cover sm:h-28 sm:w-24" />
            <div>
              <h2 id="about-title" className="display-sm text-3xl sm:text-4xl">
                About me
              </h2>
              <p className="mt-1 text-ink/65">{profile.location}</p>
            </div>
          </div>
          <p className="mt-6 text-lg leading-relaxed text-ink/80">
            I studied Software Engineering at the University of Agriculture, Faisalabad, and have spent the last 2+
            years shipping production software. I care about clean data models, sensible APIs and interfaces people
            enjoy using.
          </p>
          <p className="mt-4 text-lg leading-relaxed text-ink/80">
            Teaching is part of how I work: I started as a MERN instructor, and today I review code and pair with
            interns so the whole team ships better software.
          </p>
          <div className="mt-6 rounded-2xl bg-ink/[0.05] p-4">
            <p className="font-semibold">{education.degree}</p>
            <p className="text-ink/65">
              {education.school}, {education.years}
            </p>
          </div>
        </Card>
      </Step>
    </div>
  );
}

function Contact() {
  return (
    <footer id="contact" data-t={T.contact} aria-labelledby="contact-title" className="relative flex min-h-[100svh] flex-col justify-end pb-6 lg:justify-center lg:pb-0">
      <div className={`${wrap} w-full`}>
        <div className="max-w-[560px]">
          <Card>
            <h2 id="contact-title" className="display-sm text-4xl sm:text-5xl">
              Let&apos;s build something together
            </h2>
            <p className="mt-4 text-lg leading-relaxed text-ink/70">
              Open to full stack and back-end roles, remote or on-site, and to freelance projects.
            </p>
            <div className="mt-7 flex flex-wrap gap-3">
              <a href={`mailto:${profile.email}`} className="btn-primary">
                Email me
              </a>
              <a href={profile.cv} download className="btn-ghost">
                Download CV
              </a>
            </div>
            <dl className="mt-8 grid grid-cols-1 gap-4 border-t border-ink/10 pt-6 sm:grid-cols-3">
              <div className="sm:col-span-3">
                <dt className="text-sm text-ink/55">Email</dt>
                <dd>
                  <a href={`mailto:${profile.email}`} className="font-semibold hover:text-accent">
                    {profile.email}
                  </a>
                </dd>
              </div>
<div>
                <dt className="text-sm text-ink/55">Phone</dt>
                <dd>
                  <a href={profile.phoneHref} className="font-semibold hover:text-accent">
                    {profile.phone}
                  </a>
                </dd>
              </div>
              <div>
                <dt className="text-sm text-ink/55">LinkedIn</dt>
                <dd>
                  <a href={profile.linkedin} target="_blank" rel="noreferrer" className="font-semibold hover:text-accent">
                    subhan-shoukat
                  </a>
                </dd>
              </div>
              <div>
                <dt className="text-sm text-ink/55">GitHub</dt>
                <dd>
                  <a href={profile.github} target="_blank" rel="noreferrer" className="font-semibold hover:text-accent">
                    Subhan-ui
                  </a>
                </dd>
              </div>
            </dl>
          </Card>
          <p className="mt-6 px-2 text-sm text-ink/55">
            © {new Date().getFullYear()} Subhan Shoukat. Built with Next.js, TypeScript and Three.js.
          </p>
        </div>
      </div>
    </footer>
  );
}

export default function Page() {
  return (
    <>
      <World />
      <Driver />
      <Nav />
      <main id="main" className="relative z-10">
        <Hero />
        <Skills />
        <Experience />
        <Work />
        <About />
      </main>
      <div className="relative z-10">
        <Contact />
      </div>
    </>
  );
}
