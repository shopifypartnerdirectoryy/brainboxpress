import { useServerFn } from "@tanstack/react-start";
import { AlertCircle, CheckCircle2, Loader2, Send } from "lucide-react";
import { useEffect, useId, useRef, useState, type FormEvent } from "react";

import { Button } from "@/components/ui/button";
import { saveChatSession, newVisitorKey } from "@/lib/chat-session";
import { offerSchema } from "@/lib/communication-schema";
import { submitOfferOrQuote } from "@/lib/messaging.functions";
import { SERVICES } from "@/lib/services";
import { cn } from "@/lib/utils";

import { FieldError, FieldLabel, inputClass, newRequestId, SelectField, TextField } from "./EnquiryForm";

type Values = { name: string; email: string; bookTitle: string; bookLink: string; service: string; message: string };
const EMPTY: Values = { name: "", email: "", bookTitle: "", bookLink: "", service: "", message: "" };

export function OfferForm({ kind, expertId, defaultService, onSuccess }: { kind: "offer" | "quote"; expertId?: string; defaultService?: string; onSuccess?: () => void }) {
  const submit = useServerFn(submitOfferOrQuote);
  const uid = useId();
  const [values, setValues] = useState<Values>({ ...EMPTY, service: defaultService ?? "" });
  const [errors, setErrors] = useState<{ [K in keyof Values]?: string }>({});
  const [status, setStatus] = useState<"idle" | "submitting" | "success" | "error">("idle");
  const [message, setMessage] = useState("");
  const [honeypot, setHoneypot] = useState("");
  const requestId = useRef("");
  const startedAt = useRef(0);
  const visitorKey = useRef("");
  const inFlight = useRef(false);

  useEffect(() => {
    requestId.current = newRequestId();
    startedAt.current = Date.now();
    visitorKey.current = newVisitorKey();
  }, []);

  const update = (field: keyof Values, value: string) => {
    setValues((current) => ({ ...current, [field]: value }));
    setErrors((current) => ({ ...current, [field]: "" }));
  };
  const fieldId = (field: string) => `${uid}-${field}`;

  const onSubmit = async (event: FormEvent) => {
    event.preventDefault();
    if (inFlight.current) return;
    const candidate = { ...values, ...(expertId ? { expertId } : {}) };
    const parsed = offerSchema.safeParse(candidate);
    if (!parsed.success) {
      const next: { [K in keyof Values]?: string } = {};
      parsed.error.issues.forEach((issue) => { const key = String(issue.path[0]) as keyof Values; if (!next[key]) next[key] = issue.message; });
      setErrors(next);
      setStatus("error");
      setMessage("Please check the highlighted fields.");
      return;
    }
    inFlight.current = true;
    setStatus("submitting");
    setMessage("");
    try {
      const result = await submit({ data: { values: parsed.data, kind, visitorKey: visitorKey.current, meta: { requestId: requestId.current, visitorKey: visitorKey.current, website: honeypot, elapsedMs: Date.now() - startedAt.current } } });
      if (!result.ok) {
        setStatus("error");
        setMessage(result.error);
        return;
      }
      if (result.session) saveChatSession(result.session);
      setStatus("success");
      setValues({ ...EMPTY, service: defaultService ?? "" });
      onSuccess?.();
    } catch {
      setStatus("error");
      setMessage("We could not reach the website chat. Please check your connection and try again.");
    } finally {
      inFlight.current = false;
    }
  };

  if (status === "success") {
    return (
      <div role="status" className="flex min-h-72 flex-col items-center justify-center text-center">
        <CheckCircle2 className="h-10 w-10 text-gold-deep" aria-hidden="true" />
        <h3 className="mt-5 text-3xl text-navy">Thank you — your request has been received.</h3>
        <p className="mt-3 max-w-md text-sm leading-relaxed text-muted-foreground">Your request is saved in the website chat, where an expert can reply to you.</p>
        <Button type="button" variant="outlineNavy" className="mt-6" onClick={() => { setStatus("idle"); requestId.current = newRequestId(); startedAt.current = Date.now(); }}>Send another request</Button>
      </div>
    );
  }

  const submitting = status === "submitting";
  return (
    <form noValidate onSubmit={onSubmit} aria-busy={submitting}>
      <div className="grid gap-x-5 gap-y-6 sm:grid-cols-2">
        <TextField id={fieldId("name")} errId={`${fieldId("name")}-error`} label="Name" autoComplete="name" value={values.name} error={errors.name} onChange={(value) => update("name", value)} disabled={submitting} />
        <TextField id={fieldId("email")} errId={`${fieldId("email")}-error`} label="Email" type="email" autoComplete="email" inputMode="email" value={values.email} error={errors.email} onChange={(value) => update("email", value)} disabled={submitting} />
        <TextField id={fieldId("bookTitle")} errId={`${fieldId("bookTitle")}-error`} label="Book Title" value={values.bookTitle} error={errors.bookTitle} onChange={(value) => update("bookTitle", value)} disabled={submitting} />
        <TextField id={fieldId("bookLink")} errId={`${fieldId("bookLink")}-error`} label="Book Link" type="url" inputMode="url" optional value={values.bookLink} error={errors.bookLink} onChange={(value) => update("bookLink", value)} disabled={submitting} />
        <div className="sm:col-span-2"><FieldLabel htmlFor={fieldId("service")}>Service Needed</FieldLabel><select id={fieldId("service")} value={values.service} onChange={(event) => update("service", event.target.value)} disabled={submitting} aria-invalid={!!errors.service} aria-describedby={errors.service ? `${fieldId("service")}-error` : undefined} className={inputClass}><option value="" disabled>Select a service</option>{SERVICES.map((service) => <option key={service.id} value={service.id}>{service.title}</option>)}</select><FieldError id={`${fieldId("service")}-error`} error={errors.service} /></div>
        <div className="sm:col-span-2">
          <FieldLabel htmlFor={fieldId("message")}>Message</FieldLabel>
          <textarea id={fieldId("message")} rows={4} maxLength={3000} value={values.message} onChange={(event) => update("message", event.target.value)} className={cn(inputClass, "resize-y")} aria-invalid={!!errors.message} aria-describedby={errors.message ? `${fieldId("message")}-error` : undefined} disabled={submitting} />
          <FieldError id={`${fieldId("message")}-error`} error={errors.message} />
        </div>
      </div>
      <div aria-hidden="true" className="absolute -left-[9999px] h-px w-px overflow-hidden"><label htmlFor={fieldId("website")}>Leave this field empty</label><input id={fieldId("website")} tabIndex={-1} autoComplete="off" value={honeypot} onChange={(event) => setHoneypot(event.target.value)} /></div>
      {status === "error" && <p role="alert" className="mt-5 flex gap-2 text-sm text-destructive"><AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />{message}</p>}
      <Button type="submit" variant="gold" size="xl" className="mt-7 w-full" disabled={submitting}>
        {submitting ? <><Loader2 className="animate-spin" aria-hidden="true" /> Sending…</> : <>{kind === "offer" ? "Claim Offer" : "Request a Quote"}<Send aria-hidden="true" /></>}
      </Button>
    </form>
  );
}
