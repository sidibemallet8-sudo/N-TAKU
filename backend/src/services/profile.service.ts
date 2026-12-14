import type { FirestoreDatabaseLike } from '../config/firebase.js';
import { FIRESTORE_COLLECTIONS, type UserProfile } from '../types/domain.js';
import { ConflictError, ForbiddenError, NotFoundError } from '../utils/errors.js';
import {
  detectForbiddenClientProfileFields,
  userProfileSchema,
} from '../validators/profile.validator.js';

export interface ProfileReadResult {
  profile: UserProfile;
  uidVerified: true;
  schemaCompatible: boolean;
  schemaIssues: string[];
}

export class ProfileService {
  constructor(private readonly db: FirestoreDatabaseLike) {}

  /**
   * Enforces strict UID ownership and reads the authenticated citizen's profile
   * from `player_profiles/{uid}` without mutating production data.
   */
  async getAuthenticatedProfile(
    authenticatedUid: string,
    requestedUserId?: string
  ): Promise<ProfileReadResult> {
    if (requestedUserId !== undefined && requestedUserId !== authenticatedUid) {
      throw new ForbiddenError(
        'Accès refusé : vous ne pouvez consulter que votre propre profil via cet endpoint.',
        'UID_MISMATCH'
      );
    }

    const docSnap = await this.db
      .collection(FIRESTORE_COLLECTIONS.playerProfiles)
      .doc(authenticatedUid)
      .get();

    if (!docSnap.exists) {
      throw new NotFoundError(
        'Aucun profil World Taco trouvé pour cet utilisateur.',
        'PROFILE_NOT_FOUND'
      );
    }

    const rawData = docSnap.data();
    if (!rawData || typeof rawData !== 'object') {
      throw new ConflictError(
        'Le document profil Firestore est vide ou corrompu.',
        'PROFILE_CORRUPTED'
      );
    }

    if (docSnap.id !== authenticatedUid || rawData.userId !== authenticatedUid) {
      throw new ConflictError(
        'Incohérence détectée entre l’UID Firebase et le champ userId du profil.',
        'PROFILE_UID_MISMATCH'
      );
    }

    const validation = userProfileSchema.safeParse(rawData);
    if (validation.success) {
      return {
        profile: validation.data,
        uidVerified: true,
        schemaCompatible: true,
        schemaIssues: [],
      };
    }

    return {
      profile: rawData as unknown as UserProfile,
      uidVerified: true,
      schemaCompatible: false,
      schemaIssues: validation.error.issues.map(
        (issue) => `${issue.path.join('.') || 'profile'}: ${issue.message}`
      ),
    };
  }

  /**
   * Explicitly rejects any client attempt to modify protected economic or
   * progression fields (`rank`, `xp`, `tacoCoins`, `title`, `clan`, etc.).
   */
  assertNoProtectedClientFields(payload: unknown): void {
    const forbiddenFields = detectForbiddenClientProfileFields(payload);
    if (forbiddenFields.length > 0) {
      throw new ForbiddenError(
        'Modification directe des champs économiques, identitaires ou de progression interdite depuis le client.',
        'PROTECTED_FIELDS_FORBIDDEN',
        { forbiddenFields }
      );
    }
  }
}
