import { Clinic, upsertSource } from "./discover-db";

// Source ingestion for discover. News via Google News RSS (no key needed);
// YouTube via Data API when YOUTUBE_API_KEY is set. Both store short excerpts
// + links only — provenance, not archives.

export interface IngestStats {
  clinic: string;
  news: number;
  youtube: number;
  errors: string[];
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

async function ingestNews(clinic: Clinic): Promise<number> {
  const query = encodeURIComponent(`"${clinic.name}" hair transplant`);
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

async function ingestYouTube(clinic: Clinic): Promise<number> {
  const key = process.env.YOUTUBE_API_KEY;
  if (!key) return 0;
  const q = encodeURIComponent(`"${clinic.name}" hair transplant`);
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

export async function ingestClinic(clinic: Clinic): Promise<IngestStats> {
  const stats: IngestStats = { clinic: clinic.name, news: 0, youtube: 0, errors: [] };
  try {
    stats.news = await ingestNews(clinic);
  } catch (e) {
    stats.errors.push(`news: ${e instanceof Error ? e.message : e}`);
  }
  try {
    stats.youtube = await ingestYouTube(clinic);
  } catch (e) {
    stats.errors.push(`youtube: ${e instanceof Error ? e.message : e}`);
  }
  return stats;
}
