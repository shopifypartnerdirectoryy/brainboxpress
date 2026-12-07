import { createFileRoute } from "@tanstack/react-router";

import { PageIntro, PageShell } from "@/components/site/PageShell";
import { TeamDirectory } from "@/components/site/TeamDirectory";
import { pageHead } from "@/lib/seo";

export const Route = createFileRoute("/team")({
  head: () => pageHead({ title: "Meet 26 Book Publishing & Marketing Experts | BrainboxPress", description: "Explore the BrainboxPress team of vetted editors, designers, marketers, web designers, ghostwriters, translators and author-service specialists.", path: "/team" }),
  component: TeamPage,
});

function TeamPage() {
  return <PageShell><PageIntro eyebrow="Our Expert Team" title={<>The right specialist for <em className="text-gold-deep">your book.</em></>} intro="Choose a department, filter by service or genre, search by name, and message or request a quote from a specific expert." /><TeamDirectory /></PageShell>;
}
