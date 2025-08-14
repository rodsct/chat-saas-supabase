import { updateSession } from '@repo/supabase/middleware';
import {
  noseconeMiddleware,
  noseconeOptions,
  noseconeOptionsWithToolbar,
} from '@repo/security/middleware';
import type { NextRequest } from 'next/server';
import { NextResponse } from 'next/server';
import { env } from './env';

export async function middleware(request: NextRequest) {
  // Update Supabase session
  const supabaseResponse = await updateSession(request);
  
  // Apply security headers
  const securityMiddleware = env.FLAGS_SECRET
    ? noseconeMiddleware(noseconeOptionsWithToolbar)
    : noseconeMiddleware(noseconeOptions);
    
  const securityResponse = await securityMiddleware(request, NextResponse.next());
  
  // Merge responses - prioritize Supabase response for redirects
  if (supabaseResponse.status !== 200) {
    return supabaseResponse;
  }
  
  return securityResponse;
}

export const config = {
  matcher: [
    // Skip Next.js internals and all static files, unless found in search params
    '/((?!_next|[^?]*\\.(?:html?|css|js(?!on)|jpe?g|webp|png|gif|svg|ttf|woff2?|ico|csv|docx?|xlsx?|zip|webmanifest)).*)',
    // Always run for API routes
    '/(api|trpc)(.*)',
  ],
};
