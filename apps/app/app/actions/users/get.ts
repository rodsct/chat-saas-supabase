'use server';

import { getCurrentUser, createClient } from '@repo/supabase/server';

type User = {
  id: string;
  name: string | null;
  email: string | null;
  avatar: string | null;
};

const colors = [
  'var(--color-red-500)',
  'var(--color-orange-500)',
  'var(--color-amber-500)',
  'var(--color-yellow-500)',
  'var(--color-lime-500)',
  'var(--color-green-500)',
  'var(--color-emerald-500)',
  'var(--color-teal-500)',
  'var(--color-cyan-500)',
  'var(--color-sky-500)',
  'var(--color-blue-500)',
  'var(--color-indigo-500)',
  'var(--color-violet-500)',
  'var(--color-purple-500)',
  'var(--color-fuchsia-500)',
  'var(--color-pink-500)',
  'var(--color-rose-500)',
];

export const getUsers = async (
  userIds: string[]
): Promise<
  | {
      data: Array<{
        name: string;
        picture: string;
        color: string;
      }>;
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
      .select('id, name, email, avatar')
      .in('auth_id', userIds);

    if (error) {
      throw error;
    }

    const data = users.map((user) => ({
      name: user.name ?? user.email ?? 'Unknown user',
      picture: user.avatar ?? '',
      color: colors[Math.floor(Math.random() * colors.length)],
    }));

    return { data };
  } catch (error) {
    return { error };
  }
};
