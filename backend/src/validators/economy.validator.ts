import { z } from 'zod';
import { idSchema, idempotencyKeySchema, serverEconomicReasonSchema } from './common.js';

export const MAX_TRANSACTION_AMOUNT = 50_000;

export const economyTransactionContractSchema = z
  .object({
    targetUserId: idSchema,
    kind: z.enum(['credit', 'debit']),
    amount: z
      .number()
      .int('Le montant TacoCoins doit être un entier.')
      .positive('Le montant TacoCoins doit être strictement positif.')
      .max(MAX_TRANSACTION_AMOUNT, 'Montant supérieur au plafond unitaire de sécurité.'),
    reason: serverEconomicReasonSchema,
    referenceId: idSchema,
    idempotencyKey: idempotencyKeySchema,
  })
  .strict()
  .refine(
    (tx) => !(tx.kind === 'debit' && tx.reason === 'quest_reward'),
    'Une récompense de quête ne peut pas être un débit.'
  )
  .refine(
    (tx) => !(tx.kind === 'credit' && tx.reason === 'market_purchase'),
    'Un achat marchand ne peut pas être un crédit direct.'
  );
