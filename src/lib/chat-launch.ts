import type { TeamMember } from "./content.types";

export function openExpertChat(expert: TeamMember, quote = false) {
  if (typeof window === "undefined") return;
  window.dispatchEvent(new CustomEvent("brainboxpress:open-chat", { detail: { expert, quote } }));
}
