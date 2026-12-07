import { Reveal } from "./Reveal";
import { SectionHeading } from "./SectionHeading";

const STEPS = [
  ["Tell Us About Your Book", "Share your book details and explain what you need."],
  ["Get a Quote", "Receive a clear quote and project timeline before work begins."],
  ["We Work On Your Book", "Your assigned specialist begins the agreed work."],
  ["Review and Approve", "Review the work and request agreed revisions before final approval."],
  ["Launch and Grow", "Receive your completed project and move forward with your book growth strategy."],
] as const;

export function ProjectProcess() {
  return (
    <section id="project-process" aria-labelledby="project-process-title" className="scroll-mt-20 bg-card py-20 lg:py-28">
      <div className="mx-auto max-w-7xl px-5 sm:px-8">
        <Reveal><SectionHeading id="project-process-title" eyebrow="Your Project Process" align="center" title={<>From your book details to <em className="italic text-gold-deep">launch and growth.</em></>} /></Reveal>
        <ol className="mt-14 grid gap-6 md:grid-cols-2 lg:grid-cols-5">
          {STEPS.map(([title, text], index) => (
            <Reveal as="li" key={title} delay={index * 70} className="border-t-2 border-gold bg-mist p-6">
              <span className="font-serif text-4xl text-gold-deep">{String(index + 1).padStart(2, "0")}</span>
              <h3 className="mt-5 text-2xl leading-tight text-navy">{title}</h3>
              <p className="mt-3 text-sm leading-relaxed text-muted-foreground">{text}</p>
            </Reveal>
          ))}
        </ol>
      </div>
    </section>
  );
}
