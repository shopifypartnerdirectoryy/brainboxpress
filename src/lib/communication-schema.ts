import { z } from "zod";

import { submissionMetaSchema } from "./enquiry-schema";
import { SERVICES } from "./services";

const serviceIds = SERVICES.map((service) => service.id) as [string, ...string[]];
const optionalUrl = z.string().trim().max(500).refine((value) => !value || /^https?:\/\/\S+\.\S+/.test(value), "Please enter a full link starting with https://").optional().default("");

export const offerSchema = z.object({
  name: z.string().trim().min(1, "Please enter your name.").max(120),
  email: z.string().trim().min(1, "Please enter your email address.").email("Please enter a valid email address.").max(255),
  bookTitle: z.string().trim().min(1, "Please enter your book title.").max(200),
  bookLink: optionalUrl,
  service: z.enum(serviceIds, { errorMap: () => ({ message: "Please choose a service." }) }),
  message: z.string().trim().min(10, "Please tell us a little more (at least 10 characters).").max(3000),
  expertId: z.string().uuid().optional(),
});
export type OfferValues = z.input<typeof offerSchema>;

export const offerSubmissionSchema = z.object({
  values: offerSchema,
  meta: submissionMetaSchema,
  kind: z.enum(["offer", "quote"]),
  visitorKey: z.string().uuid(),
});

export const visitorMessageSchema = z.object({
  conversationId: z.string().uuid().nullable(),
  visitorKey: z.string().uuid(),
  requestId: z.string().uuid(),
  message: z.string().trim().min(1, "Please enter a message.").max(5000),
  name: z.string().trim().max(120).optional().default(""),
  email: z.union([z.literal(""), z.string().trim().email().max(255)]).optional().default(""),
  expertId: z.string().uuid().optional(),
  serviceId: z.enum(serviceIds).optional(),
  requestHuman: z.boolean().optional().default(false),
});

export const visitorHistorySchema = z.object({
  conversationId: z.string().uuid(),
  visitorKey: z.string().uuid(),
});
