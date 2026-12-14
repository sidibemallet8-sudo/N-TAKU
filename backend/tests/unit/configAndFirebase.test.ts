import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import { pathToFileURL } from 'node:url';
import { deleteApp } from 'firebase-admin/app';
import {
  EXPECTED_FIRESTORE_DATABASE_ID,
  EXPECTED_PROJECT_ID,
  loadBackendEnv,
  loadConfig,
  normalizePrivateKey,
  parseCorsOrigins,
  resolveBackendEnvPath,
} from '../../src/config/env.js';
import {
  getAppByNameForTest,
  initializeFirebaseAdmin,
} from '../../src/config/firebase.js';
import { sanitizeValue } from '../../src/utils/logger.js';

function generateEphemeralTestPem(): string {
  const { privateKey } = crypto.generateKeyPairSync('rsa', {
    modulusLength: 2048,
    privateKeyEncoding: { type: 'pkcs8', format: 'pem' },
    publicKeyEncoding: { type: 'spki', format: 'pem' },
  });
  return privateKey;
}

test('loadConfig validates required env vars and normalizes escaped PEM newlines', () => {
  const ephemeralPem = generateEphemeralTestPem();
  const escapedPem = `"${ephemeralPem.replace(/\n/g, '\\n')}"`;

  const config = loadConfig({
    NODE_ENV: 'test',
    PORT: '8085',
    CORS_ORIGINS: 'http://localhost:3000, https://worldtaco.example',
    FIREBASE_PROJECT_ID: EXPECTED_PROJECT_ID,
    FIRESTORE_DATABASE_ID: EXPECTED_FIRESTORE_DATABASE_ID,
    FIREBASE_CLIENT_EMAIL: 'firebase-adminsdk-test@gen-lang-client-0039475473.iam.gserviceaccount.com',
    FIREBASE_PRIVATE_KEY: escapedPem,
  });

  assert.equal(config.port, 8085);
  assert.equal(config.firebaseProjectId, EXPECTED_PROJECT_ID);
  assert.equal(config.firestoreDatabaseId, EXPECTED_FIRESTORE_DATABASE_ID);
  assert.deepEqual(config.corsOrigins, ['http://localhost:3000', 'https://worldtaco.example']);
  assert.ok(config.firebasePrivateKey.includes('\n'));
  assert.ok(config.firebasePrivateKey.startsWith('-----BEGIN PRIVATE KEY-----'));
});

test('loadConfig rejects implicit or explicit (default) Firestore database ID', () => {
  const ephemeralPem = generateEphemeralTestPem();
  assert.throws(
    () =>
      loadConfig({
        FIREBASE_PROJECT_ID: EXPECTED_PROJECT_ID,
        FIRESTORE_DATABASE_ID: '(default)',
        FIREBASE_CLIENT_EMAIL: 'bot@example.iam.gserviceaccount.com',
        FIREBASE_PRIVATE_KEY: ephemeralPem,
      }),
    /\(default\)/
  );
});

test('parseCorsOrigins rejects wildcard * and invalid URLs', () => {
  assert.throws(() => parseCorsOrigins('*'), /wildcard/i);
  assert.throws(() => parseCorsOrigins('https://ok.example,*'), /wildcard/i);
  assert.throws(() => parseCorsOrigins('not-a-url'), /invalide/i);
  assert.throws(() => parseCorsOrigins('ftp://files.example'), /Protocole/i);
});

test('normalizePrivateKey preserves exact PEM bytes across LF, CRLF, escaped newlines, quotes, and BOM', () => {
  const originalPem = generateEphemeralTestPem().trim();
  const withLiteralCrlf = originalPem.replace(/\n/g, '\r\n');
  const withEscapedLfQuoted = `"${originalPem.replace(/\n/g, '\\n')}"`;
  const withEscapedCrlfQuoted = `'${originalPem.replace(/\n/g, '\\r\\n')}'`;
  const withBomAndCrlf = `\uFEFF"${originalPem.replace(/\n/g, '\\r\\n')}"\r\n`;

  assert.equal(normalizePrivateKey(originalPem), originalPem);
  assert.equal(normalizePrivateKey(withLiteralCrlf), originalPem);
  assert.equal(normalizePrivateKey(withEscapedLfQuoted), originalPem);
  assert.equal(normalizePrivateKey(withEscapedCrlfQuoted), originalPem);
  assert.equal(normalizePrivateKey(withBomAndCrlf), originalPem);
});

