import { NextRequest, NextResponse } from 'next/server';
import { noStoreJsonHeaders, publicJsonHeaders } from '@/lib/api-cache';
import { cmsProvider } from '@/lib/cms';

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const locale = searchParams.get('locale') || 'es';

  try {
    const activeEvent = await cmsProvider.getActiveEvent(locale);
    return NextResponse.json({
      success: true,
      hasActiveEvent: !!activeEvent,
      data: activeEvent,
    }, { headers: publicJsonHeaders({ short: true }) });
  } catch {
    return NextResponse.json(
      { success: false, error: 'Internal error' },
      { status: 500, headers: noStoreJsonHeaders() }
    );
  }
}
