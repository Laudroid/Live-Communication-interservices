// TP3 - client consommant les deux versions.
export interface CommandeInterne { id: string; client: string; statut: string; totalCentimes: number }

/** Convertit une représentation v1 en modèle interne. */
export function depuisV1(json: any): CommandeInterne {
  // A IMPLEMENTER
  throw new Error('depuisV1() non implémenté');
}

/** Convertit une représentation v2 en modèle interne (attention aux montants décimaux). */
export function depuisV2(json: any): CommandeInterne {
  // A IMPLEMENTER
  throw new Error('depuisV2() non implémenté');
}

/**
 * Lit la commande `id` en version 1 ou 2 via /v1 ou /v2.
 * Renvoie le modèle interne et un avertissement (texte) si la réponse signale une dépréciation, sinon null.
 */
export async function lireCommande(base: string, id: string, version: 1 | 2): Promise<{ commande: CommandeInterne; avertissement: string | null }> {
  // A IMPLEMENTER
  throw new Error('lireCommande() non implémenté');
}
