import assert from 'node:assert/strict';
import http from 'node:http';
import type { AddressInfo } from 'node:net';
import test from 'node:test';
import { createApp } from '../../src/app.js';
import { createLogger } from '../../src/utils/logger.js';
import { buildSampleProfile, createMockFirebaseClients } from '../helpers/mockFirebase.js';

interface TestServerHandle {
  baseUrl: string;
  close: () => Promise<void>;
}

async function startTestServer(options?: {
  rateLimitMaxRequests?: number;
  failReads?: boolean;
}): Promise<TestServerHandle> {
  const { clients } = createMockFirebaseClients({
    failReads: options?.failReads ?? false,
    initialDocs: {
      'test/connection': { healthy: true },
      'player_profiles/player_uid_001': buildSampleProfile({
        userId: 'player_uid_001',
        xp: 180,
        rank: 'E',
        tacoCoins: 500,
      }) as unknown as Record<string, unknown>,
      'player_profiles/player_uid_002': buildSampleProfile({
        userId: 'player_uid_002',
        name: 'Aiko Vance',
        tag: '#TC-8899',
      }) as unknown as Record<string, unknown>,
      'world_events/evt_launch': {
        title: 'Festival de Neo Taco',
        type: 'festival',
        districtId: 'district_events',
        description: 'Célébration civique officielle.',
        active: true,
      },
    },
  });

  const app = createApp({
    firebase: clients,
    corsOrigins: ['http://localhost:3000'],
    rateLimitWindowMs: 60_000,
    rateLimitMaxRequests: options?.rateLimitMaxRequests ?? 100,
    logger: createLogger(true),
    enableProgressionMutations: false,
    enableEconomyMutations: false,
  });

  const server = http.createServer(app);
  await new Promise<void>((resolve) => {
    server.listen(0, '127.0.0.1', () => resolve());
  });
  const addr = server.address() as AddressInfo;

  return {
    baseUrl: `http://127.0.0.1:${addr.port}`,
    close: () =>
      new Promise<void>((resolve, reject) => {
        server.close((err) => (err ? reject(err) : resolve()));
      }),
  };
}

test('HTTP integration: health endpoints report runtime and named Firestore DB', async () => {
  const srv = await startTestServer();
  try {
    const res1 = await fetch(`${srv.baseUrl}/health`);
    assert.equal(res1.status, 200);
    const body1 = (await res1.json()) as { ok: boolean; data: { status: string; transport: string } };
    assert.equal(body1.ok, true);
    assert.equal(body1.data.status, 'ok');
    assert.equal(body1.data.transport, 'http-only');

    const res2 = await fetch(`${srv.baseUrl}/api/v1/health/firebase`, {
      headers: { Authorization: 'Bearer valid-token-player-1' },
    });
    assert.equal(res2.status, 200);
    const body2 = (await res2.json()) as {
      ok: boolean;
      data: { usesNamedDatabase: boolean; preferRestConfigured: boolean; auth: { tokenValid: boolean } };
    };
    assert.equal(body2.ok, true);
    assert.equal(body2.data.usesNamedDatabase, true);
    assert.equal(body2.data.preferRestConfigured, true);
    assert.equal(body2.data.auth.tokenValid, true);
  } finally {
    await srv.close();
  }
});

test('HTTP integration: degraded Firestore returns 503 on /api/v1/health/firebase', async () => {
  const srv = await startTestServer({ failReads: true });
  try {
    const res = await fetch(`${srv.baseUrl}/api/v1/health/firebase`);
    assert.equal(res.status, 503);
    const body = (await res.json()) as { data: { status: string; firestore: { reachable: boolean } } };
    assert.equal(body.data.status, 'degraded');
    assert.equal(body.data.firestore.reachable, false);
  } finally {
    await srv.close();
  }
});

