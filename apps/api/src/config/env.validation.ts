import { z } from 'zod';

const envSchema = z
  .object({
    PORT: z.coerce.number().default(3001),

    NODE_ENV: z
      .enum(['development', 'production', 'test'])
      .default('development'),

    JWT_ACCESS_SECRET: z.string().min(32),
    JWT_REFRESH_SECRET: z.string().min(32),

    DB_HOST: z.string().min(1),
    DB_PORT: z.coerce.number().int().positive().default(5432),
    DB_USERNAME: z.string().min(1),
    DB_PASSWORD: z.string().min(1),
    DB_DATABASE: z.string().min(1),
    WEB_ORIGIN: z.string().url().default('http://localhost:3000'),
    TRUST_PROXY_HOPS: z.coerce.number().int().min(0).max(5).default(0),
    PROFILE_PHOTOS_DIR: z.string().min(1).optional(),
  })
  .refine((config) => config.JWT_ACCESS_SECRET !== config.JWT_REFRESH_SECRET, {
    message: 'Access and refresh JWT secrets must differ',
  });

export function validate(config: Record<string, unknown>) {
  return envSchema.parse(config);
}

export type Env = z.infer<typeof envSchema>;
