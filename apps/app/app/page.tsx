import { getCurrentUser } from '@repo/supabase/server';
import { redirect } from 'next/navigation';

export default async function HomePage() {
  const user = await getCurrentUser();
  
  if (!user) {
    redirect('/sign-in');
  }
  
  // If user is logged in, redirect to the authenticated dashboard
  redirect('/dashboard');
}