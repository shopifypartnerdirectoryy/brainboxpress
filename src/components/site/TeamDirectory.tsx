import { Link } from "@tanstack/react-router";
import { BadgeCheck, MessageCircle, Search, Star } from "lucide-react";
import { useMemo, useState } from "react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { usePublicContent } from "@/hooks/use-public-content";
import { openExpertChat } from "@/lib/chat-launch";
import { initials, mediaUrl, type TeamMember } from "@/lib/content.types";
import { SERVICES } from "@/lib/services";

import { Reveal } from "./Reveal";
import { SectionHeading } from "./SectionHeading";

const CATEGORIES = ["All", "Editors", "Designers", "Marketers", "Web Designers", "Ghostwriters", "Translators", "Publishing", "Reader Engagement"] as const;

function TeamCard({ member, mediaUrls, stats }: { member: TeamMember; mediaUrls: Record<string, string>; stats?: { review_count: number; average_rating: number } | undefined }) {
  const [failed, setFailed] = useState(false);
  const photo = mediaUrl(member.photo_path, mediaUrls);
  return (
    <article className="flex h-full flex-col border border-border bg-card shadow-editorial">
      <div className="relative aspect-[4/3] overflow-hidden bg-mist">
        {photo && !failed ? (
          <img src={photo} alt={`${member.name}, ${member.specialty} specialist at BrainboxPress`} width={640} height={480} loading="lazy" decoding="async" onError={() => setFailed(true)} className="h-full w-full object-cover object-top" />
        ) : (
          <div className="flex h-full items-center justify-center bg-navy font-serif text-7xl text-gold" aria-label={`${member.name} initials avatar`}>{initials(member.name)}</div>
        )}
        {member.is_vetted && <span className="absolute left-4 top-4 inline-flex items-center gap-1.5 bg-background px-3 py-1.5 text-[0.65rem] font-bold uppercase tracking-[0.14em] text-navy"><BadgeCheck className="h-3.5 w-3.5 text-gold-deep" aria-hidden="true" />Vetted Expert</span>}
      </div>
      <div className="flex flex-1 flex-col p-6">
        <p className="eyebrow text-gold-deep">{member.category}</p>
        <h3 className="mt-2 text-3xl text-navy">{member.name}</h3>
        <p className="mt-2 font-medium text-charcoal">{member.specialty}</p>
        <p className="mt-3 text-sm text-muted-foreground"><span className="font-semibold text-navy">Genre:</span> {member.genres.length ? member.genres.join(", ") : "Genre preferences confirmed per project"}</p>
        <div className="mt-4 min-h-6" aria-label={stats ? `${stats.average_rating} out of 5 stars from ${stats.review_count} published reviews` : "No published reviews"}>
          {stats ? <span className="inline-flex items-center gap-2 text-sm text-navy"><span className="flex text-gold-deep" aria-hidden="true">{Array.from({ length: 5 }, (_, index) => <Star key={index} className={`h-4 w-4 ${index < Math.round(stats.average_rating) ? "fill-gold" : ""}`} />)}</span>{stats.average_rating.toFixed(1)} ({stats.review_count})</span> : <span className="text-sm text-muted-foreground">No published reviews yet</span>}
        </div>
        <Link to="/portfolio" search={{ expert: member.id }} className="mt-4 text-sm font-semibold text-navy underline decoration-gold underline-offset-4">Past Work</Link>
        <div className="mt-auto grid gap-3 pt-6 sm:grid-cols-2">
          <Button type="button" variant="outlineNavy" onClick={() => openExpertChat(member)}><MessageCircle aria-hidden="true" />Message</Button>
          <Button type="button" variant="gold" onClick={() => openExpertChat(member, true)}>Request a Quote</Button>
        </div>
      </div>
    </article>
  );
}

