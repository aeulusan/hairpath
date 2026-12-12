// Dual-driver data access. With DATABASE_URL set (production: Supabase/Neon
// Postgres) queries go through node-postgres; without it, the local SQLite
// file keeps dev and demo mode zero-setup. DAO modules write SQL once, in the
// shared dialect subset:
//   - $1-style params (translated to ?1 for SQLite)
//   - ON CONFLICT ... DO NOTHING / DO UPDATE SET col=excluded.col
//   - RETURNING for generated ids
//   - epoch-milliseconds integers for timestamps (PG: BIGINT, parsed to Number)
// Drivers are imported lazily so the unused one is never loaded.

type SqlParams = unknown[];

interface Driver {
  query<T>(text: string, params: SqlParams): Promise<T[]>;
}

let driverPromise: Promise<Driver> | null = null;

export function usingPostgres(): boolean {
  return !!process.env.DATABASE_URL;
}

export async function query<T = Record<string, unknown>>(
  text: string,
  params: SqlParams = [],
): Promise<T[]> {
  driverPromise ??= usingPostgres() ? initPostgres() : initSqlite();
  return (await driverPromise).query<T>(text, params);
}

// ---------------------------------------------------------------- schemas --

// Shared column definitions; only id-generation and the ms-epoch int type
// differ per driver.
function ddl(idGen: string, big: string): string[] {
  return [
    `CREATE TABLE IF NOT EXISTS assessments (
      id TEXT PRIMARY KEY,
      created_at ${big} NOT NULL,
      name TEXT NOT NULL,
      email TEXT NOT NULL,
      phone TEXT NOT NULL DEFAULT '',
      country TEXT NOT NULL DEFAULT '',
      intake TEXT NOT NULL,
      photos TEXT NOT NULL,
      consent_clinic_sharing INTEGER NOT NULL DEFAULT 0,
      consent_at ${big} NOT NULL,
      ai_status TEXT NOT NULL DEFAULT 'pending',
      ai_result TEXT,
      ai_error TEXT,
      status TEXT NOT NULL DEFAULT 'new'
    )`,
    `CREATE INDEX IF NOT EXISTS idx_assessments_created ON assessments(created_at DESC)`,
    `CREATE TABLE IF NOT EXISTS clinics (
      id ${idGen},
      slug TEXT NOT NULL UNIQUE,
      name TEXT NOT NULL,
      city TEXT,
      country TEXT,
      verification_status TEXT NOT NULL DEFAULT 'none',
      partner INTEGER NOT NULL DEFAULT 0,
      founder_affiliated INTEGER NOT NULL DEFAULT 0,
      website TEXT,
      contact_email TEXT,
      socials TEXT,
      address TEXT,
      founded_year INTEGER,
      techniques TEXT,
      languages TEXT,
      care_model TEXT NOT NULL DEFAULT 'unstated',
      care_model_source TEXT
    )`,
    `CREATE TABLE IF NOT EXISTS clinic_sources (
      id ${idGen},
      clinic_id INTEGER NOT NULL REFERENCES clinics(id),
      kind TEXT NOT NULL,
      url TEXT NOT NULL,
      title TEXT NOT NULL,
      author TEXT,
      published_at TEXT,
      fetched_at ${big} NOT NULL,
      raw_excerpt TEXT,
      status TEXT NOT NULL DEFAULT 'active',
      UNIQUE(clinic_id, url)
    )`,
    `CREATE TABLE IF NOT EXISTS clinic_mentions (
      id ${idGen},
      clinic_id INTEGER NOT NULL REFERENCES clinics(id),
      source_id INTEGER NOT NULL REFERENCES clinic_sources(id),
      month TEXT NOT NULL,
      UNIQUE(clinic_id, source_id)
    )`,
    `CREATE TABLE IF NOT EXISTS clinic_profiles (
      clinic_id INTEGER PRIMARY KEY REFERENCES clinics(id),
      themes TEXT NOT NULL,
      overall TEXT NOT NULL,
      confidence TEXT NOT NULL,
      generated_at ${big} NOT NULL,
      model TEXT NOT NULL,
      prompt_version TEXT NOT NULL,
      review_status TEXT NOT NULL DEFAULT 'draft',
      is_demo INTEGER NOT NULL DEFAULT 0
    )`,
    `CREATE TABLE IF NOT EXISTS ai_traces (
      id ${idGen},
      created_at ${big} NOT NULL,
      caller TEXT NOT NULL,
      ref_id TEXT,
      model TEXT NOT NULL,
      prompt_version TEXT,
      request_summary TEXT NOT NULL,
      response_raw TEXT,
      stop_reason TEXT,
      input_tokens INTEGER,
      output_tokens INTEGER,
      cache_read_tokens INTEGER,
      cache_creation_tokens INTEGER,
      duration_ms INTEGER NOT NULL,
      status TEXT NOT NULL,
      error TEXT
    )`,
    `CREATE INDEX IF NOT EXISTS idx_ai_traces_created ON ai_traces(created_at DESC)`,
    `CREATE TABLE IF NOT EXISTS clinic_requests (
      id ${idGen},
      assessment_id TEXT NOT NULL REFERENCES assessments(id),
      clinic_id INTEGER NOT NULL REFERENCES clinics(id),
      created_at ${big} NOT NULL,
      status TEXT NOT NULL DEFAULT 'requested',
      accept_token TEXT,
      notified_at ${big},
      accepted_at ${big},
      UNIQUE(assessment_id, clinic_id)
    )`,
    `CREATE TABLE IF NOT EXISTS rate_events (
      id ${idGen},
      bucket TEXT NOT NULL,
      created_at ${big} NOT NULL
    )`,
    `CREATE INDEX IF NOT EXISTS idx_rate_events ON rate_events(bucket, created_at)`,
    `CREATE TABLE IF NOT EXISTS case_facts (
      source_id INTEGER PRIMARY KEY REFERENCES clinic_sources(id),
      clinic_id INTEGER NOT NULL REFERENCES clinics(id),
      is_case INTEGER NOT NULL,
      grafts INTEGER,
      norwood INTEGER,
      followup_months INTEGER,
      technique TEXT,
      extracted_at ${big} NOT NULL,
      prompt_version TEXT NOT NULL,
      price_amount INTEGER,
      price_currency TEXT,
      price_all_inclusive INTEGER
    )`,
    `CREATE INDEX IF NOT EXISTS idx_case_facts_case ON case_facts(is_case, grafts)`,
  ];
}

