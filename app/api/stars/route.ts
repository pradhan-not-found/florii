import { NextResponse } from "next/server";
import { githubRepo } from "@/config/project";
import { cachedStars } from "@/lib/github";

// GitHub is asked at most once a minute for everyone; browsers poll this instead of GitHub directly.
export const revalidate = 60;

export async function GET() {
  if (!githubRepo()) return NextResponse.json({ stars: null }, { status: 404 });
  const stars = await cachedStars();
  if (stars === null) return NextResponse.json({ stars: null }, { status: 502 });
  return NextResponse.json({ stars }, { headers: { "Cache-Control": "public, s-maxage=60, stale-while-revalidate=300" } });
}
