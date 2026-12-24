import { Link } from "@tanstack/react-router";
import { ChevronLeft, ChevronRight, Search, Star } from "lucide-react";
import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { usePublicContent } from "@/hooks/use-public-content";
import { initials, mediaUrl } from "@/lib/content.types";
import { getPublicReviews } from "@/lib/public-content.functions";
import { SERVICES, getService } from "@/lib/services";

import { Reveal } from "./Reveal";
import { SectionHeading } from "./SectionHeading";

export function Stars({ rating }: { rating: number }) {
  return <span className="flex text-gold-deep" role="img" aria-label={`${rating} out of 5 stars`}>{Array.from({ length: 5 }, (_, index) => <Star key={index} className={`h-4 w-4 ${index < rating ? "fill-gold" : ""}`} aria-hidden="true" />)}</span>;
}

export function ReviewsLibrary() {
  const fetchReviews = useServerFn(getPublicReviews);
  const { data: content } = usePublicContent();
  const [page, setPage] = useState(1);
  const [author, setAuthor] = useState("");
  const [book, setBook] = useState("");
  const [service, setService] = useState("all");
  const [genre, setGenre] = useState("all");
  const [rating, setRating] = useState("all");
  const [expanded, setExpanded] = useState<string | null>(null);
  const query = { page, author, book, service: service === "all" ? "" : service, genre: genre === "all" ? "" : genre, rating: rating === "all" ? 0 : Number(rating), search: "" };
  const { data, isLoading } = useQuery({ queryKey: ["public-reviews", query], queryFn: () => fetchReviews({ data: query }) });
  const rows = data?.rows ?? [];
  const genres = data?.genres ?? [];
  const pages = Math.max(1, Math.ceil((data?.count ?? 0) / (data?.pageSize ?? 12)));
  const stats = content?.reviewStats;
  const update = (setter: (value: string) => void) => (value: string) => { setter(value); setPage(1); };

  return (
    <section id="reviews" aria-labelledby="reviews-title" className="scroll-mt-20 bg-mist py-20 lg:py-28">
      <div className="mx-auto max-w-7xl px-5 sm:px-8">
        <Reveal><SectionHeading id="reviews-title" eyebrow="Author Reviews & Testimonials" title={<>Genuine feedback from <em className="italic text-gold-deep">published reviews.</em></>} intro="Search author experiences by book, service, genre and rating. Only approved, genuine review records are published." /></Reveal>
        <div className="mt-10 grid gap-px border border-border bg-border sm:grid-cols-3">
          <div className="bg-card p-6"><p className="font-serif text-4xl text-navy">{stats?.total ?? 0}</p><p className="eyebrow mt-2 text-gold-deep">Published Reviews</p></div>
          <div className="bg-card p-6"><p className="font-serif text-4xl text-navy">{stats?.average ?? 0}</p><p className="eyebrow mt-2 text-gold-deep">Average Star Rating</p></div>
          <div className="bg-card p-6"><p className="font-serif text-4xl text-navy">{stats?.fiveStar ?? 0}</p><p className="eyebrow mt-2 text-gold-deep">Five-Star Reviews</p></div>
        </div>
        <div className="mt-8 grid gap-4 md:grid-cols-2 lg:grid-cols-5">
          <label className="relative"><span className="sr-only">Search by author</span><Search className="absolute left-3 top-3.5 h-4 w-4 text-muted-foreground" aria-hidden="true" /><Input className="pl-9" placeholder="Search by author" value={author} onChange={(event) => { setAuthor(event.target.value); setPage(1); }} /></label>
          <label className="relative"><span className="sr-only">Search by book title</span><Search className="absolute left-3 top-3.5 h-4 w-4 text-muted-foreground" aria-hidden="true" /><Input className="pl-9" placeholder="Search by book title" value={book} onChange={(event) => { setBook(event.target.value); setPage(1); }} /></label>
          <Select value={service} onValueChange={update(setService)}><SelectTrigger aria-label="Filter reviews by service"><SelectValue /></SelectTrigger><SelectContent><SelectItem value="all">All Services</SelectItem>{SERVICES.map((item) => <SelectItem key={item.id} value={item.id}>{item.title}</SelectItem>)}</SelectContent></Select>
          <Select value={genre} onValueChange={update(setGenre)}><SelectTrigger aria-label="Filter reviews by genre"><SelectValue /></SelectTrigger><SelectContent><SelectItem value="all">All Genres</SelectItem>{genres.map((item) => <SelectItem key={item} value={item}>{item}</SelectItem>)}</SelectContent></Select>
          <Select value={rating} onValueChange={update(setRating)}><SelectTrigger aria-label="Filter reviews by rating"><SelectValue /></SelectTrigger><SelectContent><SelectItem value="all">All Ratings</SelectItem>{[5, 4, 3, 2, 1].map((item) => <SelectItem key={item} value={String(item)}>{item} Stars</SelectItem>)}</SelectContent></Select>
        </div>
        {isLoading && <p className="mt-10 text-muted-foreground">Loading published reviews…</p>}
        <ul className="mt-10 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {rows.map((review) => {
            const cover = mediaUrl(review.book_cover_path, data?.mediaUrls ?? {});
            const photo = mediaUrl(review.author_photo_path, data?.mediaUrls ?? {});
            const long = review.review_text.length > 240;
            const shown = expanded === review.id || !long ? review.review_text : `${review.review_text.slice(0, 240)}…`;
            return <li key={review.id} className="flex flex-col border-t-2 border-gold bg-card p-6 shadow-editorial">
              <div className="flex items-center justify-between gap-4"><Stars rating={review.rating} />{review.review_date ? <time className="text-xs text-muted-foreground" dateTime={review.review_date}>{new Date(`${review.review_date}T00:00:00Z`).toLocaleDateString("en-GB", { year: "numeric", month: "short", day: "numeric", timeZone: "UTC" })}</time> : <span className="text-xs text-muted-foreground">Date not provided</span>}</div>
              <blockquote className="mt-5 flex-1 leading-relaxed text-charcoal">“{shown}”</blockquote>
              {long && <button type="button" onClick={() => setExpanded(expanded === review.id ? null : review.id)} className="mt-3 self-start text-xs font-semibold text-navy underline decoration-gold underline-offset-4">{expanded === review.id ? "Read Less" : "Read More"}</button>}
              <div className="mt-6 flex items-center gap-4 border-t border-border pt-5">
                {photo ? <img src={photo} alt={`${review.author_name}, Brainbox Press reviewer`} className="h-12 w-12 rounded-full object-cover" loading="lazy" /> : <span className="flex h-12 w-12 items-center justify-center rounded-full bg-navy font-serif text-gold">{initials(review.author_name)}</span>}
                <div><p className="font-semibold text-navy">{review.author_name}</p><p className="text-sm text-muted-foreground">{review.book_title || "Book title not provided"} · {review.genre}</p></div>
                {cover && <img src={cover} alt={`Cover of ${review.book_title ?? "book"}`} className="ml-auto h-16 w-12 object-cover" loading="lazy" />}
              </div>
              <p className="mt-4 text-xs font-semibold uppercase tracking-[0.12em] text-gold-deep">{getService(review.service_id)?.title ?? review.service_id}</p>
            </li>;
          })}
        </ul>
        {!isLoading && !rows.length && <div className="mt-10 border-l-2 border-gold bg-card p-8"><h3 className="text-3xl text-navy">No published reviews match this search.</h3><p className="mt-3 max-w-2xl text-muted-foreground">The library starts empty until genuine customer feedback is added and approved. No sample identities, ratings or endorsements are displayed.</p></div>}
        <nav className="mt-10 flex items-center justify-between" aria-label="Review pages"><Button type="button" variant="outlineNavy" disabled={page <= 1} onClick={() => setPage((value) => Math.max(1, value - 1))}><ChevronLeft aria-hidden="true" />Previous</Button><p className="text-sm text-muted-foreground">Page {page} of {pages} · {data?.count ?? 0} reviews</p><Button type="button" variant="outlineNavy" disabled={page >= pages} onClick={() => setPage((value) => Math.min(pages, value + 1))}>Next<ChevronRight aria-hidden="true" /></Button></nav>
      </div>
    </section>
  );
}

export function ReviewsPreview() {
  const { data } = usePublicContent();
  return <section className="paper py-16 lg:py-24"><div className="mx-auto flex max-w-7xl flex-col justify-between gap-6 px-5 sm:px-8 lg:flex-row lg:items-end"><SectionHeading eyebrow="Author Reviews" title={<>Genuine feedback, <em className="italic text-gold-deep">verified for publication.</em></>} intro={data?.reviewStats.total ? `${data.reviewStats.total} published reviews with an average rating of ${data.reviewStats.average} out of 5.` : "The review library is ready for genuine author feedback. No invented testimonials are shown."} /><Button asChild variant="outlineNavy" size="xl"><Link to="/reviews">Explore Reviews</Link></Button></div></section>;
}
