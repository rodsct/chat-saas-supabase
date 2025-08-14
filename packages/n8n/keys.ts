import { createEnv } from '@t3-oss/env-nextjs';
import { z } from 'zod';

export const keys = () =>
  createEnv({
    server: {
      N8N_API_URL: z.string().url().optional(),
      N8N_API_KEY: z.string().optional(),
      N8N_WEBHOOK_URL: z.string().url().optional(),
      N8N_DEFAULT_WORKFLOW_ID: z.string().optional(),
    },
    experimental__runtimeEnv: process.env,
    emptyStringAsUndefined: true,
  });