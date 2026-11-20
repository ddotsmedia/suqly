import { NextResponse } from 'next/server';
import { absoluteUrl } from '@/lib/site';

// Short ad links for WhatsApp messages: /l/123 → /listings/123, tagged so analytics shows the source.
export async function GET(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!/^\d{1,9}$/.test(id)) return NextResponse.redirect(absoluteUrl('/listings'), 302);
  const from = new URL(request.url).searchParams.get('s') === 'share' ? 'share' : 'group';
  return NextResponse.redirect(absoluteUrl(`/listings/${id}?utm_source=whatsapp&utm_medium=${from}&utm_campaign=digest`), 301);
}
