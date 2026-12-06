import type { Tables } from "@/integrations/supabase/types";

export type TeamMember = Tables<"team_members">;
export type PortfolioEntry = Tables<"portfolio_entries">;
export type Review = Tables<"reviews">;
export type FaqRecord = Tables<"faqs">;
export type Metric = Tables<"site_metrics">;

export function mediaUrl(path: string | null, urls: Record<string, string>) {
  if (!path) return null;
  return path.startsWith("media://") ? (urls[path] ?? null) : path;
}

export function initials(name: string) {
  return name.split(/\s+/).map((part) => part[0]).join("").replace(/\./g, "").slice(0, 2).toUpperCase();
}
