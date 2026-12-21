import { readFileSync } from 'node:fs';
import { applyImport } from './apply-import';
import { normalizeLegacy } from './import-sqlite';

async function main() {
  const sourcePath = 'data/initial.json';
  const content = normalizeLegacy(JSON.parse(readFileSync(sourcePath, 'utf8')));
  const result = await applyImport({ revision: 1, content, sourcePath }, 'initialize');
  console.log('Site content:', result);
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
});
