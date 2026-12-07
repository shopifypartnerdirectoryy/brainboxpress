import { Link } from "@tanstack/react-router";
import { ArrowDown, ArrowRight, Check } from "lucide-react";

import { Button } from "@/components/ui/button";
import { usePublicContent } from "@/hooks/use-public-content";

import { OfferForm } from "./OfferForm";
import { Reveal } from "./Reveal";

export function LimitedOffer() {
  const { data } = usePublicContent();
  if (data && !data.offer) return null;
  const offer = data?.offer;
  const benefits = offer?.benefits ?? ["Free Book Assessment", "Free Cover Mockup Preview", "10% Off First Service"];
  return (
    <section id="limited-offer" aria-labelledby="offer-title" className="scroll-mt-20 bg-navy py-20 text-navy-foreground lg:py-28">
      <div className="mx-auto grid max-w-7xl gap-12 px-5 sm:px-8 lg:grid-cols-[0.85fr_1.15fr] lg:gap-16">
        <Reveal>
          <p className="eyebrow text-gold">Limited Book Offer</p>
          <h2 id="offer-title" className="mt-5 text-5xl leading-[1.03] sm:text-6xl">{offer?.title ?? "Limited Book Offer"}</h2>
          <ul className="mt-8 space-y-4">
            {benefits.map((benefit) => <li key={benefit} className="flex gap-3"><Check className="mt-1 h-4 w-4 shrink-0 text-gold" aria-hidden="true" />{benefit}</li>)}
          </ul>
          <p className="mt-8 border-l-2 border-gold pl-5 text-sm text-navy-muted">{offer?.supporting_text ?? "Limited slots available per month."}</p>
          <div className="mt-8 flex flex-col gap-3 sm:flex-row lg:flex-col xl:flex-row">
            <Button asChild variant="gold" size="xl"><a href="#offer-form">Claim Offer <ArrowDown aria-hidden="true" /></a></Button>
            <Button asChild variant="outlineLight" size="xl"><Link to="/assessment">Request Free Book Assessment <ArrowRight aria-hidden="true" /></Link></Button>
          </div>
        </Reveal>
        <Reveal delay={100} className="border-t-4 border-gold bg-card p-6 text-charcoal shadow-editorial sm:p-9" >
          <div id="offer-form" className="scroll-mt-28"><OfferForm kind="offer" /></div>
        </Reveal>
      </div>
    </section>
  );
}
