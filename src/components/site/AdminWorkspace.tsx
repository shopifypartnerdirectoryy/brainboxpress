import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { Link } from "@tanstack/react-router";
import { useState, type FormEvent } from "react";
import Papa from "papaparse";
import { toast } from "sonner";
import { Download, Plus, Save, Trash2, Upload } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { supabase } from "@/integrations/supabase/client";
import { getAdminReviews, exportAllReviews, getStaffDashboard, getStaffMessages, replyToConversation, assignConversation, saveTeamMember, savePortfolioEntry, saveReview, importReviews, saveFaq, saveMetric, saveOffer, saveServiceContent, deleteContent } from "@/lib/admin.functions";
import { SERVICES } from "@/lib/services";

const DEFAULTS = {
  team: { slug: "", name: "", specialty: "", category: "Editors", service_id: null, genres: [], photo_path: null, bio: "", is_vetted: true, published: false, user_id: null, sort_order: 27 },
  portfolio: { title: "", author_name: null, genre: null, service_id: null, expert_id: null, category: "covers", kind: "concept", image_url: null, thumbnail_url: null, sample_url: null, before_text: null, after_text: null, what_we_did: null, result_text: null, published: false, sort_order: 7 },
  reviews: { author_name: "", author_photo_path: null, book_title: null, book_cover_path: null, genre: "", service_id: "book-editing", expert_id: null, review_text: "", rating: 5, review_date: null, published: false },
  faqs: { question: "", answer: "", sort_order: 15, published: false },
  metrics: { label: "", value: 0, suffix: "", published: false },
  offers: { title: "", benefits: [], discount_percent: 10, supporting_text: "", active: true },
  serviceContent: { service_id: "", what_you_get: "", timeline: "Your estimated completion timeframe will be confirmed in the project quote.", what_happens_next: "Send your project details. We will review them, assign the relevant specialist and provide a clear quote before work begins." },
};
type ContentKind = keyof typeof DEFAULTS;
type RecordValues = Record<string, unknown>;
const LABELS: Record<string, string> = { photo_path: "Team photo", user_id: "Expert account user ID", published: "Published / approved", kind: "Work label", service_id: "Service", expert_id: "Expert", author_photo_path: "Author photo", book_cover_path: "Book cover", image_url: "Project image", thumbnail_url: "Thumbnail", sample_url: "Sample website URL", what_we_did: "What we did", result_text: "Result achieved", before_text: "Before", after_text: "After", is_vetted: "Vetted expert" };
const imageFields = new Set(["photo_path", "author_photo_path", "book_cover_path", "image_url", "thumbnail_url"]);
const multiline = new Set(["bio", "review_text", "answer", "before_text", "after_text", "what_we_did", "result_text", "what_you_get", "timeline", "what_happens_next"]);

