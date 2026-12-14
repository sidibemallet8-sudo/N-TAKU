import { describe, it, before, after, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {
  initializeTestEnvironment,
  assertSucceeds,
  assertFails,
  RulesTestEnvironment,
} from '@firebase/rules-unit-testing';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  query,
  setDoc,
  updateDoc,
  where,
  writeBatch,
  setLogLevel,
} from 'firebase/firestore';
import {
  buildSafeMigratedProfile,
  createBackupManifest,
} from '../src/security/profileMigration.ts';

const PROJECT_ID = 'demo-world-taco';
const RULES_PATH = path.resolve(process.cwd(), 'firestore.rules');

const VALID_AVATAR = {
  gender: 'shonen',
  skinTone: '#f5d0b5',
  hairStyle: 'spiky',
  hairColor: '#1e293b',
  eyeStyle: 'sharp_hero',
  eyeColor: '#0ea5e9',
  outfit: 'street_haori',
  outfitColor: '#0284c7',
  accessory: 'none',
  aura: 'cyber_cyan',
};

function makeInitialProfile(uid: string, name = 'Kaito Shinobi', overrides: Record<string, unknown> = {}) {
  const now = new Date().toISOString();
  return {
    userId: uid,
    name,
    tag: '#TC-4242',
    rank: 'E',
    xp: 50,
    tacoCoins: 500,
    regionId: 'region_neo_taco_prime',
    currentDistrictId: 'district_admin',
    status: 'En exploration',
    title: 'Citoyen Éveillé',
    clan: 'Indépendant',
    bio: 'Nouveau citoyen de Neo-Taco Prime.',
    avatar: VALID_AVATAR,
    position: { x: 7, y: 7 },
    createdAt: now,
    updatedAt: now,
    ...overrides,
  };
}

function makePresence(uid: string, name = 'Kaito Shinobi', overrides: Record<string, unknown> = {}) {
  return {
    userId: uid,
    name,
    rank: 'E',
    regionId: 'region_neo_taco_prime',
    districtId: 'district_admin',
    avatar: VALID_AVATAR,
    position: { x: 7, y: 7 },
    status: 'En exploration',
    lastPing: new Date().toISOString(),
    ...overrides,
  };
}

function makePublicMessage(
  id: string,
  senderId: string,
  senderName = 'Kaito Shinobi',
  overrides: Record<string, unknown> = {}
) {
  return {
    id,
    regionId: 'region_neo_taco_prime',
    districtId: 'district_admin',
    senderId,
    senderName,
    senderRank: 'E',
    content: 'Salut les citoyens de Neo-Taco Prime !',
    createdAt: new Date().toISOString(),
    ...overrides,
  };
}

let testEnv: RulesTestEnvironment;

before(async () => {
  setLogLevel('error');
  const rules = fs.readFileSync(RULES_PATH, 'utf8');
  testEnv = await initializeTestEnvironment({
    projectId: PROJECT_ID,
    firestore: {
      host: '127.0.0.1',
      port: 8080,
      rules,
    },
  });
});

after(async () => {
  if (testEnv) {
    await testEnv.cleanup();
  }
});

beforeEach(async () => {
  await testEnv.clearFirestore();
});

async function seedProfile(uid: string, name: string, overrides: Record<string, unknown> = {}) {
  await testEnv.withSecurityRulesDisabled(async (ctx) => {
    const db = ctx.firestore();
    await setDoc(doc(db, 'player_profiles', uid), makeInitialProfile(uid, name, overrides));
  });
}

