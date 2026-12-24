import { existsSync, readFileSync, statSync } from 'node:fs';
import { registerHooks } from 'node:module';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const rootDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const srcDir = path.join(rootDir, 'src');
const srcUrlPrefix = pathToFileURL(srcDir).href;

function loadEnvFile(filename) {
  const filePath = path.join(rootDir, filename);
  if (!existsSync(filePath)) return;

  const lines = readFileSync(filePath, 'utf8').split(/\r?\n/);
  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) continue;
    const eqIdx = trimmed.indexOf('=');
    if (eqIdx <= 0) continue;
    const key = trimmed.slice(0, eqIdx).trim();
    if (!key || process.env[key] !== undefined) continue;
    const raw = trimmed.slice(eqIdx + 1).trim();
    process.env[key] = raw.replace(/^(['"])(.*)\1$/, '$2').trim();
  }
}

loadEnvFile('.env.local');
loadEnvFile('.env');

function resolveWithExtension(basePath) {
  for (const candidate of [
    basePath,
    `${basePath}.ts`,
    `${basePath}.tsx`,
    `${basePath}.js`,
    `${basePath}.mjs`,
    path.join(basePath, 'index.ts'),
    path.join(basePath, 'index.tsx'),
    path.join(basePath, 'index.js'),
  ]) {
    if (existsSync(candidate) && statSync(candidate).isFile()) {
      return pathToFileURL(candidate).href;
    }
  }
  return null;
}

registerHooks({
  resolve(specifier, context, nextResolve) {
    if (specifier.startsWith('@/')) {
      const target = path.join(srcDir, specifier.slice(2));
      const resolvedUrl = resolveWithExtension(target);
      if (resolvedUrl) return { url: resolvedUrl, shortCircuit: true };
    } else if (
      (specifier.startsWith('./') || specifier.startsWith('../')) &&
      context.parentURL?.startsWith(srcUrlPrefix) &&
      !path.extname(specifier)
    ) {
      const parentDir = path.dirname(fileURLToPath(context.parentURL));
      const target = path.resolve(parentDir, specifier);
      const resolvedUrl = resolveWithExtension(target);
      if (resolvedUrl) return { url: resolvedUrl, shortCircuit: true };
    }
    return nextResolve(specifier, context);
  },
});

const { fetchCooperationDatasetRaw, writeLocalSnapshot } = await import(
  pathToFileURL(path.join(srcDir, 'lib', 'firestore.ts')).href
);

const fromTsv = process.argv.includes('--from-tsv');
if (fromTsv) {
  process.env.DATA_SOURCE = 'local';
}

try {
  const dataset = await fetchCooperationDatasetRaw(
    fromTsv ? undefined : { forceFirestore: true }
  );
  const result = await writeLocalSnapshot(dataset);
  console.log(
    JSON.stringify(
      {
        status: 'ok',
        source: fromTsv ? 'local-tsv' : 'firestore',
        path: result.path,
        generatedAt: result.generatedAt,
        counts: {
          documents: dataset.documents.length,
          activities: dataset.activities.length,
          mitras: dataset.mitras.length,
          pengajuan: dataset.pengajuan.length,
        },
        bytes: result.bytes,
      },
      null,
      2
    )
  );
} catch (err) {
  console.error(
    `Gagal menarik data ${fromTsv ? 'TSV lokal' : 'Firestore'} ke cache lokal:`,
    err instanceof Error ? err.message : String(err)
  );
  process.exit(1);
}
