import { formatPrice, getService } from "./services";

/** Deterministic answers use only published BrainboxPress service and policy information. */
export function answerWebsiteQuestion(input: string): string {
  const q = input.toLowerCase();
  if (/human|expert|person|someone|call me/.test(q)) {
    return "I can mark this conversation for a human expert. Choose **Talk to a human** below and your conversation will remain here for their reply.";
  }
  if (/price|cost|much|fee|charge/.test(q)) {
    return "Prices are shown on each individual service. For example, a TikTok Book Feature is $25 per book, an Instagram Book Feature is $35 per book, and book trailers start at $65. Custom projects receive a clear personalised quote before work begins.";
  }
  if (/trailer|video/.test(q)) {
    const service = getService("book-trailer")!;
    return `Book trailers are available in 15-second, 30-second and 60-second (one-minute) formats. Packages are ${service.packages!.map((p) => `${p.name} ${formatPrice(p.price!)}`).join(", ")}.`;
  }
  if (/right|royalt|own/.test(q)) {
    return "You own your book. You retain 100% of your rights and royalties. Always.";
  }
  if (/refund|cancel/.test(q)) {
    return "Please see the Refund & Cancellation Policy and Terms linked in the website footer. Your quote will also set out the agreed project terms.";
  }
  if (/how long|timeline|delivery|take/.test(q)) {
    return "Your estimated project timeline will be confirmed in the quote before work begins. You will review and approve the work before final delivery.";
  }
  if (/start|begin|assessment|quote/.test(q)) {
    return "You can request a Free Book Assessment, choose a service and send an enquiry, or tell me about your book here. We will provide a clear quote before work begins.";
  }
  if (/tiktok/.test(q)) return "The TikTok Book Feature is a paid $25-per-book presentation with your cover, title and author, two to three story highlights, a direct book link, proposed wording for approval and a clean closing screen.";
  if (/instagram/.test(q)) return "The Instagram Book Feature is a separate $35-per-book service prepared specifically for Instagram audiences.";
  if (/email marketing|contacts/.test(q)) return "Email Marketing for authors is $0.50 per contact. For example, 1,000 contacts cost $500 and 10,000 contacts cost $5,000. Results are not guaranteed.";
  if (/discount|offer|10%/.test(q)) return "The Limited Book Offer includes a Free Book Assessment, a Free Cover Mockup Preview and 10% off your first service. Limited slots are available per month.";
  return "I can help with BrainboxPress services, prices, timelines, rights, the free assessment and getting a quote. For book-specific guidance, choose **Talk to a human** or send the details here.";
}
