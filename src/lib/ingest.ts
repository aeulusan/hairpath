import { Clinic, upsertSource } from "./discover-db";

// Source ingestion for discover. News via Google News RSS (no key needed);
// YouTube via Data API when YOUTUBE_API_KEY is set. Both store short excerpts
// + links only — provenance, not archives.

export interface IngestStats {
  clinic: string;
  news: number;
  youtube: number;
  reddit: number;
  forums: number;
  errors: string[];
}

// Forums worth covering, searched through the Brave Search API (licensed,
// BRAVE_SEARCH_API_KEY) rather than scraped.
const FORUM_SITES = [
  "hairrestorationnetwork.com",
  "baldtruthtalk.com",
  "forum.hairsite.com",
  "hairlosstalk.com",
];

function stripHtml(s: string): string {
  return s
    .replace(/<[^>]+>/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/\s+/g, " ")
    .trim();
}

function tag(xml: string, name: string): string | null {
  const m = xml.match(new RegExp(`<${name}[^>]*>([\\s\\S]*?)</${name}>`, "i"));
  if (!m) return null;
  return stripHtml(m[1].replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, "$1"));
}

// "Dr X Clinic | BrandName" style names are several search terms, not one
// quoted phrase (which would match nothing).
function searchTerms(clinic: Clinic): string[] {
  return clinic.name
    .split(/[|/]/)
    .map((s) => s.trim())
    .filter(Boolean);
}

async function ingestNews(clinic: Clinic, term: string): Promise<number> {
  const query = encodeURIComponent(`"${term}" hair transplant`);
  const url = `https://news.google.com/rss/search?q=${query}&hl=en-US&gl=US&ceid=US:en`;
  const res = await fetch(url, {
    headers: { "User-Agent": "hairpath-research-bot/0.1" },
    signal: AbortSignal.timeout(15000),
  });
  if (!res.ok) throw new Error(`news rss ${res.status}`);
  const xml = await res.text();
  const items = xml.split("<item>").slice(1, 21); // cap 20 per run
  let added = 0;
  for (const item of items) {
    const title = tag(item, "title");
    const link = tag(item, "link");
    if (!title || !link) continue;
    const pubDate = tag(item, "pubDate");
    const publishedAt = pubDate ? new Date(pubDate).toISOString() : null;
    const id = upsertSource({
      clinicId: clinic.id,
      kind: "news",
      url: link,
      title,
      author: tag(item, "source"),
      publishedAt,
      rawExcerpt: tag(item, "description"),
    });
    if (id !== null) added++;
  }
  return added;
}

async function ingestYouTube(clinic: Clinic, term: string): Promise<number> {
  const key = process.env.YOUTUBE_API_KEY;
  if (!key) return 0;
  const q = encodeURIComponent(`"${term}" hair transplant`);
  const url = `https://www.googleapis.com/youtube/v3/search?part=snippet&type=video&maxResults=20&order=relevance&q=${q}&key=${key}`;
  const res = await fetch(url, { signal: AbortSignal.timeout(15000) });
  if (!res.ok) throw new Error(`youtube ${res.status}`);
  const data = (await res.json()) as {
    items?: {
      id: { videoId: string };
      snippet: { title: string; description: string; channelTitle: string; publishedAt: string };
    }[];
  };
  let added = 0;
  for (const item of data.items ?? []) {
    const id = upsertSource({
      clinicId: clinic.id,
      kind: "youtube",
      url: `https://www.youtube.com/watch?v=${item.id.videoId}`,
      title: stripHtml(item.snippet.title),
      author: item.snippet.channelTitle,
      publishedAt: item.snippet.publishedAt,
      rawExcerpt: stripHtml(item.snippet.description),
    });
    if (id !== null) added++;
  }
  return added;
}

// Reddit via the official Data API (free tier): create a "script" app at
// reddit.com/prefs/apps and set REDDIT_CLIENT_ID / REDDIT_CLIENT_SECRET.
// Unauthenticated JSON is blocked from server IPs (403).
const REDDIT_UA = "hairpath-research-bot/0.1";
let redditToken: { token: string; exp: number } | null = null;

