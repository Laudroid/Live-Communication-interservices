// Services "amont" simulés (stock et livraison), appelés par l'API commandes.
// Fourni tel quel aux apprenants (TP2 et TP3). Latences fixes pour des mesures reproductibles.

export const LATENCE_STOCK_MS = 120;
export const LATENCE_LIVRAISON_MS = 200;

/** Pannes simulées, modifiables pendant les tests. */
export const pannes = { stock: false, livraison: false, livraisonLente: false };
/** Nombre d'appels reçus par chaque service (pour observer les relances). */
export const appels = { stock: 0, livraison: 0 };

const attendre = (ms: number) => new Promise((r) => setTimeout(r, ms));

/** Quantité disponible pour un produit. Rejette si le service est en panne. */
export async function consulterStock(produit: string): Promise<{ produit: string; disponible: number }> {
  appels.stock++;
  await attendre(LATENCE_STOCK_MS);
  if (pannes.stock) throw new Error('service stock indisponible');
  return { produit, disponible: (produit.length * 7) % 40 };
}

/** Date de livraison estimée pour une commande. */
export async function estimerLivraison(commandeId: string): Promise<{ commandeId: string; dateEstimee: string }> {
  appels.livraison++;
  await attendre(pannes.livraisonLente ? 2000 : LATENCE_LIVRAISON_MS);
  if (pannes.livraison) throw new Error('service livraison indisponible');
  return { commandeId, dateEstimee: '2026-12-10' };
}
