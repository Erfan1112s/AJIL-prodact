import { NextResponse } from 'next/server';
import { db } from '@/lib/db';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    await db.query('SELECT 1');
    return NextResponse.json({ status: 'ok' });
  } catch (error) {
    console.error('Health check could not reach MySQL:', error);
    return NextResponse.json({ status: 'unavailable' }, { status: 503 });
  }
}