export function AdminWorkspace() {
  const getDashboard = useServerFn(getStaffDashboard);
  const getReviewPage = useServerFn(getAdminReviews);
  const exportReviews = useServerFn(exportAllReviews);
  const getMessages = useServerFn(getStaffMessages);
  const reply = useServerFn(replyToConversation);
  const assign = useServerFn(assignConversation);
  const saveTeam = useServerFn(saveTeamMember);
  const savePortfolio = useServerFn(savePortfolioEntry);
  const saveReviewFn = useServerFn(saveReview);
  const importReviewFn = useServerFn(importReviews);
  const saveFaqFn = useServerFn(saveFaq);
  const saveMetricFn = useServerFn(saveMetric);
  const saveOfferFn = useServerFn(saveOffer);
  const saveServiceFn = useServerFn(saveServiceContent);
  const deleteFn = useServerFn(deleteContent);
  const cache = useQueryClient();
  const dashboard = useQuery({ queryKey: ["staff-dashboard"], queryFn: () => getDashboard(), refetchInterval: 15000 });
  const data = dashboard.data;
  const [tab, setTab] = useState<"inbox" | ContentKind>("inbox");
  const [search, setSearch] = useState("");
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [replyText, setReplyText] = useState("");
  const [editor, setEditor] = useState<{ kind: ContentKind; values: RecordValues } | null>(null);
  const [busy, setBusy] = useState(false);
  const [publishedFilter, setPublishedFilter] = useState("all");
  const [serviceFilter, setServiceFilter] = useState("all");
  const [reviewPage, setReviewPage] = useState(1);
  const reviewQuery = useQuery({ queryKey: ["admin-reviews", reviewPage, search, serviceFilter, publishedFilter], enabled: tab === "reviews" && !!data?.isAdmin, queryFn: () => getReviewPage({ data: { page: reviewPage, search, service: serviceFilter, published: publishedFilter as "all" | "published" | "unpublished" } }) });
  const selected = data?.conversations.find((row) => row.id === selectedId);
  const messages = useQuery({ queryKey: ["staff-messages", selectedId], enabled: !!selectedId, queryFn: () => { if (!selectedId) return []; return getMessages({ data: { conversationId: selectedId } }); }, refetchInterval: selectedId ? 5000 : false });
  const refresh = async () => { await cache.invalidateQueries({ queryKey: ["staff-dashboard"] }); await cache.invalidateQueries({ queryKey: ["public-content"] }); await cache.invalidateQueries({ queryKey: ["admin-reviews"] }); };

  const save = async (event: FormEvent) => {
    event.preventDefault(); if (!editor || busy) return; setBusy(true);
    try {
      // Each server function parses unknown form input with its own strict schema.
      const input = editor.values;
      switch (editor.kind) {
        case "team": await saveTeam({ data: input }); break;
        case "portfolio": await savePortfolio({ data: input }); break;
        case "reviews": await saveReviewFn({ data: input }); break;
        case "faqs": await saveFaqFn({ data: input }); break;
        case "metrics": await saveMetricFn({ data: input }); break;
        case "offers": await saveOfferFn({ data: input }); break;
        case "serviceContent": await saveServiceFn({ data: input }); break;
      }
      toast.success("Changes saved"); setEditor(null); await refresh();
    } catch { toast.error("Could not save. Check required fields, valid links and account IDs, then try again."); }
    finally { setBusy(false); }
  };

  const upload = async (field: string, file: File | undefined) => {
    if (!file || !editor) return;
    if (!["image/jpeg", "image/png", "image/webp"].includes(file.type) || file.size > 5 * 1024 * 1024) { toast.error("Choose a JPEG, PNG or WebP image under 5 MB."); return; }
    setBusy(true);
    try {
      const ext = file.type === "image/jpeg" ? "jpg" : file.type === "image/png" ? "png" : "webp";
      const path = `${editor.kind}/${crypto.randomUUID()}.${ext}`;
      const { error } = await supabase.storage.from("media").upload(path, file, { contentType: file.type, upsert: false });
      if (error) throw error;
      setEditor((current) => current ? { ...current, values: { ...current.values, [field]: `media://${path}` } } : null);
      toast.success("Image uploaded. Save the record to use it.");
    } catch { toast.error("Image upload failed. Your account must have administrator access."); }
    finally { setBusy(false); }
  };

  const importCsv = async (file: File | undefined) => {
    if (!file) return;
    if (file.size > 10 * 1024 * 1024) { toast.error("CSV must be under 10 MB."); return; }
    setBusy(true);
    try {
      const parsed = Papa.parse<Record<string, string>>(await file.text(), { header: true, skipEmptyLines: true, transformHeader: (header) => header.trim().toLowerCase() });
      if (parsed.errors.length) throw new Error("The CSV could not be read. Please check its formatting.");
      if (!parsed.data.length) throw new Error("The CSV contains no review records.");

      const rows = parsed.data.map((source, index) => {
        const row = Object.fromEntries(Object.entries(source).map(([key, value]) => [key, (value ?? "").trim()])) as Record<string, string>;
        const serviceText = row.service_id || row.service || row.service_category || row.suggested_service_category || "";
        const categoryServiceMap: Record<string, string> = {
          "book publishing & manuscript preparation": "kdp-publishing-assistance",
          "amazon kdp & book optimization": "amazon-kdp-optimization",
          "tiktok & instagram book features": "tiktok-book-feature",
          "book trailer creation & visual storytelling": "book-trailer",
          "3d book mockups & cover presentation": "book-mockup",
          "social media management & author branding": "social-media-management",
          "author websites & website redesign": "website-design",
          "email marketing & author newsletters": "email-marketing",
          "goodreads & book discovery": "goodreads-listopia",
          "book challenges & reader engagement": "book-challenge",
          "audiobook production & audio services": "audiobook",
          "book launch campaigns & marketing strategy": "book-launch-campaign",
          "arc reader coordination & review management": "arc-reader-coordination",
          "book translation & book-to-screen adaptation": "book-translation",
          "author support, communication & long-term growth": "author-branding",
          "free book visibility & author exposure": "discoverability-optimization",
          "author presence & professional identity": "author-branding",
          "reader reach & audience development": "discoverability-optimization",
          "book cover design & creative direction": "book-cover-design",
          "book interior formatting & typesetting": "book-formatting",
          "manuscript editing & proofreading": "book-editing",
          "book description, blurbs & promotional copy": "amazon-kdp-optimization",
          "book metadata & digital store presentation": "amazon-kdp-optimization",
          "author expert directory & professional guidance": "author-branding",
          "customer experience & project communication": "author-branding",
        };
        const matchedService = SERVICES.find((item) => item.id === serviceText || item.title.toLowerCase() === serviceText.toLowerCase());
        const serviceId = matchedService?.id || categoryServiceMap[serviceText.toLowerCase()] || "";
        const rating = row.rating ? Number(row.rating) : 5;
        const missing = [
          !row.author_name && "author_name",
          !row.genre && "genre",
          !serviceId && "service_id (or a recognised service category)",
          !row.review_text && "review_text",
          (!Number.isInteger(rating) || rating < 1 || rating > 5) && "rating (1–5)",
          (row.review_date && !/^\d{4}-\d{2}-\d{2}$/.test(row.review_date)) && "review_date (YYYY-MM-DD)",
        ].filter(Boolean);
        return {
          index: index + 2,
          missing,
          values: {
            ...DEFAULTS.reviews,
            author_name: row.author_name || "",
            book_title: row.book_title || null,
            genre: row.genre || "",
            service_id: serviceId,
            review_text: row.review_text || "",
            rating,
            review_date: row.review_date || null,
            published: false,
            expert_id: row.expert_id || null,
            author_photo_path: row.author_photo_path || null,
            book_cover_path: row.book_cover_path || null,
          },
        };
      });

      const invalid = rows.filter((row) => row.missing.length);
      if (invalid.length) {
        const details = [...new Set(invalid.flatMap((row) => row.missing))].join(", ");
        throw new Error(`No reviews were imported. ${invalid.length} row(s) need these fields: ${details}. Your original file has been left unchanged.`);
      }

      const ready = rows.map((row) => row.values);
      const unique = new Map<string, typeof ready[number]>();
      for (const row of ready) {
        const key = String(row.review_text).trim().replace(/\s+/g, " ").toLocaleLowerCase();
        if (!unique.has(key)) unique.set(key, row);
      }
      let imported = 0;
      let skipped = ready.length - unique.size;
      const uniqueRows = [...unique.values()];
      for (let offset = 0; offset < uniqueRows.length; offset += 1000) {
        const result = await importReviewFn({ data: { rows: uniqueRows.slice(offset, offset + 1000) } });
        imported += result.count;
        skipped += result.skipped;
      }
      toast.success(`${imported} reviews imported as unpublished records; ${skipped} duplicate(s) skipped`);
      await refresh();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Import failed. Check the review CSV fields and try again.");
    } finally {
      setBusy(false);
    }
  };

  const exportCsv = async () => {
    const rows: RecordValues[] = [];
    try {
      for (;;) {
        const batch = await exportReviews({ data: { offset: rows.length } });
        if (!batch.length) break;
        rows.push(...batch);
      }
    } catch { toast.error("Export failed; no file was generated"); return; }
    const csv = Papa.unparse(rows);
    const url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8;" }));
    const link = document.createElement("a"); link.href = url; link.download = "brainboxpress-reviews.csv"; link.click(); URL.revokeObjectURL(url);
  };

  if (dashboard.isLoading) return <main className="min-h-screen bg-mist p-10 text-navy">Loading staff workspace…</main>;
  if (dashboard.isError) return <main className="min-h-screen bg-mist p-10"><h1 className="text-4xl text-navy">Workspace unavailable</h1><p className="mt-4 text-muted-foreground">Your session may have expired. Sign in again to continue.</p><Button asChild className="mt-6"><Link to="/auth">Staff sign in</Link></Button></main>;
  if (!data?.isAdmin && !data?.isExpert) return <main className="min-h-screen bg-mist p-10"><h1 className="text-4xl text-navy">Staff access pending</h1><p className="mt-4 text-muted-foreground">Your account is signed in but has not been approved for staff access.</p><Button asChild className="mt-6" variant="outlineNavy"><Link to="/">Return to website</Link></Button></main>;

  const entries: RecordValues[] = tab === "inbox" ? [] : tab === "serviceContent" ? SERVICES.map((service) => ({ ...DEFAULTS.serviceContent, service_id: service.id, what_you_get: [...(service.inclusions ?? []), ...(service.scope ?? [])].join(". ") || service.summary, ...data?.serviceContent.find((row) => row.service_id === service.id) })) : tab === "reviews" ? (reviewQuery.data?.rows ?? []) : (data?.[tab] ?? []);
  const filtered = entries.filter((row) => JSON.stringify(row).toLowerCase().includes(search.toLowerCase()) && (publishedFilter === "all" || row['published'] === (publishedFilter === "published")) && (serviceFilter === "all" || row['service_id'] === serviceFilter));
  const conversations = data?.conversations.filter((row) => `${row.subject} ${row.visitor_name ?? ""} ${row.visitor_email ?? ""}`.toLowerCase().includes(search.toLowerCase())) ?? [];
  const deletable = tab === "team" || tab === "portfolio" || tab === "reviews" || tab === "faqs";

  return <main id="main" className="min-h-screen bg-mist text-charcoal">
    <header className="bg-navy px-5 py-6 text-navy-foreground"><div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4"><div><p className="eyebrow text-gold">BrainboxPress</p><h1 className="mt-2 text-3xl">{data?.isAdmin ? "Administration" : "Expert Workspace"}</h1></div><div className="flex gap-3"><Button asChild variant="outlineLight"><Link to="/">View Website</Link></Button><Button variant="outlineLight" onClick={async () => { await cache.cancelQueries(); cache.clear(); await supabase.auth.signOut(); window.location.replace("/auth"); }}>Sign Out</Button></div></div></header>
    <div className="mx-auto max-w-7xl px-5 py-8">
      <nav className="flex flex-wrap gap-2" aria-label="Administration sections">{(["inbox", ...(data?.isAdmin ? Object.keys(DEFAULTS) : [])] as ("inbox" | ContentKind)[]).map((item) => <Button key={item} variant={tab === item ? "navy" : "outlineNavy"} onClick={() => { setTab(item); setReviewPage(1); setSearch(""); setPublishedFilter("all"); setServiceFilter("all"); }}>{item === "serviceContent" ? "Service Details" : item === "metrics" ? "Counters" : item === "offers" ? "Offers" : item.charAt(0).toUpperCase() + item.slice(1)}</Button>)}</nav>
      <div className="my-6 flex flex-wrap gap-3"><Input aria-label="Search records" value={search} onChange={(event) => { setSearch(event.target.value); setReviewPage(1); }} placeholder="Search records" className="max-w-sm bg-card" />{tab === "reviews" && <><select aria-label="Review publication filter" className="border border-input bg-card px-3" value={publishedFilter} onChange={(event) => { setPublishedFilter(event.target.value); setReviewPage(1); }}><option value="all">All publication states</option><option value="published">Published</option><option value="unpublished">Unpublished</option></select><select aria-label="Review service filter" className="max-w-xs border border-input bg-card px-3" value={serviceFilter} onChange={(event) => { setServiceFilter(event.target.value); setReviewPage(1); }}><option value="all">All services</option>{SERVICES.map((service) => <option key={service.id} value={service.id}>{service.title}</option>)}</select><Button onClick={exportCsv} variant="outlineNavy"><Download />Export CSV</Button><label className="inline-flex cursor-pointer items-center gap-2 border border-input bg-card px-4 text-sm font-medium"><Upload className="h-4 w-4"/>Import CSV<input aria-label="Import reviews CSV" className="sr-only" type="file" accept=".csv,text/csv" disabled={busy} onChange={(event) => importCsv(event.target.files?.[0])}/></label></>}{deletable && <Button variant="gold" onClick={() => setEditor({ kind: tab, values: { ...DEFAULTS[tab] } })}><Plus/>Add Record</Button>}</div>
      {tab === "inbox" ? <div className="grid gap-6 lg:grid-cols-[0.85fr_1.15fr]">
        <section aria-label="Central inbox" className="min-w-0 border-t-2 border-gold bg-card"><h2 className="p-5 text-2xl text-navy">Central Inbox · {conversations.length}</h2><ul className="max-h-[70vh] overflow-y-auto">{conversations.map((conversation) => <li key={conversation.id} className="border-t border-border"><Button variant="ghost" className="h-auto w-full flex-col items-start whitespace-normal rounded-none p-5 text-left" onClick={() => setSelectedId(conversation.id)}><span className="text-xs font-semibold uppercase text-gold-deep">{conversation.source} · {conversation.status}</span><span className="text-base font-semibold text-navy">{conversation.subject}</span><span className="text-sm text-muted-foreground">{conversation.visitor_name ?? "Website Visitor"}{conversation.visitor_email ? ` · ${conversation.visitor_email}` : ""}</span><span className="text-xs text-muted-foreground">{conversation.team_members?.name ?? "Unassigned"}{conversation.human_requested ? " · Human requested" : ""}</span></Button></li>)}</ul>{!conversations.length && <p className="p-5 text-muted-foreground">No conversations yet.</p>}</section>
        <section aria-label="Conversation replies" className="min-w-0 border-t-2 border-gold bg-card p-5">{selected ? <><h2 className="text-2xl text-navy">{selected.subject}</h2>{data?.isAdmin && <div className="mt-4 flex flex-wrap gap-3"><select aria-label="Assign expert" value={selected.assigned_expert_id ?? ""} className="max-w-full border border-input p-2" onChange={async (event) => { try { await assign({ data: { conversationId: selected.id, expertId: event.target.value || null, status: selected.status as "open" | "waiting" | "closed" } }); await refresh(); } catch { toast.error("Assignment failed"); } }}><option value="">Central team — unassigned</option>{data.team.filter((member) => !!member.user_id).map((member) => <option key={member.id} value={member.id}>{member.name} — {member.specialty}</option>)}</select><select aria-label="Conversation status" value={selected.status} className="border border-input p-2" onChange={async (event) => { await assign({ data: { conversationId: selected.id, expertId: selected.assigned_expert_id, status: event.target.value as "open" | "waiting" | "closed" } }); await refresh(); }}><option value="open">Open</option><option value="waiting">Waiting</option><option value="closed">Closed</option></select></div>}<div className="my-5 max-h-[45vh] space-y-4 overflow-y-auto">{messages.data?.map((message) => <div key={message.id} className="border-l-2 border-gold bg-mist p-4"><p className="text-xs font-semibold uppercase text-gold-deep">{message.sender_type}</p><p className="mt-2 whitespace-pre-wrap break-words text-sm">{message.body}</p></div>)}</div><form onSubmit={async (event) => { event.preventDefault(); if (!replyText.trim() || busy) return; setBusy(true); try { await reply({ data: { conversationId: selected.id, body: replyText } }); setReplyText(""); await messages.refetch(); await refresh(); toast.success("Reply delivered to the website chat"); } catch { toast.error("Reply could not be sent"); } finally { setBusy(false); } }}><Textarea aria-label="Reply to visitor" value={replyText} onChange={(event) => setReplyText(event.target.value)} maxLength={10000} placeholder="Write your reply…"/><Button type="submit" variant="gold" className="mt-3" disabled={busy || !replyText.trim()}>Send Reply</Button></form></> : <p className="text-muted-foreground">Select a conversation to read its history and reply.</p>}</section>
      </div> : <section className="border-t-2 border-gold bg-card"><h2 className="p-5 text-2xl text-navy">{filtered.length} records</h2>{tab === "reviews" && <p className="px-5 pb-5 text-sm text-muted-foreground">Publish only genuine customer feedback. CSV imports remain unpublished until reviewed.</p>}<ul>{filtered.map((row, index) => <li key={String(row['id'] ?? row['service_id'] ?? index)} className="flex flex-wrap items-center justify-between gap-4 border-t border-border p-5"><div className="min-w-0"><p className="break-words font-semibold text-navy">{String(row['name'] ?? row['title'] ?? row['author_name'] ?? row['question'] ?? row['label'] ?? SERVICES.find((service) => service.id === row['service_id'])?.title ?? row['service_id'])}</p><p className="mt-1 text-sm text-muted-foreground">{typeof row['published'] === "boolean" ? row['published'] ? "Published" : "Unpublished" : ""}{row['book_title'] ? ` · ${row['book_title']}` : ""}{row['value'] !== undefined ? ` · ${row['value']}${row['suffix'] ?? ""}` : ""}</p></div><div className="flex gap-2"><Button variant="outlineNavy" onClick={() => setEditor({ kind: tab, values: { ...row } })}><Save/>Edit</Button>{deletable && <Button variant="ghost" aria-label="Delete record" onClick={async () => { if (!window.confirm("Delete this record permanently?")) return; const table = tab === "team" ? "team_members" : tab === "portfolio" ? "portfolio_entries" : tab; try { await deleteFn({ data: { table, id: String(row['id']) } }); await refresh(); } catch { toast.error("Delete failed"); } }}><Trash2/></Button>}</div></li>)}</ul></section>}
      {tab === "reviews" && <nav aria-label="Admin review pages" className="mt-5 flex items-center justify-between"><Button disabled={reviewPage <= 1} onClick={() => setReviewPage((page) => page - 1)}>Previous</Button><p>Page {reviewPage} · {reviewQuery.data?.count ?? 0} reviews</p><Button disabled={reviewPage * 25 >= (reviewQuery.data?.count ?? 0)} onClick={() => setReviewPage((page) => page + 1)}>Next</Button></nav>}
    </div>
    <Dialog open={!!editor} onOpenChange={(open) => { if (!open) setEditor(null); }}><DialogContent className="max-h-[90dvh] overflow-y-auto sm:max-w-2xl"><DialogHeader><DialogTitle className="font-serif text-3xl text-navy">Edit {editor?.kind}</DialogTitle><DialogDescription>Save to update this record. Publish only verified information and genuine work.</DialogDescription></DialogHeader>{editor && <form onSubmit={save} className="grid gap-4 sm:grid-cols-2">{Object.entries(editor.values).filter(([key]) => !["id", "created_at", "updated_at", "metric_key", "offer_key"].includes(key)).map(([key, value]) => {
      const label = LABELS[key] ?? key.replaceAll("_", " ");
      const change = (next: unknown) => setEditor((current) => current ? { ...current, values: { ...current.values, [key]: next } } : null);
      return <label key={key} className={multiline.has(key) ? "sm:col-span-2" : ""}><span className="mb-2 block text-sm font-semibold capitalize text-navy">{label}</span>{typeof value === "boolean" ? <input type="checkbox" checked={value} onChange={(event) => change(event.target.checked)}/> : key === "service_id" ? <select className="w-full border border-input p-2" value={String(value ?? "")} onChange={(event) => change(event.target.value || null)} required={editor.kind === "reviews" || editor.kind === "serviceContent"}><option value="">Choose service</option>{SERVICES.map((service) => <option key={service.id} value={service.id}>{service.title}</option>)}</select> : key === "expert_id" ? <select className="w-full border border-input p-2" value={String(value ?? "")} onChange={(event) => change(event.target.value || null)}><option value="">No named expert</option>{data?.team.map((member) => <option key={member.id} value={member.id}>{member.name}</option>)}</select> : key === "category" || key === "kind" ? <select className="w-full border border-input p-2" value={String(value)} onChange={(event) => change(event.target.value)}>{(key === "kind" ? ["concept", "sample", "illustrative", "client"] : editor.kind === "portfolio" ? ["covers", "websites", "trailers", "marketing", "books"] : ["Editors", "Designers", "Marketers", "Web Designers", "Ghostwriters", "Translators", "Publishing", "Reader Engagement"]).map((option) => <option key={option}>{option}</option>)}</select> : multiline.has(key) ? <Textarea value={String(value ?? "")} onChange={(event) => change(event.target.value)} rows={4} /> : <Input type={typeof value === "number" ? "number" : key === "review_date" ? "date" : "text"} value={Array.isArray(value) ? value.join(", ") : String(value ?? "")} onChange={(event) => change(Array.isArray(value) ? event.target.value.split(",").map((part) => part.trim()).filter(Boolean) : typeof value === "number" ? Number(event.target.value) : key === "review_date" ? event.target.value || null : event.target.value || (value === null ? null : ""))} required={["name", "slug", "specialty", "title", "author_name", "genre", "question"].includes(key)} />}{imageFields.has(key) && <input aria-label={`Upload ${label}`} className="mt-2 w-full text-xs" type="file" accept="image/jpeg,image/png,image/webp" disabled={busy} onChange={(event) => upload(key, event.target.files?.[0])}/>}</label>;
    })}<Button type="submit" variant="gold" className="mt-3 sm:col-span-2" disabled={busy}><Save/>Save Changes</Button></form>}</DialogContent></Dialog>
  </main>;
}
