import { createServerFn } from "@tanstack/react-start";
import type { SupabaseClient } from "@supabase/supabase-js";
import { z } from "zod";

import type { Database } from "@/integrations/supabase/types";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

async function requireAdmin(db: SupabaseClient<Database>, userId: string) {
  const { data: allowed, error } = await db.rpc("has_role", { _user_id: userId, _role: "admin" });
  if (error || !allowed) throw new Error("Administrator access required");
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  return supabaseAdmin;
}

const idSchema = z.string().uuid();
const nullableText = z.string().trim().max(5000).nullable().default(null);
const teamSchema = z.object({
  id: idSchema.optional(), slug: z.string().trim().regex(/^[a-z0-9-]+$/).max(80), name: z.string().trim().min(1).max(120), specialty: z.string().trim().min(1).max(200), category: z.string().trim().min(1).max(100),
  service_id: z.string().trim().max(100).nullable().default(null), genres: z.array(z.string().trim().min(1).max(80)).max(30), photo_path: z.string().trim().max(1000).nullable().default(null), bio: z.string().trim().max(3000).default(""), is_vetted: z.boolean(), published: z.boolean(), user_id: idSchema.nullable().default(null), sort_order: z.number().int().min(0).max(10000),
});
const portfolioSchema = z.object({
  id: idSchema.optional(), title: z.string().trim().min(1).max(200), author_name: nullableText, genre: nullableText, service_id: z.string().trim().max(100).nullable().default(null), expert_id: idSchema.nullable().default(null), category: z.enum(["covers", "websites", "trailers", "marketing", "books"]), kind: z.enum(["concept", "sample", "illustrative", "client"]), image_url: z.string().trim().max(1000).nullable().default(null), thumbnail_url: z.string().trim().max(1000).nullable().default(null), sample_url: z.string().trim().max(1000).nullable().default(null), before_text: nullableText, after_text: nullableText, what_we_did: nullableText, result_text: nullableText, published: z.boolean(), sort_order: z.number().int().min(0).max(10000),
});
const reviewSchema = z.object({
  id: idSchema.optional(), author_name: z.string().trim().min(1).max(120), author_photo_path: z.string().trim().max(1000).nullable().default(null), book_title: z.string().trim().max(200).nullable().default(null), book_cover_path: z.string().trim().max(1000).nullable().default(null), genre: z.string().trim().min(1).max(100), service_id: z.string().trim().min(1).max(100), expert_id: idSchema.nullable().default(null), review_text: z.string().trim().min(2).max(10000), rating: z.number().int().min(1).max(5), review_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).nullable().default(null), published: z.boolean(),
});
const faqSchema = z.object({ id: idSchema.optional(), question: z.string().trim().min(1).max(500), answer: z.string().trim().min(1).max(5000), sort_order: z.number().int().min(0).max(10000), published: z.boolean() });
const metricSchema = z.object({ id: idSchema, label: z.string().trim().min(1).max(120), value: z.number().int().min(0).max(1000000000), suffix: z.string().trim().max(10), published: z.boolean() });
const offerSchema = z.object({ id: idSchema, title: z.string().trim().min(1).max(200), benefits: z.array(z.string().trim().min(1).max(200)).max(10), discount_percent: z.number().int().min(0).max(100), supporting_text: z.string().trim().max(500), active: z.boolean() });
const serviceContentSchema = z.object({ service_id: z.string().trim().min(1).max(100), what_you_get: z.string().trim().min(1).max(10000), timeline: z.string().trim().min(1).max(2000), what_happens_next: z.string().trim().min(1).max(5000) });

