// What search engines and AI assistants read about Subhan. Every fact comes from content.ts, so the two never disagree.

import { contact, education, hero, jobs, profile, projects, skills, type Project } from "./content.ts";

const home = `${profile.site}/`;

/** Schema.org data in the page: this is Subhan's own site, this page is their profile, and these accounts are theirs too. */
export const structuredData = {
  "@context": "https://schema.org",
  "@graph": [
    { "@type": "WebSite", "@id": `${home}#website`, url: home, name: profile.name, inLanguage: "en", publisher: { "@id": `${home}#person` } },
    {
      "@type": "ProfilePage",
      "@id": `${home}#page`,
      url: home,
      name: `${profile.name}, ${profile.role}`,
      inLanguage: "en",
      isPartOf: { "@id": `${home}#website` },
      mainEntity: { "@id": `${home}#person` },
    },
    {
      "@type": "Person",
      "@id": `${home}#person`,
      name: profile.name,
      url: home,
      jobTitle: profile.role,
      description: profile.description,
      email: `mailto:${profile.email}`,
      address: { "@type": "PostalAddress", addressCountry: "PK" },
      worksFor: { "@type": "Organization", name: jobs[0].company },
      alumniOf: { "@type": "CollegeOrUniversity", name: education.school },
      knowsAbout: skills.flatMap(({ tools }) => tools),
      sameAs: [profile.linkedin, profile.github, profile.facebook],
    },
  ],
};

/** The whole page as plain text, for the AI tools that look for /llms.txt. */
export function llmsText() {
  const work = Object.values(projects).map(
    ({ name, about, part, tech, link }: Project) => `- ${link ? `[${name}](${link.href})` : name}: ${about} ${part} Built with ${tech}.`,
  );
  const career = jobs.map(({ company, role, when, summary, figures = [], points }) =>
    [`### ${company}`, `${role}. ${when}.`, summary, [...figures.map((f) => f.join(" ")), ...points].map((p) => `- ${p}`).join("\n")].join("\n\n"),
  );
  return `${[
    `# ${profile.name}`,
    `> ${profile.description}`,
    `${hero.lead} ${hero.open}`,
    "## Selected work",
    work.join("\n"),
    "## Experience",
    ...career,
    "## Education",
    `${education.degree}, ${education.school}, ${education.when}`,
    "## Skills",
    skills.map(({ layer, tools }) => `- ${layer}: ${tools.join(", ")}`).join("\n"),
    "## Contact",
    contact.text,
    [
      `- [Portfolio](${home})`,
      `- [CV](${profile.site}${profile.cv})`,
      `- [LinkedIn](${profile.linkedin})`,
      `- [GitHub](${profile.github})`,
      `- Email: ${profile.email}`,
    ].join("\n"),
  ].join("\n\n")}\n`;
}