describe('Firestore Rules — 1. Profils joueurs (player_profiles)', () => {
  it('autorise une création initiale valide (rang E, 50 XP, 500 Taco Coins)', async () => {
    const aliceDb = testEnv.authenticatedContext('alice_uid').firestore();
    await assertSucceeds(
      setDoc(doc(aliceDb, 'player_profiles', 'alice_uid'), makeInitialProfile('alice_uid', 'Alice'))
    );
  });

  it('refuse la création avec 10000 XP', async () => {
    const aliceDb = testEnv.authenticatedContext('alice_uid').firestore();
    await assertFails(
      setDoc(
        doc(aliceDb, 'player_profiles', 'alice_uid'),
        makeInitialProfile('alice_uid', 'Alice', { xp: 10000 })
      )
    );
  });

  it('refuse la création avec le rang S', async () => {
    const aliceDb = testEnv.authenticatedContext('alice_uid').firestore();
    await assertFails(
      setDoc(
        doc(aliceDb, 'player_profiles', 'alice_uid'),
        makeInitialProfile('alice_uid', 'Alice', { rank: 'S' })
      )
    );
  });

  it('refuse la création avec 100000 Taco Coins', async () => {
    const aliceDb = testEnv.authenticatedContext('alice_uid').firestore();
    await assertFails(
      setDoc(
        doc(aliceDb, 'player_profiles', 'alice_uid'),
        makeInitialProfile('alice_uid', 'Alice', { tacoCoins: 100000 })
      )
    );
  });

  it('refuse la création avec un champ non autorisé', async () => {
    const aliceDb = testEnv.authenticatedContext('alice_uid').firestore();
    await assertFails(
      setDoc(
        doc(aliceDb, 'player_profiles', 'alice_uid'),
        makeInitialProfile('alice_uid', 'Alice', { isAdmin: true })
      )
    );
  });

  it('refuse la modification client de xp', async () => {
    await seedProfile('alice_uid', 'Alice');
    const aliceDb = testEnv.authenticatedContext('alice_uid').firestore();
    await assertFails(
      updateDoc(doc(aliceDb, 'player_profiles', 'alice_uid'), {
        xp: 9999,
        updatedAt: new Date().toISOString(),
      })
    );
  });

  it('refuse la modification client du rank', async () => {
    await seedProfile('alice_uid', 'Alice');
    const aliceDb = testEnv.authenticatedContext('alice_uid').firestore();
    await assertFails(
      updateDoc(doc(aliceDb, 'player_profiles', 'alice_uid'), {
        rank: 'S',
        updatedAt: new Date().toISOString(),
      })
    );
  });

  it('refuse la modification client des tacoCoins', async () => {
    await seedProfile('alice_uid', 'Alice');
    const aliceDb = testEnv.authenticatedContext('alice_uid').firestore();
    await assertFails(
      updateDoc(doc(aliceDb, 'player_profiles', 'alice_uid'), {
        tacoCoins: 99999,
        updatedAt: new Date().toISOString(),
      })
    );
  });

  it("refuse la modification du profil d'un autre joueur", async () => {
    await seedProfile('alice_uid', 'Alice');
    const bobDb = testEnv.authenticatedContext('bob_uid').firestore();
    await assertFails(
      updateDoc(doc(bobDb, 'player_profiles', 'alice_uid'), {
        bio: 'Piraté par Bob',
        updatedAt: new Date().toISOString(),
      })
    );
  });

  it('autorise la modification légitime de la bio', async () => {
    await seedProfile('alice_uid', 'Alice');
    const aliceDb = testEnv.authenticatedContext('alice_uid').firestore();
    await assertSucceeds(
      updateDoc(doc(aliceDb, 'player_profiles', 'alice_uid'), {
        bio: 'Exploratrice du District Commercial.',
        updatedAt: new Date().toISOString(),
      })
    );
  });

  it("autorise la modification légitime de l'avatar, du nom, du quartier et de la position", async () => {
    await seedProfile('alice_uid', 'Alice');
    const aliceDb = testEnv.authenticatedContext('alice_uid').firestore();
    await assertSucceeds(
      updateDoc(doc(aliceDb, 'player_profiles', 'alice_uid'), {
        name: 'Alice Neo',
        avatar: { ...VALID_AVATAR, hairColor: '#06b6d4', aura: 'golden_ki' },
        currentDistrictId: 'district_commerce',
        position: { x: 4, y: 11 },
        updatedAt: new Date().toISOString(),
      })
    );
  });

  it('refuse la suppression du profil par le client', async () => {
    await seedProfile('alice_uid', 'Alice');
    const aliceDb = testEnv.authenticatedContext('alice_uid').firestore();
    await assertFails(deleteDoc(doc(aliceDb, 'player_profiles', 'alice_uid')));
  });
});

