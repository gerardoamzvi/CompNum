import { NextRequest, NextResponse } from 'next/server';
import { authClient, authConfigured } from '../../../lib/supabase';

export async function GET(request: NextRequest) {
  const code = request.nextUrl.searchParams.get('code');
  if (code && authConfigured()) {
    const client = await authClient();
    const { error } = await client.auth.exchangeCodeForSession(code);
    if (!error) {
      const recovery = request.nextUrl.searchParams.get('recovery') === '1';
      return NextResponse.redirect(new URL(recovery ? '/compte?recovery=1' : '/', request.url));
    }
  }
  return NextResponse.redirect(new URL('/compte?message=Lien%20invalide%20ou%20expir%C3%A9.', request.url));
}
