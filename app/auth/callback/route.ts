import { createRouteHandlerClient } from '@supabase/auth-helpers-nextjs';
import { cookies } from 'next/headers';
import { NextRequest, NextResponse } from 'next/server';

export async function GET(request: NextRequest) {
  const requestUrl = new URL(request.url);
  const code = requestUrl.searchParams.get('code');

  if (code) {
    const cookieStore = cookies();
    const supabase = createRouteHandlerClient({ cookies: () => cookieStore });
    
    try {
      await supabase.auth.exchangeCodeForSession(code);
    } catch (error) {
      console.error('Error exchanging code for session:', error);
      // Redirect to home page with error parameter
      return NextResponse.redirect(`${requestUrl.origin}?auth_error=true`);
    }
  }

  // URL to redirect to after sign in process completes
  // Add a parameter that indicates the user has just authenticated
  return NextResponse.redirect(`${requestUrl.origin}?from=auth`);
} 