import type { Metadata, Viewport } from "next";
import "@fontsource-variable/mona-sans/standard.css";
import "lenis/dist/lenis.css";
import "./globals.css";
import { profile } from "@/lib/content";

const description =
  "Subhan Shoukat, full stack developer (MERN, Next.js, TypeScript, GraphQL, AWS) with 2+ years shipping production web and mobile apps, including services used by 700+ people across 20+ brands.";

export const metadata: Metadata = {
  metadataBase: new URL(profile.site),
  title: "Subhan Shoukat, Full Stack Developer",
  description,
  keywords: ["Subhan Shoukat", "Full Stack Developer", "MERN", "Next.js", "TypeScript", "Node.js", "MongoDB", "GraphQL", "AWS", "Faisalabad", "Pakistan"],
  authors: [{ name: profile.name, url: profile.site }],
  icons: { icon: "/icon.svg" },
  openGraph: {
    type: "profile",
    url: profile.site,
    title: "Subhan Shoukat, Full Stack Developer",
    description,
    images: [{ url: "/og.png", width: 1200, height: 630, alt: "Subhan Shoukat, full stack developer" }],
  },
  twitter: { card: "summary_large_image", title: "Subhan Shoukat, Full Stack Developer", description, images: ["/og.png"] },
};

export const viewport: Viewport = { themeColor: "#ecedea" };

const personLd = {
  "@context": "https://schema.org",
  "@type": "Person",
  name: profile.name,
  jobTitle: "Full Stack Developer",
  email: `mailto:${profile.email}`,
  url: profile.site,
  address: { "@type": "PostalAddress", addressLocality: "Faisalabad", addressCountry: "PK" },
  sameAs: [profile.linkedin, profile.github],
  knowsAbout: ["React", "Next.js", "TypeScript", "Node.js", "MongoDB", "PostgreSQL", "GraphQL", "AWS", "Docker", "React Native"],
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        <a
          href="#main"
          className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-md focus:bg-white focus:px-4 focus:py-2 focus:text-ink"
        >
          Skip to content
        </a>
        {children}
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(personLd) }} />
      </body>
    </html>
  );
}
