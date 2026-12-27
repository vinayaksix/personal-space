import { neon } from '@neondatabase/serverless';
import {
  DEFAULT_WORKSPACE,
  mergeWorkspaces,
  normalizeWorkspace,
} from '../src/utils/workspaceCore.mjs';

const WORKSPACE_KEY = 'sudiksha-dec-8';

export function resolveNeonUrl(envMap = process.env) {
  const candidates = [
    envMap.DATABASE_URL,
    envMap.NEONDB,
    envMap.POSTGRES_URL,
    envMap.POSTGRES_PRISMA_URL,
    envMap.NEON_DATABASE_URL,
    envMap.DATABASE_URL_UNPOOLED,
  ];
  for (const val of candidates) {
    if (typeof val === 'string' && val.trim().length > 0) {
      return val
        .trim()
        .replace(/^psql\s+/i, '')
        .replace(/^['"]|['"]$/g, '')
        .trim();
    }
  }
  return '';
}

async function ensureSchema(sql) {
  await sql`
    CREATE TABLE IF NOT EXISTS sudiksha_workspace (
      workspace_key TEXT PRIMARY KEY,
      payload JSONB NOT NULL,
      updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )
  `;
}

export async function readOrSeedWorkspace(envMap = process.env) {
  const url = resolveNeonUrl(envMap);
  if (!url) {
    return { configured: false, seeded: false, workspace: null };
  }

  const sql = neon(url);
  await ensureSchema(sql);

  const rows = await sql`
    SELECT payload
    FROM sudiksha_workspace
    WHERE workspace_key = ${WORKSPACE_KEY}
    LIMIT 1
  `;

  if (!rows.length || !rows[0]?.payload) {
    const initialPayload = normalizeWorkspace(DEFAULT_WORKSPACE);
    await sql`
      INSERT INTO sudiksha_workspace (workspace_key, payload, updated_at)
      VALUES (${WORKSPACE_KEY}, ${JSON.stringify(initialPayload)}::jsonb, NOW())
      ON CONFLICT (workspace_key) DO NOTHING
    `;
    return {
      configured: true,
      seeded: true,
      workspace: initialPayload,
    };
  }

  const existing = normalizeWorkspace(rows[0].payload);
  const merged = mergeWorkspaces(existing, DEFAULT_WORKSPACE);
  return {
    configured: true,
    seeded: false,
    workspace: merged,
  };
}

export async function writeWorkspaceToNeon(rawPayload, envMap = process.env) {
  const url = resolveNeonUrl(envMap);
  if (!url) {
    return { configured: false, ok: false };
  }

  const sql = neon(url);
  await ensureSchema(sql);

  const clean = normalizeWorkspace(rawPayload);
  await sql`
    INSERT INTO sudiksha_workspace (workspace_key, payload, updated_at)
    VALUES (${WORKSPACE_KEY}, ${JSON.stringify(clean)}::jsonb, NOW())
    ON CONFLICT (workspace_key)
    DO UPDATE SET payload = EXCLUDED.payload, updated_at = NOW()
  `;

  return { configured: true, ok: true, workspace: clean };
}
