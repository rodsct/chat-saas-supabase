import { createBrowserClient } from '@supabase/ssr';
import { keys } from './keys';

export function createClient() {
  const env = keys();
  
  return createBrowserClient(
    env.NEXT_PUBLIC_SUPABASE_URL,
    env.NEXT_PUBLIC_SUPABASE_ANON_KEY
  );
}