describe('Firestore Rules — 2. Présence multijoueur (player_presence)', () => {
  it('autorise la création et mise à jour de sa propre présence conforme au profil officiel', async () => {
    await seedProfile('alice_uid', 'Alice');
    const aliceDb = testEnv.authenticatedContext('alice_uid').firestore();
    const ref = doc(aliceDb, 'player_presence', 'alice_uid');

    await assertSucceeds(setDoc(ref, makePresence('alice_uid', 'Alice')));
    await assertSucceeds(
      updateDoc(ref, {
        districtId: 'district_combat',
        position: { x: 10, y: 3 },
        lastPing: new Date().toISOString(),
      })
    );
  });

  it('refuse une écriture de présence pour un autre utilisateur', async () => {
    await seedProfile('alice_uid', 'Alice');
    await seedProfile('bob_uid', 'Bob');
    const bobDb = testEnv.authenticatedContext('bob_uid').firestore();

    await assertFails(
      setDoc(doc(bobDb, 'player_presence', 'alice_uid'), makePresence('alice_uid', 'Alice'))
    );
  });

  it('refuse la falsification du rang officiel dans la présence', async () => {
    await seedProfile('alice_uid', 'Alice'); // rang officiel = E
    const aliceDb = testEnv.authenticatedContext('alice_uid').firestore();

    await assertFails(
      setDoc(
        doc(aliceDb, 'player_presence', 'alice_uid'),
        makePresence('alice_uid', 'Alice', { rank: 'S' })
      )
    );
  });

  it('refuse la falsification du nom officiel dans la présence', async () => {
    await seedProfile('alice_uid', 'Alice');
    const aliceDb = testEnv.authenticatedContext('alice_uid').firestore();

    await assertFails(
      setDoc(
        doc(aliceDb, 'player_presence', 'alice_uid'),
        makePresence('alice_uid', 'Président Usurpé')
      )
    );
  });

  it('refuse les champs non autorisés dans la présence', async () => {
    await seedProfile('alice_uid', 'Alice');
    const aliceDb = testEnv.authenticatedContext('alice_uid').firestore();

    await assertFails(
      setDoc(
        doc(aliceDb, 'player_presence', 'alice_uid'),
        makePresence('alice_uid', 'Alice', { godMode: true })
      )
    );
  });

  it('refuse des coordonnées hors limites ou invalides', async () => {
    await seedProfile('alice_uid', 'Alice');
    const aliceDb = testEnv.authenticatedContext('alice_uid').firestore();

    await assertFails(
      setDoc(
        doc(aliceDb, 'player_presence', 'alice_uid'),
        makePresence('alice_uid', 'Alice', { position: { x: 99, y: 5 } })
      )
    );
    await assertFails(
      setDoc(
        doc(aliceDb, 'player_presence', 'alice_uid'),
        makePresence('alice_uid', 'Alice', { position: { x: -1, y: 5 } })
      )
    );
    await assertFails(
      setDoc(
        doc(aliceDb, 'player_presence', 'alice_uid'),
        makePresence('alice_uid', 'Alice', { position: { x: '7', y: 5 } })
      )
    );
  });

  it('autorise la suppression de sa propre présence mais refuse celle d’autrui', async () => {
    await seedProfile('alice_uid', 'Alice');
    await seedProfile('bob_uid', 'Bob');
    const aliceDb = testEnv.authenticatedContext('alice_uid').firestore();
    const bobDb = testEnv.authenticatedContext('bob_uid').firestore();

    await assertSucceeds(
      setDoc(doc(aliceDb, 'player_presence', 'alice_uid'), makePresence('alice_uid', 'Alice'))
    );
    await assertFails(deleteDoc(doc(bobDb, 'player_presence', 'alice_uid')));
    await assertSucceeds(deleteDoc(doc(aliceDb, 'player_presence', 'alice_uid')));
  });
});

