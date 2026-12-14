import { describe, it, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import {
  INITIAL_PROFILE_DEFAULTS,
  sanitizeInitialCitizenName,
  pickMutableProfileFields,
  buildConversationId,
  checkPublicChatRateLimit,
  resetPublicChatRateLimit,
} from './securityHelpers.ts';

describe('securityHelpers — Profils & initialisation', () => {
  it('définit les valeurs initiales exactes imposées par le contrat', () => {
    assert.equal(INITIAL_PROFILE_DEFAULTS.rank, 'E');
    assert.equal(INITIAL_PROFILE_DEFAULTS.xp, 50);
    assert.equal(INITIAL_PROFILE_DEFAULTS.tacoCoins, 500);
    assert.equal(INITIAL_PROFILE_DEFAULTS.regionId, 'region_neo_taco_prime');
    assert.equal(INITIAL_PROFILE_DEFAULTS.currentDistrictId, 'district_admin');
  });

  it('nettoie et borne le nom initial des citoyens', () => {
    assert.equal(sanitizeInitialCitizenName('  Kaito  '), 'Kaito');
    assert.equal(sanitizeInitialCitizenName('A'), 'Citoyen Manga');
    assert.equal(sanitizeInitialCitizenName(''), 'Citoyen Manga');
    assert.equal(sanitizeInitialCitizenName('X'.repeat(50)).length, 32);
  });

  it('filtre strictement les champs mutables et rejette rank, xp, tacoCoins et champs arbitraires', () => {
    const sanitized = pickMutableProfileFields({
      name: '  Sora Shinobi  ',
      bio: 'Explorateur de Neo-Taco',
      rank: 'S',
      xp: 99999,
      tacoCoins: 1000000,
      title: 'Empereur',
      clan: 'Admin',
      isAdmin: true,
      currentDistrictId: 'district_commerce',
      position: { x: 999, y: -5 },
    } as Record<string, unknown>);

    assert.deepEqual(Object.keys(sanitized).sort(), ['bio', 'currentDistrictId', 'name', 'position']);
    assert.equal(sanitized.name, 'Sora Shinobi');
    assert.equal(sanitized.bio, 'Explorateur de Neo-Taco');
    assert.equal(sanitized.currentDistrictId, 'district_commerce');
    assert.deepEqual(sanitized.position, { x: 13, y: 0 });
  });

  it('rejette un district invalide dans pickMutableProfileFields', () => {
    const sanitized = pickMutableProfileFields({
      currentDistrictId: 'district_hacked',
    } as Record<string, unknown>);
    assert.equal(sanitized.currentDistrictId, undefined);
  });
});

describe('securityHelpers — Messagerie privée & identifiants canoniques', () => {
  it('construit un ID canonique déterministe quel que soit l’ordre des participants', () => {
    assert.equal(buildConversationId('uid_b', 'uid_a'), 'uid_a__uid_b');
    assert.equal(buildConversationId('uid_a', 'uid_b'), 'uid_a__uid_b');
  });

  it('refuse une conversation avec soi-même ou des identifiants invalides', () => {
    assert.throws(() => buildConversationId('uid_a', 'uid_a'));
    assert.throws(() => buildConversationId('uid/bad', 'uid_b'));
    assert.throws(() => buildConversationId('', 'uid_b'));
  });
});

describe('securityHelpers — Protection anti-spam client du chat public', () => {
  beforeEach(() => {
    resetPublicChatRateLimit();
  });

  it('bloque les rafales sous l’intervalle minimal de 1.5s', () => {
    assert.equal(checkPublicChatRateLimit('u1', 'Bonjour 1', 1000).allowed, true);
    const tooFast = checkPublicChatRateLimit('u1', 'Bonjour 2', 1500);
    assert.equal(tooFast.allowed, false);
    assert.equal(checkPublicChatRateLimit('u1', 'Bonjour 2', 2600).allowed, true);
  });

  it('bloque les doublons identiques sous 5 secondes', () => {
    assert.equal(checkPublicChatRateLimit('u1', 'Même texte', 1000).allowed, true);
    const dup = checkPublicChatRateLimit('u1', 'Même texte', 3000);
    assert.equal(dup.allowed, false);
    assert.equal(checkPublicChatRateLimit('u1', 'Même texte', 6500).allowed, true);
  });

  it('limite à 5 messages maximum par fenêtre de 15 secondes', () => {
    assert.equal(checkPublicChatRateLimit('u1', 'Msg 1', 1000).allowed, true);
    assert.equal(checkPublicChatRateLimit('u1', 'Msg 2', 3000).allowed, true);
    assert.equal(checkPublicChatRateLimit('u1', 'Msg 3', 5000).allowed, true);
    assert.equal(checkPublicChatRateLimit('u1', 'Msg 4', 7000).allowed, true);
    assert.equal(checkPublicChatRateLimit('u1', 'Msg 5', 9000).allowed, true);

    const sixth = checkPublicChatRateLimit('u1', 'Msg 6', 11000);
    assert.equal(sixth.allowed, false);

    // Après expiration de la fenêtre de 15s depuis Msg 1 (1000 + 15000 = 16000)
    assert.equal(checkPublicChatRateLimit('u1', 'Msg 6', 16500).allowed, true);
  });
});
