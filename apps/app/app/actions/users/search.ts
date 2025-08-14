'use server';

import { getCurrentUser, createClient } from '@repo/supabase/server';
import Fuse from 'fuse.js';

export const searchUsers = async (
  query: string
): Promise<
  | {
      data: string[];
    }
  | {
      error: unknown;
    }
> => {
  try {
    const currentUser = await getCurrentUser();

    if (!currentUser) {
      throw new Error('Not logged in');
    }

    const supabase = await createClient();

    const { data: users, error } = await supabase
      .from('users')
      .select('id, name, email, auth_id')
      .limit(100);

    if (error) {
      throw error;
    }

    const searchableUsers = users.map((user) => ({
      id: user.auth_id,
      name: user.name ?? user.email ?? 'Unknown user',
    }));

    const fuse = new Fuse(searchableUsers, {
      keys: ['name'],
      minMatchCharLength: 1,
      threshold: 0.3,
    });

    const results = fuse.search(query);
    const data = results.map((result) => result.item.id);

    return { data };
  } catch (error) {
    return { error };
  }
};