export function TeamDirectory() {
  const { data, isLoading } = usePublicContent();
  const [category, setCategory] = useState("All");
  const [service, setService] = useState("all");
  const [genre, setGenre] = useState("all");
  const [nameSearch, setNameSearch] = useState("");
  const [serviceSearch, setServiceSearch] = useState("");
  const team = useMemo(() => data?.team ?? [], [data]);
  const genres = useMemo(() => [...new Set(team.flatMap((member) => member.genres))].sort(), [team]);
  const filtered = team.filter((member) => {
    const nameMatch = member.name.toLowerCase().includes(nameSearch.trim().toLowerCase());
    const specialtyMatch = member.specialty.toLowerCase().includes(serviceSearch.trim().toLowerCase());
    return (category === "All" || member.category === category) && (service === "all" || member.service_id === service) && (genre === "all" || member.genres.includes(genre)) && nameMatch && specialtyMatch;
  });
  const statsFor = (id: string) => data?.expertStats.find((stat) => stat.expert_id === id);

  return (
    <section id="team" aria-labelledby="team-title" className="scroll-mt-20 bg-mist py-20 lg:py-28">
      <div className="mx-auto max-w-7xl px-5 sm:px-8">
        <Reveal><SectionHeading id="team-title" eyebrow="Meet the BrainboxPress Team" title={<>26 dedicated experts. <em className="italic text-gold-deep">Each with a specialty.</em></>} intro="Explore our editors, designers, marketers, web designers, ghostwriters, translators and publishing specialists. You can request a specific expert for your project." /></Reveal>
        <div className="mt-10 space-y-5 border-y border-border py-6">
          <div className="flex flex-wrap gap-2" aria-label="Filter experts by department">{CATEGORIES.map((item) => <button key={item} type="button" aria-pressed={category === item} onClick={() => setCategory(item)} className={`min-h-10 border px-4 text-xs font-semibold transition-colors ${category === item ? "border-navy bg-navy text-navy-foreground" : "border-border bg-card text-navy hover:border-gold"}`}>{item}</button>)}</div>
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
            <label className="relative"><span className="sr-only">Search by name</span><Search className="pointer-events-none absolute left-3 top-3.5 h-4 w-4 text-muted-foreground" aria-hidden="true" /><Input value={nameSearch} onChange={(event) => setNameSearch(event.target.value)} placeholder="Search by name" className="pl-9" /></label>
            <label className="relative"><span className="sr-only">Search by service</span><Search className="pointer-events-none absolute left-3 top-3.5 h-4 w-4 text-muted-foreground" aria-hidden="true" /><Input value={serviceSearch} onChange={(event) => setServiceSearch(event.target.value)} placeholder="Search by service" className="pl-9" /></label>
            <Select value={service} onValueChange={setService}><SelectTrigger aria-label="Filter by service"><SelectValue placeholder="Filter by Service" /></SelectTrigger><SelectContent><SelectItem value="all">All Services</SelectItem>{SERVICES.map((item) => <SelectItem key={item.id} value={item.id}>{item.title}</SelectItem>)}</SelectContent></Select>
            <Select value={genre} onValueChange={setGenre}><SelectTrigger aria-label="Filter by genre"><SelectValue placeholder="Filter by Genre" /></SelectTrigger><SelectContent><SelectItem value="all">All Genres</SelectItem>{genres.map((item) => <SelectItem key={item} value={item}>{item}</SelectItem>)}</SelectContent></Select>
          </div>
        </div>
        <p className="mt-6 text-sm text-muted-foreground" aria-live="polite">{filtered.length} of {team.length || 26} experts shown</p>
        {isLoading ? <p className="mt-10 text-muted-foreground">Loading the expert directory…</p> : <ul className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">{filtered.map((member, index) => <Reveal as="li" key={member.id} delay={(index % 3) * 60}><TeamCard member={member} mediaUrls={data?.mediaUrls ?? {}} stats={statsFor(member.id)} /></Reveal>)}</ul>}
        {!isLoading && !filtered.length && <p className="mt-10 border-l-2 border-gold bg-card p-6 text-muted-foreground">No experts match all those filters. Try clearing one filter or search.</p>}
      </div>
    </section>
  );
}

export function TeamPreview() {
  const { data } = usePublicContent();
  const team = data?.team.slice(0, 6) ?? [];
  return (
    <section aria-labelledby="team-preview-title" className="paper py-20 lg:py-28">
      <div className="mx-auto max-w-7xl px-5 sm:px-8">
        <Reveal className="flex flex-col justify-between gap-6 lg:flex-row lg:items-end"><SectionHeading id="team-preview-title" eyebrow="Dedicated Experts" title={<>Meet a few of our <em className="italic text-gold-deep">26 specialists.</em></>} intro="Every project is assigned to a professional in the relevant service." /><Button asChild variant="outlineNavy" size="xl"><Link to="/team">Explore the Team</Link></Button></Reveal>
        <ul className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">{team.map((member) => <li key={member.id}><TeamCard member={member} mediaUrls={data?.mediaUrls ?? {}} stats={data?.expertStats.find((stat) => stat.expert_id === member.id)} /></li>)}</ul>
      </div>
    </section>
  );
}
