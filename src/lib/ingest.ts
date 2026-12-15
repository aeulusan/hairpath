import seedData from "@/config/seed-clinics.json";
import { mentionsClinic } from "./clinic-match";
import { query } from "./data";
import { Clinic, upsertSource } from "./discover-db";

// Source ingestion for discover. News via Google News RSS (no key needed);
// YouTube via Data API when YOUTUBE_API_KEY is set. Both store short excerpts
// + links only — provenance, not archives.
//
// Reddit and forum threads pass a clinic-name check before they are stored
// (see clinic-match.ts). News and YouTube do not: a news headline rarely names
// the clinic an article covers and the RSS excerpt is only a link, so the same
// check there would drop nearly everything, right or wrong.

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

// Per-clinic author blocklist from the seed file: cheap entity-resolution for
// name collisions (e.g. an unrelated "Medical Hair" chain in Argentina).
const blockAuthorsBySlug = new Map(
  seedData.clinics.map((c) => [
    c.slug,
    ("blockAuthors" in c ? (c.blockAuthors as string[]) : []).map((a) => a.toLowerCase()),
  ]),
);

function isBlockedAuthor(clinic: Clinic, author: string | null | undefined): boolean {
  if (!author) return false;
  const blocked = blockAuthorsBySlug.get(clinic.slug);
  if (!blocked?.length) return false;
  const a = author.toLowerCase();
  return blocked.some((b) => a.includes(b));
}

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
    if (isBlockedAuthor(clinic, tag(item, "source"))) continue;
    const id = await upsertSource({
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
    if (isBlockedAuthor(clinic, item.snippet.channelTitle)) continue;
    const id = await upsertSource({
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

// Brave web search helper (licensed index; also covers reddit.com pages).
async function braveSearch(
  query: string,
): Promise<{ url: string; title: string; description?: string; page_age?: string }[]> {
  const key = process.env.BRAVE_SEARCH_API_KEY;
  if (!key) return [];
  const res = await fetch(
    `https://api.search.brave.com/res/v1/web/search?q=${encodeURIComponent(query)}&count=20`,
    {
      headers: { "X-Subscription-Token": key, Accept: "application/json" },
      signal: AbortSignal.timeout(15000),
    },
  );
  if (!res.ok) throw new Error(`brave ${res.status}`);
  const data = (await res.json()) as {
    web?: { results?: { url: string; title: string; description?: string; page_age?: string }[] };
  };
  return data.web?.results ?? [];
}

// Reddit's public API program closed (Nov 2026: all apps must move to their
// Developer Platform, which doesn't fit external readers). Fallback: Reddit
// pages via Brave's licensed index. The OAuth path below stays for the case
// we ever get Developer Platform / licensed access.
// Two queries per term: a broad one, and one biased toward patient case
// threads (results/cost language) — those carry the graft and price facts
// the case-facts extraction mines. upsertSource dedupes by URL.
const CASE_QUERY_HINT = '(cost OR paid OR price OR results OR "months post")';

async function ingestRedditViaBrave(clinic: Clinic, term: string): Promise<number> {
  let added = 0;
  const queries = [`"${term}" site:reddit.com`, `"${term}" ${CASE_QUERY_HINT} site:reddit.com`];
  for (const q of queries) {
    for (const r of await braveSearch(q)) {
      const sub = r.url.match(/reddit\.com\/(r\/[^/]+)/)?.[1];
      if (!sub || isBlockedAuthor(clinic, sub)) continue;
      // Brave treats the quoted term loosely; keep only threads that name the clinic.
      if (!mentionsClinic(clinic.slug, r.title, r.description)) continue;
      const id = await upsertSource({
        clinicId: clinic.id,
        kind: "reddit",
        url: r.url,
        title: stripHtml(r.title),
        author: sub,
        publishedAt: r.page_age ? new Date(r.page_age).toISOString() : null,
        rawExcerpt: r.description ? stripHtml(r.description) : null,
      });
      if (id !== null) added++;
    }
  }
  return added;
}

async function ingestReddit(clinic: Clinic, term: string): Promise<number> {
  const token = await getRedditToken();
  if (!token) return ingestRedditViaBrave(clinic, term);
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
    if (!mentionsClinic(clinic.slug, p.title, p.selftext)) continue;
    const id = await upsertSource({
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
  const sites = FORUM_SITES.map((s) => `site:${s}`).join(" OR ");
  let added = 0;
  const results = [
    ...(await braveSearch(`"${term}" (${sites})`)),
    ...(await braveSearch(`"${term}" ${CASE_QUERY_HINT} (${sites})`)),
  ];
  for (const r of results) {
    if (!FORUM_SITES.some((s) => r.url.includes(s))) continue;
    if (!mentionsClinic(clinic.slug, r.title, r.description)) continue;
    const id = await upsertSource({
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

// --- sacekimisonuclari.com ---------------------------------------------
// Turkish results forum (SMF). Scraped WITH the site owner's permission,
// agreed with Ali 2026-11-28, on the condition that the source is credited —
// the profile page shows a visible credit line and links every thread.
// Board 25 ("Sonuçlanmış tüm konular") classifies result threads by clinic.

const SACEKIMI_BASE = "https://www.sacekimisonuclari.com";
// Six pages ≈ 300 result threads of the classified-by-clinic board.
const SACEKIMI_BOARD_PAGES = ["25.0", "25.50", "25.100", "25.150", "25.200", "25.250"];
const UA = "hairpath-research-bot/0.1 (indexing with site owner's permission)";

const TR_MONTHS: Record<string, string> = {
  ocak: "01", subat: "02", mart: "03", nisan: "04", mayis: "05", haziran: "06",
  temmuz: "07", agustos: "08", eylul: "09", ekim: "10", kasim: "11", aralik: "12",
};

/** Lowercase + fold Turkish diacritics so "AYGIN" matches "Aygın". */
function turkishNorm(s: string): string {
  return s
    .toLocaleLowerCase("tr")
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/ı/g, "i");
}

function parseTurkishDate(block: string): string | null {
  const m = block.match(/(\d{1,2})\s+([A-Za-zÇĞİÖŞÜçğıöşü]+)\s+(\d{4})/);
  if (!m) return null;
  const month = TR_MONTHS[turkishNorm(m[2])];
  if (!month) return null;
  return `${m[3]}-${month}-${m[1].padStart(2, "0")}T12:00:00.000Z`;
}

export interface SacekimiStats {
  threads: number;
  matched: number;
  errors: string[];
}

export async function ingestSacekimiBoard(clinics: Clinic[]): Promise<SacekimiStats> {
  const stats: SacekimiStats = { threads: 0, matched: 0, errors: [] };
  const aliasBySlug = new Map(
    seedData.clinics.map((c) => [c.slug, "aliases" in c ? (c.aliases as string[]) : []]),
  );
  const targets = clinics
    .filter((c) => c.country === "Turkey")
    .map((c) => ({
      clinic: c,
      terms: [...new Set([...(aliasBySlug.get(c.slug) ?? []), ...searchTerms(c)])]
        .filter((t) => t.length >= 4)
        .map(turkishNorm),
    }))
    .filter((t) => t.terms.length > 0);

  const seen = new Set<string>();
  for (const page of SACEKIMI_BOARD_PAGES) {
    try {
      const res = await fetch(`${SACEKIMI_BASE}/index.php?board=${page}`, {
        headers: { "User-Agent": UA },
        signal: AbortSignal.timeout(20000),
      });
      if (!res.ok) throw new Error(`board ${page}: ${res.status}`);
      const html = await res.text();
      // Pass 1: every topic anchor. A row has several anchors for the same
      // topic (icon, subject, « 1 2 » pagination) — keep the first non-numeric
      // text as the title, the first position as the row start.
      const anchorRe = /topic=(\d+)\.0[^"]*"[^>]*>([^<]{1,200})<\/a>/g;
      const order: string[] = [];
      const rowStart = new Map<string, number>();
      const titles = new Map<string, string>();
      for (const m of html.matchAll(anchorRe)) {
        const id = m[1];
        const text = m[2].trim();
        if (!rowStart.has(id)) {
          rowStart.set(id, m.index ?? 0);
          order.push(id);
        }
        if (!titles.has(id) && text.length >= 4 && !/^[\d\s«»]+$/.test(text)) {
          titles.set(id, text);
        }
      }
      // Pass 2: stats live between this row's first anchor and the next row's.
      const statRe = /([\d.,]+)\s*Yanıt[\s\S]{0,120}?([\d.,]+)\s*Gösterim/;
      for (let i = 0; i < order.length; i++) {
        const topicId = order[i];
        if (seen.has(topicId)) continue;
        seen.add(topicId);
        const title = titles.get(topicId);
        if (!title) continue;
        stats.threads++;
        const start = rowStart.get(topicId) ?? 0;
        const end = i + 1 < order.length ? (rowStart.get(order[i + 1]) ?? start + 2500) : start + 2500;
        const block = html.slice(start, end);
        const stat = block.match(statRe);
        const tail = stat ? block.slice((stat.index ?? 0) + stat[0].length) : block;
        const normTitle = turkishNorm(title);
        for (const { clinic, terms } of targets) {
          if (!terms.some((t) => normTitle.includes(t))) continue;
          const id = await upsertSource({
            clinicId: clinic.id,
            kind: "forum",
            url: `${SACEKIMI_BASE}/index.php?topic=${topicId}.0`,
            title,
            author: "sacekimisonuclari.com",
            publishedAt: parseTurkishDate(tail),
            rawExcerpt: stat
              ? `${stat[1]} yanıt · ${stat[2]} görüntülenme — kliniğe göre sınıflandırılmış sonuç konusu`
              : "Kliniğe göre sınıflandırılmış sonuç konusu",
          });
          if (id !== null) stats.matched++;
        }
      }
    } catch (e) {
      stats.errors.push(e instanceof Error ? e.message : String(e));
    }
    await new Promise((r) => setTimeout(r, 1200));
  }
  return stats;
}

/**
 * Re-apply the clinic-name check to every stored Reddit/forum thread: threads
 * that don't name their clinic become "unmatched" (hidden everywhere, URL
 * kept), and unmatched threads that now pass come back. Run after editing
 * matchTerms in the seed file — POST /api/admin/ingest?rematch=only.
 * The permissioned Turkish board is skipped: it is classified by clinic at
 * the source and matched on its own terms in ingestSacekimiBoard.
 */
export async function rematchSources(): Promise<{
  examined: number;
  unmatched: number;
  restored: number;
}> {
  const rows = await query<{
    id: number;
    slug: string;
    title: string;
    raw_excerpt: string | null;
    status: string;
  }>(
    `SELECT s.id, c.slug, s.title, s.raw_excerpt, s.status
     FROM clinic_sources s JOIN clinics c ON c.id = s.clinic_id
     WHERE s.kind IN ('reddit', 'forum') AND s.status IN ('active', 'unmatched')
       AND (s.author IS NULL OR s.author <> 'sacekimisonuclari.com')`,
  );
  const out = { examined: rows.length, unmatched: 0, restored: 0 };
  for (const r of rows) {
    const next = mentionsClinic(r.slug, r.title, r.raw_excerpt) ? "active" : "unmatched";
    if (next === r.status) continue;
    await query(`UPDATE clinic_sources SET status = $1 WHERE id = $2`, [next, r.id]);
    if (next === "unmatched") out.unmatched++;
    else out.restored++;
  }
  return out;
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
