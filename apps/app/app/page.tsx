import { redirect } from 'next/navigation';

export default async function HomePage() {
  // Redirigir a sign-in mientras solucionamos Supabase
  redirect('/sign-in');
}