import { describe, it, expect } from "vitest";
import { offerSchema, visitorMessageSchema, visitorHistorySchema } from "@/lib/communication-schema";
import { answerWebsiteQuestion } from "@/lib/chat-answers";
import { assessmentSchema } from "@/lib/assessment-schema";

const uuid = "00000000-0000-4000-8000-000000000001";
const offer = { name: "Test Author", email: "author@example.com", bookTitle: "A Book", service: "book-editing", message: "Please tell me about editing." };
describe("Offer and quote validation", () => {
 it("requires the author, email, book, service and message", () => { expect(offerSchema.safeParse(offer).success).toBe(true); for (const field of ['name','email','bookTitle','service','message']) expect(offerSchema.safeParse({...offer,[field]:''}).success).toBe(false); });
 it("rejects malformed email addresses and book links", () => { expect(offerSchema.safeParse({...offer,email:'bad'}).success).toBe(false); expect(offerSchema.safeParse({...offer,bookLink:'javascript:alert(1)'}).success).toBe(false); });
 it("rejects services and expert identifiers that cannot be routed", () => { expect(offerSchema.safeParse({...offer,service:'invented'}).success).toBe(false); expect(offerSchema.safeParse({...offer,expertId:'fake'}).success).toBe(false); });
});
describe("Visitor chat validation", () => {
 it("requires a valid visitor key and conversation id to retrieve private messages", () => { expect(visitorHistorySchema.safeParse({conversationId:uuid,visitorKey:uuid}).success).toBe(true); expect(visitorHistorySchema.safeParse({conversationId:uuid}).success).toBe(false); });
 it("rejects blank and oversized messages", () => { const base={conversationId:null,visitorKey:uuid,requestId:uuid,message:'Hello'};expect(visitorMessageSchema.safeParse(base).success).toBe(true);expect(visitorMessageSchema.safeParse({...base,message:' '}).success).toBe(false);expect(visitorMessageSchema.safeParse({...base,message:'x'.repeat(5001)}).success).toBe(false); });
});
describe("Approved website answers", () => {
 it("retains 100 percent rights and royalties", () => expect(answerWebsiteQuestion('Do I keep my rights?')).toBe('You own your book. You retain 100% of your rights and royalties. Always.'));
 it("describes the premium trailer as one minute", () => { const answer=answerWebsiteQuestion('Tell me about trailers');expect(answer).toContain('60-second (one-minute)');expect(answer).toContain('Premium $265'); });
 it("confirms the timeline before work starts", () => expect(answerWebsiteQuestion('What is the timeline?')).toContain('confirmed in the quote before work begins'));
 it("states the approved offer without changing base prices", () => expect(answerWebsiteQuestion('Tell me about the offer')).toContain('10% off your first service'));
});
it("assessment requires a real service choice", () => {const value={fullName:'Author',email:'a@example.com',bookTitle:'Book',genre:'Mystery',publishingStage:'Manuscript complete',mainConcern:"I'm not sure where to start"};expect(assessmentSchema.safeParse({...value,service:'book-editing'}).success).toBe(true);expect(assessmentSchema.safeParse(value).success).toBe(false);});
