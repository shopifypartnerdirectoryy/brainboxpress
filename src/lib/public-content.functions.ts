import { createServerFn } from "@tanstack/react-start";
import { createClient } from "@supabase/supabase-js";
import { z } from "zod";

import type { Database } from "@/integrations/supabase/types";

import { signPublicMedia } from "./central-inbox.server";

function publicClient(url: string, key: string) {
  return createClient<Database>(url, key, {
    auth: { storage: undefined, persistSession: false, autoRefreshToken: false },
    global: {
      fetch: (input, init) => {
        const headers = new Headers(init?.headers);
        if (key.startsWith("sb_") && headers.get("Authorization") === `Bearer ${key}`) headers.delete("Authorization");
        headers.set("apikey", key);
        return fetch(input, { ...init, headers });
      },
    },
  });
}

export const getPublicContent = createServerFn({ method: "GET" }).handler(async () => {
  const url = process.env["SUPABASE_URL"]!;
  const key = process.env["SUPABASE_PUBLISHABLE_KEY"]!;
  const db = publicClient(url, key);
  const [team, portfolio, metrics, offers, faqs, serviceContent, reviewStats, expertStats] = await Promise.all([
    db.from("team_members").select("*").eq("published", true).order("sort_order"),
    db.from("portfolio_entries").select("*").eq("published", true).order("sort_order"),
    db.from("site_metrics").select("*").eq("published", true).order("sort_order"),
    db.from("promotional_offers").select("*").eq("active", true),
    db.from("faqs").select("*").eq("published", true).order("sort_order"),
    db.from("service_content").select("*"),
    db.rpc("review_stats"),
    db.rpc("expert_review_stats"),
  ]);

  const errors = [team.error, portfolio.error, metrics.error, offers.error, faqs.error, serviceContent.error, reviewStats.error, expertStats.error].filter(Boolean);
  errors.forEach((error) => console.error("Public content read failed", error?.code, error?.message));

  const teamRows = team.data ?? [];
  const portfolioRows = portfolio.data ?? [];
  const mediaPaths = [
    ...teamRows.map((row) => row.photo_path ?? ""),
    ...portfolioRows.flatMap((row) => [row.image_url ?? "", row.thumbnail_url ?? ""]),
  ];
  const mediaUrls = await signPublicMedia(mediaPaths);

  return {
    team: teamRows,
    portfolio: portfolioRows,
    metrics: metrics.data ?? [],
    offer: offers.data?.find((offer) => offer.offer_key === "limited-book-offer") ?? null,
    faqs: faqs.data ?? [],
    serviceContent: serviceContent.data ?? [],
    reviewStats: (reviewStats.data ?? { total: 0, average: 0, fiveStar: 0, byService: {} }) as {
      total: number;
      average: number;
      fiveStar: number;
      byService: Record<string, number>;
    },
    expertStats: expertStats.data ?? [],
    mediaUrls,
  };
});

const reviewQuerySchema = z.object({
  page: z.number().int().min(1).max(10000).default(1),
  search: z.string().trim().max(100).regex(/^[\p{L}\p{N}\s'&.-]*$/u, "Please use letters, numbers and spaces only.").default(""),
  service: z.string().trim().max(100).default(""),
  genre: z.string().trim().max(100).default(""),
  rating: z.number().int().min(0).max(5).default(0),
  author: z.string().trim().max(100).regex(/^[\p{L}\p{N}\s'&.-]*$/u).default(""),
  book: z.string().trim().max(100).regex(/^[\p{L}\p{N}\s'&.-]*$/u).default(""),
});

export const getPublicReviews = createServerFn({ method: "GET" })
  .inputValidator((input: unknown) => reviewQuerySchema.parse(input))
  .handler(async ({ data }) => {
    const url = process.env["SUPABASE_URL"]!;
    const key = process.env["SUPABASE_PUBLISHABLE_KEY"]!;
    const db = publicClient(url, key);
    const pageSize = 12;
    const from = (data.page - 1) * pageSize;
    let query = db
      .from("reviews")
      .select("id, author_name, author_photo_path, book_title, book_cover_path, genre, service_id, expert_id, review_text, rating, review_date", { count: "exact" })
      .eq("published", true);
    if (data.search) {
      const term = data.search.replace(/[%_]/g, "");
      if (term) query = query.or(`author_name.ilike.%${term}%,book_title.ilike.%${term}%`);
    }
    if (data.author) query = query.ilike("author_name", `%${data.author.replace(/[%_]/g, "")}%`);
    if (data.book) query = query.ilike("book_title", `%${data.book.replace(/[%_]/g, "")}%`);
    if (data.service) query = query.eq("service_id", data.service);
    if (data.genre) query = query.eq("genre", data.genre);
    if (data.rating) query = query.eq("rating", data.rating);
    const { data: rows, count, error } = await query.order("review_date", { ascending: false, nullsFirst: false }).range(from, from + pageSize - 1);
    if (error) {
      console.error("Public review search failed", error.code, error.message);
      return { rows: [], count: 0, page: data.page, pageSize, mediaUrls: {} as Record<string, string> };
    }
    const [{ data: genreRows, error: genreError }, mediaUrls] = await Promise.all([
      db.from("reviews").select("genre").eq("published", true),
      signPublicMedia((rows ?? []).flatMap((row) => [row.author_photo_path ?? "", row.book_cover_path ?? ""])),
    ]);
    if (genreError) console.error("Public review genre lookup failed", genreError.code, genreError.message);
    const genres = [...new Set((genreRows ?? []).map((row) => row.genre).filter(Boolean))].sort((left, right) => left.localeCompare(right));
    return { rows: rows ?? [], count: count ?? 0, page: data.page, pageSize, mediaUrls, genres };
  });