describe('Firestore Rules — 3. Chat public (public_messages)', () => {
  it("autorise l'envoi d'un message valide conforme au profil officiel", async () => {
    await seedProfile('alice_uid', 'Alice');
    const aliceDb = testEnv.authenticatedContext('alice_uid').firestore();
    await assertSucceeds(
      setDoc(doc(aliceDb, 'public_messages', 'msg_001'), makePublicMessage('msg_001', 'alice_uid', 'Alice'))
    );
  });

  it("refuse l'envoi d'un message au nom d'un autre utilisateur", async () => {
    await seedProfile('alice_uid', 'Alice');
    await seedProfile('bob_uid', 'Bob');
    const bobDb = testEnv.authenticatedContext('bob_uid').firestore();

    await assertFails(
      setDoc(doc(bobDb, 'public_messages', 'msg_spoof'), makePublicMessage('msg_spoof', 'alice_uid', 'Alice'))
    );
  });

  it("refuse un message vide ou uniquement composé d'espaces", async () => {
    await seedProfile('alice_uid', 'Alice');
    const aliceDb = testEnv.authenticatedContext('alice_uid').firestore();

    await assertFails(
      setDoc(
        doc(aliceDb, 'public_messages', 'msg_empty'),
        makePublicMessage('msg_empty', 'alice_uid', 'Alice', { content: '' })
      )
    );
    await assertFails(
      setDoc(
        doc(aliceDb, 'public_messages', 'msg_spaces'),
        makePublicMessage('msg_spaces', 'alice_uid', 'Alice', { content: '     ' })
      )
    );
  });

  it('refuse un message trop long (> 300 caractères)', async () => {
    await seedProfile('alice_uid', 'Alice');
    const aliceDb = testEnv.authenticatedContext('alice_uid').firestore();

    await assertFails(
      setDoc(
        doc(aliceDb, 'public_messages', 'msg_long'),
        makePublicMessage('msg_long', 'alice_uid', 'Alice', { content: 'A'.repeat(301) })
      )
    );
  });

  it('refuse la falsification du rang ou du nom dans le chat public', async () => {
    await seedProfile('alice_uid', 'Alice');
    const aliceDb = testEnv.authenticatedContext('alice_uid').firestore();

    await assertFails(
      setDoc(
        doc(aliceDb, 'public_messages', 'msg_rank'),
        makePublicMessage('msg_rank', 'alice_uid', 'Alice', { senderRank: 'S' })
      )
    );
    await assertFails(
      setDoc(
        doc(aliceDb, 'public_messages', 'msg_name'),
        makePublicMessage('msg_name', 'alice_uid', 'Faux Nom')
      )
    );
  });

  it('refuse la modification ou suppression d’un message public existant', async () => {
    await seedProfile('alice_uid', 'Alice');
    const aliceDb = testEnv.authenticatedContext('alice_uid').firestore();
    const ref = doc(aliceDb, 'public_messages', 'msg_immut');

    await assertSucceeds(setDoc(ref, makePublicMessage('msg_immut', 'alice_uid', 'Alice')));
    await assertFails(updateDoc(ref, { content: 'Contenu altéré' }));
    await assertFails(deleteDoc(ref));
  });
});

