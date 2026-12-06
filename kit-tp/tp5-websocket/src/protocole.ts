// Protocole du chat (fourni aux apprenants). Tous les messages sont des objets JSON avec un champ "type".

// Client -> serveur
export type MessageClient =
  | { type: 'rejoindre'; pseudo: string; salon: string }
  | { type: 'message'; texte: string }
  | { type: 'quitter' };

// Serveur -> client
export interface MessageChat { type: 'message'; salon: string; pseudo: string; texte: string; horodatage: string }
export type MessageServeur =
  | { type: 'bienvenue'; salon: string; presents: string[] }
  | MessageChat
  | { type: 'presence'; salon: string; evenement: 'arrivee' | 'depart'; pseudo: string; presents: string[] }
  | { type: 'erreur'; code: CodeErreur; message: string };

export type CodeErreur = 'JSON_INVALIDE' | 'PAS_DANS_UN_SALON' | 'PSEUDO_PRIS' | 'TEXTE_TROP_LONG' | 'TYPE_INCONNU';

export const LONGUEUR_MAX_TEXTE = 500;
export const TAILLE_HISTORIQUE = 20;