export const getStaffDashboard = createServerFn({ method: "GET" }).middleware([requireSupabaseAuth]).handler(async ({ context }) => {
  const [adminResult, expertResult] = await Promise.all([
    context.supabase.rpc("has_role", { _user_id: context.userId, _role: "admin" }),
    context.supabase.rpc("has_role", { _user_id: context.userId, _role: "expert" }),
  ]);
  const isAdmin = !!adminResult.data;
  const isExpert = !!expertResult.data;
  if (!isAdmin && !isExpert) return { isAdmin, isExpert, team: [], portfolio: [], reviews: [], metrics: [], offers: [], faqs: [], serviceContent: [], conversations: [] };
  const [conversations, team, ownProfile] = await Promise.all([
    context.supabase.from("conversations").select("*, team_members(name, specialty)").order("updated_at", { ascending: false }).limit(500),
    context.supabase.from("team_members").select("*").order("sort_order"),
    context.supabase.from("team_members").select("*").eq("user_id", context.userId).maybeSingle(),
  ]);
  if (!isAdmin) return { isAdmin, isExpert, team: team.data ?? [], portfolio: [], reviews: [], metrics: [], offers: [], faqs: [], serviceContent: [], conversations: conversations.data ?? [], ownProfile: ownProfile.data };
  const [portfolio, reviews, metrics, offers, faqs, serviceContent] = await Promise.all([
    context.supabase.from("portfolio_entries").select("*").order("sort_order"),
    context.supabase.from("reviews").select("*").order("review_date", { ascending: false }).limit(25),
    context.supabase.from("site_metrics").select("*").order("sort_order"),
    context.supabase.from("promotional_offers").select("*"),
    context.supabase.from("faqs").select("*").order("sort_order"),
    context.supabase.from("service_content").select("*"),
  ]);
  return { isAdmin, isExpert, team: team.data ?? [], portfolio: portfolio.data ?? [], reviews: reviews.data ?? [], metrics: metrics.data ?? [], offers: offers.data ?? [], faqs: faqs.data ?? [], serviceContent: serviceContent.data ?? [], conversations: conversations.data ?? [], ownProfile: ownProfile.data };
});

async function requireConversationAccess(db: SupabaseClient<Database>, userId: string, conversationId: string) {
  const [{ data: isAdmin }, { data: isExpert }] = await Promise.all([
    db.rpc("has_role", { _user_id: userId, _role: "admin" }),
    db.rpc("has_role", { _user_id: userId, _role: "expert" }),
  ]);
  if (isAdmin) return "admin" as const;
  if (!isExpert) throw new Error("Staff access required");

  const { data: conversation, error: conversationError } = await db
    .from("conversations")
    .select("assigned_expert_id")
    .eq("id", conversationId)
    .maybeSingle();
  if (conversationError || !conversation?.assigned_expert_id) throw new Error("Conversation not available");

  const { data: profile, error: profileError } = await db
    .from("team_members")
    .select("id")
    .eq("id", conversation.assigned_expert_id)
    .eq("user_id", userId)
    .maybeSingle();
  if (profileError || !profile) throw new Error("Conversation not available");
  return "expert" as const;
}

export const getStaffMessages = createServerFn({ method: "GET" }).middleware([requireSupabaseAuth]).inputValidator((input: unknown) => z.object({ conversationId: idSchema }).parse(input)).handler(async ({ data, context }) => {
  await requireConversationAccess(context.supabase, context.userId, data.conversationId);
  const { data: messages, error } = await context.supabase.from("messages").select("id, sender_type, body, created_at").eq("conversation_id", data.conversationId).order("created_at").limit(1000);
  if (error) throw new Error("Conversation not available");
  return messages ?? [];
});

export const replyToConversation = createServerFn({ method: "POST" }).middleware([requireSupabaseAuth]).inputValidator((input: unknown) => z.object({ conversationId: idSchema, body: z.string().trim().min(1).max(10000) }).parse(input)).handler(async ({ data, context }) => {
  const role = await requireConversationAccess(context.supabase, context.userId, data.conversationId);
  const { error } = await context.supabase.from("messages").insert({ conversation_id: data.conversationId, sender_type: role, body: data.body });
  if (error) throw new Error("You cannot reply to this conversation");
  return { ok: true };
});

