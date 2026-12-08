import { Clock3, ListChecks, MoveRight } from "lucide-react";

import { usePublicContent } from "@/hooks/use-public-content";
import type { Service } from "@/lib/services";

export function ServiceGuidance({ service }: { service: Service }) {
  const { data } = usePublicContent();
  const managed = data?.serviceContent.find((item) => item.service_id === service.id);
  const approved = [...(service.inclusions ?? []), ...(service.scope ?? [])];
  const whatYouGet = managed?.what_you_get || (approved.length ? approved.join(". ") : service.summary);
  const timeline = managed?.timeline || "Your estimated completion timeframe will be confirmed in the project quote.";
  const next = managed?.what_happens_next || "Send your project details. We will review them, assign the relevant specialist and provide a clear quote before work begins.";
  return (
    <section aria-label="Service deliverables, timeline and next steps" className="bg-mist py-16 lg:py-20">
      <div className="mx-auto grid max-w-7xl gap-6 px-5 sm:px-8 lg:grid-cols-3">
        <article className="border-t-2 border-gold bg-card p-7"><ListChecks className="h-6 w-6 text-gold-deep" aria-hidden="true" /><h2 className="mt-5 text-3xl text-navy">What You Get</h2><p className="mt-3 leading-relaxed text-muted-foreground">{whatYouGet}</p></article>
        <article className="border-t-2 border-gold bg-card p-7"><Clock3 className="h-6 w-6 text-gold-deep" aria-hidden="true" /><h2 className="mt-5 text-3xl text-navy">Timeline</h2><p className="mt-3 leading-relaxed text-muted-foreground">{timeline}</p></article>
        <article className="border-t-2 border-gold bg-card p-7"><MoveRight className="h-6 w-6 text-gold-deep" aria-hidden="true" /><h2 className="mt-5 text-3xl text-navy">What Happens Next</h2><p className="mt-3 leading-relaxed text-muted-foreground">{next}</p></article>
      </div>
    </section>
  );
}
