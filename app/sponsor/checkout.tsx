"use client";

import { useEffect, useRef, useState } from "react";
import type { FormEvent } from "react";
import { Botanical } from "@/packages/florii/src";
import type { BotanicalName } from "@/packages/florii/src";
import { Icon } from "../components/icons";
import { AsYouType, getCountries, getCountryCallingCode, isValidPhoneNumber } from "libphonenumber-js";
import type { CountryCode } from "libphonenumber-js";

export type SponsorDetails = { product: string; link: string; description: string; email: string; leadId?: string };
const regionNames = typeof Intl !== "undefined" && "DisplayNames" in Intl ? new Intl.DisplayNames(["en"], { type: "region" }) : null;
const countryName = (code: string) => { try { return regionNames?.of(code) ?? code; } catch { return code; } };
const NO_FLAG = new Set(["AC", "TA"]);
const POPULAR = ["IN", "US", "GB", "CA", "AU", "DE", "FR", "SG", "AE"];
/** Every country, the most common first, then A to Z. */
const COUNTRY_LIST = (() => {
  const all = getCountries().map(code => ({ code, name: countryName(code), dial: "+" + getCountryCallingCode(code) }));
  const first = POPULAR.map(code => all.find(c => c.code === code)!).filter(Boolean);
  return [...first, ...all.filter(c => !POPULAR.includes(c.code)).sort((a, b) => a.name.localeCompare(b.name))];
})();
const flagOf = (code: string) => (NO_FLAG.has(code) ? undefined : code);
const STORAGE_KEY = "florii-sponsor";
const PRICE = "$49.99";
const PRICES = { card: "$49.99", upi: "₹4,199" } as const;
type Method = keyof typeof PRICES;
/** Amount choices in the smallest unit. The first is the minimum; the server checks the bounds again. */
const AMOUNTS: Record<Method, number[]> = { card: [4999, 9900, 19900], upi: [419900, 829900, 1659900] };
// any amount from the gateway's own minimum ($1 or ₹1) up to a cap that stops typos becoming huge charges
const LIMITS: Record<Method, [number, number]> = { card: [100, 500000], upi: [100, 42000000] };
const money = (minor: number, method: Method) => new Intl.NumberFormat(method === "upi" ? "en-IN" : "en-US", { style: "currency", currency: method === "upi" ? "INR" : "USD", minimumFractionDigits: method === "upi" || minor % 100 === 0 ? 0 : 2, maximumFractionDigits: 2 }).format(minor / 100);
/** A country's flag, served from /public/flags (emoji flags don't show on Windows). */
// eslint-disable-next-line @next/next/no-img-element
const Flag = ({ code }: { code: string }) => <img className="flag" src={`/flags/${code.toLowerCase()}.svg`} alt="" width={20} height={14} />;

