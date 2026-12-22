import { createServerFn } from "@tanstack/react-start";

import { answerWebsiteQuestion } from "./chat-answers";
import { recordInboxSubmission } from "./central-inbox.server";
import { offerSubmissionSchema, visitorHistorySchema, visitorMessageSchema } from "./communication-schema";
import { MIN_FILL_TIME_MS } from "./enquiry-schema";
import { getService } from "./services";
import { buildStaticFormsPayload } from "./static-forms";
import { sendToStaticForms } from "./static-forms.server";

export const sendVisitorMessage = createServerFn({ method: "POST" })
  .inputValidator((input: unknown) => visitorMessageSchema.parse(input))
  .handler(async ({ data }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    let conversationId = data.conversationId;
    let source = "chat";
    let humanConversation = false;

    if (conversationId) {
      const { data: existing, error } = await supabaseAdmin
        .from("conversations")
        .select("id, source, assigned_expert_id, human_requested")
        .eq("id", conversationId)
        .eq("visitor_key", data.visitorKey)
        .single();
      if (error || !existing) return { ok: false as const, error: "We could not find this conversation. Please start a new one." };
      source = existing.source;
      humanConversation = existing.human_requested || !!existing.assigned_expert_id;
      if (data.expertId && existing.assigned_expert_id !== data.expertId) {
        const { error: assignError } = await supabaseAdmin
          .from("conversations")
          .update({ assigned_expert_id: data.expertId, human_requested: true, status: "open" })
          .eq("id", conversationId)
          .eq("visitor_key", data.visitorKey);
        if (assignError) return { ok: false as const, error: "We could not route your message. Please try again." };
      }
    } else {
      const subject = data.expertId ? "Expert message from the Team page" : "General website chat";
      const session = await recordInboxSubmission({
        requestId: data.requestId,
        visitorKey: data.visitorKey,
        source: "chat",
        name: data.name,
        email: data.email,
        subject,
        message: data.message,
        serviceId: data.serviceId,
        expertId: data.expertId,
      });
      if (!session) return { ok: false as const, error: "Your message could not be saved. Please try again." };
      conversationId = session.conversationId;
    }

    if (data.conversationId) {
      const { error } = await supabaseAdmin.from("messages").insert({ conversation_id: conversationId, sender_type: "visitor", body: data.message });
      if (error) {
        console.error("Visitor message save failed", error.code, error.message);
        return { ok: false as const, error: "Your message could not be saved. Please try again." };
      }
    }
    if (data.name || data.email || data.requestHuman) {
      await supabaseAdmin
        .from("conversations")
        .update({
          ...(data.name ? { visitor_name: data.name } : {}),
          ...(data.email ? { visitor_email: data.email } : {}),
          ...(data.requestHuman ? { human_requested: true } : {}),
          status: "open",
        })
        .eq("id", conversationId)
        .eq("visitor_key", data.visitorKey);
    }

    if (!data.expertId && source === "chat" && (!humanConversation || data.requestHuman)) {
      const answer = data.requestHuman
        ? "Thank you — this conversation is now marked for a human expert. Your message history is saved here."
        : answerWebsiteQuestion(data.message);
      await supabaseAdmin.from("messages").insert({ conversation_id: conversationId, sender_type: "bot", body: answer });
    }
    return { ok: true as const, conversationId, visitorKey: data.visitorKey };
  });

export const getVisitorHistory = createServerFn({ method: "POST" })
  .inputValidator((input: unknown) => visitorHistorySchema.parse(input))
  .handler(async ({ data }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: conversation, error } = await supabaseAdmin
      .from("conversations")
      .select("id, subject, source, status, human_requested, assigned_expert_id, service_id, team_members(name, specialty)")
      .eq("id", data.conversationId)
      .eq("visitor_key", data.visitorKey)
      .single();
    if (error || !conversation) return { ok: false as const, messages: [], conversation: null };
    const { data: messages, error: messageError } = await supabaseAdmin
      .from("messages")
      .select("id, sender_type, body, created_at")
      .eq("conversation_id", data.conversationId)
      .order("created_at")
      .limit(500);
    if (messageError) return { ok: false as const, messages: [], conversation: null };
    return { ok: true as const, messages: messages ?? [], conversation };
  });

export const submitOfferOrQuote = createServerFn({ method: "POST" })
  .inputValidator((input: unknown) => offerSubmissionSchema.parse(input))
  .handler(async ({ data }) => {
    if (data.meta.website) return { ok: true as const, session: null };
    if (data.meta.elapsedMs < MIN_FILL_TIME_MS) return { ok: false as const, error: "Please take a moment to review your details, then submit again." };
    const service = getService(data.values.service)!;
    const details = [
      `Book: ${data.values.bookTitle}`,
      data.values.bookLink ? `Book link: ${data.values.bookLink}` : "",
      `Service needed: ${service.title}`,
      data.kind === "offer" ? "Limited Book Offer requested" : "Expert quote requested",
      data.values.message,
    ].filter(Boolean).join("\n\n");

    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { error: backupError } = await supabaseAdmin.from("author_enquiries").insert({
      client_request_id: data.meta.requestId,
      full_name: data.values.name,
      email: data.values.email,
      book_title: data.values.bookTitle,
      book_link: data.values.bookLink || null,
      service: service.formLabel,
      message: data.values.message,
      enquiry_type: data.kind,
      status: "new",
    });
    if (backupError && backupError.code !== "23505") console.error("Offer backup failed", backupError.code, backupError.message);

    const session = await recordInboxSubmission({
      requestId: data.meta.requestId,
      visitorKey: data.visitorKey,
      source: data.kind,
      name: data.values.name,
      email: data.values.email,
      subject: data.kind === "offer" ? `Limited Book Offer — ${service.title}` : `Quote request — ${service.title}`,
      message: details,
      serviceId: service.id,
      expertId: data.values.expertId,
    });
    if (backupError?.code === "23505") return { ok: true as const, session };
    if (!session && backupError) return { ok: false as const, error: "We could not save your request. Please try again." };

    const delivered = await sendToStaticForms((apiKey) =>
      buildStaticFormsPayload(apiKey, {
        fullName: data.values.name,
        email: data.values.email,
        bookTitle: data.values.bookTitle,
        serviceLabel: `${service.formLabel} — ${data.kind === "offer" ? "Limited Book Offer" : "Expert Quote"}`,
        message: details,
      }),
    );
    if (!delivered && backupError && !session) return { ok: false as const, error: "We could not send your request. Please try again." };
    return { ok: true as const, session };
  });
