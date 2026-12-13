import { NextResponse } from 'next/server';
import { revalidatePath, revalidateTag } from 'next/cache';
import { COOPERATION_CACHE_TAG, invalidateCooperationCache } from '@/lib/firestore';

export const dynamic = 'force-dynamic';

export async function POST() {
  try {
    invalidateCooperationCache();
    revalidateTag(COOPERATION_CACHE_TAG, { expire: 0 });
    revalidatePath('/', 'page');

    return NextResponse.json({
      success: true,
      message: 'Data berhasil diperbarui dari Firestore!',
    });
  } catch (err) {
    console.error('[API /api/sync] Failed:', err);
    return NextResponse.json(
      {
        success: false,
        error: (err instanceof Error && err.message) || 'Gagal memperbarui cache data dari Firestore.',
      },
      { status: 500 }
    );
  }
}