// ----------------------------------------------------------------- sqlite --

async function initSqlite(): Promise<Driver> {
  const { default: Database } = await import("better-sqlite3");
  const fs = await import("node:fs");
  const path = await import("node:path");
  const dataDir = path.join(process.cwd(), "data");
  fs.mkdirSync(dataDir, { recursive: true });
  const db = new Database(path.join(dataDir, "app.db"));
  db.pragma("journal_mode = WAL");
  db.pragma("busy_timeout = 5000");
  for (const stmt of ddl("INTEGER PRIMARY KEY AUTOINCREMENT", "INTEGER")) db.exec(stmt);
  // Columns added after a table first shipped (CREATE IF NOT EXISTS doesn't
  // alter existing tables).
  const addColumn = (table: string, name: string, colDdl: string) => {
    const cols = new Set(
      (db.prepare(`PRAGMA table_info(${table})`).all() as { name: string }[]).map((r) => r.name),
    );
    if (!cols.has(name)) db.exec(`ALTER TABLE ${table} ADD COLUMN ${colDdl}`);
  };
  addColumn("clinics", "founded_year", "founded_year INTEGER");
  addColumn("clinics", "techniques", "techniques TEXT");
  addColumn("clinics", "languages", "languages TEXT");
  addColumn("clinics", "care_model", "care_model TEXT NOT NULL DEFAULT 'unstated'");
  addColumn("clinics", "care_model_source", "care_model_source TEXT");
  addColumn("clinics", "contact_email", "contact_email TEXT");
  addColumn("clinics", "socials", "socials TEXT");
  addColumn("clinics", "address", "address TEXT");
  addColumn("clinic_requests", "status", "status TEXT NOT NULL DEFAULT 'requested'");
  addColumn("clinic_requests", "accept_token", "accept_token TEXT");
  addColumn("clinic_requests", "notified_at", "notified_at INTEGER");
  addColumn("clinic_requests", "accepted_at", "accepted_at INTEGER");
  addColumn("case_facts", "price_amount", "price_amount INTEGER");
  addColumn("case_facts", "price_currency", "price_currency TEXT");
  addColumn("case_facts", "price_all_inclusive", "price_all_inclusive INTEGER");
  // Indexes on migrated columns come after the columns exist.
  db.exec(`CREATE INDEX IF NOT EXISTS idx_clinic_requests_token ON clinic_requests(accept_token)`);

  return {
    async query<T>(text: string, params: SqlParams): Promise<T[]> {
      // $N → anonymous ? placeholders. Positional binding is only correct
      // when $1..$n appear in ascending order exactly once — enforce it so a
      // query that breaks the convention fails loudly instead of mis-binding.
      let expected = 1;
      const translated = text.replace(/\$(\d+)/g, (_, n) => {
        if (Number(n) !== expected++) {
          throw new Error(`SQL params must be $1..$n in order, once each: ${text}`);
        }
        return "?";
      });
      const stmt = db.prepare(translated);
      if (stmt.reader) return stmt.all(...params) as T[];
      stmt.run(...params);
      return [];
    },
  };
}