/** A small, styled dropdown (the browser's own select list can't be styled). */
function Dropdown<T extends string>({ value, options, onChange, label, className = "", disabled, show }: {
  value: T; options: { value: T; label: string; hint?: string; flag?: string }[]; onChange: (value: T) => void; label: string; className?: string; disabled?: boolean; show?: (option: { value: T; label: string }) => string;
}) {
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const [query, setQuery] = useState("");
  const box = useRef<HTMLDivElement>(null);
  const index = Math.max(0, options.findIndex(o => o.value === value));
  const searchable = options.length > 15;
  const needle = query.trim().toLowerCase();
  const shown = needle ? options.filter(o => o.label.toLowerCase().includes(needle) || o.value.toLowerCase() === needle || (o.hint ?? "").includes(needle)) : options;
  useEffect(() => { if (!open) setQuery(""); }, [open]);
  useEffect(() => {
    if (!open || needle) return;
    box.current?.querySelector('[aria-selected="true"]')?.scrollIntoView({ block: "nearest" });
  }, [open, needle]);
  useEffect(() => {
    if (!open) return;
    const close = (event: MouseEvent) => { if (!box.current?.contains(event.target as Node)) setOpen(false); };
    document.addEventListener("mousedown", close);
    return () => document.removeEventListener("mousedown", close);
  }, [open]);
  function key(event: React.KeyboardEvent) {
    if (event.key === "Escape") { setOpen(false); return; }
    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      event.preventDefault();
      if (!open) { setOpen(true); setActive(index); return; }
      setActive(a => (a + (event.key === "ArrowDown" ? 1 : -1) + shown.length) % Math.max(1, shown.length));
    }
    if ((event.key === "Enter" || (event.key === " " && !searchable)) && open && shown[active]) { event.preventDefault(); onChange(shown[active].value); setOpen(false); }
  }
  const current = options[index];
  return <div className={"dd " + className} ref={box}>
    <button type="button" className="dd-button" aria-haspopup="listbox" aria-expanded={open} aria-label={label} disabled={disabled} onClick={() => { setOpen(o => !o); setActive(index); }} onKeyDown={searchable && open ? undefined : key}>
      {current.flag && <Flag code={current.flag} />}<span>{show ? show(current) : current.label}</span>
      <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="m6 9 6 6 6-6" /></svg>
    </button>
    {open && <div className="dd-pop">
      {searchable && <input className="dd-search" autoFocus value={query} onChange={e => { setQuery(e.target.value); setActive(0); }} onKeyDown={key} placeholder="Search" aria-label={`Search ${label.toLowerCase()}`} />}
      <ul className="dd-list" role="listbox" aria-label={label}>
      {shown.length === 0 && <li className="dd-none">No matches</li>}
      {shown.map((option, i) => <li key={option.value} role="option" aria-selected={option.value === value} className={i === active ? "is-active" : ""} onMouseEnter={() => setActive(i)} onMouseDown={event => { event.preventDefault(); onChange(option.value); setOpen(false); }}>
        {option.flag && <Flag code={option.flag} />}<span>{option.label}</span>{option.hint && <em>{option.hint}</em>}
        {option.value === value && <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M20 6 9 17l-5-5" /></svg>}
      </li>)}
      </ul>
    </div>}
  </div>;
}

/* the networks' own marks, served from /public/pay */
// eslint-disable-next-line @next/next/no-img-element
const Mark = ({ src, alt, height }: { src: string; alt: string; height: number }) => <img src={src} alt={alt} height={height} className="pay-mark" />;

type RazorpayResponse = { razorpay_order_id: string; razorpay_payment_id: string; razorpay_signature: string };
type RazorpayInstance = {
  open: () => void;
  on: (event: string, handler: (data: Record<string, unknown> & { error?: { description?: string } }) => void) => void;
  createPayment?: (data: Record<string, unknown>) => void;
};
declare global { interface Window { Razorpay?: new (options: Record<string, unknown>) => RazorpayInstance } }

/** Razorpay locks page scrolling while its window is open; make sure it is released afterwards. */
function unlockScroll() {
  for (const el of [document.body, document.documentElement]) { el.style.overflow = ""; el.style.position = ""; el.style.top = ""; el.style.height = ""; }
}

const scripts: Record<string, Promise<boolean>> = {};
function loadScript(src: string): Promise<boolean> {
  return scripts[src] ??= new Promise(resolve => {
    const script = document.createElement("script");
    script.src = src;
    script.onload = () => resolve(true);
    script.onerror = () => { delete scripts[src]; resolve(false); };
    document.body.appendChild(script);
  });
}
const loadHosted = () => loadScript("https://checkout.razorpay.com/v1/checkout.js");

async function createOrder(details: SponsorDetails, method: Method, contact: { name: string; phone: string; country: string; address: string; amount: number }) {
  const response = await fetch("/api/razorpay/order", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ ...details, ...contact, method }) });
  const order = await response.json();
  if (!response.ok) throw new Error(order.error || "Couldn't start the payment.");
  return order as { orderId: string; amount: number; currency: string; keyId: string };
}

async function confirm(result: RazorpayResponse) {
  const check = await fetch("/api/razorpay/verify", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(result) });
  return check.ok;
}

