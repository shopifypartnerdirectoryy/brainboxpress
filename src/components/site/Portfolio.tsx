import { Info, ArrowUpRight } from "lucide-react";
import { useMemo, useState } from "react";

import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { usePublicContent } from "@/hooks/use-public-content";
import { mediaUrl, type PortfolioEntry } from "@/lib/content.types";
import { cn } from "@/lib/utils";

import { Reveal } from "./Reveal";
import { SectionHeading } from "./SectionHeading";

const FILTERS = [
  ["all", "All"], ["covers", "Covers"], ["websites", "Websites"], ["trailers", "Trailers"], ["marketing", "Marketing"], ["books", "Books Done"],
] as const;
const KIND_LABELS: Record<string, string> = { concept: "Concept Work", sample: "Sample Design", illustrative: "Illustrative Example", client: "Client Project" };

export function Portfolio({ expertId }: { expertId?: string | undefined }) {
  const { data, isLoading } = usePublicContent();
  const [filter, setFilter] = useState("all");
  const [selected, setSelected] = useState<PortfolioEntry | null>(null);
  const entries = useMemo(() => (data?.portfolio ?? []).filter((item) => (!expertId || item.expert_id === expertId) && (filter === "all" || item.category === filter)), [data, expertId, filter]);
  return (
    <section id="portfolio" aria-labelledby="portfolio-title" className="scroll-mt-20 bg-card py-20 lg:py-28">
      <div className="mx-auto max-w-7xl px-5 sm:px-8">
        <Reveal className="flex flex-col justify-between gap-8 lg:flex-row lg:items-end">
          <SectionHeading id="portfolio-title" eyebrow="Portfolio Showcase" title={<>Our Creative <em className="italic text-gold-deep">Work</em></>} intro="Explore book covers, websites, trailers, marketing designs and book-presentation work from the BrainboxPress catalogue." />
          <p className="flex max-w-sm items-start gap-3 border-l-2 border-gold bg-mist px-5 py-4 text-sm leading-relaxed text-muted-foreground"><Info className="mt-0.5 h-4 w-4 shrink-0 text-gold-deep" aria-hidden="true" />Concept Work, Sample Designs and Illustrative Examples are demonstrations, not completed client projects.</p>
        </Reveal>
        <div className="mt-10 flex flex-wrap gap-2" aria-label="Filter portfolio">{FILTERS.map(([value, label]) => <button key={value} type="button" aria-pressed={filter === value} onClick={() => setFilter(value)} className={cn("min-h-10 border px-4 text-xs font-semibold", filter === value ? "border-navy bg-navy text-navy-foreground" : "border-border text-navy hover:border-gold")}>{label}</button>)}</div>
        {isLoading && <p className="mt-10 text-muted-foreground">Loading portfolio…</p>}
        <ul className="mt-12 grid gap-8 sm:grid-cols-2 lg:grid-cols-3">
          {entries.map((item, index) => {
            const image = mediaUrl(item.image_url, data?.mediaUrls ?? {});
            return (
              <Reveal as="li" key={item.id} delay={(index % 3) * 70}>
                <article className="group flex h-full flex-col">
                  <div className="relative aspect-[4/3] overflow-hidden bg-navy">
                    {image ? <img src={image} alt={`${item.title} — ${KIND_LABELS[item.kind] ?? item.kind}`} width={1200} height={900} loading="lazy" decoding="async" className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-[1.03]" /> : <div className="flex h-full items-center justify-center p-8 text-center font-serif text-3xl text-gold">{item.title}</div>}
                    <span className="absolute left-4 top-4 bg-mist/95 px-3 py-1.5 text-[0.65rem] font-bold uppercase tracking-[0.16em] text-navy">{KIND_LABELS[item.kind] ?? item.kind}</span>
                  </div>
                  <div className="flex flex-1 flex-col border-b border-border py-5">
                    <h3 className="text-2xl text-navy">{item.title}</h3>
                    {(item.author_name || item.genre) && <p className="mt-2 text-sm text-muted-foreground">{[item.author_name, item.genre].filter(Boolean).join(" · ")}</p>}
                    <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{item.what_we_did}</p>
                    <div className="mt-auto flex flex-wrap gap-4 pt-5">
                      <button type="button" onClick={() => setSelected(item)} className="text-left text-sm font-semibold text-navy underline decoration-gold underline-offset-4">View Case Study</button>
                      {item.sample_url && <a href={item.sample_url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-sm font-semibold text-navy underline decoration-gold underline-offset-4">View Sample <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" /></a>}
                    </div>
                  </div>
                </article>
              </Reveal>
            );
          })}
        </ul>
        {!isLoading && !entries.length && <p className="mt-10 border-l-2 border-gold bg-mist p-6 text-muted-foreground">No published portfolio entries match this filter yet.</p>}
      </div>
      <Dialog open={!!selected} onOpenChange={(open) => { if (!open) setSelected(null); }}>
        <DialogContent className="max-h-[90dvh] overflow-y-auto sm:max-w-2xl">
          <DialogHeader><DialogTitle className="font-serif text-3xl text-navy">{selected?.title}</DialogTitle><DialogDescription>{selected ? KIND_LABELS[selected.kind] : ""}</DialogDescription></DialogHeader>
          {selected && <div className="space-y-6 text-sm leading-relaxed text-charcoal">
            <div><h3 className="eyebrow text-gold-deep">Before</h3><p className="mt-2">{selected.before_text ?? "No client before-state is published for this demonstration."}</p></div>
            <div><h3 className="eyebrow text-gold-deep">What We Did</h3><p className="mt-2">{selected.what_we_did ?? "No project notes are published."}</p></div>
            <div><h3 className="eyebrow text-gold-deep">After</h3><p className="mt-2">{selected.after_text ?? "No client after-state is published for this demonstration."}</p></div>
            <div><h3 className="eyebrow text-gold-deep">Result Achieved</h3><p className="mt-2">{selected.result_text ?? "No client result is claimed for this demonstration."}</p></div>
          </div>}
        </DialogContent>
      </Dialog>
    </section>
  );
}
