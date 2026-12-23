import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';

function readEnvValue(key) {
  if (process.env[key]?.trim()) {
    return process.env[key].trim();
  }

  for (const filename of ['.env.local', '.env']) {
    const filePath = path.resolve(process.cwd(), filename);
    if (!existsSync(filePath)) continue;

    const lines = readFileSync(filePath, 'utf8').split(/\r?\n/);
    for (const line of lines) {
      const trimmed = line.trim();
      if (!trimmed || trimmed.startsWith('#')) continue;
      if (!trimmed.startsWith(`${key}=`)) continue;
      const raw = trimmed.slice(key.length + 1).trim();
      const unquoted = raw.replace(/^(['"])(.*)\1$/, '$2').trim();
      if (unquoted) return unquoted;
    }
  }

  return '';
}

const cronSecret = readEnvValue('CRON_SECRET');
if (!cronSecret) {
  console.error(
    'Error: CRON_SECRET belum diisi di .env.local atau .env. Tambahkan baris CRON_SECRET=... terlebih dahulu.'
  );
  process.exit(1);
}

const refreshUrl =
  readEnvValue('SNAPSHOT_REFRESH_URL') ||
  'https://data-kerja-sama-polnep.vercel.app/api/refresh-snapshot';

try {
  const res = await fetch(refreshUrl, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${cronSecret}`,
    },
  });

  const text = await res.text();
  let body = null;
  try {
    body = JSON.parse(text);
  } catch {
    body = null;
  }

  if (!res.ok) {
    console.error(
      `Refresh snapshot gagal (HTTP ${res.status}):`,
      body?.error ?? text.slice(0, 300)
    );
    process.exit(1);
  }

  console.log(
    JSON.stringify(
      {
        status: res.status,
        success: body?.success ?? true,
        generatedAt: body?.generatedAt,
        counts: body?.counts,
        bytes: body?.bytes,
      },
      null,
      2
    )
  );
} catch (err) {
  console.error(
    'Refresh snapshot gagal:',
    err instanceof Error ? err.message : String(err)
  );
  process.exit(1);
}