async function getRedditToken(): Promise<string | null> {
  const id = process.env.REDDIT_CLIENT_ID;
  const secret = process.env.REDDIT_CLIENT_SECRET;
  if (!id || !secret) return null;
  if (redditToken && redditToken.exp > Date.now()) return redditToken.token;
  const res = await fetch("https://www.reddit.com/api/v1/access_token", {
    method: "POST",
    headers: {
      Authorization: `Basic ${Buffer.from(`${id}:${secret}`).toString("base64")}`,
      "Content-Type": "application/x-www-form-urlencoded",
      "User-Agent": REDDIT_UA,
    },
    body: "grant_type=client_credentials",
    signal: AbortSignal.timeout(15000),
  });
  if (!res.ok) throw new Error(`reddit auth ${res.status}`);
  const d = (await res.json()) as { access_token: string; expires_in: number };
  redditToken = { token: d.access_token, exp: Date.now() + (d.expires_in - 60) * 1000 };
  return redditToken.token;
}

async function ingestReddit(clinic: Clinic, term: string): Promise<number> {
  const token = await getRedditToken();
  if (!token) return 0;
  const q = encodeURIComponent(`"${term}"`);
  const url = `https://oauth.reddit.com/search?q=${q}&sort=relevance&t=all&limit=25`;
  const res = await fetch(url, {
    headers: { Authorization: `Bearer ${token}`, "User-Agent": REDDIT_UA },
    signal: AbortSignal.timeout(15000),
  });
  if (!res.ok) throw new Error(`reddit ${res.status}`);
  const data = (await res.json()) as {
    data?: {
      children?: {
        data: {
          permalink: string;
          title: string;
          selftext?: string;
          subreddit: string;
          created_utc: number;
          over_18?: boolean;
        };
      }[];
    };
  };
  let added = 0;
  for (const child of data.data?.children ?? []) {
    const p = child.data;
    if (!p?.permalink || p.over_18) continue;
    const id = upsertSource({
      clinicId: clinic.id,
      kind: "reddit",
      url: `https://www.reddit.com${p.permalink}`,
      title: p.title,
      author: `r/${p.subreddit}`,
      publishedAt: new Date(p.created_utc * 1000).toISOString(),
      rawExcerpt: p.selftext?.trim() || null,
    });
    if (id !== null) added++;
  }
  return added;
}

// Forum threads via Brave Search API, restricted to known hair-loss forums.
async function ingestForums(clinic: Clinic, term: string): Promise<number> {
  const key = process.env.BRAVE_SEARCH_API_KEY;
  if (!key) return 0;
  const sites = FORUM_SITES.map((s) => `site:${s}`).join(" OR ");
  const q = encodeURIComponent(`"${term}" (${sites})`);
  const res = await fetch(`https://api.search.brave.com/res/v1/web/search?q=${q}&count=20`, {
    headers: { "X-Subscription-Token": key, Accept: "application/json" },
    signal: AbortSignal.timeout(15000),
  });
  if (!res.ok) throw new Error(`brave ${res.status}`);
  const data = (await res.json()) as {
    web?: { results?: { url: string; title: string; description?: string; page_age?: string }[] };
  };
  let added = 0;
  for (const r of data.web?.results ?? []) {
    if (!FORUM_SITES.some((s) => r.url.includes(s))) continue;
    const id = upsertSource({
      clinicId: clinic.id,
      kind: "forum",
      url: r.url,
      title: r.title,
      author: new URL(r.url).hostname.replace(/^www\./, ""),
      publishedAt: r.page_age ? new Date(r.page_age).toISOString() : null,
      rawExcerpt: r.description ?? null,
    });
    if (id !== null) added++;
  }
  return added;
}

export async function ingestClinic(clinic: Clinic): Promise<IngestStats> {
  const stats: IngestStats = {
    clinic: clinic.name,
    news: 0,
    youtube: 0,
    reddit: 0,
    forums: 0,
    errors: [],
  };
  const sources: [keyof Pick<IngestStats, "news" | "youtube" | "reddit" | "forums">, (c: Clinic, t: string) => Promise<number>][] = [
    ["news", ingestNews],
    ["youtube", ingestYouTube],
    ["reddit", ingestReddit],
    ["forums", ingestForums],
  ];
  for (const term of searchTerms(clinic)) {
    for (const [name, fn] of sources) {
      try {
        stats[name] += await fn(clinic, term);
      } catch (e) {
        stats.errors.push(`${name} "${term}": ${e instanceof Error ? e.message : e}`);
      }
    }
    // Be polite to Reddit's unauthenticated endpoint between terms.
    await new Promise((r) => setTimeout(r, 1500));
  }
  return stats;
}