describe('Firestore Rules — 4. Messagerie privée (private_conversations & messages)', () => {
  const CONV_ID = 'alice_uid__bob_uid';

  function makeConversation(overrides: Record<string, unknown> = {}) {
    const now = new Date().toISOString();
    return {
      id: CONV_ID,
      participantIds: ['alice_uid', 'bob_uid'],
      participantNames: {
        alice_uid: 'Alice',
        bob_uid: 'Bob',
      },
      createdBy: 'alice_uid',
      lastMessage: '',
      createdAt: now,
      updatedAt: now,
      ...overrides,
    };
  }

  it('autorise un participant à vérifier, créer et lire sa propre conversation', async () => {
    await seedProfile('alice_uid', 'Alice');
    await seedProfile('bob_uid', 'Bob');
    const aliceDb = testEnv.authenticatedContext('alice_uid').firestore();
    const bobDb = testEnv.authenticatedContext('bob_uid').firestore();

    // Check pre-creation existence on canonical ID
    const preCheck = await assertSucceeds(getDoc(doc(aliceDb, 'private_conversations', CONV_ID)));
    assert.equal(preCheck.exists(), false);

    // Create conversation
    await assertSucceeds(setDoc(doc(aliceDb, 'private_conversations', CONV_ID), makeConversation()));

    // Both participants can read and list
    await assertSucceeds(getDoc(doc(aliceDb, 'private_conversations', CONV_ID)));
    await assertSucceeds(getDoc(doc(bobDb, 'private_conversations', CONV_ID)));
    const bobList = await assertSucceeds(
      getDocs(
        query(collection(bobDb, 'private_conversations'), where('participantIds', 'array-contains', 'bob_uid'))
      )
    );
    assert.equal(bobList.size, 1);
  });

  it("refuse à un non-participant de lire une conversation étrangère ou ses messages", async () => {
    await seedProfile('alice_uid', 'Alice');
    await seedProfile('bob_uid', 'Bob');
    await seedProfile('charlie_uid', 'Charlie');

    const aliceDb = testEnv.authenticatedContext('alice_uid').firestore();
    const charlieDb = testEnv.authenticatedContext('charlie_uid').firestore();

    // Non-participant cannot probe non-existent canonical conversation either
    await assertFails(getDoc(doc(charlieDb, 'private_conversations', CONV_ID)));

    await assertSucceeds(setDoc(doc(aliceDb, 'private_conversations', CONV_ID), makeConversation()));
    await assertSucceeds(
      setDoc(doc(aliceDb, 'private_conversations', CONV_ID, 'messages', 'pm_1'), {
        id: 'pm_1',
        conversationId: CONV_ID,
        senderId: 'alice_uid',
        receiverId: 'bob_uid',
        content: 'Message confidentiel entre Alice et Bob.',
        createdAt: new Date().toISOString(),
      })
    );

    // Charlie is denied reading the conversation or its messages
    await assertFails(getDoc(doc(charlieDb, 'private_conversations', CONV_ID)));
    await assertFails(getDoc(doc(charlieDb, 'private_conversations', CONV_ID, 'messages', 'pm_1')));
    await assertFails(getDocs(collection(charlieDb, 'private_conversations', CONV_ID, 'messages')));
  });

  it('refuse la création d’une conversation avec 3 participants ou deux fois le même participant', async () => {
    await seedProfile('alice_uid', 'Alice');
    await seedProfile('bob_uid', 'Bob');
    await seedProfile('charlie_uid', 'Charlie');
    const aliceDb = testEnv.authenticatedContext('alice_uid').firestore();

    await assertFails(
      setDoc(
        doc(aliceDb, 'private_conversations', 'conv_three'),
        makeConversation({
          id: 'conv_three',
          participantIds: ['alice_uid', 'bob_uid', 'charlie_uid'],
          participantNames: { alice_uid: 'Alice', bob_uid: 'Bob', charlie_uid: 'Charlie' },
        })
      )
    );

    await assertFails(
      setDoc(
        doc(aliceDb, 'private_conversations', 'alice_uid__alice_uid'),
        makeConversation({
          id: 'alice_uid__alice_uid',
          participantIds: ['alice_uid', 'alice_uid'],
          participantNames: { alice_uid: 'Alice' },
        })
      )
    );
  });

  it('autorise un envoi atomique valide de message privé et la mise à jour de lastMessage/updatedAt', async () => {
    await seedProfile('alice_uid', 'Alice');
    await seedProfile('bob_uid', 'Bob');
    const aliceDb = testEnv.authenticatedContext('alice_uid').firestore();

    await assertSucceeds(setDoc(doc(aliceDb, 'private_conversations', CONV_ID), makeConversation()));

    const now = new Date().toISOString();
    const batch = writeBatch(aliceDb);
    batch.set(doc(aliceDb, 'private_conversations', CONV_ID, 'messages', 'pm_valid'), {
      id: 'pm_valid',
      conversationId: CONV_ID,
      senderId: 'alice_uid',
      receiverId: 'bob_uid',
      content: 'Rendez-vous au Marché Central !',
      createdAt: now,
    });
    batch.update(doc(aliceDb, 'private_conversations', CONV_ID), {
      lastMessage: 'Rendez-vous au Marché Central !',
      updatedAt: now,
    });

    await assertSucceeds(batch.commit());
  });

  it('refuse la falsification du senderId dans un message privé', async () => {
    await seedProfile('alice_uid', 'Alice');
    await seedProfile('bob_uid', 'Bob');
    const aliceDb = testEnv.authenticatedContext('alice_uid').firestore();

    await assertSucceeds(setDoc(doc(aliceDb, 'private_conversations', CONV_ID), makeConversation()));

    await assertFails(
      setDoc(doc(aliceDb, 'private_conversations', CONV_ID, 'messages', 'pm_spoof'), {
        id: 'pm_spoof',
        conversationId: CONV_ID,
        senderId: 'bob_uid', // Alice tries to impersonate Bob
        receiverId: 'alice_uid',
        content: 'Je suis Bob !',
        createdAt: new Date().toISOString(),
      })
    );
  });

  it("refuse l'envoi d'un message dans une conversation étrangère", async () => {
    await seedProfile('alice_uid', 'Alice');
    await seedProfile('bob_uid', 'Bob');
    await seedProfile('charlie_uid', 'Charlie');

    const aliceDb = testEnv.authenticatedContext('alice_uid').firestore();
    const charlieDb = testEnv.authenticatedContext('charlie_uid').firestore();

    await assertSucceeds(setDoc(doc(aliceDb, 'private_conversations', CONV_ID), makeConversation()));

    await assertFails(
      setDoc(doc(charlieDb, 'private_conversations', CONV_ID, 'messages', 'pm_intrude'), {
        id: 'pm_intrude',
        conversationId: CONV_ID,
        senderId: 'charlie_uid',
        receiverId: 'alice_uid',
        content: 'Intrusion !',
        createdAt: new Date().toISOString(),
      })
    );
  });

  it('refuse la modification des participants ou métadonnées immuables après création', async () => {
    await seedProfile('alice_uid', 'Alice');
    await seedProfile('bob_uid', 'Bob');
    await seedProfile('charlie_uid', 'Charlie');
    const aliceDb = testEnv.authenticatedContext('alice_uid').firestore();

    await assertSucceeds(setDoc(doc(aliceDb, 'private_conversations', CONV_ID), makeConversation()));

    await assertFails(
      updateDoc(doc(aliceDb, 'private_conversations', CONV_ID), {
        participantIds: ['alice_uid', 'charlie_uid'],
        updatedAt: new Date().toISOString(),
      })
    );
    await assertFails(
      updateDoc(doc(aliceDb, 'private_conversations', CONV_ID), {
        participantNames: { alice_uid: 'Admin', bob_uid: 'Bob' },
        updatedAt: new Date().toISOString(),
      })
    );
  });

  it('refuse la modification ou suppression d’un message privé existant', async () => {
    await seedProfile('alice_uid', 'Alice');
    await seedProfile('bob_uid', 'Bob');
    const aliceDb = testEnv.authenticatedContext('alice_uid').firestore();

    await assertSucceeds(setDoc(doc(aliceDb, 'private_conversations', CONV_ID), makeConversation()));
    const msgRef = doc(aliceDb, 'private_conversations', CONV_ID, 'messages', 'pm_immut');
    await assertSucceeds(
      setDoc(msgRef, {
        id: 'pm_immut',
        conversationId: CONV_ID,
        senderId: 'alice_uid',
        receiverId: 'bob_uid',
        content: 'Message immuable',
        createdAt: new Date().toISOString(),
      })
    );

    await assertFails(updateDoc(msgRef, { content: 'Modifié' }));
    await assertFails(deleteDoc(msgRef));
  });
});