/** The site's real icon, read from its own page by our /api/favicon route (shown once the link looks like a real domain). */
function hostOf(link: string) {
  try { const host = new URL(/^https?:\/\//i.test(link.trim()) ? link.trim() : `https://${link.trim()}`).hostname; return /\.[a-z]{2,}$/i.test(host) ? host : ""; } catch { return ""; }
}

/**
 * Looks at a loaded logo and decides how to show it. Works because our icon route is same-origin.
 * - A badge (a filled shape with empty margins, like a dark square with letters on it) is trimmed to its
 *   own edges, and its tile is painted in the badge's colour, so logo and tile read as one filled square.
 * - A full-bleed square icon fills its tile edge to edge.
 * - A loose logo (a glyph on transparency) sits centred; a nearly white one gets a dark tile so it doesn't vanish.
 */
type LogoLook = { classes: string[]; crop?: string; edge?: string };
export function lookOf(img: HTMLImageElement): LogoLook {
  try {
    const size = 256, canvas = document.createElement("canvas");
    canvas.width = canvas.height = size;
    const ctx = canvas.getContext("2d", { willReadFrequently: true });
    if (!ctx) return { classes: [] };
    ctx.drawImage(img, 0, 0, size, size);
    const { data } = ctx.getImageData(0, 0, size, size);
    const at = (x: number, y: number) => (y * size + x) * 4;
    // the margin is either see-through, or one flat colour that fills all four corners
    const corners = [at(0, 0), at(size - 1, 0), at(0, size - 1), at(size - 1, size - 1)];
    const near = (i: number, j: number) => Math.abs(data[i] - data[j]) + Math.abs(data[i + 1] - data[j + 1]) + Math.abs(data[i + 2] - data[j + 2]) < 30;
    const flatMargin = corners.every(c => data[c + 3] > 200 && near(c, corners[0]));
    const isMargin = (i: number) => data[i + 3] < 60 || (flatMargin && data[i + 3] > 200 && near(i, corners[0]));
    let x0 = size, y0 = size, x1 = -1, y1 = -1, lightSum = 0, inkCount = 0;
    for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
      const i = at(x, y);
      if (isMargin(i)) continue;
      if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y;
      lightSum += (0.2126 * data[i] + 0.7152 * data[i + 1] + 0.0722 * data[i + 2]) / 255; inkCount++;
    }
    if (!inkCount) return { classes: [] };
    const w = x1 - x0 + 1, h = y1 - y0 + 1;
    const light = lightSum / inkCount;
    const tone = light > 0.8 ? ["is-light"] : light < 0.2 ? ["is-dark"] : [];
    const fullBleed = !flatMargin && w > size * 0.94 && h > size * 0.94;
    if (fullBleed) return { classes: [...tone, "is-solid"] };
    // how much of the trimmed box the logo fills: a badge is close to a filled rectangle
    let inside = 0;
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) if (!isMargin(at(x, y))) inside++;
    if (inside / (w * h) < 0.9 || w < size * 0.3 || h < size * 0.3) return { classes: tone };
    // the badge's own colour, read along its outer edge
    let r = 0, g = 0, b = 0, n = 0;
    const take = (x: number, y: number) => { const i = at(x, y); if (isMargin(i)) return; r += data[i]; g += data[i + 1]; b += data[i + 2]; n++; };
    for (let x = x0; x <= x1; x++) { take(x, y0 + 1); take(x, y1 - 1); }
    for (let y = y0; y <= y1; y++) { take(x0 + 1, y); take(x1 - 1, y); }
    const edge = n ? `rgb(${Math.round(r / n)}, ${Math.round(g / n)}, ${Math.round(b / n)})` : undefined;
    const out = document.createElement("canvas");
    out.width = w; out.height = h;
    out.getContext("2d")?.drawImage(canvas, x0, y0, w, h, 0, 0, w, h);
    const square = w / h > 0.9 && w / h < 1.1;
    return { classes: ["is-badge", square ? "is-solid" : "is-wide"], crop: out.toDataURL("image/png"), edge };
  } catch { return { classes: [] }; }
}

export function Favicon({ link, size = 16 }: { link: string; size?: number }) {
  const host = hostOf(link);
  const [failed, setFailed] = useState("");
  if (!host || failed === host) return null;
  const onLoad = (img: HTMLImageElement) => {
    if (img.dataset.looked) { img.classList.add("is-loaded"); return; } // the trimmed copy has loaded
    img.dataset.looked = "1";
    const look = lookOf(img);
    img.classList.add(...look.classes);
    if (look.edge) { img.style.setProperty("--logo-bg", look.edge); img.parentElement?.style.setProperty("--logo-bg", look.edge); }
    if (look.crop) img.src = look.crop; else img.classList.add("is-loaded");
  };
  // eslint-disable-next-line @next/next/no-img-element
  return <img key={host} className="favicon" src={`/api/favicon?url=${encodeURIComponent(host)}`} alt="" width={size} height={size} loading="lazy" referrerPolicy="no-referrer" onLoad={e => onLoad(e.currentTarget)} onError={() => setFailed(host)} />;
}

