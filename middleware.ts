// This middleware will protect the admin routes by intercepting requests
// Note: It doesn't actually check credentials - that happens on the client side
// This just adds an extra layer to make it harder to discover the admin page

import { NextResponse } from 'next/server'
import type { NextRequest } from 'next/server'

export function middleware(request: NextRequest) {
  // Skip admin functionality for mobile devices to improve performance
  const userAgent = request.headers.get('user-agent') || '';
  const isMobileDevice = /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(userAgent);
  
  // Check if the request is for the admin page
  if (request.nextUrl.pathname.startsWith('/admin')) {
    // For mobile devices, redirect to home page as admin is not needed on mobile
    if (isMobileDevice) {
      return NextResponse.redirect(new URL('/', request.url));
    }
    
    // Add a custom header to indicate this is an admin page
    // This doesn't provide security (we use client-side auth for that)
    // but makes it slightly harder to scrape the page
    const response = NextResponse.next();
    response.headers.set('X-Protected-Route', 'true');
    return response;
  }

  return NextResponse.next();
}

// Configure the middleware to run only on the admin routes
export const config = {
  matcher: ['/admin/:path*'],
} 