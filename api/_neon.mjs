import { neon } from '@neondatabase/serverless';
import {
  DEFAULT_WORKSPACE,
  mergeWorkspaces,
  normalizeWorkspace,
} from '../src/utils/workspaceCore.mjs';

const WORKSPACE_KEY = 'sudiksha-dec-8';
const REDIS_KEY = `ws:${WORKSPACE_KEY}:v1`;
const REDIS_TTL_SECONDS = 300;

let schemaEnsured = false;

function cleanPostgresUrl(raw) {
  if (typeof raw !== 'string') return '';
  let val = raw.trim();
  if (!val) return '';
  val = val.replace(/^psql\s+/i, '').trim();
  val = val.replace(/^['"]|['"]$/g, '').trim();
  if (/^(postgres|postgresql):\/\//i.test(val)) {
    return val;
  }
  return '';
}

export function resolveNeonUrl(envMap = process.env) {
  const candidates = [
    envMap.DATABASE_URL,
    envMap.NEONDB,
    envMap.POSTGRES_URL,
    envMap.POSTGRES_PRISMA_URL,
    envMap.NEON_DATABASE_URL,
    envMap.DATABASE_URL_UNPOOLED,
    envMap.NEON_DB,
    envMap.VITE_NEONDB,
    envMap.STORAGE_POSTGRES_URL,
    envMap.STORAGE_DATABASE_URL,
  ];
  for (const val of candidates) {
    const cleaned = cleanPostgresUrl(val);
    if (cleaned) return cleaned;
  }
  for (const val of Object.values(envMap)) {
    const cleaned = cleanPostgresUrl(val);
    if (cleaned) return cleaned;
  }
  return '';
}

function resolveUpstashRedis(envMap = process.env) {
  const url = (envMap.UPSTASH_REDIS_REST_URL || envMap.KV_REST_API_URL || '').trim().replace(/\/+$/, '');
  const token = (envMap.UPSTASH_REDIS_REST_TOKEN || envMap.KV_REST_API_TOKEN || '').trim();
  if (!url || !token) return null;
  return { url, token };
}

async function redisGetWorkspace(redis) {
  if (!redis) return null;
  try {
    const res = await fetch(`${redis.url}/get/${encodeURIComponent(REDIS_KEY)}`, {
      headers: { Authorization: `Bearer ${redis.token}` },
    });
    if (!res.ok) return null;
    const json = await res.json();
    if (!json?.result) return null;
    const parsed = typeof json.result === 'string' ? JSON.parse(json.result) : json.result;
    return normalizeWorkspace(parsed);
  } catch {
    return null;
  }
}

async function redisSetWorkspace(redis, payload) {
  if (!redis) return;
  try {
    await fetch(`${redis.url}/set/${encodeURIComponent(REDIS_KEY)}?EX=${REDIS_TTL_SECONDS}`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${redis.token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(payload),
    });
  } catch {
    // Non-fatal: Neon remains source of truth
  }
}

async function ensureSchemaOnce(sql) {
  if (schemaEnsured) return;
  await sql`
    CREATE TABLE IF NOT EXISTS sudiksha_workspace (
      workspace_key TEXT PRIMARY KEY,
      payload JSONB NOT NULL,
      updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )
  `;
  schemaEnsured = true;
}

/**
 * Single-trip workspace read/seed with optional Upstash Redis read-through cache.
 */
export async function readOrSeedWorkspace(envMap = process.env) {
  const url = resolveNeonUrl(envMap);
  if (!url) {
    return { configured: false, seeded: false, workspace: null };
  }

  const redis = resolveUpstashRedis(envMap);
  const cached = await redisGetWorkspace(redis);
  if (cached) {
    return {
      configured: true,
      seeded: false,
      cache: 'redis',
      workspace: cached,
    };
  }

  const sql = neon(url);

  // Fast 1-trip SELECT when table already exists; creates table only on first cold boot
  let rows;
  try {
    rows = await sql`
      SELECT payload
      FROM sudiksha_workspace
      WHERE workspace_key = ${WORKSPACE_KEY}
      LIMIT 1
    `;
    schemaEnsured = true;
  } catch {
    await ensureSchemaOnce(sql);
    rows = await sql`
      SELECT payload
      FROM sudiksha_workspace
      WHERE workspace_key = ${WORKSPACE_KEY}
      LIMIT 1
    `;
  }

  if (!rows.length || !rows[0]?.payload) {
    const initialPayload = normalizeWorkspace(DEFAULT_WORKSPACE);
    await sql`
      INSERT INTO sudiksha_workspace (workspace_key, payload, updated_at)
      VALUES (${WORKSPACE_KEY}, ${JSON.stringify(initialPayload)}::jsonb, NOW())
      ON CONFLICT (workspace_key) DO NOTHING
    `;
    await redisSetWorkspace(redis, initialPayload);
    return {
      configured: true,
      seeded: true,
      cache: 'neon',
      workspace: initialPayload,
    };
  }

  const existing = normalizeWorkspace(rows[0].payload);
  const merged = mergeWorkspaces(existing, DEFAULT_WORKSPACE);
  await redisSetWorkspace(redis, merged);
  return {
    configured: true,
    seeded: false,
    cache: 'neon',
    workspace: merged,
  };
}

/**
 * Single-trip atomic upsert into Neon Postgres + write-through Redis update.
 */
export async function writeWorkspaceToNeon(rawPayload, envMap = process.env) {
  const url = resolveNeonUrl(envMap);
  if (!url) {
    return { configured: false, ok: false };
  }

  const sql = neon(url);
  const redis = resolveUpstashRedis(envMap);
  const clean = normalizeWorkspace(rawPayload);

  try {
    await sql`
      INSERT INTO sudiksha_workspace (workspace_key, payload, updated_at)
      VALUES (${WORKSPACE_KEY}, ${JSON.stringify(clean)}::jsonb, NOW())
      ON CONFLICT (workspace_key)
      DO UPDATE SET payload = EXCLUDED.payload, updated_at = NOW()
    `;
    schemaEnsured = true;
  } catch {
    await ensureSchemaOnce(sql);
    await sql`
      INSERT INTO sudiksha_workspace (workspace_key, payload, updated_at)
      VALUES (${WORKSPACE_KEY}, ${JSON.stringify(clean)}::jsonb, NOW())
      ON CONFLICT (workspace_key)
      DO UPDATE SET payload = EXCLUDED.payload, updated_at = NOW()
    `;
  }

  await redisSetWorkspace(redis, clean);
  return { configured: true, ok: true, workspace: clean };
}