/** Saves the sponsor's details for the checkout page. Kept in this tab only. */
export function saveSponsorDetails(details: SponsorDetails) {
  let leadId = details.leadId;
  try { leadId ||= (JSON.parse(sessionStorage.getItem(STORAGE_KEY) || "null") as SponsorDetails | null)?.leadId; } catch { /* storage unavailable */ }
  leadId ||= crypto.randomUUID();
  const saved = { ...details, leadId };
  try { sessionStorage.setItem(STORAGE_KEY, JSON.stringify(saved)); } catch { /* storage unavailable */ }
  // record the sponsor straight away (keepalive: it survives the page changing)
  void fetch("/api/sponsor/lead", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(saved), keepalive: true }).catch(() => {});
  return saved;
}
function readSponsorDetails(): SponsorDetails | null {
  try { const raw = sessionStorage.getItem(STORAGE_KEY); return raw ? JSON.parse(raw) as SponsorDetails : null; } catch { return null; }
}

/** The sponsor form: product, link, description and email. Used in the landing-page window and as a fallback on the checkout page. */
export function SponsorForm({ onSubmit, initial }: { onSubmit: (details: SponsorDetails) => void; initial?: SponsorDetails | null }) {
  const [product, setProduct] = useState(initial?.product ?? "");
  const [link, setLink] = useState(initial?.link ?? "");
  const [description, setDescription] = useState(initial?.description ?? "");
  const [email, setEmail] = useState(initial?.email ?? "");
  const submit = (event: FormEvent) => { event.preventDefault(); onSubmit({ product: product.trim(), link: link.trim(), description: description.trim(), email: email.trim() }); };
  return <form className="sponsor-form" onSubmit={submit}>
    <div className="pay-fields">
      <label><span className="pay-label">product</span><input required maxLength={80} value={product} onChange={event => setProduct(event.target.value)} placeholder="e.g. Acme Studio" /></label>
      <label><span className="pay-label">link <em>where it points</em></span><span className="link-field"><input required maxLength={200} value={link} onChange={event => setLink(event.target.value)} placeholder="example.com" inputMode="url" autoComplete="url" /></span></label>
      <label><span className="pay-label">description <em>up to 200 characters</em></span><textarea maxLength={200} rows={2} value={description} onChange={event => setDescription(event.target.value)} placeholder="Short description highlighting what your product does." /><span className="pay-count">{description.length}/200</span></label>
      <label><span className="pay-label">email <em>where we reach you</em></span><input required type="email" maxLength={160} value={email} onChange={event => setEmail(event.target.value)} placeholder="you@example.com" autoComplete="email" /></label>
    </div>
    <button type="submit" className="btn btn-dark pay-go co-continue">Continue to payment</button>
  </form>;
}

/** The UPI QR: a single-use code for the exact amount, made by our server and shown right here. */
function UpiQr({ image }: { image: string }) {
  const [loaded, setLoaded] = useState(false);
  return <div className="qr-frame">
    {!loaded && <span className="qr-code qr-wait" />}
    {/* eslint-disable-next-line @next/next/no-img-element */}
    <img className="qr-image" src={image} alt="UPI QR code" onLoad={() => setLoaded(true)} style={loaded ? undefined : { position: "absolute", opacity: 0 }} />
  </div>;
}

