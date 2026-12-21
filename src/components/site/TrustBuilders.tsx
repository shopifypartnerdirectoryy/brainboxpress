import { Link } from "@tanstack/react-router";
import { BadgeCheck, BookOpenCheck, FileCheck2, ShieldCheck, Users, WalletCards } from "lucide-react";

import { usePublicContent } from "@/hooks/use-public-content";

import { Reveal } from "./Reveal";
import { SectionHeading } from "./SectionHeading";

const SPECIALISTS = ["Editors handle editing.", "Designers handle book covers and design.", "Marketers handle marketing.", "Web designers handle websites."];

export function TrustBuilders() {
  const { data } = usePublicContent();
  return (
    <section id="trust" aria-labelledby="trust-title" className="scroll-mt-20 bg-navy py-20 text-navy-foreground lg:py-28">
      <div className="mx-auto max-w-7xl px-5 sm:px-8">
        <Reveal>
          <SectionHeading
            id="trust-title"
            tone="light"
            eyebrow="Why Authors Can Work With Confidence"
            title={<>Specialists, clear terms and <em className="italic text-gold">your ownership.</em></>}
            intro="Every project is assigned to a specialist in the relevant service, with a clear quote and client approval before final delivery."
          />
        </Reveal>

        <div className="mt-14 grid gap-px overflow-hidden border border-navy-foreground/15 bg-navy-foreground/15 md:grid-cols-2 lg:grid-cols-3">
          <article className="bg-navy p-7 sm:p-8">
            <BadgeCheck className="h-8 w-8 text-gold" strokeWidth={1.4} aria-hidden="true" />
            <span className="mt-6 inline-flex border border-gold/60 px-3 py-1 text-[0.68rem] font-bold uppercase tracking-[0.16em] text-gold">Vetted Expert</span>
            <h3 className="mt-4 text-3xl">Vetted Experts Only</h3>
            <p className="mt-3 leading-relaxed text-navy-muted">Every expert is vetted, reviewed, and experienced.</p>
          </article>
          <article className="bg-navy p-7 sm:p-8">
            <Users className="h-8 w-8 text-gold" strokeWidth={1.4} aria-hidden="true" />
            <h3 className="mt-6 text-3xl">Specialists — Not Generalists</h3>
            <ul className="mt-4 space-y-2 text-sm leading-relaxed text-navy-muted">
              {SPECIALISTS.map((item) => <li key={item}>{item}</li>)}
            </ul>
            <p className="mt-3 text-sm text-navy-muted">Every professional focuses on their specialty.</p>
          </article>
          <article className="bg-navy p-7 sm:p-8">
            <WalletCards className="h-8 w-8 text-gold" strokeWidth={1.4} aria-hidden="true" />
            <h3 className="mt-6 text-3xl">You Keep 100% Rights &amp; Royalties</h3>
            <p className="mt-3 leading-relaxed text-navy-muted">You own your book. You retain 100% of your rights and royalties. Always.</p>
          </article>
        </div>

        <div className="mt-10 grid gap-8 border-y border-gold/30 py-10 sm:grid-cols-3">
          {(data?.metrics ?? []).map((metric) => (
            <div key={metric.id}>
              <p className="font-serif text-5xl text-gold sm:text-6xl">{metric.value.toLocaleString("en-US")}{metric.suffix}</p>
              <p className="eyebrow mt-2 text-navy-foreground">{metric.label}</p>
            </div>
          ))}
          {!data && <p className="font-serif text-5xl text-gold">800+</p>}
        </div>

        <div className="mt-12 grid gap-8 lg:grid-cols-[1.2fr_0.8fr]">
          <div className="grid gap-6 sm:grid-cols-3">
            <div><FileCheck2 className="h-6 w-6 text-gold" aria-hidden="true" /><h3 className="mt-4 text-2xl">Clear quote</h3><p className="mt-2 text-sm text-navy-muted">A clear quote before work begins.</p></div>
            <div><ShieldCheck className="h-6 w-6 text-gold" aria-hidden="true" /><h3 className="mt-4 text-2xl">Client approval</h3><p className="mt-2 text-sm text-navy-muted">You review and approve work before final delivery.</p></div>
            <div><BookOpenCheck className="h-6 w-6 text-gold" aria-hidden="true" /><h3 className="mt-4 text-2xl">Transparent pricing</h3><p className="mt-2 text-sm text-navy-muted">No hidden fees. Custom projects receive custom quotes.</p></div>
          </div>
          <div className="border-l-2 border-gold pl-6">
            <p className="eyebrow text-gold">Free Resources</p>
            <div className="mt-4 flex flex-col gap-3 text-sm">
              <Link to="/assessment" className="underline decoration-gold underline-offset-4">Free Book Assessment</Link>
              <Link to="/resources" className="underline decoration-gold underline-offset-4">Free Guides</Link>
              <Link to="/resources/$slug" params={{ slug: "book-launch-roadmap-checklist" }} className="underline decoration-gold underline-offset-4">Launch Roadmap Checklist</Link>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
