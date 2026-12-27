import type { Metadata } from "next";
import Contact from "@/components/Contact";
import Design from "@/components/design/Design";
import Experience from "@/components/Experience";
import Header from "@/components/Header";
import Hero from "@/components/Hero";
import Skills from "@/components/Skills";
import Town from "@/components/town/Town";
import Work from "@/components/Work";
import { structuredData } from "@/lib/search";
import { configured } from "@/server/config";

/** Only for this page: a missing page must not claim to be the home page. */
export const metadata: Metadata = {
  alternates: { canonical: "/" },
  robots: { "max-image-preview": "large" },
};

export default function Page() {
  return (
    <>
      <Header />
      <main id="main">
        <Hero />
        <Work />
        <Experience />
        <section className="band" id="design">
          <h2>Design a system that can grow</h2>
          <p className="sub">
            Pick an AI assistant, payments, ride sharing or video streaming, then add features, parts or a whole architecture. Watch the
            traffic move, and see what breaks as more people arrive.
          </p>
          <Design />
        </section>
        <section className="band field" id="playground">
          <h2 style={{ maxWidth: "15em" }}>Orders from everywhere. One system, nothing lost.</h2>
          <p className="sub">
            Six sources send orders into one system, and vans bring the parcels to the people who ordered. Place an order and follow it to
            your door. Then switch a service off.
          </p>
          <Town real={configured()} />
        </section>
        <Skills />
        <Contact />
      </main>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(structuredData) }} />
    </>
  );
}
