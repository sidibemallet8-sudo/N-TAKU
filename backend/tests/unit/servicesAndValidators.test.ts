import assert from 'node:assert/strict';
import test from 'node:test';
import { EconomyService } from '../../src/services/economy.service.js';
import { GameEventsService } from '../../src/services/gameEvents.service.js';
import { HealthService } from '../../src/services/health.service.js';
import { ProfileService } from '../../src/services/profile.service.js';
import {
  ProgressionService,
  computeRankFromXp,
} from '../../src/services/progression.service.js';
import { ConflictError, ForbiddenError, NotImplementedError, ValidationError } from '../../src/utils/errors.js';
import { buildSampleProfile, createMockFirebaseClients } from '../helpers/mockFirebase.js';

test('computeRankFromXp handles every civic rank threshold E -> S and never downgrades', () => {
  assert.equal(computeRankFromXp(0, 'E'), 'E');
  assert.equal(computeRankFromXp(199, 'E'), 'E');
  assert.equal(computeRankFromXp(200, 'E'), 'D');
  assert.equal(computeRankFromXp(500, 'D'), 'C');
  assert.equal(computeRankFromXp(1200, 'C'), 'B');
  assert.equal(computeRankFromXp(2500, 'B'), 'A');
  assert.equal(computeRankFromXp(5000, 'A'), 'S');
  // Monotonic safeguard: existing higher rank is preserved
  assert.equal(computeRankFromXp(100, 'C'), 'C');
});

test('HealthService confirms named Firestore database connectivity and detects outages', async () => {
  const { clients } = createMockFirebaseClients({
    initialDocs: { 'test/connection': { ok: true } },
  });
  const healthService = new HealthService(clients);
  const okStatus = await healthService.checkFirebaseHealth('Bearer valid-token-player-1');

  assert.equal(okStatus.status, 'ok');
  assert.equal(okStatus.usesNamedDatabase, true);
  assert.equal(okStatus.firestore.reachable, true);
  assert.equal(okStatus.firestore.probeExists, true);
  assert.equal(okStatus.auth.tokenChecked, true);
  assert.equal(okStatus.auth.tokenValid, true);

  const { clients: brokenClients } = createMockFirebaseClients({ failReads: true });
  const degradedStatus = await new HealthService(brokenClients).checkFirebaseHealth();
  assert.equal(degradedStatus.status, 'degraded');
  assert.equal(degradedStatus.firestore.reachable, false);
});

test('ProfileService enforces UID coherence and rejects protected economic fields', async () => {
  const profile = buildSampleProfile({ userId: 'player_uid_001' });
  const corrupted = buildSampleProfile({ userId: 'other_uid_999' });

  const { clients } = createMockFirebaseClients({
    initialDocs: {
      'player_profiles/player_uid_001': profile as unknown as Record<string, unknown>,
      'player_profiles/player_uid_002': corrupted as unknown as Record<string, unknown>,
    },
  });

  const service = new ProfileService(clients.db);

  const own = await service.getAuthenticatedProfile('player_uid_001', 'player_uid_001');
  assert.equal(own.uidVerified, true);
  assert.equal(own.schemaCompatible, true);
  assert.equal(own.profile.tacoCoins, 500);

  await assert.rejects(
    () => service.getAuthenticatedProfile('player_uid_001', 'player_uid_002'),
    (err: unknown) => err instanceof ForbiddenError && err.code === 'UID_MISMATCH'
  );

  await assert.rejects(
    () => service.getAuthenticatedProfile('player_uid_002'),
    (err: unknown) => err instanceof ConflictError && err.code === 'PROFILE_UID_MISMATCH'
  );

  assert.throws(
    () => service.assertNoProtectedClientFields({ bio: 'ok', tacoCoins: 99999, rank: 'S' }),
    (err: unknown) => err instanceof ForbiddenError && err.code === 'PROTECTED_FIELDS_FORBIDDEN'
  );
});

test('ProgressionService blocks live mutations by default and executes atomic idempotent mock transaction when enabled in test', async () => {
  const profile = buildSampleProfile({ userId: 'player_uid_001', xp: 150, rank: 'E', tacoCoins: 500 });
  const { clients, store } = createMockFirebaseClients({
    initialDocs: {
      'player_profiles/player_uid_001': profile as unknown as Record<string, unknown>,
    },
  });

  const lockedService = new ProgressionService(clients.db);
  assert.equal(lockedService.isMutationsEnabled(), false);

  await assert.rejects(
    () =>
      lockedService.applyProgressionDelta('player_uid_001', {
        targetUserId: 'player_uid_001',
        xpDelta: 80,
        tacoCoinsDelta: 100,
        reason: 'quest_reward',
        idempotencyKey: 'quest-key-0001',
      }),
    (err: unknown) => err instanceof NotImplementedError && err.code === 'PROGRESSION_MUTATIONS_DISABLED'
  );

  // Verify isolated atomic transaction + idempotency in test mode only
  const testTxService = new ProgressionService(clients.db, { mutationsEnabled: true });
  const first = await testTxService.applyProgressionDelta('player_uid_001', {
    targetUserId: 'player_uid_001',
    xpDelta: 80,
    tacoCoinsDelta: 100,
    reason: 'quest_reward',
    idempotencyKey: 'quest-key-0001',
  });
  assert.equal(first.idempotentReplay, false);
  assert.equal(first.calculation.newXp, 230);
  assert.equal(first.calculation.computedRank, 'D');
  assert.equal(first.calculation.rankChanged, true);
  assert.equal(store.get('player_profiles/player_uid_001')?.tacoCoins, 600);

  // Replaying with the same idempotency key must NOT double-credit
  const replay = await testTxService.applyProgressionDelta('player_uid_001', {
    targetUserId: 'player_uid_001',
    xpDelta: 80,
    tacoCoinsDelta: 100,
    reason: 'quest_reward',
    idempotencyKey: 'quest-key-0001',
  });
  assert.equal(replay.idempotentReplay, true);
  assert.equal(store.get('player_profiles/player_uid_001')?.xp, 230);
  assert.equal(store.get('player_profiles/player_uid_001')?.tacoCoins, 600);
});