export const assignConversation = createServerFn({ method: "POST" }).middleware([requireSupabaseAuth]).inputValidator((input: unknown) => z.object({ conversationId: idSchema, expertId: idSchema.nullable(), status: z.enum(["open", "waiting", "closed"]) }).parse(input)).handler(async ({ data, context }) => {
  const { data: allowed } = await context.supabase.rpc("has_role", { _user_id: context.userId, _role: "admin" });
  if (!allowed) throw new Error("Administrator access required");
  if (data.expertId) {
    const { data: member, error: memberError } = await context.supabase
      .from("team_members")
      .select("user_id")
      .eq("id", data.expertId)
      .maybeSingle();
    if (memberError || !member?.user_id) throw new Error("Choose a team member with a linked expert account");
    const { data: isExpert, error: roleError } = await context.supabase.rpc("has_role", { _user_id: member.user_id, _role: "expert" });
    if (roleError || !isExpert) throw new Error("The selected team member does not have an active expert account");
  }
  const { error } = await context.supabase.from("conversations").update({ assigned_expert_id: data.expertId, status: data.status }).eq("id", data.conversationId);
  if (error) throw new Error("Could not update the conversation");
  return { ok: true };
});

export const saveTeamMember = createServerFn({ method: "POST" }).middleware([requireSupabaseAuth]).inputValidator((input: unknown) => teamSchema.parse(input)).handler(async ({ data, context }) => {
  const admin = await requireAdmin(context.supabase, context.userId);
  const { id, ...values } = data;
  const { error } = await admin.from("team_members").upsert({ ...values, ...(id ? { id } : {}) });
  if (error) throw new Error(error.message);
  if (values.user_id) {
    const { error: roleError } = await admin.from("user_roles").upsert({ user_id: values.user_id, role: "expert" }, { onConflict: "user_id,role" });
    if (roleError) throw new Error("The expert account could not be approved. Check the account ID.");
  }
  return { ok: true };
});
export const savePortfolioEntry = createServerFn({ method: "POST" }).middleware([requireSupabaseAuth]).inputValidator((input: unknown) => portfolioSchema.parse(input)).handler(async ({ data, context }) => {
  const admin = await requireAdmin(context.supabase, context.userId);
  const { id, ...values } = data;
  const { error } = await admin.from("portfolio_entries").upsert({ ...values, ...(id ? { id } : {}) });
  if (error) throw new Error(error.message);
  return { ok: true };
});
export const saveReview = createServerFn({ method: "POST" }).middleware([requireSupabaseAuth]).inputValidator((input: unknown) => reviewSchema.parse(input)).handler(async ({ data, context }) => {
  const admin = await requireAdmin(context.supabase, context.userId);
  const { id, ...values } = data;
  const { error } = await admin.from("reviews").upsert({ ...values, ...(id ? { id } : {}) });
  if (error) throw new Error(error.message);
  return { ok: true };
});
export const importReviews = createServerFn({ method: "POST" }).middleware([requireSupabaseAuth]).inputValidator((input: unknown) => z.object({ rows: z.array(reviewSchema.omit({ id: true })).min(1).max(1000) }).parse(input)).handler(async ({ data, context }) => {
  const admin = await requireAdmin(context.supabase, context.userId);
  const normalize = (value: string) => value.trim().replace(/\\s+/g, " ").toLocaleLowerCase();
  const incoming = new Map<string, (typeof data.rows)[number]>();
  for (const row of data.rows) {
    const key = normalize(row.review_text);
    if (!incoming.has(key)) incoming.set(key, row);
  }

  const existingTexts = new Set<string>();
  for (let offset = 0; ; offset += 1000) {
    const { data: batch, error } = await admin.from("reviews").select("review_text").range(offset, offset + 999);
    if (error) throw new Error("Could not check existing reviews for duplicates");
    for (const row of batch ?? []) existingTexts.add(normalize(row.review_text));
    if (!batch || batch.length < 1000) break;
  }

  const rowsToInsert = [...incoming.entries()]
    .filter(([key]) => !existingTexts.has(key))
    .map(([, row]) => row);
  const skipped = data.rows.length - rowsToInsert.length;
  if (!rowsToInsert.length) return { ok: true, count: 0, skipped };
  const { error } = await admin.from("reviews").insert(rowsToInsert);
  if (error) throw new Error(error.message);
  return { ok: true, count: rowsToInsert.length, skipped };
});
export const saveFaq = createServerFn({ method: "POST" }).middleware([requireSupabaseAuth]).inputValidator((input: unknown) => faqSchema.parse(input)).handler(async ({ data, context }) => {
  const admin = await requireAdmin(context.supabase, context.userId);
  const { id, ...values } = data;
  const { error } = await admin.from("faqs").upsert({ ...values, ...(id ? { id } : {}) });
  if (error) throw new Error(error.message);
  return { ok: true };
});
export const saveMetric = createServerFn({ method: "POST" }).middleware([requireSupabaseAuth]).inputValidator((input: unknown) => metricSchema.parse(input)).handler(async ({ data, context }) => {
  const admin = await requireAdmin(context.supabase, context.userId);
  const { error } = await admin.from("site_metrics").update(data).eq("id", data.id);
  if (error) throw new Error(error.message);
  return { ok: true };
});
export const saveOffer = createServerFn({ method: "POST" }).middleware([requireSupabaseAuth]).inputValidator((input: unknown) => offerSchema.parse(input)).handler(async ({ data, context }) => {
  const admin = await requireAdmin(context.supabase, context.userId);
  const { error } = await admin.from("promotional_offers").update(data).eq("id", data.id);
  if (error) throw new Error(error.message);
  return { ok: true };
});
export const saveServiceContent = createServerFn({ method: "POST" }).middleware([requireSupabaseAuth]).inputValidator((input: unknown) => serviceContentSchema.parse(input)).handler(async ({ data, context }) => {
  const admin = await requireAdmin(context.supabase, context.userId);
  const { error } = await admin.from("service_content").upsert(data);
  if (error) throw new Error(error.message);
  return { ok: true };
});
export const deleteContent = createServerFn({ method: "POST" }).middleware([requireSupabaseAuth]).inputValidator((input: unknown) => z.object({ table: z.enum(["team_members", "portfolio_entries", "reviews", "faqs"]), id: idSchema }).parse(input)).handler(async ({ data, context }) => {
  const admin = await requireAdmin(context.supabase, context.userId);
  const { error } = await admin.from(data.table).delete().eq("id", data.id);
  if (error) throw new Error(error.message);
  return { ok: true };
});

