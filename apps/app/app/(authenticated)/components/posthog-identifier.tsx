'use client';

import { useAnalytics } from '@repo/analytics/posthog/client';
import { useSupabaseUser } from '@repo/supabase/hooks';
import { usePathname, useSearchParams } from 'next/navigation';
import { useEffect, useRef } from 'react';

export const PostHogIdentifier = () => {
  const { user } = useSupabaseUser();
  const identified = useRef(false);
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const analytics = useAnalytics();

  useEffect(() => {
    // Track pageviews
    if (pathname && analytics) {
      let url = window.origin + pathname;
      if (searchParams.toString()) {
        url = `${url}?${searchParams.toString()}`;
      }
      analytics.capture('$pageview', {
        $current_url: url,
      });
    }
  }, [pathname, searchParams, analytics]);

  useEffect(() => {
    if (!user || identified.current) {
      return;
    }

    analytics.identify(user.id, {
      email: user.email,
      firstName: user.user_metadata?.full_name?.split(' ')[0],
      lastName: user.user_metadata?.full_name?.split(' ')[1],
      createdAt: user.created_at,
      avatar: user.user_metadata?.avatar_url,
      phoneNumber: user.phone,
    });

    identified.current = true;
  }, [user, analytics]);

  return null;
};