test('HTTP integration: rejects unauthenticated, invalid, expired, and revoked tokens', async () => {
  const srv = await startTestServer();
  try {
    const unauth = await fetch(`${srv.baseUrl}/api/v1/profile/me`);
    assert.equal(unauth.status, 401);

    const invalid = await fetch(`${srv.baseUrl}/api/v1/profile/me`, {
      headers: { Authorization: 'Bearer fake-token' },
    });
    assert.equal(invalid.status, 401);

    const expired = await fetch(`${srv.baseUrl}/api/v1/profile/me`, {
      headers: { Authorization: 'Bearer expired-token' },
    });
    assert.equal(expired.status, 401);
    const expiredBody = (await expired.json()) as { error: { code: string } };
    assert.equal(expiredBody.error.code, 'AUTH_TOKEN_EXPIRED');

    const revoked = await fetch(`${srv.baseUrl}/api/v1/profile/me`, {
      headers: { Authorization: 'Bearer revoked-token' },
    });
    assert.equal(revoked.status, 401);
    const revokedBody = (await revoked.json()) as { error: { code: string } };
    assert.equal(revokedBody.error.code, 'AUTH_TOKEN_REVOKED');
  } finally {
    await srv.close();
  }
});

test('HTTP integration: enforces UID ownership and blocks client economic field tampering', async () => {
  const srv = await startTestServer();
  try {
    // Own profile read succeeds
    const meRes = await fetch(`${srv.baseUrl}/api/v1/profile/me`, {
      headers: { Authorization: 'Bearer valid-token-player-1' },
    });
    assert.equal(meRes.status, 200);
    const meBody = (await meRes.json()) as {
      ok: boolean;
      data: { profile: { userId: string; tacoCoins: number }; uidVerified: boolean };
    };
    assert.equal(meBody.ok, true);
    assert.equal(meBody.data.uidVerified, true);
    assert.equal(meBody.data.profile.userId, 'player_uid_001');

    // Reading another player's UID via /profile/:userId is forbidden
    const otherRes = await fetch(`${srv.baseUrl}/api/v1/profile/player_uid_002`, {
      headers: { Authorization: 'Bearer valid-token-player-1' },
    });
    assert.equal(otherRes.status, 403);
    const otherBody = (await otherRes.json()) as { error: { code: string } };
    assert.equal(otherBody.error.code, 'UID_MISMATCH');

    // Attempting to modify xp/tacoCoins/rank via PATCH is blocked with 403
    const tamperRes = await fetch(`${srv.baseUrl}/api/v1/profile/me`, {
      method: 'PATCH',
      headers: {
        Authorization: 'Bearer valid-token-player-1',
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ xp: 999999, tacoCoins: 999999, rank: 'S' }),
    });
    assert.equal(tamperRes.status, 403);
    const tamperBody = (await tamperRes.json()) as {
      error: { code: string; details?: { forbiddenFields?: string[] } };
    };
    assert.equal(tamperBody.error.code, 'PROTECTED_FIELDS_FORBIDDEN');
    assert.deepEqual(tamperBody.error.details?.forbiddenFields?.sort(), ['rank', 'tacoCoins', 'xp']);
  } finally {
    await srv.close();
  }
});

