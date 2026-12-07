import { createFileRoute } from "@tanstack/react-router";

import { PageIntro, PageShell } from "@/components/site/PageShell";
import { Portfolio } from "@/components/site/Portfolio";
import { pageHead } from "@/lib/seo";

export const Route = createFileRoute("/portfolio")({
  validateSearch: (search: { expert?: unknown }): { expert?: string } => ({ ...(typeof search.expert === "string" ? { expert: search.expert } : {}) }),
  head: () => pageHead({ title: "Book Design, Website & Marketing Portfolio | BrainboxPress", description: "Explore BrainboxPress portfolio samples, clearly labelled concept work, book covers, author websites, trailers and promotional designs.", path: "/portfolio" }),
  component: PortfolioPage,
});

function PortfolioPage() {
  const { expert } = Route.useSearch();
  return <PageShell><PageIntro eyebrow="Past Work & Samples" title={<>Creative work, presented <em className="text-gold-deep">honestly.</em></>} intro="Browse by service type or view an expert's published work. Demonstration pieces are always labelled and never presented as client results." /><Portfolio expertId={expert} /></PageShell>;
}
