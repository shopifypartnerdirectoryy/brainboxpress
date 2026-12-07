import { createServerFn } from "@tanstack/react-start";

import { assessmentErrorsFrom, assessmentSchema, type AssessmentFieldErrors } from "./assessment-schema";
import { recordInboxSubmission } from "./central-inbox.server";
import type { ChatSession } from "./chat-session";
import { enquirySchema, fieldErrorsFrom, MIN_FILL_TIME_MS, submissionMetaSchema, type EnquiryFieldErrors } from "./enquiry-schema";
import { getPackage, getService } from "./services";
import { buildAssessmentPayload, buildStaticFormsPayload } from "./static-forms";
import { sendToStaticForms } from "./static-forms.server";

export type SubmitEnquiryResult =
  | { ok: true; session?: ChatSession | null }
  | { ok: false; error: string; fieldErrors?: EnquiryFieldErrors };

const FAILURE_MESSAGE =
  "We couldn't send your enquiry just now. Please try again in a moment, or email hello@brainboxworld.net directly.";

export const submitEnquiry = createServerFn({ method: "POST" })
  .inputValidator((input: { values: unknown; meta: unknown }) => input)
  .handler(async ({ data }): Promise<SubmitEnquiryResult> => {
    const meta = submissionMetaSchema.safeParse(data?.meta);
    if (!meta.success) {
      return { ok: false, error: "Something went wrong with the form. Please refresh the page and try again." };
    }
    if (meta.data.website) return { ok: true };
    if (meta.data.elapsedMs < MIN_FILL_TIME_MS) {
      return { ok: false, error: "That was quick! Please take a moment to review your details, then submit again." };
    }

    const parsed = enquirySchema.safeParse(data?.values);
    if (!parsed.success) {
      return { ok: false, error: "Please check the highlighted fields.", fieldErrors: fieldErrorsFrom(parsed.error) };
    }

    const v = parsed.data;
    const service = getService(v.service)!;
    const pkg = v.package ? getPackage(v.service, v.package) : undefined;
    const visitorKey = meta.data.visitorKey ?? crypto.randomUUID();

    // Keep the existing independent backup before attempting external delivery.
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { error: dbError } = await supabaseAdmin.from("author_enquiries").insert({
      client_request_id: meta.data.requestId,
      full_name: v.fullName,
      email: v.email,
      book_title: v.bookTitle,
      author_name: v.authorName,
      service: service.formLabel,
      package: pkg?.formLabel ?? null,
      message: v.message,
      enquiry_type: "enquiry",
      status: "new",
      publishing_stage: v.publishingStage || null,
      budget: v.budget || null,
      preferred_contact: v.preferredContact || null,
      phone: v.phone || null,
    });
    if (dbError && dbError.code !== "23505") console.error("Failed to save author enquiry", dbError.code, dbError.message);

    const session = await recordInboxSubmission({
      requestId: meta.data.requestId,
      visitorKey,
      source: "enquiry",
      name: v.fullName,
      email: v.email,
      subject: `${service.title} enquiry — ${v.bookTitle}`,
      message: [`Author: ${v.authorName}`, `Service: ${service.title}`, pkg ? `Package: ${pkg.name}` : "", v.message].filter(Boolean).join("\n\n"),
      serviceId: service.id,
    });
    if (dbError?.code === "23505") return { ok: true, session };

    const delivered = await sendToStaticForms((apiKey) =>
      buildStaticFormsPayload(apiKey, {
        fullName: v.fullName,
        email: v.email,
        bookTitle: v.bookTitle,
        authorName: v.authorName,
        serviceLabel: service.formLabel,
        packageLabel: pkg?.formLabel,
        message: v.message,
        publishingStage: v.publishingStage,
        budget: v.budget,
        preferredContact: v.preferredContact,
        phone: v.phone,
      }),
    );

    if (!delivered && dbError && !session) return { ok: false, error: FAILURE_MESSAGE };
    return { ok: true, session };
  });

export type SubmitAssessmentResult =
  | { ok: true; session?: ChatSession | null }
  | { ok: false; error: string; fieldErrors?: AssessmentFieldErrors };

export const submitAssessment = createServerFn({ method: "POST" })
  .inputValidator((input: { values: unknown; meta: unknown }) => input)
  .handler(async ({ data }): Promise<SubmitAssessmentResult> => {
    const meta = submissionMetaSchema.safeParse(data?.meta);
    if (!meta.success) {
      return { ok: false, error: "Something went wrong with the form. Please refresh the page and try again." };
    }
    if (meta.data.website) return { ok: true };
    if (meta.data.elapsedMs < MIN_FILL_TIME_MS) {
      return { ok: false, error: "That was quick! Please take a moment to review your details, then submit again." };
    }

    const parsed = assessmentSchema.safeParse(data?.values);
    if (!parsed.success) {
      return { ok: false, error: "Please check the highlighted fields.", fieldErrors: assessmentErrorsFrom(parsed.error) };
    }
    const v = parsed.data;
    const service = getService(v.service)!;
    const visitorKey = meta.data.visitorKey ?? crypto.randomUUID();

    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { error: dbError } = await supabaseAdmin.from("author_enquiries").insert({
      client_request_id: meta.data.requestId,
      enquiry_type: "assessment",
      status: "assessment_requested",
      full_name: v.fullName,
      email: v.email,
      book_title: v.bookTitle,
      book_link: v.bookLink || null,
      genre: v.genre,
      publishing_stage: v.publishingStage,
      service: `Book Visibility Assessment — ${service.title}`,
      message: [`Main concern: ${v.mainConcern}`, `Service needed: ${service.title}`, v.details].filter(Boolean).join("\n\n"),
    });
    if (dbError && dbError.code !== "23505") console.error("Failed to save assessment request", dbError.code, dbError.message);

    const session = await recordInboxSubmission({
      requestId: meta.data.requestId,
      visitorKey,
      source: "assessment",
      name: v.fullName,
      email: v.email,
      subject: `Free Book Assessment — ${v.bookTitle}`,
      message: [`Service needed: ${service.title}`, `Genre: ${v.genre}`, `Main concern: ${v.mainConcern}`, v.bookLink ? `Book link: ${v.bookLink}` : "", v.details].filter(Boolean).join("\n\n"),
      serviceId: service.id,
    });
    if (dbError?.code === "23505") return { ok: true, session };

    const delivered = await sendToStaticForms((apiKey) => buildAssessmentPayload(apiKey, { ...v, serviceLabel: service.title }));
    if (!delivered && dbError && !session) return { ok: false, error: FAILURE_MESSAGE.replace("enquiry", "request") };
    return { ok: true, session };
  });
