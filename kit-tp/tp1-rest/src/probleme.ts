// TP1 - Réponses d'erreur au format "Problem Details" (RFC 9457).
import type { FastifyReply } from 'fastify';

/**
 * Envoie une réponse d'erreur conforme à la RFC 9457.
 * Champs attendus dans le corps : type, title, status, detail, instance (+ champs supplémentaires éventuels).
 * Type de contenu attendu : application/problem+json.
 */
export function probleme(reply: FastifyReply, status: number, titre: string, detail?: string, extra: Record<string, unknown> = {}) {
  // A IMPLEMENTER
  throw new Error('probleme() non implémenté');
}