test('EconomyService enforces balance checks, blocks live mutations by default, and executes atomic mock transaction', async () => {
  const profile = buildSampleProfile({ userId: 'player_uid_001', tacoCoins: 500 });
  const { clients, store } = createMockFirebaseClients({
    initialDocs: {
      'player_profiles/player_uid_001': profile as unknown as Record<string, unknown>,
    },
  });

  const lockedService = new EconomyService(clients.db);
  assert.equal(lockedService.isMutationsEnabled(), false);

  // Rejects debit larger than balance
  assert.throws(
    () =>
      lockedService.validateTransactionContract('player_uid_001', profile, {
        targetUserId: 'player_uid_001',
        kind: 'debit',
        amount: 750,
        reason: 'market_purchase',
        referenceId: 'item_katana_01',
        idempotencyKey: 'buy-key-0001',
      }),
    (err: unknown) => err instanceof ConflictError && err.code === 'INSUFFICIENT_TACOCOINS'
  );

  // Default Phase 3.3 mode refuses live execution
  await assert.rejects(
    () =>
      lockedService.executeAtomicTransaction('player_uid_001', {
        targetUserId: 'player_uid_001',
        kind: 'debit',
        amount: 150,
        reason: 'market_purchase',
        referenceId: 'item_katana_01',
        idempotencyKey: 'buy-key-0002',
      }),
    (err: unknown) => err instanceof NotImplementedError && err.code === 'ECONOMY_MUTATIONS_DISABLED'
  );

  // Isolated atomic transaction test on in-memory store
  const testTxService = new EconomyService(clients.db, { mutationsEnabled: true });
  const tx1 = await testTxService.executeAtomicTransaction('player_uid_001', {
    targetUserId: 'player_uid_001',
    kind: 'debit',
    amount: 150,
    reason: 'market_purchase',
    referenceId: 'item_katana_01',
    idempotencyKey: 'buy-key-0002',
  });
  assert.equal(tx1.idempotentReplay, false);
  assert.equal(tx1.balanceBefore, 500);
  assert.equal(tx1.balanceAfter, 350);
  assert.equal(store.get('player_profiles/player_uid_001')?.tacoCoins, 350);

  // Replay with same idempotency key does NOT double-debit
  const txReplay = await testTxService.executeAtomicTransaction('player_uid_001', {
    targetUserId: 'player_uid_001',
    kind: 'debit',
    amount: 150,
    reason: 'market_purchase',
    referenceId: 'item_katana_01',
    idempotencyKey: 'buy-key-0002',
  });
  assert.equal(txReplay.idempotentReplay, true);
  assert.equal(store.get('player_profiles/player_uid_001')?.tacoCoins, 350);
});

test('GameEventsService reads world_events and enforces anti-replay timestamp window', async () => {
  const profile = buildSampleProfile({ userId: 'player_uid_001' });
  const { clients } = createMockFirebaseClients({
    initialDocs: {
      'world_events/evt_01': {
        title: 'Tournoi de Neo Taco',
        type: 'tournament',
        districtId: 'district_combat',
        description: 'Grand tournoi mensuel',
        active: true,
      },
      'world_events/evt_02': {
        title: 'Marché Nocturne',
        type: 'festival',
        districtId: 'district_commerce',
        description: 'Foire commerciale',
        active: false,
      },
    },
  });

  const service = new GameEventsService(clients.db);
  const activeEvents = await service.listWorldEvents({ activeOnly: true, limit: 10 });
  assert.equal(activeEvents.length, 1);
  assert.equal(activeEvents[0]?.id, 'evt_01');

  const now = Date.parse('2026-12-14T12:00:00.000Z');
  const accepted = service.validateGameActionEvent(
    'player_uid_001',
    profile,
    {
      eventType: 'district_visit',
      regionId: 'region_neo_taco_prime',
      districtId: 'district_commerce',
      position: { x: 4.4, y: 8.6 },
      clientTimestamp: '2026-12-14T11:59:50.000Z',
      idempotencyKey: 'evt-key-0001',
    },
    now
  );
  assert.equal(accepted.acceptedForContract, true);
  assert.deepEqual(accepted.normalizedEvent.position, { x: 4, y: 9 });

  // Stale timestamp (> 30s) must be rejected
  assert.throws(
    () =>
      service.validateGameActionEvent(
        'player_uid_001',
        profile,
        {
          eventType: 'district_visit',
          regionId: 'region_neo_taco_prime',
          districtId: 'district_commerce',
          position: { x: 4, y: 8 },
          clientTimestamp: '2026-12-14T11:58:00.000Z',
          idempotencyKey: 'evt-key-0002',
        },
        now
      ),
    (err: unknown) => err instanceof ValidationError
  );
});
