import { githubRepo } from "@/config/project";

/**
 * The repo's GitHub star count, read through the page cache (refreshed at most once a minute
 * for everyone) so pages render it on first paint. Gives up after 1.5s so a slow GitHub never
 * holds the page; the browser then fills it in.
 */
export async function cachedStars(): Promise<number | null> {
  const repo = githubRepo();
  if (!repo) return null;
  const token = process.env.GITHUB_TOKEN;
  try {
    const response = await fetch(`https://api.github.com/repos/${repo}`, {
      headers: { Accept: "application/vnd.github+json", "User-Agent": "florii-site", ...(token ? { Authorization: `Bearer ${token}` } : {}) },
      next: { revalidate: 60 },
      signal: AbortSignal.timeout(1500),
    });
    if (!response.ok) return null;
    const data = await response.json() as { stargazers_count?: number };
    return typeof data.stargazers_count === "number" ? data.stargazers_count : null;
  } catch {
    return null;
  }
}
