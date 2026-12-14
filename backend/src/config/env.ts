import path from 'node:path';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';
import { z } from 'zod';

export const EXPECTED_PROJECT_ID = 'gen-lang-client-0039475473';
export const EXPECTED_FIRESTORE_DATABASE_ID =
  'ai-studio-worldtaco-88ad8ad1-5071-4f96-b45f-4abda6127e7f';

const rawEnvSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  PORT: z.coerce.number().int().min(1).max(65535).default(8080),
  CORS_ORIGINS: z.string().default('http://localhost:3000'),
  FIREBASE_PROJECT_ID: z.string().trim().min(1, 'FIREBASE_PROJECT_ID est requis.'),
  FIRESTORE_DATABASE_ID: z
    .string()
    .trim()
    .min(1, 'FIRESTORE_DATABASE_ID est requis.')
    .refine(
      (val) => val !== '(default)',
      'La base Firestore "(default)" est interdite : utilisez explicitement la base nommée.'
    ),
  FIREBASE_CLIENT_EMAIL: z
    .string()
    .trim()
    .email('FIREBASE_CLIENT_EMAIL doit être une adresse de compte de service valide.'),
  FIREBASE_PRIVATE_KEY: z.string().min(1, 'FIREBASE_PRIVATE_KEY est requis.'),
  RATE_LIMIT_WINDOW_MS: z.coerce.number().int().min(1000).max(3_600_000).default(60_000),
  RATE_LIMIT_MAX_REQUESTS: z.coerce.number().int().min(1).max(10_000).default(60),
  TRUST_PROXY: z.coerce.number().int().min(0).max(10).default(0),
});

export interface BackendConfig {
  nodeEnv: 'development' | 'test' | 'production';
  port: number;
  corsOrigins: string[];
  firebaseProjectId: string;
  firestoreDatabaseId: string;
  firebaseClientEmail: string;
  firebasePrivateKey: string;
  rateLimitWindowMs: number;
  rateLimitMaxRequests: number;
  trustProxy: number;
}

/**
 * Resolves `backend/.env` explicitly relative to this module's location
 * (`src/config/env.ts` or compiled `dist/config/env.js`), making `.env`
 * loading independent of `process.cwd()` on Windows 10 and Unix.
 */
export function resolveBackendEnvPath(fromModuleUrl: string = import.meta.url): string {
  const moduleDir = path.dirname(fileURLToPath(fromModuleUrl));
  return path.resolve(moduleDir, '..', '..', '.env');
}

export function loadBackendEnv(envFilePath: string = resolveBackendEnvPath()): {
  envPath: string;
  loaded: boolean;
} {
  const result = dotenv.config({ path: envFilePath });
  return {
    envPath: envFilePath,
    loaded: !result.error,
  };
}

export function normalizePrivateKey(rawKey: string): string {
  const withoutBom = rawKey.replace(/^\uFEFF/, '').trim();
  const unwrapped =
    (withoutBom.startsWith('"') && withoutBom.endsWith('"')) ||
    (withoutBom.startsWith("'") && withoutBom.endsWith("'"))
      ? withoutBom.slice(1, -1)
      : withoutBom;
  return unwrapped
    .replace(/\\r\\n/g, '\n')
    .replace(/\\n/g, '\n')
    .replace(/\\r/g, '\n')
    .replace(/\r\n/g, '\n')
    .replace(/\r/g, '\n');
}

export function parseCorsOrigins(raw: string): string[] {
  const origins = raw
    .split(',')
    .map((entry) => entry.trim())
    .filter((entry) => entry.length > 0);

  if (origins.length === 0) {
    throw new Error('CORS_ORIGINS doit contenir au moins une origine autorisée explicite.');
  }

  for (const origin of origins) {
    if (origin === '*') {
      throw new Error(
        'CORS_ORIGINS ne doit pas contenir "*" (wildcard interdit sur les endpoints authentifiés).'
      );
    }
    let parsed: URL;
    try {
      parsed = new URL(origin);
    } catch {
      throw new Error(`Origine CORS invalide : "${origin}".`);
    }
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
      throw new Error(`Protocole CORS non supporté pour "${origin}".`);
    }
  }

  return Array.from(new Set(origins));
}

export function loadConfig(env: NodeJS.ProcessEnv = process.env): BackendConfig {
  const parsed = rawEnvSchema.safeParse(env);
  if (!parsed.success) {
    const issueSummary = parsed.error.issues
      .map((issue) => `${issue.path.join('.') || 'env'}: ${issue.message}`)
      .join('; ');
    throw new Error(`Configuration environnement invalide : ${issueSummary}`);
  }

  const normalizedKey = normalizePrivateKey(parsed.data.FIREBASE_PRIVATE_KEY);
  if (
    !normalizedKey.includes('-----BEGIN PRIVATE KEY-----') ||
    !normalizedKey.includes('-----END PRIVATE KEY-----')
  ) {
    throw new Error(
      'FIREBASE_PRIVATE_KEY ne présente pas un format PEM valide (BEGIN/END PRIVATE KEY).'
    );
  }

  const corsOrigins = parseCorsOrigins(parsed.data.CORS_ORIGINS);

  return {
    nodeEnv: parsed.data.NODE_ENV,
    port: parsed.data.PORT,
    corsOrigins,
    firebaseProjectId: parsed.data.FIREBASE_PROJECT_ID,
    firestoreDatabaseId: parsed.data.FIRESTORE_DATABASE_ID,
    firebaseClientEmail: parsed.data.FIREBASE_CLIENT_EMAIL,
    firebasePrivateKey: normalizedKey,
    rateLimitWindowMs: parsed.data.RATE_LIMIT_WINDOW_MS,
    rateLimitMaxRequests: parsed.data.RATE_LIMIT_MAX_REQUESTS,
    trustProxy: parsed.data.TRUST_PROXY,
  };
}
