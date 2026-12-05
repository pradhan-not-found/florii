import { createElement } from "react";
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { ImageResponse } from "next/og";
import { renderToStaticMarkup } from "react-dom/server.edge";
import { Botanical, botanicalCatalog } from "@/packages/florii/src";

// The link preview for one flower: its name, what it is, and the flower itself, large.
export const alt = "A hand-painted flower from florii";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";
export const generateStaticParams = () => botanicalCatalog.map(item => ({ name: item.id.toLowerCase() }));

const font = (weight: number) => readFile(join(process.cwd(), `assets/og/InstrumentSans-${weight}.ttf`));
const svgUri = (markup: string) => `data:image/svg+xml;base64,${Buffer.from(markup).toString("base64")}`;
const LOGO = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 70 30" width="105" height="45" fill="none" stroke="#131316" stroke-width="3.7" stroke-linecap="round" stroke-linejoin="round"><path d="M10 26V10C10 5.5 12.8 3 17 4.2"/><path d="M5.5 14H15"/><path d="M22 4V22C22 25 23.8 26.2 26.2 25.2"/><path d="M33 14C29.2 14 27 16.8 27 20.2C27 23.8 29.6 26 33 26C36.8 26 39 23.2 39 19.8C39 16.2 36.4 14 33 14Z"/><path d="M45 14.5V26"/><path d="M45 19.5C46.2 15.6 49 14 52.4 15"/><path d="M57.5 15V26"/><path d="M64.5 15V26"/><circle cx="57.5" cy="8.2" r="0.6"/><circle cx="64.5" cy="8.2" r="0.6"/></svg>`;

export default async function Image({ params }: { params: Promise<{ name: string }> }) {
  const slug = (await params).name;
  const item = botanicalCatalog.find(entry => entry.id.toLowerCase() === slug) ?? botanicalCatalog[0];
  const [regular, medium, semibold] = await Promise.all([font(400), font(500), font(600)]);
  const markup = renderToStaticMarkup(createElement(Botanical, { name: item.id, size: 480, title: "", filterId: "og" }));
  const art = svgUri(/^<svg[^>]*\sxmlns=/.test(markup) ? markup : markup.replace("<svg", '<svg xmlns="http://www.w3.org/2000/svg"'));
  return new ImageResponse(
    <div style={{ width: "100%", height: "100%", display: "flex", background: "linear-gradient(165deg, #cdeeff 0%, #e8f6ff 40%, #fbf7ef 100%)", fontFamily: "Instrument Sans", color: "#131316" }}>
      <div style={{ display: "flex", flexDirection: "column", justifyContent: "space-between", width: 660, padding: "64px 0 56px 80px" }}>
        <img src={svgUri(LOGO)} width={105} height={45} alt="" />
        <div style={{ display: "flex", flexDirection: "column" }}>
          <div style={{ display: "flex", alignSelf: "flex-start", padding: "8px 18px", borderRadius: 999, background: "#ffffff", fontSize: 21, fontWeight: 500, color: "#55555f" }}>free hand-painted SVG</div>
          <div style={{ display: "flex", marginTop: 22, fontSize: item.name.length > 12 ? 76 : 92, fontWeight: 600, letterSpacing: "-0.045em", lineHeight: 1.02 }}>{item.name.toLowerCase()}</div>
          <div style={{ display: "flex", marginTop: 20, fontSize: 29, fontWeight: 400, color: "#55555f", lineHeight: 1.3 }}>{item.description}</div>
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: 18 }}>
          <div style={{ display: "flex", alignItems: "center", padding: "16px 28px", borderRadius: 999, background: "#131316", color: "#ffffff", fontSize: 24, fontWeight: 500 }}>{`<${item.id} />`}</div>
          <div style={{ display: "flex", fontSize: 21, color: "#8a8a93" }}>florii.art</div>
        </div>
      </div>
      <div style={{ display: "flex", flex: 1, alignItems: "center", justifyContent: "center" }}>
        <img src={art} width={440} height={440} alt="" />
      </div>
    </div>,
    { ...size, fonts: [{ name: "Instrument Sans", data: regular, weight: 400 }, { name: "Instrument Sans", data: medium, weight: 500 }, { name: "Instrument Sans", data: semibold, weight: 600 }] },
  );
}