export const getAdminReviews = createServerFn({ method: "GET" }).middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => z.object({ page: z.number().int().min(1), search: z.string().trim().max(100), service: z.string().max(100), published: z.enum(["all", "published", "unpublished"]) }).parse(input))
  .handler(async ({ data, context }) => {
    await requireAdmin(context.supabase, context.userId);
    let query = context.supabase.from("reviews").select("*", { count: "exact" });
    if (data.search) query = query.ilike("author_name", `%${data.search.replace(/[%_]/g, "")}%`);
    if (data.service !== "all") query = query.eq("service_id", data.service);
    if (data.published !== "all") query = query.eq("published", data.published === "published");
    const { data: rows, count, error } = await query.order("review_date", { ascending: false }).order("id").range((data.page - 1) * 25, data.page * 25 - 1);
    if (error) throw new Error("Review search failed");
    return { rows: rows ?? [], count: count ?? 0 };
  });

export const exportAllReviews = createServerFn({ method: "GET" }).middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => z.object({ offset: z.number().int().min(0) }).parse(input))
  .handler(async ({ data, context }) => {
    await requireAdmin(context.supabase, context.userId);
    const { data: rows, error } = await context.supabase.from("reviews").select("*").order("id").range(data.offset, data.offset + 499);
    if (error) throw new Error("Export failed; no file was generated");
    return rows ?? [];
  });