test('HTTP integration: progression, economy, and game events validate inputs and block Phase 3.3 live mutations', async () => {
  const srv = await startTestServer();
  try {
    // Progression dry-run preview succeeds (180 + 50 = 230 XP -> Rank D)
    const progVal = await fetch(`${srv.baseUrl}/api/v1/progression/validate`, {
      method: 'POST',
      headers: {
        Authorization: 'Bearer valid-token-player-1',
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        targetUserId: 'player_uid_001',
        xpDelta: 50,
        tacoCoinsDelta: 25,
        reason: 'quest_reward',
        idempotencyKey: 'prog-dryrun-0001',
      }),
    });
    assert.equal(progVal.status, 200);
    const progValBody = (await progVal.json()) as {
      data: { preview: { computedRank: string; rankChanged: boolean } };
    };
    assert.equal(progValBody.data.preview.computedRank, 'D');
    assert.equal(progValBody.data.preview.rankChanged, true);

    // Progression live mutation route stays disabled (501)
    const progApply = await fetch(`${srv.baseUrl}/api/v1/progression/apply`, {
      method: 'POST',
      headers: {
        Authorization: 'Bearer valid-token-player-1',
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        targetUserId: 'player_uid_001',
        xpDelta: 50,
        tacoCoinsDelta: 25,
        reason: 'quest_reward',
        idempotencyKey: 'prog-apply-0001',
      }),
    });
    assert.equal(progApply.status, 501);

    // Economy validation rejects insufficient funds with 409
    const ecoConflict = await fetch(`${srv.baseUrl}/api/v1/economy/validate`, {
      method: 'POST',
      headers: {
        Authorization: 'Bearer valid-token-player-1',
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        targetUserId: 'player_uid_001',
        kind: 'debit',
        amount: 999,
        reason: 'market_purchase',
        referenceId: 'item_armor_01',
        idempotencyKey: 'eco-check-0001',
      }),
    });
    assert.equal(ecoConflict.status, 409);

    // Economy live transaction stays disabled (501)
    const ecoExec = await fetch(`${srv.baseUrl}/api/v1/economy/transactions`, {
      method: 'POST',
      headers: {
        Authorization: 'Bearer valid-token-player-1',
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        targetUserId: 'player_uid_001',
        kind: 'credit',
        amount: 100,
        reason: 'quest_reward',
        referenceId: 'quest_intro',
        idempotencyKey: 'eco-exec-0001',
      }),
    });
    assert.equal(ecoExec.status, 501);

    // World events read-only listing works
    const eventsRes = await fetch(`${srv.baseUrl}/api/v1/events/world?activeOnly=true`, {
      headers: { Authorization: 'Bearer valid-token-player-1' },
    });
    assert.equal(eventsRes.status, 200);
    const eventsBody = (await eventsRes.json()) as { data: { count: number } };
    assert.equal(eventsBody.data.count, 1);

    // Validation rejects invalid payload fields (400) and malformed JSON (400)
    const badPayload = await fetch(`${srv.baseUrl}/api/v1/events/validate`, {
      method: 'POST',
      headers: {
        Authorization: 'Bearer valid-token-player-1',
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        eventType: 'district_visit',
        regionId: 'region_neo_taco_prime',
        districtId: 'district_invalid_unknown',
        position: { x: 99, y: -2 },
        clientTimestamp: new Date().toISOString(),
        idempotencyKey: 'evt-bad-0001',
      }),
    });
    assert.equal(badPayload.status, 400);

    const malformedJson = await fetch(`${srv.baseUrl}/api/v1/events/validate`, {
      method: 'POST',
      headers: {
        Authorization: 'Bearer valid-token-player-1',
        'Content-Type': 'application/json',
      },
      body: '{invalid-json',
    });
    assert.equal(malformedJson.status, 400);
    const malformedBody = (await malformedJson.json()) as { error: { code: string } };
    assert.equal(malformedBody.error.code, 'INVALID_JSON');

    // Unknown route returns clean 404 JSON
    const notFound = await fetch(`${srv.baseUrl}/api/v1/unknown-endpoint`);
    assert.equal(notFound.status, 404);
  } finally {
    await srv.close();
  }
});

test('HTTP integration: strict CORS allows configured origin and blocks disallowed origins', async () => {
  const srv = await startTestServer();
  try {
    const allowedPreflight = await fetch(`${srv.baseUrl}/api/v1/profile/me`, {
      method: 'OPTIONS',
      headers: { Origin: 'http://localhost:3000' },
    });
    assert.equal(allowedPreflight.status, 204);
    assert.equal(
      allowedPreflight.headers.get('access-control-allow-origin'),
      'http://localhost:3000'
    );

    const blockedOrigin = await fetch(`${srv.baseUrl}/api/v1/profile/me`, {
      headers: {
        Origin: 'https://evil-site.example',
        Authorization: 'Bearer valid-token-player-1',
      },
    });
    assert.equal(blockedOrigin.status, 403);
    const blockedBody = (await blockedOrigin.json()) as { error: { code: string } };
    assert.equal(blockedBody.error.code, 'CORS_ORIGIN_DENIED');
  } finally {
    await srv.close();
  }
});

test('HTTP integration: enforces HTTP rate limiting (429) while keeping /health accessible', async () => {
  const srv = await startTestServer({ rateLimitMaxRequests: 3 });
  try {
    for (let i = 0; i < 3; i += 1) {
      const r = await fetch(`${srv.baseUrl}/api/v1/profile/me`, {
        headers: { Authorization: 'Bearer valid-token-player-1' },
      });
      assert.equal(r.status, 200);
    }

    const limited = await fetch(`${srv.baseUrl}/api/v1/profile/me`, {
      headers: { Authorization: 'Bearer valid-token-player-1' },
    });
    assert.equal(limited.status, 429);
    const limitedBody = (await limited.json()) as { error: { code: string } };
    assert.equal(limitedBody.error.code, 'RATE_LIMIT_EXCEEDED');

    // /health remains exempt from rate limiting for Railway healthcheck reliability
    const health = await fetch(`${srv.baseUrl}/health`);
    assert.equal(health.status, 200);
  } finally {
    await srv.close();
  }
});
