import type { Metadata } from "next";
import { SiteHeader } from "../../components/site-header";
import { GardenFooter } from "../../components/garden-footer";
import { GiftMaker } from "../../gift/gift-maker";
import { describe } from "../../gift/codec";
import { notFound } from "next/navigation";
import { unpack } from "../../gift/codec";

type Props = { params: Promise<{ code: string }> };

/** A shared gift. The whole gift lives in the link, so nothing is looked up or stored. */
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const code = (await params).code;
  const gift = await unpack(decodeURIComponent(code));
  const line = gift ? describe(gift) : "a little something";
  const title = line.charAt(0).toUpperCase() + line.slice(1);
  const sender = gift?.from || "Someone";
  const description = gift?.mode === "letter"
    ? `${sender} wrote you a letter. Open the envelope to read it.`
    : `${sender} sent you hand-painted flowers. Open the envelope to see them.`;
  // The link's own address, so chat apps that follow canonical or og:url show this gift's card, not the homepage's.
  const url = `/g/${code}`;
  return {
    title, description,
    robots: { index: false, follow: false },
    alternates: { canonical: url },
    openGraph: { title, description, type: "website", url, siteName: "florii", locale: "en_US" },
    twitter: { card: "summary_large_image", title, description },
  };
}

export default async function SharedGift({ params }: Props) {
  const code = decodeURIComponent((await params).code);
  const gift = await unpack(code);
  if (!gift) notFound();
  return <>
    <SiteHeader />
    <main className="gift-page">
      <section className="gift-hero">
        <span className="gift-eyebrow">a gift from the garden</span>
        <h1>{gift.to && gift.to.length <= 14 ? `something for ${gift.to}.` : "something for you."}</h1>
        <p>{gift.from || "someone"} {gift.mode === "letter" ? "wrote you a letter." : "picked these flowers for you."}</p>
      </section>
      <GiftMaker shared={gift} />
    </main>
    <GardenFooter />
  </>;
}
