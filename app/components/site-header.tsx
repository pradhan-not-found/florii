"use client";

import { projectLinks } from "@/config/project";
import { formatCount as format, useCounts } from "./use-counts";
import { Icon } from "./icons";
import { useEffect, useRef, useState } from "react";

const compactCount = (value: number) => new Intl.NumberFormat("en-US", {
  notation: value >= 10000 ? "compact" : "standard",
  maximumFractionDigits: 1,
}).format(value);

/** Set once the count has rolled up on this page load, so moving between pages doesn't replay it. */
let rolledUp = false;

/**
 * Shows a number; each digit that changes rolls to its new value, like a counter.
 * On the first open of the site it counts up from zero once.
 */
function LiveCount({ value }: { value: number }) {
  const text = compactCount(value);
  const [ready, setReady] = useState(rolledUp);
  const [counting, setCounting] = useState(!rolledUp);
  useEffect(() => {
    if (rolledUp) return;
    let id = requestAnimationFrame(() => { id = requestAnimationFrame(() => { rolledUp = true; setReady(true); }); });
    const done = window.setTimeout(() => setCounting(false), 2000);
    return () => { cancelAnimationFrame(id); window.clearTimeout(done); };
  }, []);
  let place = 0;
  return <span className={"odo" + (counting ? " is-counting" : "")} aria-label={text}>
    {[...text].map((char, i) => {
      if (!/\d/.test(char)) return <span key={"c" + (text.length - i)} aria-hidden="true">{char}</span>;
      const order = place++;
      return <span key={text.length - i} className="odo-digit" aria-hidden="true"><span style={{ transform: `translateY(-${(ready ? Number(char) : 0) * 10}%)`, transitionDelay: counting ? `${order * 90}ms` : undefined }}>{"0123456789".split("").map(d => <span key={d}>{d}</span>)}</span></span>;
    })}
  </span>;
}

type Gazer = { login: string; avatar: string; url: string };

/** Hover card under the star button: the people who starred florii, newest first. Loads on first hover. */
function Stargazers({ stars }: { stars: number | null }) {
  const [people, setPeople] = useState<Gazer[] | null>(null);
  const [asked, setAsked] = useState(false);
  // the list is fetched the first time someone hovers or focuses the star button
  useEffect(() => {
    const ask = () => setAsked(true);
    window.addEventListener("florii-stargazers", ask);
    return () => window.removeEventListener("florii-stargazers", ask);
  }, []);
  useEffect(() => {
    if (!asked) return;
    fetch("/api/stargazers").then(r => r.ok ? r.json() : null).then(data => setPeople(Array.isArray(data?.people) ? data.people : [])).catch(() => setPeople([]));
  }, [asked]);
  // a normal mouse wheel scrolls the row of faces sideways
  const row = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = row.current;
    if (!el) return;
    const wheel = (event: WheelEvent) => {
      if (Math.abs(event.deltaY) <= Math.abs(event.deltaX) || el.scrollWidth <= el.clientWidth) return;
      event.preventDefault();
      el.scrollLeft += event.deltaY;
    };
    el.addEventListener("wheel", wheel, { passive: false });
    return () => el.removeEventListener("wheel", wheel);
  }, [people]);
  const all = projectLinks.github.replace(/\/$/, "") + "/stargazers";
  const count = stars ?? people?.length ?? null;
  return <div className="star-pop" role="group" aria-label="People who starred florii">
    <div className="star-pop-head">
      <strong>{count === null ? "stargazers" : `starred by ${format(count)} ${count === 1 ? "person" : "people"}`}</strong>
      <a href={all} target="_blank" rel="noreferrer">see all</a>
    </div>
    {people !== null && people.length === 0 ? <a className="star-pop-empty" href={all} target="_blank" rel="noreferrer">see everyone who starred florii on GitHub <Icon name="external" size={12} /></a> :
    <div className="star-pop-row" ref={row}>
      {people === null
        ? Array.from({ length: 4 }, (_, i) => <span key={i} className="star-face star-face-wait" aria-hidden="true" />)
        : people.map(person => <a key={person.login} className="star-face" href={person.url} target="_blank" rel="noreferrer" title={"@" + person.login} aria-label={"@" + person.login + " on GitHub"}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={person.avatar} alt="" width={40} height={40} loading="lazy" referrerPolicy="no-referrer" />
        </a>)}
      <a className="star-face star-face-more" href={all} target="_blank" rel="noreferrer" aria-label="See everyone who starred florii" title="See everyone"><svg viewBox="0 0 16 16" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true"><path d="M8 3v10M3 8h10" /></svg></a>
    </div>}
    <a className="star-pop-cta" href={projectLinks.github} target="_blank" rel="noreferrer"><Icon name="star" size={13} filled />star florii and join them</a>
  </div>;
}

export function SiteHeader() {
  const { stars, visitors } = useCounts();
  const starLabel = projectLinks.github
    ? `Star florii on GitHub${stars === null ? "" : ` (${format(stars)} stars)`}`
    : "GitHub repository coming soon";
  const starContent = <>
    <Icon name="github" size={16} />
    <span className="star-label">Star<span className="star-label-detail"> on GitHub</span></span>
    <span className="star-count" title={stars === null ? "Star count is currently unavailable" : `${format(stars)} GitHub stars`}><Icon name="star" size={12} filled />{stars === null ? "—" : compactCount(stars)}</span>
  </>;

  return <header className="site-header">
    <div className="container header-inner">
      <a href="/" className="logo logo-art" aria-label="florii home">
        <svg viewBox="0 0 70 30" width="84" height="36" fill="none" stroke="currentColor" strokeWidth="3.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M10 26V10C10 5.5 12.8 3 17 4.2" />
          <path d="M5.5 14H15" />
          <path d="M22 4V22C22 25 23.8 26.2 26.2 25.2" />
          <path d="M33 14C29.2 14 27 16.8 27 20.2C27 23.8 29.6 26 33 26C36.8 26 39 23.2 39 19.8C39 16.2 36.4 14 33 14Z" />
          <path d="M45 14.5V26" />
          <path d="M45 19.5C46.2 15.6 49 14 52.4 15" />
          <path d="M57.5 15V26" />
          <path d="M64.5 15V26" />
          <circle cx="57.5" cy="8.2" r="0.6" />
          <circle cx="64.5" cy="8.2" r="0.6" />
        </svg>
      </a>
      <nav className="header-nav" aria-label="Main">
        <a href="/flowers">flowers</a>
        <a href="/docs">docs</a>
        <a href="/gift">gift</a>
        <a href={projectLinks.npm} target="_blank" rel="noreferrer">npm</a>
        <a href="/#sponsors">sponsor</a>
      </nav>
      <div className="header-actions">
        <span className="visitors" title={visitors === null ? "Loading visitors" : `${format(visitors)} total visitors`} aria-live="polite">
          <i className="visitors-dot" aria-hidden="true" />
          <strong>{visitors === null ? <span className="live-count-wait" aria-label="Loading" /> : <LiveCount value={visitors} />}</strong>
          <span>visitors</span>
        </span>
        {projectLinks.github
          ? <div className="star-wrap" onPointerEnter={() => window.dispatchEvent(new Event("florii-stargazers"))} onFocus={() => window.dispatchEvent(new Event("florii-stargazers"))}><a className="star-button" href={projectLinks.github} target="_blank" rel="noreferrer" aria-label={starLabel}>{starContent}</a><Stargazers stars={stars} /></div>
          : <span className="star-button" aria-disabled="true" aria-label={starLabel} title={starLabel}>{starContent}</span>}
      </div>
    </div>
  </header>;
}