/** Checkout page: the order summary and florii's own payment step (UPI QR or card). */
export function SponsorCheckout() {
  const [details, setDetails] = useState<SponsorDetails | null>(null);
  const [ready, setReady] = useState(false);
  const [editing, setEditing] = useState(false);
  const [method, setMethod] = useState<Method>("card");
  const [phone, setPhone] = useState("");
  const [name, setName] = useState("");
  const [country, setCountry] = useState<CountryCode>("US");
  const [region, setRegion] = useState<string>("US");
  const [address, setAddress] = useState("");
  const [city, setCity] = useState("");
  const [postal, setPostal] = useState("");
  const [copied, setCopied] = useState(false);
  const [choice, setChoice] = useState(0); // index into AMOUNTS, or -1 for a custom amount
  const [custom, setCustom] = useState("");
  const [status, setStatus] = useState<"idle" | "working" | "qr" | "paid" | "error">("idle");
  const [message, setMessage] = useState("");
  const [qr, setQr] = useState<{ id: string; image: string } | null>(null);
  const [seconds, setSeconds] = useState(0);
  const session = useRef(0);

  useEffect(() => { setDetails(readSponsorDetails()); setReady(true); }, []);
  useEffect(() => {
    if (status !== "qr") return;
    const timer = window.setInterval(() => setSeconds(left => {
      if (left <= 1) { window.clearInterval(timer); setStatus("error"); setMessage("The QR code expired. Make a new one to try again."); return 0; }
      return left - 1;
    }), 1000);
    return () => window.clearInterval(timer);
  }, [status]);

  function done(paymentId: string) {
    setStatus("paid"); setMessage(paymentId);
    try { sessionStorage.removeItem(STORAGE_KEY); } catch { /* ignore */ }
  }
  async function settle(result: RazorpayResponse) {
    if (await confirm(result)) done(result.razorpay_payment_id);
    else { setStatus("error"); setMessage("We couldn't confirm the payment. If you were charged, write to us with your payment ID."); }
  }
  const fail = (text: string) => { setStatus("error"); setMessage(text); };

  /** Cards: the secure card window, styled as florii and limited to cards. */
  async function payByCard() {
    if (!details) return;
    if (!name.trim()) { fail("Add your full name."); return; }
    if (!address.trim() || !city.trim()) { fail("Add your billing address and city."); return; }
    if (phone.trim() && !isValidPhoneNumber(phone, country)) { fail(`That doesn't look like a ${countryName(country)} phone number.`); return; }
    if (!amountOk) { fail(`Choose an amount between ${money(LIMITS[method][0], method)} and ${money(LIMITS[method][1], method)}.`); return; }
    setStatus("working"); setMessage("");
    await openSecureWindow("card");
  }

  /** The secure payment window on this page, limited to one way of paying: cards, or UPI (a QR on computers, the UPI apps on phones). */
  async function openSecureWindow(kind: Method) {
    if (!details) return;
    try {
      if (!(await loadHosted()) || !window.Razorpay) throw new Error("Couldn't reach the payment service. Check your connection and try again.");
      const order = await createOrder(details, kind, { name: name.trim(), phone: dial(phone), country: countryName(region), address: fullAddress, amount });
      const checkout = new window.Razorpay({
        key: order.keyId, order_id: order.orderId, amount: order.amount, currency: order.currency,
        name: "florii", description: "Sponsor spot · " + details.product,
        image: window.location.origin + "/logo.png",
        // reuse what the sponsor already typed, so the card form asks only for the card; no saved-card or OTP login prompts
        prefill: { email: details.email, name: name.trim(), ...(phone.trim() ? { contact: dial(phone).replace(/\s/g, "") } : {}) },
        readonly: { email: true, ...(phone.trim() ? { contact: true } : {}) },
        hidden: { email: true, ...(phone.trim() ? { contact: true } : {}) },
        remember_customer: false,
        theme: { color: "#131316", backdrop_color: "rgba(255,255,255,.92)" },
        config: kind === "upi"
          ? { display: { blocks: { upi: { name: "Pay by UPI", instruments: [{ method: "upi" }] } }, sequence: ["block.upi"], preferences: { show_default_blocks: false } } }
          : { display: { blocks: { card: { name: "Pay by card", instruments: [{ method: "card" }] } }, sequence: ["block.card"], preferences: { show_default_blocks: false } } },
        handler: (result: RazorpayResponse) => { unlockScroll(); settle(result); },
        modal: { ondismiss: () => { unlockScroll(); setStatus(current => (current === "working" ? "idle" : current)); } },
      });
      checkout.on("payment.failed", data => { unlockScroll(); fail(data.error?.description || "The payment didn't go through. No money was taken."); });
      checkout.open();
    } catch (error) { fail(error instanceof Error ? error.message : "Something went wrong."); }
  }

  /** UPI: our server makes a single-use QR for this amount; we show it and check every few seconds until it's paid. */
  async function payByUpi() {
    if (!details) return;
    if (!name.trim()) { fail("Add your full name."); return; }
    if (!address.trim() || !city.trim()) { fail("Add your billing address and city."); return; }
    if (phone.trim() && !isValidPhoneNumber(phone, country)) { fail(`That doesn't look like a ${countryName(country)} phone number.`); return; }
    if (!amountOk) { fail(`Choose an amount between ${money(LIMITS[method][0], method)} and ${money(LIMITS[method][1], method)}.`); return; }
    const mine = ++session.current;
    setStatus("working"); setMessage(""); setQr(null);
    try {
      const response = await fetch("/api/razorpay/upi", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ ...details, name: name.trim(), phone: dial(phone), country: countryName(region), address: fullAddress, amount }) });
      const made = await response.json();
      // our own QR needs the gateway's QR product; until it's on, UPI runs in the secure window instead
      if (response.status === 409) { if (session.current === mine) await openSecureWindow("upi"); return; }
      if (!response.ok) throw new Error(made.error || "Couldn't make the QR code. Please try again.");
      if (session.current !== mine) return;
      setQr({ id: made.id, image: made.image }); setSeconds(Math.max(60, made.closeBy - Math.floor(Date.now() / 1000))); setStatus("qr");
      const check = async () => {
        if (session.current !== mine) return;
        const result = await fetch(`/api/razorpay/upi?id=${encodeURIComponent(made.id)}`, { cache: "no-store" }).then(r => r.json()).catch(() => null);
        if (session.current !== mine) return;
        if (result?.paid) { done(result.paymentId); return; }
        window.setTimeout(check, 3000);
      };
      window.setTimeout(check, 4000);
    } catch (error) { if (session.current === mine) fail(error instanceof Error ? error.message : "Something went wrong."); }
  }

  function cancelQr() { session.current++; setStatus("idle"); setQr(null); }

  const mm = String(Math.floor(seconds / 60)).padStart(2, "0"), ss = String(seconds % 60).padStart(2, "0");
  const dialCode = "+" + getCountryCallingCode(country);
  function dial(value: string) { const digits = value.replace(/\D/g, ""); return digits ? `${dialCode} ${digits}` : ""; }
  const fullAddress = [address.trim(), [city.trim(), postal.trim()].filter(Boolean).join(" ")].filter(Boolean).join(", ");
  /** Formats the number as it's typed, the way that country writes it. */
  const typePhone = (value: string) => setPhone(new AsYouType(country).input(value.replace(/[^\d\s()+-]/g, "")));
  const pick = (m: Method) => { if (status === "qr") cancelQr(); setMethod(m); if (m === "upi") { setCountry("IN"); setRegion("IN"); } if (choice === -1) setCustom(""); if (status === "error") setStatus("idle"); };
  const customMinor = Math.round((Number(custom.replace(/[^\d.]/g, "")) || 0) * 100);
  const amount = choice >= 0 ? AMOUNTS[method][choice] : customMinor;
  const amountOk = amount >= LIMITS[method][0] && amount <= LIMITS[method][1];
  const price = money(amountOk ? amount : AMOUNTS[method][0], method);

  const order = <aside className="co-order">
    <div className="co-order-inner">
      <div className="co-top">
        <a href="/" className="co-logo" aria-label="florii home">
          <svg viewBox="0 0 70 30" width="76" height="33" fill="none" stroke="currentColor" strokeWidth="3.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M10 26V10C10 5.5 12.8 3 17 4.2" /><path d="M5.5 14H15" /><path d="M22 4V22C22 25 23.8 26.2 26.2 25.2" />
            <path d="M33 14C29.2 14 27 16.8 27 20.2C27 23.8 29.6 26 33 26C36.8 26 39 23.2 39 19.8C39 16.2 36.4 14 33 14Z" />
            <path d="M45 14.5V26" /><path d="M45 19.5C46.2 15.6 49 14 52.4 15" /><path d="M57.5 15V26" /><path d="M64.5 15V26" />
            <circle cx="57.5" cy="8.2" r="0.6" /><circle cx="64.5" cy="8.2" r="0.6" />
          </svg>
        </a>
        {status !== "paid" && <Dropdown className="dd-currency" label="Currency" value={method} onChange={pick} options={[{ value: "card", label: "Pay in USD" }, { value: "upi", label: "Pay in INR" }]} />}
      </div>

      <div className="co-item">
        <span className="co-item-art" aria-hidden="true"><Botanical name="Sunflower" size={58} title="" /></span>
        <div className="co-item-text"><b>Sponsor spot</b><p>{amountOk && amount > AMOUNTS[method][0] ? `Lifetime listing and a shoutout on X, plus ${money(amount - AMOUNTS[method][0], method)} extra support` : "Lifetime listing on florii and a shoutout on X"}</p></div>
        <strong>{price}</strong>
      </div>

      {details && !editing && <div className="co-details">
        <div className="co-details-head"><span>Your listing</span>{status !== "paid" && <button className="co-link" onClick={() => { cancelQr(); setEditing(true); }}>Edit</button>}</div>
        <dl>
          <div><dt>Product</dt><dd className="co-product"><Favicon link={details.link} />{details.product}</dd></div>
          <div><dt>Link</dt><dd><a className="co-listing-link" href={details.link} target="_blank" rel="noreferrer">{details.link.replace(/^https?:\/\//, "").replace(/^www\./, "").replace(/\/$/, "")}</a></dd></div>
          {details.description && <div><dt>About</dt><dd>{details.description}</dd></div>}
        </dl>
      </div>}

      <div className="co-lines">
        <div><span>Subtotal</span><span>{price}</span></div>
        <div><span>Tax</span><span>{money(0, method)}</span></div>
        <div className="co-total"><span>Total</span><strong>{price}</strong></div>
      </div>
    </div>
  </aside>;

  let panel;
  if (!ready) panel = <div className="co-loading" aria-busy="true" />;
  else if (status === "paid" && details) panel = <div className="co-done">
    <span className="co-done-bloom" aria-hidden="true"><Botanical name="Sunflower" size={88} animate="bloom" speed={3} title="" /></span>
    <h1>Thank you for sponsoring florii</h1>
    <p>{details.product} is now live in our sponsor section. We'll reach you at {details.email} if we need anything.</p>
    <dl className="co-receipt">
      <div><dt>Amount</dt><dd>{price}</dd></div>
      <div><dt>Payment ID</dt><dd><code>{message}</code><button type="button" className="co-receipt-copy" onClick={() => { navigator.clipboard?.writeText(message).then(() => { setCopied(true); window.setTimeout(() => setCopied(false), 1800); }).catch(() => {}); }} aria-label="Copy payment ID">{copied ? "Copied" : "Copy"}</button></dd></div>
    </dl>
    <div className="co-done-actions">
      <a className="co-done-btn is-primary" href="/#sponsors">See your listing</a>
      <a className="co-done-btn" href="/">Back to florii</a>
    </div>
  </div>;
  else if (!details || editing) panel = <>
    <h1 className="co-title">Your details</h1>
    <p className="co-sub">Tell us about the product you want to feature.</p>
    <SponsorForm initial={details} onSubmit={next => { setDetails(saveSponsorDetails({ ...next, leadId: details?.leadId })); setEditing(false); }} />
  </>;
  else if (status === "qr") panel = <div className="qr-panel" aria-live="polite">
    <div className="qr-top"><h1 className="co-title">Scan to pay</h1><strong>{price}</strong></div>
    {qr && <UpiQr image={qr.image} />}
    <p className="qr-hint">Open any UPI app, scan the code and approve the payment.</p>
    <div className="qr-apps" aria-hidden="true"><span>Google Pay</span><span>PhonePe</span><span>Paytm</span><span>BHIM</span></div>
    <div className="qr-status"><span className="qr-pulse" /> Waiting for your payment · {mm}:{ss}</div>
    <button className="co-link" onClick={cancelQr}>Use another method</button>
  </div>;
  else panel = <>
    <h1 className="co-title">Contact information</h1>
    <label className="co-field"><span>Full name <i>*</i></span><input value={name} onChange={e => setName(e.target.value)} maxLength={80} autoComplete="name" placeholder="e.g. Jane Doe" /></label>
    <div className="co-field-row">
      <label className="co-field"><span>Email <i>*</i></span><input type="email" value={details.email} title={details.email} autoComplete="email" onChange={e => setDetails({ ...details, email: e.target.value })} onBlur={() => setDetails(saveSponsorDetails(details))} /></label>
      <div className="co-field"><span>Phone <em>(optional)</em></span>
        <span className="co-phone">
          <Dropdown className="dd-code" label="Country code" value={country} onChange={code => { setCountry(code as CountryCode); setPhone(""); }} show={o => o.value} options={COUNTRY_LIST.map(c => ({ value: c.code, label: c.name, hint: c.dial, flag: flagOf(c.code) }))} />
          <b>{dialCode}</b>
          <input aria-label="Phone number" type="tel" inputMode="tel" autoComplete="tel-national" maxLength={22} value={phone} onChange={e => typePhone(e.target.value)} />
        </span>
      </div>
    </div>

    <div className="co-field"><span>Billing address <i>*</i></span>
      <div className="co-address">
        <Dropdown className="dd-region" label="Country or region" value={region} onChange={code => { setRegion(code); if (method !== "upi" && !phone) setCountry(code as CountryCode); }} options={COUNTRY_LIST.map(c => ({ value: c.code, label: c.name, flag: flagOf(c.code) }))} />
        <input aria-label="Address" value={address} onChange={e => setAddress(e.target.value)} maxLength={140} autoComplete="address-line1" placeholder="Address line" />
        <div className="co-address-row">
          <input aria-label="City" value={city} onChange={e => setCity(e.target.value)} maxLength={60} autoComplete="address-level2" placeholder="City" />
          <input aria-label="Postal code" value={postal} onChange={e => setPostal(e.target.value)} maxLength={16} autoComplete="postal-code" placeholder="Postal code" />
        </div>
      </div>
    </div>

    <div className="co-field"><span>Amount</span>
      <div className="co-amount-box">
        {choice === -1
          ? <span className="co-custom-in"><b>{method === "upi" ? "₹" : "$"}</b><input autoFocus inputMode="decimal" value={custom} onChange={e => setCustom(e.target.value.replace(/[^\d.]/g, ""))} placeholder="Any amount" aria-label="Custom amount" />{custom && !amountOk && <em className="is-error">{amount < LIMITS[method][0] ? `at least ${money(LIMITS[method][0], method)}` : `at most ${money(LIMITS[method][1], method)}`}</em>}</span>
          : <strong>{money(amount, method)}</strong>}
        <button className="co-link" onClick={() => { setChoice(choice === -1 ? 0 : -1); setCustom(""); }}>{choice === -1 ? "Standard price" : "Custom amount"}</button>
      </div>
    </div>

    <div className="co-field"><span>Payment method</span>
      <div className="co-paylist" role="radiogroup" aria-label="Payment method">
        <button role="radio" aria-checked={method === "upi"} onClick={() => pick("upi")}>
          <span className="pay-method-radio" aria-hidden="true" /><b>UPI</b>
          <span className="pay-marks"><Mark src="/pay/upi.svg" alt="UPI" height={22} /></span>
        </button>
        <button role="radio" aria-checked={method === "card"} onClick={() => pick("card")}>
          <span className="pay-method-radio" aria-hidden="true" /><b>Card</b>
          <span className="pay-marks"><Mark src="/pay/visa.svg" alt="Visa" height={12} /><Mark src="/pay/mastercard.svg" alt="Mastercard" height={18} /><Mark src="/pay/amex.svg" alt="American Express" height={20} /></span>
        </button>
      </div>
    </div>

    <button className="co-pay-btn" onClick={method === "upi" ? payByUpi : payByCard} disabled={status === "working"}>
      {status === "working" ? (method === "upi" ? "Making your QR code…" : "Opening secure card form…") : method === "upi" ? `Show QR · ${price}` : `Pay ${price}`}
    </button>
  </>;

  return <div className="co">
    {order}
    <section className="co-pay">
      <div className="co-pay-inner">
        {panel}
        {status === "error" && <p className="pay-error" role="alert">{message}</p>}
        <footer className="co-footer">
          <p className="co-foot"><svg viewBox="0 0 24 24" width="12" height="12" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><rect x="4" y="10.5" width="16" height="10.5" rx="2.5" /><path d="M8 10.5V7.5a4 4 0 0 1 8 0v3" /></svg>Secured with end-to-end encryption</p>
          <nav className="co-legal" aria-label="Policies"><a href="/terms" target="_blank" rel="noopener">Terms</a><a href="/refunds" target="_blank" rel="noopener">Refunds</a><a href="/privacy" target="_blank" rel="noopener">Privacy</a><a href="/contact" target="_blank" rel="noopener">Contact</a></nav>
        </footer>
      </div>
    </section>
  </div>;
}