// --------------------------------------------------------------- postgres --

async function initPostgres(): Promise<Driver> {
  const pg = await import("pg");
  // BIGINT (int8) carries ms epochs and COUNT(*) — both < 2^53, safe as Number.
  pg.types.setTypeParser(20, Number);
  const pool = new pg.Pool({
    connectionString: process.env.DATABASE_URL,
    max: 5,
  });
  for (const stmt of ddl("INTEGER GENERATED BY DEFAULT AS IDENTITY PRIMARY KEY", "BIGINT")) {
    await pool.query(stmt);
  }
  // Post-ship column additions (Postgres supports IF NOT EXISTS directly).
  for (const stmt of [
    `ALTER TABLE clinics ADD COLUMN IF NOT EXISTS contact_email TEXT`,
    `ALTER TABLE clinics ADD COLUMN IF NOT EXISTS socials TEXT`,
    `ALTER TABLE clinics ADD COLUMN IF NOT EXISTS address TEXT`,
    `ALTER TABLE clinic_requests ADD COLUMN IF NOT EXISTS status TEXT NOT NULL DEFAULT 'requested'`,
    `ALTER TABLE clinic_requests ADD COLUMN IF NOT EXISTS accept_token TEXT`,
    `ALTER TABLE clinic_requests ADD COLUMN IF NOT EXISTS notified_at BIGINT`,
    `ALTER TABLE clinic_requests ADD COLUMN IF NOT EXISTS accepted_at BIGINT`,
    `ALTER TABLE case_facts ADD COLUMN IF NOT EXISTS price_amount INTEGER`,
    `ALTER TABLE case_facts ADD COLUMN IF NOT EXISTS price_currency TEXT`,
    `ALTER TABLE case_facts ADD COLUMN IF NOT EXISTS price_all_inclusive INTEGER`,
    `CREATE INDEX IF NOT EXISTS idx_clinic_requests_token ON clinic_requests(accept_token)`,
  ]) {
    await pool.query(stmt);
  }
  return {
    async query<T>(text: string, params: SqlParams): Promise<T[]> {
      const res = await pool.query(text, params as unknown[]);
      return res.rows as T[];
    },
  };
}