describe('Firestore Rules — 5. Compatibilité anciens profils, migration sans perte et retour arrière', () => {
  it('autorise sans interruption toutes les opérations légitimes sur un profil historique conforme (Rang B, 1450 XP, 2340 TC)', async () => {
    await seedProfile('veteran_uid', 'Renji Veteran', {
      rank: 'B',
      xp: 1450,
      tacoCoins: 2340,
      title: 'Gardien du District',
      clan: 'Aube Cyber',
    });

    const vetDb = testEnv.authenticatedContext('veteran_uid').firestore();
    await assertSucceeds(
      updateDoc(doc(vetDb, 'player_profiles', 'veteran_uid'), {
        position: { x: 9, y: 4 },
        currentDistrictId: 'district_combat',
        updatedAt: new Date().toISOString(),
      })
    );
    await assertSucceeds(
      setDoc(
        doc(vetDb, 'player_presence', 'veteran_uid'),
        makePresence('veteran_uid', 'Renji Veteran', {
          rank: 'B',
          districtId: 'district_combat',
          position: { x: 9, y: 4 },
        })
      )
    );
    await assertSucceeds(
      setDoc(
        doc(vetDb, 'public_messages', 'msg_vet_1'),
        makePublicMessage('msg_vet_1', 'veteran_uid', 'Renji Veteran', {
          senderRank: 'B',
          districtId: 'district_combat',
        })
      )
    );
  });

  it('bloque un profil hérité non conforme avant migration, puis autorise toutes les opérations après migration sans perte ni bonus', async () => {
    const legacyBroken: Record<string, unknown> = {
      ...makeInitialProfile('legacy_uid', 'Jean-Christophe de la Montagne-Verte Trop Long', {
        rank: 'A',
        xp: 4820,
        tacoCoins: 3100,
        position: { x: 20, y: 7 },
        extraLegacyField: 'to-archive',
      }),
    };
    delete legacyBroken.bio;

    await testEnv.withSecurityRulesDisabled(async (ctx) => {
      await setDoc(doc(ctx.firestore(), 'player_profiles', 'legacy_uid'), legacyBroken);
    });

    const legacyDb = testEnv.authenticatedContext('legacy_uid').firestore();

    // Avant migration : lecture autorisée, mais écritures légitimes bloquées par les nouvelles règles
    await assertSucceeds(getDoc(doc(legacyDb, 'player_profiles', 'legacy_uid')));
    await assertFails(
      updateDoc(doc(legacyDb, 'player_profiles', 'legacy_uid'), {
        position: { x: 5, y: 5 },
        updatedAt: new Date().toISOString(),
      })
    );

    // Calcul du plan de migration sans perte + sauvegarde
    const plan = buildSafeMigratedProfile('legacy_uid', legacyBroken);
    assert.equal(plan.needsMigration, true);
    assert.equal(plan.requiresManualReview, false);
    assert.ok(plan.after);
    assert.equal(plan.after.rank, 'A');
    assert.equal(plan.after.xp, 4820);
    assert.equal(plan.after.tacoCoins, 3100);

    const backup = createBackupManifest(
      'gen-lang-client-0039475473',
      'ai-studio-worldtaco-88ad8ad1-5071-4f96-b45f-4abda6127e7f',
      [plan]
    );
    assert.equal(backup.documentCount, 1);

    // Application de la migration (en production via contexte privilégié)
    await testEnv.withSecurityRulesDisabled(async (ctx) => {
      await setDoc(doc(ctx.firestore(), 'player_profiles', 'legacy_uid'), plan.after!);
    });

    // Après migration : toutes les fonctionnalités légitimes passent immédiatement
    await assertSucceeds(
      updateDoc(doc(legacyDb, 'player_profiles', 'legacy_uid'), {
        position: { x: 6, y: 8 },
        bio: 'Profil migré avec succès !',
        updatedAt: new Date().toISOString(),
      })
    );
    await assertSucceeds(
      setDoc(
        doc(legacyDb, 'player_presence', 'legacy_uid'),
        makePresence('legacy_uid', plan.after.name, {
          rank: 'A',
          position: { x: 6, y: 8 },
        })
      )
    );
    await assertSucceeds(
      setDoc(
        doc(legacyDb, 'public_messages', 'msg_legacy_ok'),
        makePublicMessage('msg_legacy_ok', 'legacy_uid', plan.after.name, {
          senderRank: 'A',
        })
      )
    );

    // Vérification de la procédure de retour arrière (rollback exact depuis le manifeste)
    await testEnv.withSecurityRulesDisabled(async (ctx) => {
      const rec = backup.records[0];
      await setDoc(doc(ctx.firestore(), 'player_profiles', rec.docId), rec.rawBefore);
      const restored = await getDoc(doc(ctx.firestore(), 'player_profiles', rec.docId));
      assert.deepEqual(restored.data(), legacyBroken);
    });
  });
});

