import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { DEFAULT_AVATAR } from '../types/avatar.ts';
import {
  auditProfileDocument,
  buildSafeMigratedProfile,
  createBackupManifest,
} from './profileMigration.ts';

function makeValidProfile(overrides: Record<string, unknown> = {}) {
  const now = '2026-12-13T20:00:00.000Z';
  return {
    userId: 'user_abc123',
    name: 'Kaito Shinobi',
    tag: '#TC-4821',
    rank: 'B',
    xp: 1450,
    tacoCoins: 2340,
    regionId: 'region_neo_taco_prime',
    currentDistrictId: 'district_commerce',
    status: 'En mission',
    title: 'Gardien du Marché',
    clan: 'Aube Cyber',
    bio: 'Vétéran de Neo-Taco Prime.',
    avatar: { ...DEFAULT_AVATAR },
    position: { x: 6, y: 9 },
    createdAt: now,
    updatedAt: now,
    ...overrides,
  };
}

describe('profileMigration — Audit de compatibilité & migration sans perte', () => {
  it('valide un profil conforme aux 16 champs sans nécessiter de migration', () => {
    const raw = makeValidProfile();
    const audit = auditProfileDocument('user_abc123', raw);
    assert.equal(audit.compatible, true);
    assert.deepEqual(audit.blockingIssues, []);

    const plan = buildSafeMigratedProfile('user_abc123', raw);
    assert.equal(plan.needsMigration, false);
    assert.equal(plan.requiresManualReview, false);
  });

  it('détecte les champs manquants, les champs non autorisés, un nom > 32 car. et une position hors limites', () => {
    const legacy = makeValidProfile({
      name: 'Jean-Christophe de la Montagne-Verte Extra Long',
      position: { x: 25, y: -3 },
      legacyFlag: 'old_v0',
    });
    delete (legacy as Record<string, unknown>).bio;
    delete (legacy as Record<string, unknown>).clan;

    const audit = auditProfileDocument('user_abc123', legacy);
    assert.equal(audit.compatible, false);
    assert.deepEqual(audit.missingKeys.sort(), ['bio', 'clan']);
    assert.deepEqual(audit.extraKeys, ['legacyFlag']);
    assert.ok(audit.blockingIssues.length >= 4);
  });

  it('migre un profil hérité en préservant strictement xp, rank et tacoCoins sans aucun avantage économique', () => {
    const legacy: Record<string, unknown> = makeValidProfile({
      name: '  Sora de la Citadelle Interminable 999  ',
      rank: 'A',
      xp: 4820.9, // flottant hérité : doit être tronqué vers le bas, jamais arrondi au-dessus
      tacoCoins: 3100.7,
      position: { x: 19, y: -4 },
      avatar: { gender: 'shonen', hairColor: 'invalid_color' },
      legacyExtraField: { note: 'a archiver' },
    });
    delete legacy.bio;
    delete legacy.title;

    const plan = buildSafeMigratedProfile('user_abc123', legacy, '2026-12-13T23:30:00.000Z');
    assert.equal(plan.needsMigration, true);
    assert.equal(plan.requiresManualReview, false);
    assert.ok(plan.after);
    assert.equal(plan.postMigrationAudit?.compatible, true);

    // Préservation stricte de la progression et de l'économie (aucun bonus, aucune perte entière)
    assert.equal(plan.after.rank, 'A');
    assert.equal(plan.after.xp, 4820);
    assert.equal(plan.after.tacoCoins, 3100);

    // Normalisation structurelle
    assert.ok(plan.after.name.length <= 32);
    assert.deepEqual(plan.after.position, { x: 13, y: 0 });
    assert.equal(plan.after.bio, '');
    assert.equal(plan.after.title, 'Citoyen Éveillé');

    // Champ inconnu archivé dans la sauvegarde pour retour arrière
    assert.deepEqual(plan.archivedExtraFields, { legacyExtraField: { note: 'a archiver' } });
  });

  it('bloque la migration automatique et exige une revue manuelle si xp, rank ou tacoCoins sont manquants ou corrompus', () => {
    const corrupted = makeValidProfile({ xp: -50, rank: 'INVALID' });
    const plan = buildSafeMigratedProfile('user_abc123', corrupted);
    assert.equal(plan.needsMigration, true);
    assert.equal(plan.requiresManualReview, true);
    assert.equal(plan.after, null);
    assert.ok(plan.manualReviewReasons.length >= 2);
  });

  it('génère un manifeste de sauvegarde complet permettant un retour arrière exact', () => {
    const validPlan = buildSafeMigratedProfile('u_ok', makeValidProfile({ userId: 'u_ok' }));
    const legacy = makeValidProfile({ userId: 'u_old', extraNote: 'keep-in-backup' });
    const migratedPlan = buildSafeMigratedProfile('u_old', legacy);

    const manifest = createBackupManifest(
      'gen-lang-client-0039475473',
      'ai-studio-worldtaco-88ad8ad1-5071-4f96-b45f-4abda6127e7f',
      [validPlan, migratedPlan],
      '2026-12-13T23:35:00.000Z'
    );

    assert.equal(manifest.projectId, 'gen-lang-client-0039475473');
    assert.equal(manifest.databaseId, 'ai-studio-worldtaco-88ad8ad1-5071-4f96-b45f-4abda6127e7f');
    assert.equal(manifest.documentCount, 1);
    assert.equal(manifest.records[0].docId, 'u_old');
    assert.deepEqual(manifest.records[0].rawBefore, legacy);
  });
});
