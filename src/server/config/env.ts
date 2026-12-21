import { z } from "zod";

const serverEnvSchema = z.object({
  MONGODB_URI: z
    .string()
    .min(1)
    .default("mongodb://127.0.0.1:27017/unjanigram"),
  MONGODB_DB_NAME: z.string().min(1).default("unjanigram"),
  REDIS_ENABLED: z
    .enum(["true", "false"])
    .default("false")
    .transform((value) => value === "true"),
  REDIS_HOST: z.string().trim().optional(),
  REDIS_PORT: z.coerce.number().int().positive().optional(),
  REDIS_USERNAME: z.string().trim().default("default"),
  REDIS_PASSWORD: z.string().optional(),
  NEXT_PUBLIC_APP_NAME: z.string().min(1).default("UnjaniGram"),
});

export type ServerEnv = z.infer<typeof serverEnvSchema>;

let cachedEnv: ServerEnv | null = null;

export function getServerEnv(): ServerEnv {
  if (cachedEnv) return cachedEnv;

  const parsed = serverEnvSchema.safeParse({
    MONGODB_URI: process.env.MONGODB_URI,
    MONGODB_DB_NAME: process.env.MONGODB_DB_NAME,
    REDIS_ENABLED: process.env.REDIS_ENABLED,
    REDIS_HOST: process.env.REDIS_HOST || undefined,
    REDIS_PORT: process.env.REDIS_PORT || undefined,
    REDIS_USERNAME: process.env.REDIS_USERNAME || undefined,
    REDIS_PASSWORD: process.env.REDIS_PASSWORD || undefined,
    NEXT_PUBLIC_APP_NAME: process.env.NEXT_PUBLIC_APP_NAME,
  });

  if (!parsed.success) {
    const formatted = parsed.error.issues
      .map((issue) => `${issue.path.join(".")}: ${issue.message}`)
      .join("; ");
    throw new Error(`Konfigurasi environment server tidak valid: ${formatted}`);
  }

  cachedEnv = parsed.data;
  return cachedEnv;
}

export function isRedisConfigured(env: ServerEnv = getServerEnv()): boolean {
  return Boolean(env.REDIS_ENABLED && env.REDIS_HOST && env.REDIS_PORT);
}
