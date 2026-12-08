import { getService, type ServiceId } from "@/lib/services";

import { Reveal } from "./Reveal";
import { ServiceCard } from "./ServiceCard";
import { SERVICE_ICONS } from "./service-icons";

const IDS: ServiceId[] = ["reader-magnet", "email-funnel", "landing-page", "arc-management", "email-audience-capture", "website-positioning", "launch-architecture", "direct-sales-pathways", "long-term-marketing-framework"];

export function ReaderGrowthTools() {
  return (
    <div className="mt-16 border-t border-border pt-14" aria-labelledby="reader-growth-title">
      <Reveal><p className="eyebrow text-gold-deep">Reader Growth Tools</p><h3 id="reader-growth-title" className="mt-3 max-w-3xl text-4xl leading-tight text-navy sm:text-5xl">Attract readers, build your audience and establish sustainable book marketing systems.</h3><p className="mt-5 max-w-2xl leading-relaxed text-muted-foreground">These quote-based solutions connect your book presentation, reader sign-ups, launch planning and long-term marketing. Exact scope and pricing are agreed before work begins.</p></Reveal>
      <div className="mt-10 grid gap-6 md:grid-cols-2 lg:grid-cols-3">{IDS.map((id, index) => { const service = getService(id)!; return <Reveal key={id} delay={(index % 3) * 70} className="h-full"><ServiceCard service={service} icon={SERVICE_ICONS[id]} /></Reveal>; })}</div>
    </div>
  );
}
