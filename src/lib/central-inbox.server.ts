import type { Database } from "@/integrations/supabase/types";

export type InboxSource = Database["public"]["Tables"]["conversations"]["Insert"]["source"];

export interface InboxSubmission {
  requestId: string;
  visitorKey: string;
  source: "chat" | "enquiry" | "assessment" | "offer" | "quote";
  name?: string | undefined;
  email?: string | undefined;
  subject: string;
  message: string;
  serviceId?: string | undefined;
  expertId?: string | undefined;
}

/** Creates the durable visitor conversation and its first message. */
export async function recordInboxSubmission(input: InboxSubmission) {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const { data: conversation, error } = await supabaseAdmin
    .from("conversations")
    .insert({
      client_request_id: input.requestId,
      visitor_key: input.visitorKey,
      visitor_name: input.name || null,
      visitor_email: input.email || null,
      subject: input.subject,
      source: input.source,
      service_id: input.serviceId || null,
      assigned_expert_id: input.expertId || null,
      human_requested: input.source !== "chat" || !!input.expertId,
      status: "open",
    })
    .select("id")
    .single();

  if (error?.code === "23505") {
    const { data: existing, error: lookupError } = await supabaseAdmin
      .from("conversations")
      .select("id")
      .eq("client_request_id", input.requestId)
      .eq("visitor_key", input.visitorKey)
      .single();

    if (lookupError || !existing) return null;

    // A previous attempt may have created the conversation but failed before its
    // first message was persisted. Complete that partial submission on retry.
    const { data: firstMessage, error: messageLookupError } = await supabaseAdmin
      .from("messages")
      .select("id")
      .eq("conversation_id", existing.id)
      .eq("sender_type", "visitor")
      .limit(1)
      .maybeSingle();

    if (messageLookupError) {
      console.error("Failed to verify the initial inbox message", messageLookupError.code, messageLookupError.message);
      return null;
    }

    if (!firstMessage) {
      const { error: retryMessageError } = await supabaseAdmin.from("messages").insert({
        conversation_id: existing.id,
        sender_type: "visitor",
        body: input.message,
      });
      if (retryMessageError) {
        console.error("Failed to recover initial inbox message", retryMessageError.code, retryMessageError.message);
        return null;
      }
    }

    return { conversationId: existing.id, visitorKey: input.visitorKey };
  }
  if (error || !conversation) {
    console.error("Failed to create inbox conversation", error?.code, error?.message);
    return null;
  }

  const { error: messageError } = await supabaseAdmin.from("messages").insert({
    conversation_id: conversation.id,
    sender_type: "visitor",
    body: input.message,
  });
  if (messageError) {
    console.error("Failed to save initial inbox message", messageError.code, messageError.message);
    return null;
  }
  return { conversationId: conversation.id, visitorKey: input.visitorKey };
}

/** Signs only images attached to content already approved for public display. */
export async function signPublicMedia(paths: string[]) {
  const unique = [...new Set(paths.filter((path) => path.startsWith("media://")).map((path) => path.slice(7)))];
  const urls: Record<string, string> = {};
  if (!unique.length) return urls;
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const { data, error } = await supabaseAdmin.storage.from("media").createSignedUrls(unique, 3600);
  if (error) {
    console.error("Failed to sign public media", error.message);
    return urls;
  }
  data.forEach((item) => {
    if (item.path && item.signedUrl) urls[`media://${item.path}`] = item.signedUrl;
  });
  return urls;
}
