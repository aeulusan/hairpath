// One patient, one story. The same procedure often reaches us as several
// rows: two URLs for one forum thread, a Reddit crosspost, or a patient's
// month-3 and month-12 updates. Counting each as a case inflates clinic case
// counts and tilts the medians toward whoever posts most, so readers of
// case_facts group rows into stories first.
//
// Grouping is deterministic and deliberately conservative. Two rows under the
// same clinic are one story when they share:
//   1. the same thread (forum topic id / Reddit post id), or
//   2. the same title once site boilerplate is stripped (crossposts), or
//   3. the same exact graft count, when that count is not a round number —
//      "4,030 grafts" twice at one clinic is one patient; "4,000" twice is not
//      evidence of anything.
// Repeat updates that share only a round count stay separate: merging them
// would be a guess. A wrong merge costs one count and no information — every
// thread in a story is still linked.

/** Stable id for a discussion thread, independent of slug, page or comment. */
export function threadKey(url: string): string {
  let m: RegExpMatchArray | null;
  if ((m = url.match(/reddit\.com\/r\/[^/]+\/comments\/([a-z0-9]+)/i))) return `reddit:${m[1]}`;
  if ((m = url.match(/hairrestorationnetwork\.com\/topic\/(\d+)/))) return `hrn:${m[1]}`;
  if ((m = url.match(/hairlosstalk\.com\/.*threads\/[^/]*?\.(\d+)/))) return `hlt:${m[1]}`;
  if ((m = url.match(/baldtruthtalk\.com\/threads\/(\d+)/))) return `btt:${m[1]}`;
  if ((m = url.match(/baldtruthtalk\.com\/.*[?&]t=(\d+)/))) return `btt:${m[1]}`;
  if ((m = url.match(/forum\.hairsite\.com\/t\/[^/]+\/(\d+)/))) return `hs:${m[1]}`;
  if ((m = url.match(/sacekimisonuclari\.com\/.*topic=(\d+)/))) return `sek:${m[1]}`;
  return `url:${url
    .replace(/^https?:\/\/(www\.)?/, "")
    .replace(/[?#].*$/, "")
    .replace(/\/$/, "")}`;
}

// A title shorter than this is too generic to identify a story ("6 month
// update", "Smile Hair Clinic").
const MIN_TITLE_WORDS = 4;

/** Title with subreddit / forum-name boilerplate removed, or null when what
 * is left is too generic to match on. */
export function storyTitleKey(title: string): string | null {
  const t = title
    .replace(/&#x27;|&#39;/g, "'")
    .replace(/&amp;/g, "&")
    .replace(/^(\[[^\]]*\]\s*)?r\/\w+\s+(on Reddit:|-)\s*/i, "")
    .replace(/\s*:\s*r\/\w+\s*$/i, "")
    .replace(/\s+[-|]\s+Page \d+\b/i, "")
    .replace(
      /\s+[-|]\s+(Hair Transplant Reviews|Off-Topic Posts|Hair Restoration Network|HairLossTalk|Bald Truth Talk|HairSite|Hair Transplant\s+-\s+HairSite)\b.*$/i,
      "",
    )
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
  return t.split(" ").length >= MIN_TITLE_WORDS ? t : null;
}

/** A graft count specific enough to identify a patient at a clinic. */
function isSpecificCount(grafts: number | null): grafts is number {
  return grafts != null && grafts % 50 !== 0;
}

export interface StoryRow {
  source_id: number;
  clinic_id: number;
  url: string;
  title: string;
  grafts: number | null;
  followup_months: number | null;
}

/** The lead row of a story, carrying the best-known value of each fact, plus
 * the other threads that tell the same story. */
export type Story<T extends StoryRow> = T & { otherThreads: T[] };

// Facts filled into the lead row from its sibling threads when it lacks them.
const MERGED_FACTS = ["grafts", "norwood", "technique", "price_amount"] as const;

/**
 * Group rows into stories. Input order is kept: a story sits where its
 * first row was, and that row leads it — so pass rows best-first.
 */
export function groupStories<T extends StoryRow>(rows: T[]): Story<T>[] {
  const parent = rows.map((_, i) => i);
  const find = (i: number): number => {
    while (parent[i] !== i) {
      parent[i] = parent[parent[i]];
      i = parent[i];
    }
    return i;
  };
  const firstWithKey = new Map<string, number>();
  rows.forEach((r, i) => {
    const titleKey = storyTitleKey(r.title);
    const keys = [
      `t|${threadKey(r.url)}`,
      titleKey ? `n|${titleKey}` : null,
      isSpecificCount(r.grafts) ? `g|${r.grafts}` : null,
    ];
    for (const k of keys) {
      if (!k) continue;
      const scoped = `${r.clinic_id}|${k}`;
      const seen = firstWithKey.get(scoped);
      if (seen === undefined) firstWithKey.set(scoped, i);
      else parent[find(i)] = find(seen);
    }
  });

  const members = new Map<number, number[]>();
  rows.forEach((_, i) => {
    const root = find(i);
    members.set(root, [...(members.get(root) ?? []), i]);
  });

  return [...members.values()]
    .sort((a, b) => a[0] - b[0])
    .map((idx) => {
      const [lead, ...rest] = idx.map((i) => rows[i]);
      const merged = { ...lead } as Record<string, unknown>;
      for (const other of rest) {
        const o = other as unknown as Record<string, unknown>;
        for (const f of MERGED_FACTS) {
          if (merged[f] == null && o[f] != null) {
            merged[f] = o[f];
            // A price is only meaningful with the currency it was stated in.
            if (f === "price_amount") merged.price_currency = o.price_currency ?? null;
          }
        }
        if (other.followup_months != null) {
          merged.followup_months = Math.max(
            (merged.followup_months as number | null) ?? 0,
            other.followup_months,
          );
        }
      }
      return { ...(merged as unknown as T), otherThreads: rest };
    });
}

/** A story's other threads as a reader should see them: one link per distinct
 * thread, without second URLs for the lead thread itself. */
export function distinctOtherThreads<T extends StoryRow>(story: Story<T>): T[] {
  const seen = new Set([threadKey(story.url)]);
  return story.otherThreads.filter((t) => {
    const k = threadKey(t.url);
    if (seen.has(k)) return false;
    seen.add(k);
    return true;
  });
}
