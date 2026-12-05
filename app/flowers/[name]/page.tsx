import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Botanical, animationPresets, botanicalCatalog } from "@/packages/florii/src";
import type { BotanicalItem } from "@/packages/florii/src";
import { JsonLd } from "@/lib/seo";
import { site } from "@/lib/llms";
import { SiteHeader } from "../../components/site-header";
import { GardenFooter } from "../../components/garden-footer";

/** One page per flower, so a search for "poinsettia svg" or "rose illustration for react" has a page that answers it. */
type Props = { params: Promise<{ name: string }> };

export const dynamicParams = false;
export const generateStaticParams = () => botanicalCatalog.map(item => ({ name: item.id.toLowerCase() }));

async function find(params: Props["params"]) { const { name } = await params; return botanicalCatalog.find(item => item.id.toLowerCase() === name); }
const kind = (item: BotanicalItem) => item.category === "flower" ? "flower" : item.category === "leaf" ? "leaf" : "illustration";
const lower = (item: BotanicalItem) => item.name.toLowerCase();

/** Short, factual answers: the kind of sentence answer engines quote. */
function answers(item: BotanicalItem): [string, string][] {
  const slug = item.id.toLowerCase();
  return [
    [`Is the ${lower(item)} SVG free to use?`, `Yes. The florii ${lower(item)} is free for personal and commercial projects under the MIT License, with no attribution required. It is part of florii, an open-source library of hand-painted flower illustrations.`],
    [`How do I add a ${lower(item)} to a React app?`, `Install the package with npm install florii, import "florii/styles.css" once, then render <${item.id} />. It accepts size, color, secondaryColor and animate props, and works with React 18 and 19, Next.js, Vite and Remix.`],
    [`Can I use the ${lower(item)} without React?`, `Yes. Use the plain SVG link ${site}/f/${slug}.svg in an <img> tag, CSS background, email or design tool. Add ?color=, ?secondary=, ?size= (16 to 1024) or ?variant=filled to change it.`],
    [`Can I change the ${lower(item)}'s colors?`, `Yes. Its default colors are ${item.color} and ${item.secondaryColor}. Pass any CSS color to color and secondaryColor in React, or to the color and secondary options on the SVG link.`],
    [`Can the ${lower(item)} be animated?`, `Yes, with CSS only: ${animationPresets.join(", ")}. Set animate="sway" (or another preset) and speed in seconds. Motion turns off automatically for visitors who prefer reduced motion.`],
  ];
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const item = await find(params);
  if (!item) return {};
  const slug = item.id.toLowerCase();
  const title = `${item.name} SVG: free hand-painted ${lower(item)} ${kind(item) === "illustration" ? "" : kind(item) + " "}for React`.replace(/\s+/g, " ");
  const description = `${item.description} A free, hand-painted ${lower(item)} SVG you can recolor, resize and animate. Use it as the <${item.id} /> React component or download the SVG. MIT licensed.`;
  return {
    title, description,
    alternates: { canonical: `/flowers/${slug}` },
    openGraph: { title: `${item.name} · florii`, description, url: `/flowers/${slug}`, type: "website", siteName: "florii" },
    twitter: { card: "summary_large_image", title: `${item.name} · florii`, description },
  };
}

export default async function FlowerPage({ params }: Props) {
  const item = await find(params);
  if (!item) notFound();
  const slug = item.id.toLowerCase();
  const url = `${site}/flowers/${slug}`;
  const svg = `${site}/f/${slug}.svg`;
  const faq = answers(item);
  // a few neighbours from the same family, so readers (and crawlers) keep walking the garden
  const family = botanicalCatalog.filter(other => other.category === item.category && other.id !== item.id);
  const start = Math.max(0, botanicalCatalog.filter(other => other.category === item.category).findIndex(other => other.id === item.id));
  const more = Array.from({ length: Math.min(8, family.length) }, (_, i) => family[(start + i) % family.length]);

  const graph = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "BreadcrumbList", itemListElement: [
          { "@type": "ListItem", position: 1, name: "florii", item: site + "/" },
          { "@type": "ListItem", position: 2, name: "Flowers", item: site + "/flowers" },
          { "@type": "ListItem", position: 3, name: item.name, item: url },
        ],
      },
      {
        "@type": "ImageObject", "@id": url + "#image", name: `${item.name} (hand-painted SVG)`, description: item.description,
        contentUrl: `${svg}?size=512`, thumbnailUrl: `${svg}?size=240`, encodingFormat: "image/svg+xml", width: 512, height: 512,
        license: "https://opensource.org/licenses/MIT", acquireLicensePage: `${site}/about#license`,
        creditText: "florii", copyrightNotice: "florii contributors, MIT License", isAccessibleForFree: true,
        creator: { "@type": "Organization", name: "florii", url: site }, isPartOf: { "@id": `${site}/#website` },
      },
      {
        "@type": "FAQPage", "@id": url + "#faq",
        mainEntity: faq.map(([q, a]) => ({ "@type": "Question", name: q, acceptedAnswer: { "@type": "Answer", text: a } })),
      },
    ],
  };

  return <>
    <JsonLd data={graph} />
    <SiteHeader />
    <main className="container prose fp">
      <nav className="fp-crumbs" aria-label="Breadcrumb"><a href="/">florii</a><span aria-hidden="true">/</span><a href="/flowers">flowers</a><span aria-hidden="true">/</span><span aria-current="page">{lower(item)}</span></nav>
      <h1>{item.name} SVG</h1>
      <p className="prose-lead">{item.description} A free, hand-painted {lower(item)} you can drop into any website as a React component or a plain SVG.</p>

      <div className="fp-hero">
        <figure className="fp-art"><Botanical name={item.id} size={200} variant="doodle" filterId={`fp-${slug}`} title={`Hand-painted ${lower(item)}`} /><figcaption>painted</figcaption></figure>
        <figure className="fp-art"><Botanical name={item.id} size={200} variant="filled" filterId={`fp-${slug}-flat`} title={`Flat pastel ${lower(item)}`} /><figcaption>flat</figcaption></figure>
      </div>
      <div className="fp-actions">
        <a className="btn btn-dark" href={`/f/${slug}.svg?size=512`} download={`${slug}.svg`}>Download SVG</a>
        <a className="btn btn-ghost" href={`/flowers#${item.id}`}>Recolor in the garden</a>
      </div>

      <h2>Use it in React</h2>
      <pre><code>{`npm install florii

import { ${item.id} } from "florii";
import "florii/styles.css";

<${item.id} size={120} animate="sway" />`}</code></pre>

      <h2>Use it anywhere else</h2>
      <pre><code>{`<img src="${svg}?size=160" alt="${item.name}" width="160" height="160">`}</code></pre>

      <h2>Colors</h2>
      <div className="fp-swatches"><span><i style={{ background: item.color }} />{item.color}</span><span><i style={{ background: item.secondaryColor }} />{item.secondaryColor}</span></div>

      <h2>Quick answers</h2>
      <dl>{faq.map(([q, a]) => <div key={q}><dt>{q}</dt><dd>{a}</dd></div>)}</dl>

      <h2>More from the garden</h2>
      <div className="fp-more">{more.map(other => <a key={other.id} href={`/flowers/${other.id.toLowerCase()}`}><Botanical name={other.id} size={64} filterId={`fm-${other.id.toLowerCase()}`} title="" />{other.name}</a>)}</div>
    </main>
    <GardenFooter />
  </>;
}