test('resolveBackendEnvPath and loadBackendEnv resolve backend/.env independently of process.cwd()', () => {
  const resolved = resolveBackendEnvPath();
  assert.equal(path.basename(resolved), '.env');
  assert.equal(path.basename(path.dirname(resolved)), 'backend');

  // Verify compiled dist/config/env.js also resolves to the exact same backend/.env
  const simulatedDistUrl = pathToFileURL(
    path.join(path.dirname(resolved), 'dist', 'config', 'env.js')
  ).href;
  assert.equal(resolveBackendEnvPath(simulatedDistUrl), resolved);

  // Verify loading a CRLF-formatted .env file via explicit path
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'wt-env-test-'));
  const tmpEnvFile = path.join(tmpDir, '.env');
  const markerKey = 'WORLD_TACO_TEST_CRLF_MARKER';
  const previousValue = process.env[markerKey];
  delete process.env[markerKey];

  try {
    fs.writeFileSync(tmpEnvFile, `${markerKey}=windows_crlf_ok\r\n`, 'utf8');
    const result = loadBackendEnv(tmpEnvFile);
    assert.equal(result.loaded, true);
    assert.equal(result.envPath, tmpEnvFile);
    assert.equal(process.env[markerKey], 'windows_crlf_ok');
  } finally {
    if (previousValue === undefined) {
      delete process.env[markerKey];
    } else {
      process.env[markerKey] = previousValue;
    }
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});

test('initializeFirebaseAdmin initializes named Firestore DB with preferRest and refuses (default)', async () => {
  const ephemeralPem = generateEphemeralTestPem();
  const appName = `test-init-${crypto.randomUUID()}`;

  assert.throws(
    () =>
      initializeFirebaseAdmin(
        {
          firebaseProjectId: EXPECTED_PROJECT_ID,
          firestoreDatabaseId: '(default)',
          firebaseClientEmail: 'firebase-adminsdk-test@gen-lang-client-0039475473.iam.gserviceaccount.com',
          firebasePrivateKey: ephemeralPem,
        },
        { appName: `${appName}-invalid` }
      ),
    /\(default\)/
  );

  const clients = initializeFirebaseAdmin(
    {
      firebaseProjectId: EXPECTED_PROJECT_ID,
      firestoreDatabaseId: EXPECTED_FIRESTORE_DATABASE_ID,
      firebaseClientEmail: 'firebase-adminsdk-test@gen-lang-client-0039475473.iam.gserviceaccount.com',
      firebasePrivateKey: ephemeralPem,
    },
    { appName }
  );

  assert.equal(clients.projectId, EXPECTED_PROJECT_ID);
  assert.equal(clients.databaseId, EXPECTED_FIRESTORE_DATABASE_ID);
  assert.equal(clients.db.databaseId, EXPECTED_FIRESTORE_DATABASE_ID);
  assert.equal(clients.preferRestConfigured, true);
  assert.equal(typeof clients.auth.verifyIdToken, 'function');

  // Re-initializing the same app name must be idempotent (no duplicate app error)
  const clientsAgain = initializeFirebaseAdmin(
    {
      firebaseProjectId: EXPECTED_PROJECT_ID,
      firestoreDatabaseId: EXPECTED_FIRESTORE_DATABASE_ID,
      firebaseClientEmail: 'firebase-adminsdk-test@gen-lang-client-0039475473.iam.gserviceaccount.com',
      firebasePrivateKey: ephemeralPem,
    },
    { appName }
  );
  assert.equal(clientsAgain.databaseId, EXPECTED_FIRESTORE_DATABASE_ID);

  const app = getAppByNameForTest(appName);
  if (app) {
    await deleteApp(app);
  }
});

test('logger sanitizeValue redacts private keys, tokens, and emails', () => {
  const sanitized = sanitizeValue({
    FIREBASE_PRIVATE_KEY: '-----BEGIN PRIVATE KEY-----\nSECRET\n-----END PRIVATE KEY-----',
    authorization: 'Bearer eyJhbGciOiJSUzI1NiJ9.secret',
    client_email: 'admin@project.iam.gserviceaccount.com',
    safeField: 'world-taco',
    nested: {
      rawPem: '-----BEGIN PRIVATE KEY-----\nFAKE',
    },
  }) as Record<string, unknown>;

  assert.equal(sanitized.FIREBASE_PRIVATE_KEY, '[REDACTED]');
  assert.equal(sanitized.authorization, '[REDACTED]');
  assert.equal(sanitized.client_email, '[REDACTED]');
  assert.equal(sanitized.safeField, 'world-taco');
  assert.deepEqual(sanitized.nested, { rawPem: '[REDACTED]' });
});
