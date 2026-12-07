import { createFileRoute } from "@tanstack/react-router";

import { PageIntro, PageShell } from "@/components/site/PageShell";
import { ReviewsLibrary } from "@/components/site/ReviewsLibrary";
import { pageHead } from "@/lib/seo";

export const Route = createFileRoute("/reviews")({
  head: () => pageHead({ title: "Author Reviews & Book Service Testimonials | BrainboxPress", description: "Search genuine published BrainboxPress author reviews by author, book, service, genre and star rating, with statistics calculated from published records.", path: "/reviews" }),
  component: ReviewsPage,
});

function ReviewsPage() {
  return <PageShell><PageIntro eyebrow="Author Review Library" title={<>Real feedback. <em className="text-gold-deep">Clear service context.</em></>} intro="Every published record includes an author, book, service, written review and rating. Statistics use only genuine published records." /><ReviewsLibrary /></PageShell>;
}
