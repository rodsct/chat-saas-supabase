import { getCurrentUser } from '@repo/supabase/server';
import { redirect } from 'next/navigation';
import type { ReactNode } from 'react';

type DashboardLayoutProps = {
  readonly children: ReactNode;
};

export default async function DashboardLayout({ children }: DashboardLayoutProps) {
  const user = await getCurrentUser();

  if (!user) {
    redirect('/sign-in');
  }

  return <>{children}</>;
}