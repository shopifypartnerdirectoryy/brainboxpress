import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { MessageCircle, UserRound } from "lucide-react";
import { useEffect, useRef, useState } from "react";

import { Conversation, ConversationContent, ConversationEmptyState, ConversationScrollButton } from "@/components/ai-elements/conversation";
import { Message, MessageContent, MessageResponse } from "@/components/ai-elements/message";
import { PromptInput, PromptInputFooter, PromptInputSubmit, PromptInputTextarea, type PromptInputMessage } from "@/components/ai-elements/prompt-input";
import { Shimmer } from "@/components/ai-elements/shimmer";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { getVisitorHistory, sendVisitorMessage } from "@/lib/messaging.functions";
import { newVisitorKey, readChatSession, saveChatSession, type ChatSession } from "@/lib/chat-session";
import type { TeamMember } from "@/lib/content.types";

import { Logo } from "./Logo";
import { OfferForm } from "./OfferForm";

export function ChatWidget() {
  const fetchHistory = useServerFn(getVisitorHistory);
  const sendMessage = useServerFn(sendVisitorMessage);
  const [open, setOpen] = useState(false);
  const [quoteOpen, setQuoteOpen] = useState(false);
  const [expert, setExpert] = useState<TeamMember | null>(null);
  const [session, setSession] = useState<ChatSession | null>(null);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");
  const visitorKey = useRef("");
  const requestId = useRef("");

  useEffect(() => {
    const existing = readChatSession();
    setSession(existing);
    visitorKey.current = existing?.visitorKey ?? newVisitorKey();
    requestId.current = crypto.randomUUID();
    const onOpen = (event: Event) => {
      const detail = (event as CustomEvent<{ expert: TeamMember; quote: boolean }>).detail;
      setExpert(detail.expert);
      setQuoteOpen(detail.quote);
      setOpen(!detail.quote);
    };
    const onSession = (event: Event) => {
      const next = (event as CustomEvent<ChatSession>).detail;
      setSession(next);
      visitorKey.current = next.visitorKey;
    };
    window.addEventListener("brainboxpress:open-chat", onOpen);
    window.addEventListener("brainboxpress:chat-session", onSession);
    return () => {
      window.removeEventListener("brainboxpress:open-chat", onOpen);
      window.removeEventListener("brainboxpress:chat-session", onSession);
    };
  }, []);

  const history = useQuery({
    queryKey: ["visitor-chat", session?.conversationId],
    enabled: open && !!session,
    queryFn: () => { if (!session) throw new Error("No conversation selected"); return fetchHistory({ data: session }); },
    refetchInterval: open ? 5_000 : false,
  });
  const messages = history.data?.messages ?? [];

  const submitMessage = async (text: string, requestHuman = false) => {
    if (!text.trim() || sending) return;
    setSending(true);
    setError("");
    try {
      const result = await sendMessage({
        data: {
          conversationId: session?.conversationId ?? null,
          visitorKey: visitorKey.current,
          requestId: requestId.current,
          message: text,
          name,
          email,
          ...(expert ? { expertId: expert.id } : {}),
          ...(expert?.service_id ? { serviceId: expert.service_id } : {}),
          requestHuman: requestHuman || !!expert,
        },
      });
      if (!result.ok) {
        setError(result.error);
        return;
      }
      const next = { conversationId: result.conversationId, visitorKey: result.visitorKey };
      saveChatSession(next);
      setSession(next);
      requestId.current = crypto.randomUUID();
      await history.refetch();
    } catch {
      setError("Your message could not be sent. Please check your connection and try again.");
    } finally {
      setSending(false);
    }
  };

  const onSubmit = async (message: PromptInputMessage) => submitMessage(message.text);

  return (
    <>
      <button type="button" onClick={() => setOpen(true)} aria-label="Open BrainboxPress website chat" className="fixed bottom-5 right-5 z-40 flex h-14 w-14 items-center justify-center rounded-full bg-gold text-navy shadow-lift transition-transform hover:scale-105 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-navy">
        <MessageCircle className="h-6 w-6" aria-hidden="true" />
      </button>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="bottom-0 right-0 top-auto left-auto flex h-[min(44rem,100dvh)] w-full translate-x-0 translate-y-0 flex-col gap-0 overflow-hidden rounded-none border-gold border-t-4 p-0 sm:bottom-5 sm:right-5 sm:h-[min(42rem,calc(100dvh-2.5rem))] sm:max-w-md [&>button]:text-gold">
          <DialogHeader className="shrink-0 border-b border-navy-foreground/15 bg-navy p-5 text-left text-navy-foreground">
            <div className="inline-flex self-start rounded-sm bg-background px-3 py-1"><Logo className="h-10 w-auto" /></div>
            <DialogTitle className="mt-2 font-serif text-2xl text-navy-foreground">{expert ? `Message ${expert.name}` : "BrainboxPress Author Support"}</DialogTitle>
            <DialogDescription className="text-navy-muted">{expert ? expert.specialty : "Ask about services, pricing, your book or a specific expert."}</DialogDescription>
          </DialogHeader>
          <Conversation className="min-h-0 flex-1 bg-background">
            <ConversationContent className="gap-5 p-4">
              {!messages.length && <ConversationEmptyState title="How can we help with your book?" description="Your messages are saved securely. This browser remembers your conversation so you can return to expert replies." icon={<Logo className="h-12 w-auto" />} />}
              {messages.map((message) => {
                const from = message.sender_type === "visitor" ? "user" : "assistant";
                const label = message.sender_type === "visitor" ? "You" : message.sender_type === "bot" ? "BrainboxPress Guide" : message.sender_type === "expert" ? (expert?.name ?? "Your BrainboxPress Expert") : "BrainboxPress Team";
                return <Message key={message.id} from={from}><MessageContent className={from === "user" ? "group-[.is-user]:bg-navy group-[.is-user]:text-navy-foreground" : "bg-transparent px-0 text-charcoal"}><span className="mb-1 block text-[0.65rem] font-bold uppercase tracking-[0.14em] text-gold-deep">{label}</span><MessageResponse>{message.body}</MessageResponse></MessageContent></Message>;
              })}
              {sending && <Shimmer className="text-sm">Saving your message…</Shimmer>}
            </ConversationContent>
            <ConversationScrollButton aria-label="Scroll to latest message" />
          </Conversation>
          <div className="shrink-0 border-t border-border bg-card p-4">
            <div className="mb-3 grid grid-cols-2 gap-2"><Input aria-label="Your name (optional)" placeholder="Name (optional)" autoComplete="name" value={name} onChange={(event) => setName(event.target.value)} /><Input aria-label="Your email (optional)" placeholder="Email (optional)" type="email" autoComplete="email" value={email} onChange={(event) => setEmail(event.target.value)} /></div>
            <PromptInput onSubmit={onSubmit} className="border-input bg-background">
              <PromptInputTextarea autoFocus aria-label="Type your website chat message" placeholder="Type your message…" disabled={sending} />
              <PromptInputFooter className="items-center justify-between">
                <Button type="button" variant="ghost" size="sm" onClick={() => submitMessage("I would like to talk to a human expert.", true)} disabled={sending}><UserRound aria-hidden="true" />Talk to a human</Button>
                <PromptInputSubmit variant="gold" status={sending ? "submitted" : "ready"} disabled={sending} aria-label="Send message" />
              </PromptInputFooter>
            </PromptInput>
            {error && <p role="alert" className="mt-2 text-xs text-destructive">{error}</p>}
          </div>
        </DialogContent>
      </Dialog>
      <Dialog open={quoteOpen} onOpenChange={setQuoteOpen}>
        <DialogContent className="max-h-[92dvh] overflow-y-auto sm:max-w-2xl">
          <DialogHeader><DialogTitle className="font-serif text-3xl text-navy">Request a Quote{expert ? ` from ${expert.name}` : ""}</DialogTitle><DialogDescription>{expert ? `${expert.specialty}. Your request will be saved in the website chat.` : "Tell us about your project."}</DialogDescription></DialogHeader>
          {expert && <OfferForm kind="quote" expertId={expert.id} {...(expert.service_id ? { defaultService: expert.service_id } : {})} onSuccess={() => { setQuoteOpen(false); setOpen(true); }} />}
        </DialogContent>
      </Dialog>
    </>
  );
}
