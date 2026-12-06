import { PUBLIC_ORIGIN } from "./seo";
import type { StaticFormsPayload } from "./static-forms";
import { STATIC_FORMS_ENDPOINT } from "./static-forms";

/** Server-only owner notification. Database backups remain the source of truth if delivery fails. */
export async function sendToStaticForms(build: (apiKey: string) => StaticFormsPayload): Promise<boolean> {
  const apiKey = process.env["STATIC_FORMS_API_KEY"];
  if (!apiKey) {
    console.error("STATIC_FORMS_API_KEY is not configured; enquiry email not sent.");
    return false;
  }
  try {
    const res = await fetch(STATIC_FORMS_ENDPOINT, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Accept: "application/json",
        "User-Agent": "Mozilla/5.0 (compatible; BrainboxPress-Website/1.0; +https://brainboxworld.net)",
        Origin: PUBLIC_ORIGIN,
        Referer: `${PUBLIC_ORIGIN}/`,
      },
      body: JSON.stringify(build(apiKey)),
      signal: AbortSignal.timeout(12_000),
    });
    const text = await res.text();
    if (!res.ok) {
      console.error(`Static Forms request failed [${res.status}]: ${text.slice(0, 500)}`);
      return false;
    }
    try {
      const body = JSON.parse(text) as { success?: boolean; message?: string };
      if (body.success === false) {
        console.error(`Static Forms rejected the submission: ${body.message ?? text.slice(0, 500)}`);
        return false;
      }
    } catch {
      // A non-JSON success response is still accepted.
    }
    return true;
  } catch (err) {
    console.error("Static Forms request error", err instanceof Error ? err.message : err);
    return false;
  }
}
