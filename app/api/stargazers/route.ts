import { NextResponse } from "next/server";
import { githubRepo } from "@/config/project";

// The people who starred florii, newest first. GitHub is asked at most every five minutes for everyone.
export const revalidate = 300;

type Gazer = { login: string; avatar_url: string; html_url: string };
const PER_PAGE = 100;

export async function GET() {
  const repo = githubRepo();
  if (!repo) return NextResponse.json({ people: [] }, { status: 404 });
  const token = process.env.GITHUB_TOKEN;
  const headers = { Accept: "application/vnd.github+json", "User-Agent": "florii-site", ...(token ? { Authorization: `Bearer ${token}` } : {}) };
  try {
    // GitHub lists the oldest stars first, so read the last page to get the newest ones
    const first = await fetch(`https://api.github.com/repos/${repo}/stargazers?per_page=${PER_PAGE}`, { headers, next: { revalidate } });
    if (!first.ok) return NextResponse.json({ people: [] }, { status: 502 });
    let list = await first.json() as Gazer[];
    const last = /[?&]page=(\d+)>;\s*rel="last"/.exec(first.headers.get("link") ?? "")?.[1];
    if (last && last !== "1") {
      const tail = await fetch(`https://api.github.com/repos/${repo}/stargazers?per_page=${PER_PAGE}&page=${last}`, { headers, next: { revalidate } });
      if (tail.ok) list = await tail.json() as Gazer[];
    }
    const people = list.reverse().map(person => ({ login: person.login, avatar: `${person.avatar_url}${person.avatar_url.includes("?") ? "&" : "?"}s=80`, url: person.html_url }));
    return NextResponse.json({ people }, { headers: { "Cache-Control": "public, s-maxage=300, stale-while-revalidate=900" } });
  } catch {
    return NextResponse.json({ people: [] }, { status: 502 });
  }
}
