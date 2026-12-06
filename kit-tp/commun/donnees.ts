// Jeu de données en mémoire, déterministe (même contenu à chaque démarrage).
// Fourni tel quel aux apprenants dans les TP 1, 2 et 3.

export type Statut = 'CREEE' | 'PAYEE' | 'EXPEDIEE' | 'ANNULEE';

export interface Ligne {
  produit: string;
  quantite: number;
  prixUnitaire: number; // en centimes d'euro
}

export interface Commande {
  id: string;
  client: string;
  lignes: Ligne[];
  statut: Statut;
  creeLe: string; // date ISO 8601
}

const PRODUITS: Array<[string, number]> = [
  ['Clavier', 4990], ['Souris', 1990], ['Ecran 27 pouces', 21900],
  ['Casque audio', 7990], ['Webcam', 5490], ['Station d\'accueil', 12900],
];
const CLIENTS = ['alice', 'bruno', 'chloe', 'driss', 'emma'];
const STATUTS: Statut[] = ['CREEE', 'PAYEE', 'EXPEDIEE', 'ANNULEE'];

/** Fabrique la commande numéro n (1, 2, 3...) de façon déterministe. */
export function fabriquerCommande(n: number): Commande {
  const nbLignes = (n % 3) + 1;
  const lignes: Ligne[] = [];
  for (let i = 0; i < nbLignes; i++) {
    const [produit, prix] = PRODUITS[(n + i * 2) % PRODUITS.length];
    lignes.push({ produit, quantite: ((n + i) % 4) + 1, prixUnitaire: prix });
  }
  const jour = String((n % 28) + 1).padStart(2, '0');
  return {
    id: `C${String(n).padStart(5, '0')}`,
    client: CLIENTS[n % CLIENTS.length],
    lignes,
    statut: STATUTS[n % STATUTS.length],
    creeLe: `2026-11-${jour}T10:00:00.000Z`,
  };
}

/** Montant total d'une commande, en centimes. */
export function total(c: Commande): number {
  return c.lignes.reduce((s, l) => s + l.quantite * l.prixUnitaire, 0);
}

/** Dépôt en mémoire initialisé avec `taille` commandes (25 par défaut). */
export function creerDepot(taille = 25) {
  const commandes = new Map<string, Commande>();
  let compteur = 0;
  for (let n = 1; n <= taille; n++) {
    const c = fabriquerCommande(n);
    commandes.set(c.id, c);
    compteur = n;
  }
  return {
    lister(): Commande[] {
      return [...commandes.values()];
    },
    trouver(id: string): Commande | undefined {
      return commandes.get(id);
    },
    ajouter(client: string, lignes: Ligne[]): Commande {
      compteur++;
      const c: Commande = {
        id: `C${String(compteur).padStart(5, '0')}`,
        client, lignes, statut: 'CREEE', creeLe: new Date().toISOString(),
      };
      commandes.set(c.id, c);
      return c;
    },
    changerStatut(id: string, statut: Statut): Commande {
      const c = commandes.get(id);
      if (!c) throw new Error(`commande ${id} absente`);
      c.statut = statut;
      return c;
    },
  };
}
export type Depot = ReturnType<typeof creerDepot>;
