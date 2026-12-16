import { timingSafeEqual } from 'node:crypto';
import { revalidatePath } from 'next/cache';
import { NextResponse } from 'next/server';
import {
  fetchCooperationDatasetRaw,
  invalidateCooperationCache,
} from '@/lib/firestore';
import { hasBlobToken, writeCooperationSnapshot } from '@/lib/snapshot';

export const dynamic = 'force-dynamic';
export const maxDuration = 60;

function isAuthorized(request: Request): boolean {
  const secret = process.env.CRON_SECRET?.trim();
  if (!secret) return false;

  const authHeader = request.headers.get('authorization') ?? '';
  const expected = `Bearer ${secret}`;

  const authBuf = Buffer.from(authHeader, 'utf8');
  const expectedBuf = Buffer.from(expected, 'utf8');
  if (authBuf.length !== expectedBuf.length) return false;

  return timingSafeEqual(authBuf, expectedBuf);
}

async function handleRefresh(request: Request) {
  if (!isAuthorized(request)) {
    return NextResponse.json(
      { success: false, error: 'Unauthorized' },
      { status: 401 }
    );
  }

  if (!hasBlobToken()) {
    return NextResponse.json(
      { success: false, error: 'Missing BLOB_READ_WRITE_TOKEN' },
      { status: 500 }
    );
  }

  try {
    const dataset = await fetchCooperationDatasetRaw({ forceFirestore: true });
    const snapshot = await writeCooperationSnapshot(dataset);

    invalidateCooperationCache();
    revalidatePath('/', 'page');

    return NextResponse.json({
      success: true,
      generatedAt: snapshot.generatedAt,
      pathname: snapshot.pathname,
      bytes: snapshot.bytes,
      counts: {
        documents: dataset.documents.length,
        activities: dataset.activities.length,
        mitras: dataset.mitras.length,
        pengajuan: dataset.pengajuan.length,
      },
    });
  } catch (err) {
    console.error('[API /api/refresh-snapshot] Failed:', err);
    return NextResponse.json(
      {
        success: false,
        error:
          (err instanceof Error && err.message) ||
          'Gagal memperbarui snapshot data dari Firestore.',
      },
      { status: 500 }
    );
  }
}

export async function GET(request: Request) {
  return handleRefresh(request);
}

export async function POST(request: Request) {
  return handleRefresh(request);
}
