import { loadEnv } from 'vite';
import { readOrSeedWorkspace, resolveNeonUrl } from '../api/_neon.mjs';

async function main() {
  const env = loadEnv('development', process.cwd(), '');
  const url = resolveNeonUrl(env);
  if (!url) {
    console.error('Missing Neon connection string in .env (expected NEONDB or DATABASE_URL).');
    process.exitCode = 1;
    return;
  }

  const result = await readOrSeedWorkspace(env);
  if (result.configured && result.workspace) {
    console.log(
      `Neon connected cleanly! Workspace synced (${result.seeded ? 'seeded initial data' : 'existing data attached & verified'}).`
    );
    console.log(
      `Summary: ${result.workspace.thaiGlItems.length} shows, ${result.workspace.songs.length} songs, ${result.workspace.notes.length} notes, ${result.workspace.goals.length} goals, ${result.workspace.calendarNotes.length} calendar entries.`
    );
  } else {
    console.error('Could not configure Neon workspace.');
    process.exitCode = 1;
  }
}

main().catch((err) => {
  console.error('Neon seed failed:', err instanceof Error ? err.message : err);
  process.exit(1);
});
